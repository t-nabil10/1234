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

  let body: { action?: string; user_id?: string };
  try { body = await req.json(); } catch { return json({ error: "Requête invalide." }, 400); }
  const action = body.action;
  const userId = String(body.user_id || "");
  if (!["delete", "suspend", "restore"].includes(String(action)) || !userId) return json({ error: "Action ou identifiant invalide." }, 400);
  if (userId === auth.user.id) return json({ error: "Vous ne pouvez pas modifier ou supprimer votre propre compte." }, 400);

  const { data: target, error: targetErr } = await admin.from("profiles")
    .select("id,role,is_admin,is_suspended,full_name,username").eq("id", userId).maybeSingle();
  if (targetErr) return json({ error: "Lecture du compte cible impossible." }, 500);
  if (!target) return json({ error: "Compte introuvable." }, 404);
  if (target.is_admin === true) return json({ error: "Un compte administrateur ne peut pas être supprimé ou suspendu depuis cette page." }, 403);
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
