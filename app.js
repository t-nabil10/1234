/* EduClass — Connexion Supabase
   Le publishable key est prévu pour être utilisé côté navigateur.
   Ne jamais placer une clé service_role/secret dans ce fichier.
*/
const SUPABASE_URL = "https://gshqbnmgiobxneaplsme.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_vhyfq_yZlJ-NoDF1OP77tA_DClJu3vX";

const { createClient } = window.supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = (id) => document.getElementById(id);
const views = {
  loading: $("loading-screen"),
  auth: $("auth-view"),
  dashboard: $("dashboard-view")
};

function showView(viewName) {
  Object.entries(views).forEach(([name, element]) => {
    element.hidden = name !== viewName;
  });
}

function showMessage(message, type = "") {
  const box = $("auth-message");
  box.textContent = message;
  box.className = `form-message ${type}`.trim();
}

function roleLabel(role) {
  if (role === "teacher") return "Espace professeur";
  if (role === "student") return "Espace élève";
  if (role === "admin") return "Administration";
  return "Compte EduClass";
}

function modulesForRole(role) {
  if (role === "admin") return [["♙", "Gestion des élèves", "Créer les comptes et affecter les classes"]];
  if (role === "teacher") {
    return [
      ["▦", "Mes classes", "Créer et gérer vos classes"],
      ["▤", "Cours et leçons", "Publier vos contenus pédagogiques"],
      ["✓", "Devoirs", "Préparer et suivre les devoirs"],
      ["◷", "Présences", "Gérer les absences"],
      ["♧", "Élèves", "Consulter vos élèves"],
      ["♢", "Notifications", "Informer vos classes"]
    ];
  }
  return [
    ["▦", "Ma classe", "Accéder à votre classe"],
    ["▤", "Mes cours", "Consulter les leçons publiées"],
    ["✓", "Mes devoirs", "Suivre les devoirs à réaliser"],
    ["◷", "Ma progression", "Retrouver votre avancement"],
    ["♢", "Notifications", "Consulter les informations"]
  ];
}

function renderDashboard(profile, email) {
  const name = profile.full_name?.trim() || email || "Utilisateur";
  const role = profile.role;
  currentUser = { id: profile.id, role };
  $("user-name").textContent = name;
  $("user-role").textContent = roleLabel(role);
  $("user-avatar").textContent = name.charAt(0).toUpperCase();
  $("dashboard-title").textContent = role === "admin" ? "Tableau de bord administration" : role === "teacher" ? "Tableau de bord professeur" : "Tableau de bord élève";
  $("dashboard-subtitle").textContent = `Bienvenue ${name}, heureux de vous retrouver.`;
  $("modules-title").textContent = role === "admin" ? "Administration de la plateforme" : role === "teacher" ? "Outils pédagogiques" : "Mon espace d’apprentissage";

  const grid = $("module-grid");
  grid.replaceChildren();
  modulesForRole(role).forEach(([icon, title, description]) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "module-card";
    card.disabled = !((role === "teacher" && title === "Mes classes") || (role === "student" && title === "Ma classe") || (role === "admin" && title === "Gestion des élèves"));
    card.setAttribute("aria-label", `${title} — ${description}`);
    const iconEl = document.createElement("div");
    iconEl.className = "module-icon";
    iconEl.textContent = icon;
    const titleEl = document.createElement("strong");
    titleEl.textContent = title;
    const descEl = document.createElement("p");
    descEl.textContent = description;
    card.append(iconEl, titleEl, descEl);
    if (role === "teacher" && title === "Mes classes") {
      card.disabled = false;
      card.addEventListener("click", openClasses);
    }
    if (role === "student" && title === "Ma classe") {
      card.disabled = false;
      card.addEventListener("click", openStudentSpace);
    }
    if (role === "admin" && title === "Gestion des élèves") {
      card.disabled = false;
      card.addEventListener("click", openAdminStudents);
    }
    grid.append(card);
  });
}

let currentUser = null;
let currentClasses = [];
let editingClassId = null;
let newlyCreatedCode = "";

function setClassesMessage(message = "", type = "") {
  const el = $("classes-message");
  el.textContent = message;
  el.className = `module-message ${type}`.trim();
}
function showClassFormMessage(message = "", type = "") {
  const el = $("class-form-message");
  el.textContent = message;
  el.className = `form-message ${type}`.trim();
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(value));
}
function openClasses() {
  $("module-grid").hidden = true;
  $("classes-view").hidden = false;
  $("class-detail-view").hidden = true;
  loadClasses();
}
function backToDashboard() {
  $("classes-view").hidden = true;
  $("class-detail-view").hidden = true;
  $("student-space-view").hidden = true;
  $("admin-students-view").hidden = true;
  $("module-grid").hidden = false;
}
async function loadClasses() {
  $("classes-loading").hidden = false;
  $("classes-list").replaceChildren();
  $("classes-empty").hidden = true;
  setClassesMessage("");
  const { data, error } = await supabaseClient
    .from("classes")
    .select("id,name,description,is_active,created_at")
    .order("created_at", { ascending: false });
  $("classes-loading").hidden = true;
  if (error) {
    console.error("Chargement des classes :", error);
    setClassesMessage("Impossible de charger les classes. Vérifiez les droits SELECT et les politiques RLS.", "error");
    return;
  }
  currentClasses = data || [];
  $("classes-total").textContent = currentClasses.length;
  if (!currentClasses.length) {
    $("classes-empty").hidden = false;
    return;
  }
  const ids = currentClasses.map(c => c.id);
  const { data: enrollments, error: enrollmentError } = await supabaseClient
    .from("enrollments").select("class_id,status").in("class_id", ids);
  if (enrollmentError) console.warn("Comptage des inscriptions :", enrollmentError);
  const counts = {};
  (enrollments || []).forEach(row => {
    if (row.status === "active") counts[row.class_id] = (counts[row.class_id] || 0) + 1;
  });
  const list = $("classes-list");
  currentClasses.forEach(item => {
    const card = document.createElement("article");
    card.className = `class-card ${item.is_active ? "" : "is-inactive"}`;
    card.innerHTML = `
      <div class="class-card-top"><div class="class-symbol">▦</div><span class="class-state ${item.is_active ? "active" : "inactive"}">${item.is_active ? "Active" : "Désactivée"}</span></div>
      <h3>${escapeHtml(item.name)}</h3>
      <p class="class-description">${escapeHtml(item.description || "Aucune description renseignée.")}</p>
      <div class="class-meta"><span>♧ ${counts[item.id] || 0} élève(s)</span><span>Créée le ${formatDate(item.created_at)}</span></div>
      <div class="class-card-actions"><button type="button" class="secondary-button detail-class">Voir la classe</button><button type="button" class="more-button" aria-label="Modifier la classe">✎</button></div>`;
    card.querySelector(".detail-class").addEventListener("click", () => openClassDetails(item.id));
    card.querySelector(".more-button").addEventListener("click", () => openEditClass(item));
    list.append(card);
  });
}
function openCreateClass() {
  editingClassId = null;
  $("class-modal-title").textContent = "Créer une classe";
  $("class-save").querySelector("span").textContent = "Créer la classe";
  $("class-name").value = "";
  $("class-description").value = "";
  showClassFormMessage("");
  $("class-modal").hidden = false;
  $("class-name").focus();
}
function openEditClass(item) {
  editingClassId = item.id;
  $("class-modal-title").textContent = "Modifier la classe";
  $("class-save").querySelector("span").textContent = "Enregistrer";
  $("class-name").value = item.name || "";
  $("class-description").value = item.description || "";
  showClassFormMessage("");
  $("class-modal").hidden = false;
}
function closeClassModal() { $("class-modal").hidden = true; }
async function saveClass(event) {
  event.preventDefault();
  const name = $("class-name").value.trim();
  const description = $("class-description").value.trim();
  if (!name) return showClassFormMessage("Veuillez saisir le nom de la classe.", "error");
  const button = $("class-save");
  button.disabled = true;
  button.querySelector("span").textContent = editingClassId ? "Enregistrement…" : "Création…";
  let result;
  if (editingClassId) {
    result = await supabaseClient.from("classes").update({ name, description }).eq("id", editingClassId).select("id").single();
  } else {
    // La création passe exclusivement par la fonction SQL sécurisée.
    result = await supabaseClient.rpc("create_class", { p_name: name, p_description: description });
  }
  button.disabled = false;
  button.querySelector("span").textContent = editingClassId ? "Enregistrer" : "Créer la classe";
  if (result.error) {
    console.error("Enregistrement de la classe :", result.error);
    showClassFormMessage(editingClassId ? "Impossible de modifier la classe." : "Impossible de créer la classe. Vérifiez les paramètres de la fonction create_class.", "error");
    return;
  }
  if (editingClassId) {
    closeClassModal();
    await loadClasses();
    setClassesMessage("La classe a été mise à jour.", "success");
    return;
  }
  const payload = Array.isArray(result.data) ? result.data[0] : result.data;
  newlyCreatedCode = payload?.join_code || payload?.code || "";
  closeClassModal();
  await loadClasses();
  if (newlyCreatedCode) {
    $("join-code-modal").querySelector(".small-label").textContent = "CLASSE CRÉÉE";
    $("join-code-modal").querySelector("h2").textContent = "Votre code d’inscription";
    $("join-code-modal").querySelector("p").textContent = "Communiquez ce code à vos élèves. Il ne sera plus affiché intégralement après fermeture.";
    $("new-join-code").textContent = newlyCreatedCode;
    $("copy-join-code").querySelector("span").textContent = "Copier le code";
    $("join-code-modal").hidden = false;
  } else {
    setClassesMessage("La classe a été créée, mais le code n’a pas été renvoyé par la fonction SQL.", "warning");
  }
}
async function openClassDetails(classId) {
  const item = currentClasses.find(c => c.id === classId);
  if (!item) return;
  $("classes-view").hidden = true;
  $("class-detail-view").hidden = false;
  const content = $("class-detail-content");
  content.innerHTML = `<div class="classes-loading"><div class="loader"></div><span>Chargement de la classe…</span></div>`;
  const { data: enrollments, error } = await supabaseClient.from("enrollments")
    .select("student_id,status,joined_at").eq("class_id", classId).order("joined_at", { ascending: false });
  if (error) {
    content.textContent = "Impossible de charger les élèves de cette classe.";
    console.error(error);
    return;
  }
  const active = (enrollments || []).filter(e => e.status === "active");
  const studentIds = active.map(e => e.student_id);
  let profiles = [];
  if (studentIds.length) {
    const response = await supabaseClient.from("profiles").select("id,full_name").in("id", studentIds);
    if (response.error) console.warn("Lecture des profils élèves :", response.error);
    profiles = response.data || [];
  }
  const byId = Object.fromEntries(profiles.map(p => [p.id, p]));
  content.innerHTML = `
    <div class="detail-hero"><div><div class="small-label">DÉTAILS DE LA CLASSE</div><h2>${escapeHtml(item.name)}</h2><p>${escapeHtml(item.description || "Aucune description renseignée.")}</p></div><span class="class-state ${item.is_active ? "active" : "inactive"}">${item.is_active ? "Active" : "Désactivée"}</span></div>
    <div class="detail-stats"><div><strong>${active.length}</strong><span>Élèves inscrits</span></div><div><strong>${item.is_active ? "Oui" : "Non"}</strong><span>Inscriptions actives</span></div><div><strong>${formatDate(item.created_at)}</strong><span>Date de création</span></div></div>
    <div class="students-panel"><div class="students-heading"><div><h3>Liste des élèves</h3><p>Élèves actuellement inscrits dans cette classe.</p></div><div class="detail-actions"><button id="regenerate-class-code" class="secondary-button" type="button">Régénérer le code</button><button id="toggle-class-active" class="secondary-button" type="button">${item.is_active ? "Désactiver la classe" : "Réactiver la classe"}</button><button id="delete-class" class="danger-button" type="button">Supprimer la classe</button></div></div>
    ${active.length ? `<div class="student-list">${active.map(e => `<div class="student-row"><div class="student-avatar">${escapeHtml((byId[e.student_id]?.full_name || "É").trim().charAt(0).toUpperCase())}</div><div><strong>${escapeHtml(byId[e.student_id]?.full_name || "Élève")}</strong><span>Inscrit(e) le ${formatDate(e.joined_at)}</span></div></div>`).join("")}</div>` : `<div class="empty-students">Aucun élève inscrit pour le moment.</div>`}</div>`;
  $("regenerate-class-code").addEventListener("click", () => regenerateClassCode(item));
  $("toggle-class-active").addEventListener("click", () => toggleClassActive(item));
  $("delete-class").addEventListener("click", () => deleteClass(item));
}
async function regenerateClassCode(item) {
  const confirmed = confirm(`Générer un nouveau code pour « ${item.name} » ?\n\nL'ancien code sera immédiatement invalidé.`);
  if (!confirmed) return;
  const button = $("regenerate-class-code");
  button.disabled = true;
  button.textContent = "Génération…";
  const { data, error } = await supabaseClient.rpc("regenerate_class_join_code", { p_class_id: item.id });
  button.disabled = false;
  button.textContent = "Régénérer le code";
  if (error) {
    console.error("Régénération du code :", error);
    alert("Impossible de régénérer le code. Vérifiez que la fonction SQL regenerate_class_join_code a bien été créée.");
    return;
  }
  newlyCreatedCode = typeof data === "string" ? data : (Array.isArray(data) ? data[0] : data);
  if (!newlyCreatedCode) {
    alert("La fonction n'a pas renvoyé le nouveau code.");
    return;
  }
  $("join-code-modal").querySelector(".small-label").textContent = "NOUVEAU CODE GÉNÉRÉ";
  $("join-code-modal").querySelector("h2").textContent = "Votre nouveau code d’inscription";
  $("join-code-modal").querySelector("p").textContent = "L’ancien code est maintenant invalide. Copiez et communiquez ce nouveau code à vos élèves.";
  $("new-join-code").textContent = newlyCreatedCode;
  $("copy-join-code").querySelector("span").textContent = "Copier le code";
  $("join-code-modal").hidden = false;
}

async function deleteClass(item) {
  const confirmed = confirm(`Supprimer définitivement la classe « ${item.name} » ?\n\nCette action peut entraîner la suppression des données liées à cette classe et ne peut pas être annulée.`);
  if (!confirmed) return;
  const button = $("delete-class");
  button.disabled = true;
  button.textContent = "Suppression…";
  const { error } = await supabaseClient.from("classes").delete().eq("id", item.id).select("id").single();
  if (error) {
    console.error("Suppression de la classe :", error);
    button.disabled = false;
    button.textContent = "Supprimer la classe";
    alert("Impossible de supprimer cette classe. Vérifiez les règles RLS et les contraintes liées aux inscriptions, devoirs et cours.");
    return;
  }
  $("class-detail-view").hidden = true;
  $("classes-view").hidden = false;
  await loadClasses();
  setClassesMessage("La classe a été supprimée.", "success");
}
async function toggleClassActive(item) {
  const next = !item.is_active;
  if (!confirm(next ? "Réactiver cette classe ?" : "Désactiver cette classe ? Les élèves ne pourront plus rejoindre cette classe.")) return;
  const { error } = await supabaseClient.from("classes").update({ is_active: next }).eq("id", item.id);
  if (error) {
    console.error(error);
    setClassesMessage("Impossible de modifier le statut de la classe.", "error");
    return;
  }
  await loadClasses();
  const updated = currentClasses.find(c => c.id === item.id);
  if (updated) await openClassDetails(item.id);
}

function setStudentSpaceMessage(message = "", type = "") {
  const el = $("student-space-message");
  el.textContent = message;
  el.className = `module-message ${type}`.trim();
}
function openStudentSpace() {
  $("module-grid").hidden = true;
  $("classes-view").hidden = true;
  $("class-detail-view").hidden = true;
  $("student-space-view").hidden = false;
  loadStudentClasses();
}
async function loadStudentClasses() {
  $("student-classes-loading").hidden = false;
  $("student-classes-list").replaceChildren();
  $("student-classes-empty").hidden = true;
  const { data: enrollments, error: enrollmentError } = await supabaseClient
    .from("enrollments").select("class_id,status,joined_at")
    .eq("student_id", currentUser.id).eq("status", "active")
    .order("joined_at", { ascending: false });
  $("student-classes-loading").hidden = true;
  if (enrollmentError) {
    console.error("Chargement des inscriptions :", enrollmentError);
    setStudentSpaceMessage("Impossible de charger vos classes. Vérifiez les politiques RLS des inscriptions.", "error");
    return;
  }
  const ids = (enrollments || []).map(row => row.class_id);
  if (!ids.length) {
    $("student-classes-empty").hidden = false;
    return;
  }
  const { data: classes, error } = await supabaseClient
    .from("classes").select("id,name,description,is_active")
    .in("id", ids);
  if (error) {
    console.error("Chargement des classes élève :", error);
    setStudentSpaceMessage("Impossible de charger les informations des classes.", "error");
    return;
  }
  const joinedAt = Object.fromEntries((enrollments || []).map(row => [row.class_id, row.joined_at]));
  (classes || []).forEach(item => {
    const card = document.createElement("article");
    card.className = "class-card";
    card.innerHTML = `<div class="class-card-top"><div class="class-symbol">▦</div><span class="class-state ${item.is_active ? "active" : "inactive"}">${item.is_active ? "Active" : "Désactivée"}</span></div><h3>${escapeHtml(item.name)}</h3><p class="class-description">${escapeHtml(item.description || "Aucune description renseignée.")}</p><div class="class-meta"><span>Inscrit(e) le ${formatDate(joinedAt[item.id])}</span></div>`;
    $("student-classes-list").append(card);
  });
}
async function loadProfile(user) {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, full_name, role, avatar_url")
    .eq("id", user.id)
    .single();

  if (error) {
    console.error("Erreur de lecture du profil :", error);
    throw new Error("Votre session est active, mais votre profil est inaccessible. Vérifiez les politiques RLS de la table profiles.");
  }
  if (!data || !["admin", "teacher", "student"].includes(data.role)) {
    throw new Error("Profil EduClass invalide ou rôle non autorisé.");
  }
  return data;
}

async function enterApp(session) {
  if (!session?.user) {
    showView("auth");
    return;
  }
  showView("loading");
  try {
    const profile = await loadProfile(session.user);
    if (profile.role === "student" && !profile.full_name?.trim()) {
      const metadataName = session.user.user_metadata?.full_name?.trim();
      if (metadataName) {
        const { error: nameError } = await supabaseClient.from("profiles").update({ full_name: metadataName }).eq("id", session.user.id);
        if (!nameError) profile.full_name = metadataName;
        else console.warn("Impossible d’enregistrer le nom de l’élève :", nameError);
      }
    }
    renderDashboard(profile, session.user.email);
    showView("dashboard");
  } catch (error) {
    console.error(error);
    await supabaseClient.auth.signOut();
    showView("auth");
    showMessage(error.message || "Impossible de charger votre profil.", "error");
  }
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = $("email").value.trim();
  const password = $("password").value;
  const button = $("login-button");
  button.disabled = true;
  button.querySelector("span:first-child").textContent = "Connexion…";
  showMessage("");

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  button.disabled = false;
  button.querySelector("span:first-child").textContent = "Se connecter";

  if (error) {
    showMessage("Connexion impossible : vérifiez votre e-mail et votre mot de passe.", "error");
    console.error("Supabase Auth:", error);
    return;
  }
  await enterApp(data.session);
});

$("toggle-password").addEventListener("click", () => {
  const input = $("password");
  const isPassword = input.type === "password";
  input.type = isPassword ? "text" : "password";
  $("toggle-password").textContent = isPassword ? "Masquer" : "Afficher";
});

$("forgot-password").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!email) {
    showMessage("Saisissez d’abord votre adresse e-mail.", "error");
    $("email").focus();
    return;
  }
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}${window.location.pathname}`
  });
  if (error) {
    showMessage("Impossible d’envoyer le lien de réinitialisation. Réessayez.", "error");
    console.error(error);
  } else {
    showMessage("Si cette adresse correspond à un compte, un lien de réinitialisation sera envoyé.", "success");
  }
});

$("logout-button").addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();
  if (error) {
    console.error(error);
    return;
  }
  $("password").value = "";
  showView("auth");
  showMessage("Vous êtes déconnecté.", "success");
});

$("classes-back").addEventListener("click", backToDashboard);
$("student-space-back").addEventListener("click", () => { $("student-space-view").hidden = true; $("module-grid").hidden = false; });
$("class-detail-back").addEventListener("click", () => { $("class-detail-view").hidden = true; $("classes-view").hidden = false; });
$("create-class-open").addEventListener("click", openCreateClass);
$("create-class-empty").addEventListener("click", openCreateClass);
$("class-modal-close").addEventListener("click", closeClassModal);
$("class-cancel").addEventListener("click", closeClassModal);
$("class-form").addEventListener("submit", saveClass);
$("join-code-close").addEventListener("click", () => { $("join-code-modal").hidden = true; newlyCreatedCode = ""; });
$("copy-join-code").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(newlyCreatedCode);
    $("copy-join-code").querySelector("span").textContent = "Code copié ✓";
  } catch (error) {
    console.warn("Copie impossible :", error);
    $("copy-join-code").querySelector("span").textContent = "Sélectionnez le code pour le copier";
  }
});


function setAdminMessage(message = "", type = "") {
  const el = $("admin-students-message"); el.textContent = message; el.className = `module-message ${type}`.trim();
}
async function callAdminFunction(payload) {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) throw new Error("Session expirée. Reconnectez-vous.");
  const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-students`, {
    method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${session.access_token}`, "apikey": SUPABASE_PUBLISHABLE_KEY }, body: JSON.stringify(payload)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "La demande a échoué.");
  return result;
}
async function openAdminStudents() {
  $("module-grid").hidden = true; $("classes-view").hidden = true; $("class-detail-view").hidden = true; $("student-space-view").hidden = true; $("admin-students-view").hidden = false;
  setAdminMessage("");
  const select = $("admin-student-class"); select.innerHTML = '<option value="">Chargement…</option>';
  try {
    const result = await callAdminFunction({ action: "list_classes" });
    select.innerHTML = '<option value="">Choisir une classe</option>' + result.classes.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join("");
    if (!result.classes.length) setAdminMessage("Aucune classe active ou disponible. Créez d’abord les classes.", "warning");
  } catch (error) { select.innerHTML = '<option value="">Classes indisponibles</option>'; setAdminMessage(error.message, "error"); }
}
$("admin-student-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("admin-student-submit"); button.disabled = true; button.querySelector("span").textContent = "Création…"; setAdminMessage("");
  try {
    const result = await callAdminFunction({ action: "create_student", full_name: $("admin-student-name").value.trim(), email: $("admin-student-email").value.trim(), password: $("admin-student-password").value, class_id: $("admin-student-class").value });
    setAdminMessage(`Compte créé pour ${result.student.full_name}. L’élève est affecté à la classe. Transmettez-lui ses identifiants de connexion de manière sécurisée.`, "success");
    $("admin-student-form").reset();
  } catch (error) { setAdminMessage(error.message, "error"); }
  finally { button.disabled = false; button.querySelector("span").textContent = "Créer le compte élève"; }
});
$("admin-back").addEventListener("click", () => { $("admin-students-view").hidden = true; $("module-grid").hidden = false; });

$("year").textContent = new Date().getFullYear();

async function initializeApp() {
  showView("loading");
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) {
    showView("auth");
    showMessage("Impossible de vérifier la session. Rechargez la page.", "error");
    console.error(error);
    return;
  }
  await enterApp(data.session);
}

supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    showView("auth");
  }
});

initializeApp();

if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => {
      console.warn("Service Worker non enregistré :", error);
    });
  });
}
