import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Configuration serveur incomplète." }, 500);
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Authentification requise." }, 401);

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: auth, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !auth.user) return json({ error: "Session invalide. Reconnectez-vous." }, 401);
  const { data: caller, error: callerErr } = await admin.from("profiles").select("role,is_admin").eq("id", auth.user.id).maybeSingle();
  if (callerErr) return json({ error: "Vérification Admin impossible." }, 500);
  if (caller?.role !== "teacher" || caller?.is_admin !== true) return json({ error: "Accès réservé à l’administrateur." }, 403);

  let body: { action?: string; user_id?: string; password?: string; username?: string; full_name?: string; subjects?: string[]; birth_date?: string | null; gender?: string | null };
  try { body = await req.json(); } catch { return json({ error: "Requête invalide." }, 400); }
  const action = body.action;
  const userId = String(body.user_id || "");
  if (!["delete", "suspend", "restore", "password", "update_username", "update_profile"].includes(String(action)) || !userId) return json({ error: "Action ou identifiant invalide." }, 400);
  if (userId === auth.user.id) return json({ error: "Vous ne pouvez pas modifier ou supprimer votre propre compte." }, 400);

  const { data: target, error: targetErr } = await admin.from("profiles")
    .select("id,role,is_admin,is_suspended,full_name,username").eq("id", userId).maybeSingle();
  if (targetErr) return json({ error: "Lecture du compte cible impossible." }, 500);
  if (!target) return json({ error: "Compte introuvable." }, 404);
  if (target.is_admin === true) return json({ error: "Un compte administrateur ne peut pas être modifié depuis cette page." }, 403);
  if (action === "update_username") {
    const username = String(body.username || "").trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) return json({ error: "Nom d’utilisateur invalide (3 à 30 caractères)." }, 400);
    const { data: duplicate, error: duplicateErr } = await admin.from("profiles").select("id").ilike("username", username).neq("id", userId).limit(1);
    if (duplicateErr) return json({ error: "Vérification du nom d’utilisateur impossible." }, 500);
    if (duplicate?.length) return json({ error: "Ce nom d’utilisateur est déjà utilisé." }, 409);
    const oldEmail = `${String(target.username || "").toLowerCase()}@educlass.invalid`;
    const newEmail = `${username}@educlass.invalid`;
    const { error: authUpdateErr } = await admin.auth.admin.updateUserById(userId, { email: newEmail, email_confirm: true });
    if (authUpdateErr) return json({ error: "Modification du nom d’utilisateur impossible : " + authUpdateErr.message }, 400);
    const { error: profileUpdateErr } = await admin.from("profiles").update({ username }).eq("id", userId);
    if (profileUpdateErr) {
      await admin.auth.admin.updateUserById(userId, { email: oldEmail, email_confirm: true });
      return json({ error: "Mise à jour du profil impossible : " + profileUpdateErr.message }, 500);
    }
    return json({ success: true, action, user_id: userId, username });
  }
  if (action === "update_profile") {
    const full_name = String(body.full_name || "").trim();
    if (!full_name || full_name.length > 100) return json({ error: "Le nom complet est obligatoire (100 caractères maximum)." }, 400);
    const updates: Record<string, unknown> = { full_name };
    if (target.role === "teacher") {
      if (!Array.isArray(body.subjects) || body.subjects.length > 30 || body.subjects.some((x) => typeof x !== "string" || !x.trim() || x.length > 80)) {
        return json({ error: "La liste des matières est invalide." }, 400);
      }
      updates.subjects = [...new Set(body.subjects.map((x) => x.trim()))];
    } else if (target.role === "student") {
      const birthDate = body.birth_date == null || body.birth_date === "" ? null : String(body.birth_date);
      if (birthDate && (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || Number.isNaN(Date.parse(`${birthDate}T00:00:00Z`)) || birthDate > new Date().toISOString().slice(0, 10))) {
        return json({ error: "La date de naissance est invalide." }, 400);
      }
      const gender = body.gender == null || body.gender === "" ? null : String(body.gender);
      if (gender !== null && !["male", "female"].includes(gender)) return json({ error: "Le genre est invalide." }, 400);
      updates.birth_date = birthDate;
      updates.gender = gender;
    } else {
      return json({ error: "Type de compte non pris en charge." }, 400);
    }
    const { error: profileUpdateErr } = await admin.from("profiles").update(updates).eq("id", userId);
    if (profileUpdateErr) return json({ error: "Enregistrement du profil impossible : " + profileUpdateErr.message }, 500);
    return json({ success: true, action, user_id: userId, profile: updates });
  }

  if (action === "password") {
    const password = String(body.password || "");
    if (password.length < 8 || password.length > 72) return json({ error: "Le mot de passe doit contenir entre 8 et 72 caractères." }, 400);
    const { error: passwordErr } = await admin.auth.admin.updateUserById(userId, { password });
    if (passwordErr) return json({ error: "Modification du mot de passe impossible : " + passwordErr.message }, 400);
    return json({ success: true, action, user_id: userId });
  }
  if (action === "suspend" || action === "restore") {
    if (target.role !== "student") return json({ error: "La suspension est réservée aux comptes élèves." }, 400);
    const ban_duration = action === "suspend" ? "876000h" : "none";
    const { error: banErr } = await admin.auth.admin.updateUserById(userId, { ban_duration });
    if (banErr) return json({ error: "Modification du statut Auth impossible : " + banErr.message }, 400);
    const { error: profileErr } = await admin.from("profiles").update({ is_suspended: action === "suspend" }).eq("id", userId);
    if (profileErr) {
      // Best-effort rollback to keep Auth and the profile flag consistent.
      await admin.auth.admin.updateUserById(userId, { ban_duration: action === "suspend" ? "none" : "876000h" });
      return json({ error: "Statut Auth modifié mais mise à jour du profil échouée. Vérifiez la migration SQL : " + profileErr.message }, 500);
    }
    return json({ success: true, action, user_id: userId });
  }

  if (action === "delete") {
    if (target.role === "teacher") {
      const { count, error: classErr } = await admin.from("classes").select("id", { count: "exact", head: true }).eq("teacher_id", userId);
      if (classErr) return json({ error: "Impossible de vérifier les classes du professeur." }, 500);
      if ((count || 0) > 0) return json({ error: "Ce professeur possède encore des classes. Réaffectez ou supprimez ses classes avant de supprimer son compte." }, 409);
    }
    const { error: deleteErr } = await admin.auth.admin.deleteUser(userId);
    if (deleteErr) return json({ error: "Suppression impossible : " + deleteErr.message }, 409);
    return json({ success: true, action, user_id: userId });
  }
  return json({ error: "Action non prise en charge." }, 400);
});
