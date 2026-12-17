import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Configuration serveur manquante.");
    return json({ error: "Configuration serveur incomplète." }, 500);
  }

  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Authentification requise." }, 401);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: authData, error: authError } = await adminClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Session invalide. Reconnectez-vous." }, 401);

  const { data: callerProfile, error: callerError } = await adminClient
    .from("profiles")
    .select("is_admin,role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (callerError) {
    console.error("Lecture du profil Admin:", callerError.message);
    return json({ error: "Impossible de vérifier le profil administrateur." }, 500);
  }
  if (!callerProfile || callerProfile.is_admin !== true || callerProfile.role !== "teacher") {
    return json({ error: "Accès refusé : connectez-vous avec le compte Admin." }, 403);
  }

  let body: { role?: string; full_name?: string; username?: string; password?: string; class_id?: string | null; subjects?: string[]; birth_date?: string | null; gender?: string | null };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Données invalides." }, 400);
  }

  const role = body.role;
  const fullName = String(body.full_name || "").trim();
  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");
  const classId = body.class_id || null;
  const subjects = Array.isArray(body.subjects) ? body.subjects.map(x => String(x).trim()).filter(Boolean).slice(0, 20) : [];
  const birthDate = body.birth_date || null;
  const gender = body.gender || null;
  if (role === "student" && (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || !Number.isFinite(Date.parse(`${birthDate}T00:00:00Z`)) || new Date(`${birthDate}T00:00:00Z`).toISOString().slice(0,10) !== birthDate || birthDate > new Date().toISOString().slice(0,10))) return json({ error: "Date de naissance invalide ou manquante." }, 400);
  if (role === "student" && !["male", "female"].includes(gender || "")) return json({ error: "Veuillez choisir le genre de l’élève." }, 400);

  if (role !== "teacher" && role !== "student") return json({ error: "Type de compte invalide." }, 400);
  if (fullName.length < 2 || fullName.length > 100) return json({ error: "Saisissez un nom complet valide." }, 400);
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return json({ error: "Le nom utilisateur doit contenir 3 à 30 caractères (lettres, chiffres, point, tiret ou underscore)." }, 400);
  }
  if (password.length < 8 || password.length > 72) return json({ error: "Le mot de passe doit contenir entre 8 et 72 caractères." }, 400);
  if (role === "student" && !classId) return json({ error: "Choisissez une classe pour cet élève." }, 400);
  if (role === "teacher" && subjects.length === 0) return json({ error: "Choisissez au moins une matière pour le professeur." }, 400);
  if (role === "teacher") {
    const { data: availableSubjects, error: subjectsError } = await adminClient
      .from("subject_catalog").select("name");
    if (subjectsError) return json({ error: "Impossible de vérifier le catalogue des matières. Exécutez SQL_V29_ADMIN_TOOLS.sql." }, 500);
    const allowed = new Set((availableSubjects || []).map((item: { name: string }) => item.name.toLocaleLowerCase()));
    if (subjects.some(subject => !allowed.has(subject.toLocaleLowerCase()))) return json({ error: "Une matière choisie ne figure pas dans le catalogue Admin." }, 400);
  }

  if (role === "student") {
    const { data: classRow, error: classError } = await adminClient
      .from("classes")
      .select("id,is_active")
      .eq("id", classId)
      .maybeSingle();
    if (classError || !classRow || classRow.is_active !== true) {
      return json({ error: "Classe introuvable ou désactivée." }, 400);
    }
  }

  // Vérification préalable pour retourner un message clair en cas de doublon.
  const { data: existingUsername, error: usernameCheckError } = await adminClient
    .from("profiles")
    .select("id")
    .ilike("username", username)
    .limit(1);
  if (usernameCheckError) {
    console.error("Vérification username:", usernameCheckError.message);
    return json({ error: "Impossible de vérifier le nom utilisateur. Vérifiez la colonne profiles.username." }, 500);
  }
  if (existingUsername?.length) return json({ error: "Ce nom d’utilisateur est déjà utilisé." }, 409);

  // Adresse technique interne uniquement : aucun e-mail personnel n'est demandé.
  const internalEmail = `${username}@educlass.invalid`;
  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email: internalEmail,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, username, account_role: role },
  });

  if (createError || !created.user) {
    const message = createError?.message || "Création du compte impossible.";
    const friendly = /already|registered|exists/i.test(message)
      ? "Ce nom d’utilisateur est déjà utilisé. Choisissez-en un autre."
      : "Création Auth impossible : " + message;
    console.error("Création Auth:", message);
    return json({ error: friendly }, 400);
  }

  const userId = created.user.id;
  const { error: profileError } = await adminClient
    .from("profiles")
    .update({ full_name: fullName, role, username, is_admin: false, subjects: role === "teacher" ? subjects : [], birth_date: role === "student" ? birthDate : null, gender: role === "student" ? gender : null })
    .eq("id", userId);

  if (profileError) {
    await adminClient.auth.admin.deleteUser(userId);
    console.error("Mise à jour du profil échouée:", profileError.message);
    return json({ error: "Échec profiles: " + profileError.message }, 500);
  }

  if (role === "student") {
    const { error: enrollmentError } = await adminClient
      .from("enrollments")
      .insert({ class_id: classId, student_id: userId, status: "active" });

    if (enrollmentError) {
      await adminClient.auth.admin.deleteUser(userId);
      console.error("Affectation de l’élève échouée:", enrollmentError.message);
      return json({ error: "Échec enrollments: " + enrollmentError.message }, 500);
    }
  }

  return json({ success: true, user_id: userId, username, role });
});
