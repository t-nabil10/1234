import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Configuration serveur incomplète." }, 500);

  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Authentification requise." }, 401);

  const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Session invalide ou expirée." }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: requester, error: roleError } = await admin
    .from("profiles").select("role").eq("id", authData.user.id).maybeSingle();
  if (roleError || requester?.role !== "admin") return json({ error: "Accès réservé à l’administration." }, 403);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Corps de requête invalide." }, 400); }

  if (body.action === "list_classes") {
    const { data, error } = await admin.from("classes")
      .select("id,name,is_active").eq("is_active", true).order("name");
    if (error) return json({ error: "Impossible de charger les classes." }, 500);
    return json({ classes: data || [] });
  }

  if (body.action !== "create_student") return json({ error: "Action inconnue." }, 400);
  const fullName = String(body.full_name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const classId = String(body.class_id || "");
  if (fullName.length < 2 || fullName.length > 100) return json({ error: "Le nom doit contenir entre 2 et 100 caractères." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "Adresse e-mail invalide." }, 400);
  if (password.length < 8 || password.length > 72) return json({ error: "Le mot de passe doit contenir entre 8 et 72 caractères." }, 400);
  if (!/^[0-9a-f-]{36}$/i.test(classId)) return json({ error: "Veuillez choisir une classe valide." }, 400);

  const { data: classRow, error: classError } = await admin.from("classes")
    .select("id,is_active").eq("id", classId).maybeSingle();
  if (classError || !classRow || !classRow.is_active) return json({ error: "Classe introuvable ou désactivée." }, 400);

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: fullName },
  });
  if (createError || !created.user) {
    const message = createError?.message || "Création du compte impossible.";
    return json({ error: message.includes("already") ? "Cette adresse e-mail possède déjà un compte." : message }, 400);
  }

  // handle_new_user() crée automatiquement le profil avec le rôle student.
  const { error: profileError } = await admin.from("profiles")
    .update({ full_name: fullName, role: "student" }).eq("id", created.user.id);
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return json({ error: "Le profil élève n’a pas pu être préparé. Le compte a été annulé." }, 500);
  }

  const { error: enrollmentError } = await admin.from("enrollments").upsert(
    { class_id: classId, student_id: created.user.id, status: "active" },
    { onConflict: "class_id,student_id" },
  );
  if (enrollmentError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return json({ error: "L’affectation à la classe a échoué. Le compte a été annulé." }, 500);
  }

  return json({ student: { id: created.user.id, full_name: fullName, email }, class_id: classId }, 201);
});
