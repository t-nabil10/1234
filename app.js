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

// Navigation EduClass : hash routing compatible avec GitHub Pages.
// Les URLs restent rechargeables et partageables sans configuration serveur.
let routingReady = false;
let applyingRoute = false;
function navigateTo(route, replace = false) {
  const hash = `#/${String(route || "dashboard").replace(/^\/+|\/+$/g, "")}`;
  if (window.location.hash === hash) {
    applyCurrentRoute();
    return;
  }
  if (replace) history.replaceState(null, "", hash);
  else history.pushState(null, "", hash);
  applyCurrentRoute();
}
function currentRoute() {
  const raw = window.location.hash.replace(/^#\/?/, "");
  return raw ? raw.split("/").map(part => decodeURIComponent(part)) : ["dashboard"];
}
function hideDashboardSections() {
  ["module-grid", "classes-view", "class-detail-view", "student-space-view", "student-teachers-view", "admin-view", "lessons-view"].forEach(id => {
    const el = $(id);
    if (el) el.hidden = true;
  });
}
async function applyCurrentRoute() {
  if (!routingReady || applyingRoute || !currentUser) return;
  applyingRoute = true;
  try {
    const [section, detailId] = currentRoute();
    hideDashboardSections();
    if (section === "classes" && currentUser.role === "teacher") {
      if (detailId) {
        await loadClasses();
        await openClassDetails(detailId);
      } else {
        openClasses();
      }
    } else if (section === "lessons" && (currentUser.role === "teacher" || currentUser.role === "student")) {
      await openLessons();
    } else if (section === "admin" && currentUser.isAdmin) {
      await openAdmin();
    } else if (section === "student" && currentUser.role === "student") {
      openStudentSpace();
    } else if (section === "student-teachers" && currentUser.role === "student") {
      openStudentTeachers();
    } else {
      $("module-grid").hidden = false;
      if (section !== "dashboard") navigateTo("dashboard", true);
    }
  } finally {
    applyingRoute = false;
  }
}

function showMessage(message, type = "") {
  const box = $("auth-message");
  box.textContent = message;
  box.className = `form-message ${type}`.trim();
}

function roleLabel(role, isAdmin = false) {
  if (role === "teacher" && isAdmin) return "Administrateur · Professeur";
  if (role === "teacher") return "Espace professeur";
  if (role === "student") return "Espace élève";
  return "Compte EduClass";
}

function modulesForRole(role, isAdmin = false) {
  const modules = role === "teacher" ? [
    ["▦", "Mes classes", "Consulter les classes qui vous sont attribuées"],
    ["▤", "Cours et leçons", "Publier vos contenus pédagogiques"],
    ["✓", "Devoirs", "Préparer et suivre les devoirs"],
    ["◷", "Présences", "Gérer les absences"],
    ["♧", "Élèves", "Consulter vos élèves"],
    ["♢", "Notifications", "Informer vos classes"]
  ] : [
    ["▦", "Ma classe", "Accéder à votre classe"],
    ["♙", "Mes professeurs", "Voir les professeurs de vos classes"],
    ["▤", "Mes cours", "Consulter les leçons publiées"],
    ["✓", "Mes devoirs", "Suivre les devoirs à réaliser"],
    ["◷", "Ma progression", "Retrouver votre avancement"],
    ["♢", "Notifications", "Consulter les informations"]
  ];
  if (isAdmin) modules.unshift(["⚙", "Administration", "Créer les comptes professeurs et élèves"]);
  return modules;
}

function renderProfileSummary(profile) {
  const panel = $("profile-summary");
  if (!panel) return;
  panel.replaceChildren();
  const title = document.createElement("h2");
  title.className = "profile-summary-title";
  title.textContent = "Mes informations";
  const grid = document.createElement("div");
  grid.className = "profile-summary-grid";
  const addItem = (label, value) => {
    const item = document.createElement("div");
    item.className = "profile-summary-item";
    const caption = document.createElement("span");
    caption.textContent = label;
    const strong = document.createElement("strong");
    strong.textContent = value || "Non renseigné";
    item.append(caption, strong);
    grid.append(item);
  };
  if (profile.username) addItem("Nom d’utilisateur", profile.username);
  if (profile.role === "teacher") {
    const subjects = Array.isArray(profile.subjects) ? profile.subjects.filter(Boolean) : [];
    addItem("Matières enseignées", subjects.length ? subjects.join(" · ") : "Aucune matière renseignée");
  } else if (profile.role === "student") {
    const age = calculateAge(profile.birth_date);
    const birthDate = profile.birth_date
      ? new Date(`${profile.birth_date}T00:00:00`).toLocaleDateString("fr-FR")
      : "Non renseignée";
    addItem("Date de naissance", birthDate);
    addItem("Âge", age === null ? "Non renseigné" : `${age} ans`);
    addItem("Genre", profile.gender === "male" ? "Masculin" : profile.gender === "female" ? "Féminin" : "Non renseigné");
  }
  panel.append(title, grid);
  panel.hidden = false;
}

function renderDashboard(profile, email) {
  const name = profile.full_name?.trim() || email || "Utilisateur";
  const role = profile.role;
  const isAdmin = profile.is_admin === true;
  currentUser = { id: profile.id, role, isAdmin };
  $("user-name").textContent = name;
  $("user-role").textContent = roleLabel(role, isAdmin);
  $("user-avatar").textContent = name.charAt(0).toUpperCase();
  renderProfileSummary(profile);
  $("dashboard-title").textContent = isAdmin ? "Tableau de bord administrateur" : (role === "teacher" ? "Tableau de bord professeur" : "Tableau de bord élève");
  $("dashboard-subtitle").textContent = `Bienvenue ${name}, heureux de vous retrouver.`;
  $("modules-title").textContent = isAdmin ? "Administration et outils pédagogiques" : (role === "teacher" ? "Outils pédagogiques" : "Mon espace d’apprentissage");

  const grid = $("module-grid");
  grid.replaceChildren();
  modulesForRole(role, isAdmin).forEach(([icon, title, description]) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "module-card";
    card.disabled = !((role === "teacher" && (title === "Mes classes" || title === "Cours et leçons")) || (role === "student" && (title === "Ma classe" || title === "Mes professeurs" || title === "Mes cours")) || (isAdmin && title === "Administration"));
    card.setAttribute("aria-label", `${title} — ${description}`);
    const iconEl = document.createElement("div");
    iconEl.className = "module-icon";
    iconEl.textContent = icon;
    const titleEl = document.createElement("strong");
    titleEl.textContent = title;
    const descEl = document.createElement("p");
    descEl.textContent = description;
    card.append(iconEl, titleEl, descEl);
    if (role === "teacher" && title === "Mes classes") card.addEventListener("click", () => navigateTo("classes"));
    if ((role === "teacher" && title === "Cours et leçons") || (role === "student" && title === "Mes cours")) card.addEventListener("click", () => navigateTo("lessons"));
    if (role === "student" && title === "Ma classe") card.addEventListener("click", () => navigateTo("student"));
    if (role === "student" && title === "Mes professeurs") card.addEventListener("click", () => navigateTo("student-teachers"));
    if (isAdmin && title === "Administration") card.addEventListener("click", () => navigateTo("admin"));
    grid.append(card);
  });
}

let currentUser = null;
let suspensionCheckTimer = null;
let suspensionCheckRunning = false;
let currentClasses = [];
let editingClassId = null;


let lessonCache = [];
function setLessonsMessage(message = "", type = "") {
  const el = $("lessons-message"); if (!el) return;
  el.textContent = message; el.className = `module-message ${type}`.trim();
}
async function openLessons() {
  $("module-grid").hidden = true;
  ["classes-view","class-detail-view","student-space-view","student-teachers-view","admin-view"].forEach(id => { if ($(id)) $(id).hidden = true; });
  $("lessons-view").hidden = false;
  const teacher = currentUser.role === "teacher";
  $("lessons-heading").textContent = teacher ? "Cours et leçons" : "Mes cours";
  $("lessons-intro").textContent = teacher ? "Créez, organisez et publiez vos leçons pour les classes auxquelles vous avez accès." : "Retrouvez les leçons publiées pour vos classes.";
  $("lesson-create-panel").hidden = !teacher;
  $("lesson-list-title").textContent = teacher ? "Leçons de mes classes" : "Leçons publiées";
  $("lesson-reader").hidden = true;
  setLessonsMessage("");
  if (teacher) await loadLessonClassOptions();
  await loadLessons();
}
async function loadLessonClassOptions() {
  const select = $("lesson-class"); select.innerHTML = '<option value="">Chargement…</option>';
  const { data, error } = await supabaseClient.from("classes").select("id,name,is_active").eq("is_active", true).order("name");
  if (error) { select.innerHTML = '<option value="">Impossible de charger les classes</option>'; setLessonsMessage("Chargement des classes impossible. Vérifiez l’accès aux classes.", "error"); return; }
  select.innerHTML = '<option value="">Choisir une classe</option>';
  (data || []).forEach(c => { const o = document.createElement("option"); o.value = c.id; o.textContent = c.name; select.append(o); });
}
async function loadLessons() {
  $("lessons-loading").hidden = false; $("lessons-list").replaceChildren(); $("lesson-reader").hidden = true;
  const teacher = currentUser.role === "teacher";
  let query = supabaseClient.from("lessons").select("id,class_id,teacher_id,title,description,subject,status,created_at").order("created_at", {ascending:false});
  if (!teacher) query = query.eq("status", "published");
  const { data, error } = await query;
  $("lessons-loading").hidden = true;
  if (error) { console.error("Chargement des leçons", error); setLessonsMessage("Impossible de charger les leçons. Vérifiez les politiques RLS de la table lessons.", "error"); return; }
  lessonCache = data || [];
  const classIds = [...new Set(lessonCache.map(x => x.class_id).filter(Boolean))];
  let classNames = {};
  if (classIds.length) {
    const { data: cs } = await supabaseClient.from("classes").select("id,name").in("id", classIds);
    (cs || []).forEach(c => classNames[c.id] = c.name);
  }
  if (!teacher) {
    const { data: enr, error: enrErr } = await supabaseClient.from("enrollments").select("class_id").eq("student_id", currentUser.id).eq("status", "active");
    if (enrErr) { setLessonsMessage("Impossible de vérifier vos inscriptions.", "error"); return; }
    const allowed = new Set((enr || []).map(x => x.class_id));
    lessonCache = lessonCache.filter(l => allowed.has(l.class_id));
  }
  if (!lessonCache.length) { setLessonsMessage(teacher ? "Aucune leçon pour le moment. Utilisez le formulaire pour créer votre premier cours." : "Aucune leçon publiée pour vos classes."); return; }
  lessonCache.forEach(lesson => {
    const card = document.createElement("article"); card.className = "class-card";
    const published = lesson.status === "published";
    card.innerHTML = `<div class="class-card-top"><div class="class-symbol">▤</div><span class="class-state ${published ? "active" : "inactive"}">${published ? "Publié" : "Brouillon"}</span></div><h3>${escapeHtml(lesson.title || "Leçon sans titre")}</h3><p class="class-description">${escapeHtml(lesson.description || "Aucune description.")}</p><div class="class-meta"><span>${escapeHtml(classNames[lesson.class_id] || "Classe")}</span><span>${escapeHtml(lesson.subject || "Matière non précisée")}</span></div><div class="class-card-actions"><button type="button" class="secondary-button open-lesson">${teacher ? "Gérer la leçon" : "Consulter"}</button></div>`;
    card.querySelector(".open-lesson").addEventListener("click", () => openLessonReader(lesson)); $("lessons-list").append(card);
  });
}
async function openLessonReader(lesson) {
  const panel = $("lesson-reader"); panel.hidden = false; panel.innerHTML = '<p>Chargement du contenu…</p>';
  const { data: pages, error } = await supabaseClient.from("lesson_pages").select("id,title,position,content_type,content_html,is_published,file_path").eq("lesson_id", lesson.id).order("position", {ascending:true});
  if (error) { panel.innerHTML = '<p class="form-message error">Impossible de charger les pages de cette leçon. Vérifiez les droits RLS sur lesson_pages.</p>'; return; }
  const visiblePages = currentUser.role === "teacher" ? (pages || []) : (pages || []).filter(p => p.is_published === true);
  panel.innerHTML = `<div class="admin-users-heading"><div><div class="small-label">${escapeHtml(lesson.subject || "COURS")}</div><h2>${escapeHtml(lesson.title)}</h2><p>${escapeHtml(lesson.description || "")}</p></div><button id="lesson-reader-close" class="secondary-button" type="button">Fermer</button></div>`;
  panel.querySelector("#lesson-reader-close").addEventListener("click", () => { panel.hidden = true; });
  if (!visiblePages.length) { const p = document.createElement("p"); p.textContent = "Aucune page publiée pour le moment."; panel.append(p); }
  visiblePages.forEach((page, i) => { const article = document.createElement("article"); article.className = "lesson-page-card"; const h = document.createElement("h3"); h.textContent = page.title || `Page ${i+1}`; const body = document.createElement("div"); body.className = "lesson-page-content"; body.textContent = page.content_html || ""; article.append(h, body); panel.append(article); });
}
async function createLesson(event) {
  event.preventDefault(); if (currentUser?.role !== "teacher") return;
  const class_id = $("lesson-class").value, title = $("lesson-title").value.trim(), content = $("lesson-content").value.trim();
  if (!class_id || !title || !content) { setLessonsMessage("Choisissez une classe et renseignez le titre et le contenu.", "error"); return; }
  const publish = $("lesson-publish").checked;
  setLessonsMessage("Enregistrement de la leçon…");
  const { data: lesson, error } = await supabaseClient.from("lessons").insert({class_id, teacher_id:currentUser.id, title, description:$("lesson-description").value.trim(), subject:$("lesson-subject").value.trim() || null, status:publish ? "published" : "draft"}).select("id").single();
  if (error) { console.error(error); setLessonsMessage(`Création impossible : ${error.message}`, "error"); return; }
  const { error: pageError } = await supabaseClient.from("lesson_pages").insert({lesson_id:lesson.id, title:"Page 1", position:1, content_type:"editor", content_html:content, file_path:null, is_published:publish});
  if (pageError) { console.error(pageError); setLessonsMessage(`La leçon a été créée, mais sa première page n’a pas pu être enregistrée : ${pageError.message}`, "error"); return; }
  $("lesson-create-form").reset(); setLessonsMessage(publish ? "Leçon créée et publiée avec succès." : "Leçon enregistrée comme brouillon.", "success"); await loadLessons();
}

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
  if (!currentUser || currentUser.role !== "teacher") return;
  $("admin-view").hidden = true;
  $("module-grid").hidden = true;
  $("classes-view").hidden = false;
  $("class-detail-view").hidden = true;
  const canManageClasses = currentUser?.isAdmin === true;
  $("create-class-open").hidden = !canManageClasses;
  $("create-class-empty").hidden = !canManageClasses;
  $("classes-view").querySelector(".classes-heading p").textContent = canManageClasses
    ? "Créez les classes et suivez les inscriptions de vos élèves."
    : "Consultez les classes auxquelles l’administrateur vous a donné accès.";
  loadClasses();
}
function backToDashboard() {
  navigateTo("dashboard");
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
      <div class="class-card-actions"><button type="button" class="secondary-button detail-class">Voir la classe</button>${currentUser?.isAdmin ? '<button type="button" class="more-button" aria-label="Modifier la classe">✎</button>' : ''}</div>`;
    card.querySelector(".detail-class").addEventListener("click", () => navigateTo(`classes/${item.id}`));
    const editButton = card.querySelector(".more-button");
    if (editButton && currentUser?.isAdmin) editButton.addEventListener("click", () => openEditClass(item));
    list.append(card);
  });
}
function openCreateClass() {
  if (currentUser?.isAdmin !== true) return;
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
  if (currentUser?.isAdmin !== true) return;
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
  if (currentUser?.isAdmin !== true) {
    closeClassModal();
    return;
  }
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
  closeClassModal();
  await loadClasses();
  setClassesMessage("La classe a été créée. Vous pouvez maintenant affecter les élèves depuis Administration.", "success");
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
    <div class="students-panel"><div class="students-heading"><div><h3>Liste des élèves</h3><p>Élèves actuellement inscrits dans cette classe.</p></div>${currentUser?.isAdmin === true ? `<div class="detail-actions"><button id="toggle-class-active" class="secondary-button" type="button">${item.is_active ? "Désactiver la classe" : "Réactiver la classe"}</button><button id="delete-class" class="danger-button" type="button">Supprimer la classe</button></div>` : ""}</div>
    ${active.length ? `<div class="student-list">${active.map(e => `<div class="student-row"><div class="student-avatar">${escapeHtml((byId[e.student_id]?.full_name || "É").trim().charAt(0).toUpperCase())}</div><div><strong>${escapeHtml(byId[e.student_id]?.full_name || "Élève")}</strong><span>Inscrit(e) le ${formatDate(e.joined_at)}</span></div></div>`).join("")}</div>` : `<div class="empty-students">Aucun élève inscrit pour le moment.</div>`}</div>`;
  if (currentUser?.isAdmin === true) {
    $("toggle-class-active")?.addEventListener("click", () => toggleClassActive(item));
    $("delete-class")?.addEventListener("click", () => deleteClass(item));
  }
}

async function deleteClass(item) {
  if (currentUser?.isAdmin !== true) {
    alert("Action réservée à l’administrateur.");
    return;
  }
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
  navigateTo("classes");
  await loadClasses();
  setClassesMessage("La classe a été supprimée.", "success");
}
async function toggleClassActive(item) {
  if (currentUser?.isAdmin !== true) {
    setClassesMessage("Action réservée à l’administrateur.", "error");
    return;
  }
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
  if (currentUser?.role !== "student") return;
  $("student-teachers-view").hidden = true;
  $("admin-view").hidden = true;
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


function openStudentTeachers() {
  if (currentUser?.role !== "student") return;
  $("module-grid").hidden = true;
  $("classes-view").hidden = true;
  $("class-detail-view").hidden = true;
  $("student-space-view").hidden = true;
  $("admin-view").hidden = true;
  $("student-teachers-view").hidden = false;
  loadStudentTeachers();
}
async function loadStudentTeachers() {
  const list = $("student-teachers-list");
  const status = $("student-teachers-message");
  list.replaceChildren(); status.textContent = "Chargement des professeurs…";
  const { data: teachers, error } = await supabaseClient.rpc("get_my_class_teachers");
  if (error) {
    console.error("Mes professeurs :", error);
    status.textContent = "Impossible de charger la liste. Vérifiez la fonction SQL V3.2.";
    return;
  }
  if (!teachers?.length) { status.textContent = "Aucun professeur n’est encore affecté à vos classes."; return; }
  teachers.forEach(teacher => {
    const card = document.createElement("article"); card.className = "student-teacher-card";
    const avatar = document.createElement("div"); avatar.className = "student-teacher-avatar"; avatar.textContent = (teacher.full_name || "P").trim().charAt(0).toUpperCase();
    const info = document.createElement("div");
    const name = document.createElement("strong"); name.textContent = teacher.full_name || "Professeur";
    const subjects = document.createElement("p"); subjects.textContent = (teacher.subjects || []).join(" · ") || "Matières non renseignées";
    const classLine = document.createElement("span"); classLine.textContent = `Classe(s) : ${(teacher.class_names || []).join(", ") || "—"}`;
    info.append(name, subjects, classLine); card.append(avatar, info); list.append(card);
  });
  status.textContent = `${teachers.length} professeur(s) trouvé(s) dans vos classes.`;
}

function setAdminMessage(message = "", type = "") {
  const el = $("admin-create-message");
  el.textContent = message;
  el.className = `form-message ${type}`.trim();
}

async function openAdmin() {
  if (currentUser?.isAdmin !== true) return;
  $("module-grid").hidden = true;
  $("classes-view").hidden = true;
  $("class-detail-view").hidden = true;
  $("student-space-view").hidden = true;
  $("admin-view").hidden = false;
  setAdminMessage();
  await Promise.all([loadAdminClasses(), loadAdminUsers(), loadSubjectCatalog()]);
  await loadTeacherAssignments();
}

let adminClassesCache = [];
async function loadAdminClasses() {
  const select = $("new-user-class");
  select.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choisir une classe";
  select.append(placeholder);
  const { data, error } = await supabaseClient.from("classes").select("id,name").eq("is_active", true).order("name");
  if (error) {
    console.error("Chargement des classes pour l’administration :", error);
    placeholder.textContent = "Impossible de charger les classes";
    setAdminMessage("Impossible de charger les classes. Vérifiez la migration SQL admin.", "error");
    return;
  }
  adminClassesCache = data || [];
  (data || []).forEach(item => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.name;
    select.append(option);
  });
  populateTeacherAssignmentSelects();
}

function populateTeacherAssignmentSelects() {
  const teacherSelect = $("assignment-teacher");
  const classSelect = $("assignment-class");
  if (!teacherSelect || !classSelect) return;
  const oldTeacher = teacherSelect.value, oldClass = classSelect.value;
  teacherSelect.replaceChildren(new Option("Choisir un professeur", ""));
  adminUsersCache.filter(u => u.role === "teacher" && !u.is_admin).forEach(user => teacherSelect.add(new Option(`${user.full_name || user.username} (@${user.username || ""})`, user.id)));
  classSelect.replaceChildren(new Option("Choisir une classe", ""));
  adminClassesCache.forEach(item => classSelect.add(new Option(item.name, item.id)));
  if ([...teacherSelect.options].some(o => o.value === oldTeacher)) teacherSelect.value = oldTeacher;
  if ([...classSelect.options].some(o => o.value === oldClass)) classSelect.value = oldClass;
}

function setTeacherAssignmentMessage(message="", type="") {
  const el = $("teacher-assignment-message"); if (!el) return;
  el.textContent = message; el.className = `form-message ${type}`.trim();
}

async function loadTeacherAssignments() {
  if (currentUser?.isAdmin !== true) return;
  populateTeacherAssignmentSelects();
  const list = $("teacher-assignment-list");
  list.textContent = "Chargement des affectations…";
  const { data, error } = await supabaseClient.from("teacher_class_access").select("teacher_id,class_id");
  if (error) {
    console.error("Affectations professeurs :", error);
    list.textContent = "Impossible de charger les affectations. Vérifiez SQL_V30_TEACHER_ASSIGNMENTS.sql.";
    setTeacherAssignmentMessage("Lecture refusée par Supabase (RLS).", "error");
    return;
  }
  list.replaceChildren();
  const rows = data || [];
  if (!rows.length) { list.textContent = "Aucun professeur n’est encore affecté à une classe."; return; }
  rows.forEach(row => {
    const teacher = adminUsersCache.find(u => u.id === row.teacher_id);
    const cls = adminClassesCache.find(c => c.id === row.class_id);
    const line = document.createElement("div"); line.className = "subject-chip";
    const label = document.createElement("span"); label.textContent = `${teacher?.full_name || "Professeur inconnu"} — ${cls?.name || "Classe inconnue"}`;
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "danger-button"; remove.textContent = "Retirer";
    remove.addEventListener("click", async () => {
      if (!confirm(`Retirer ${teacher?.full_name || "ce professeur"} de ${cls?.name || "cette classe"} ?`)) return;
      remove.disabled = true;
      const { error: deleteError } = await supabaseClient.from("teacher_class_access").delete().eq("teacher_id", row.teacher_id).eq("class_id", row.class_id);
      if (deleteError) { remove.disabled = false; setTeacherAssignmentMessage("Impossible de retirer cette affectation. Vérifiez les droits SQL.", "error"); console.error(deleteError); return; }
      setTeacherAssignmentMessage("Affectation retirée.", "success"); await loadTeacherAssignments();
    });
    line.append(label, remove); list.append(line);
  });
}

$("teacher-assignment-form")?.addEventListener("submit", async event => {
  event.preventDefault();
  if (currentUser?.isAdmin !== true) return;
  const teacher_id = $("assignment-teacher").value;
  const class_id = $("assignment-class").value;
  if (!teacher_id || !class_id) return;
  const button = event.currentTarget.querySelector("button[type=submit]");
  button.disabled = true; setTeacherAssignmentMessage();
  const { data: existing, error: checkError } = await supabaseClient.from("teacher_class_access").select("teacher_id").eq("teacher_id", teacher_id).eq("class_id", class_id).limit(1);
  if (checkError) { button.disabled = false; setTeacherAssignmentMessage("Impossible de vérifier cette affectation. Vérifiez les droits SQL.", "error"); return; }
  if (existing?.length) { button.disabled = false; setTeacherAssignmentMessage("Ce professeur est déjà affecté à cette classe.", "error"); return; }
  const { error } = await supabaseClient.from("teacher_class_access").insert({ teacher_id, class_id });
  button.disabled = false;
  if (error) { console.error("Affectation professeur :", error); setTeacherAssignmentMessage("Affectation refusée. Vérifiez SQL_V30_TEACHER_ASSIGNMENTS.sql.", "error"); return; }
  setTeacherAssignmentMessage("Professeur affecté à la classe avec succès.", "success");
  await loadTeacherAssignments();
});


function calculateAge(dateValue) {
  if (!dateValue) return null;
  const birth = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(birth.getTime()) || birth > new Date()) return null;
  const today = new Date(); let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
  return age;
}
let adminUsersCache = [];
function setAdminUsersMessage(message = "", type = "") {
  const el = $("admin-users-message");
  if (!el) return;
  el.textContent = message;
  el.className = `form-message ${type}`.trim();
}
function renderAdminUsers() {
  const list = $("admin-users-list");
  if (!list) return;
  const query = ($("admin-user-search")?.value || "").trim().toLocaleLowerCase("fr");
  const role = $("admin-user-role-filter")?.value || "all";
  const heading = $("admin-list-current-title"); if (heading) heading.textContent = role === "teacher" ? "Liste des professeurs" : role === "student" ? "Liste des élèves" : "Liste de tous les utilisateurs";
  const filtered = adminUsersCache.filter(user => {
    const matchesRole = role === "all" || user.role === role;
    const haystack = `${user.full_name || ""} ${user.username || ""}`.toLocaleLowerCase("fr");
    return matchesRole && haystack.includes(query);
  });
  list.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = "<h3>Aucun compte trouvé</h3><p>Modifiez votre recherche ou créez un nouveau compte.</p>";
    list.append(empty);
    return;
  }
  filtered.forEach(user => {
    const card = document.createElement("article");
    card.className = "admin-user-card";
    const top = document.createElement("div"); top.className = "admin-user-top";
    const identity = document.createElement("div");
    const name = document.createElement("strong"); name.className = "admin-user-name"; name.textContent = user.full_name || "Nom non renseigné";
    const username = document.createElement("span"); username.className = "admin-user-username"; username.textContent = user.username ? `@${user.username}` : "Identifiant non renseigné";
    identity.append(name, username);
    const roleBadge = document.createElement("span"); roleBadge.className = `admin-role-badge ${user.role}`; roleBadge.textContent = user.role === "teacher" ? (user.is_admin ? "Administrateur" : "Professeur") : "Élève";
    top.append(identity, roleBadge); card.append(top);
    if (user.is_suspended) {
      const suspended = document.createElement("div"); suspended.className = "admin-suspended-label"; suspended.textContent = "Compte suspendu"; card.append(suspended);
    }
    const edit = document.createElement("form"); edit.className = "admin-user-edit";
    const label = document.createElement("label"); label.textContent = "Nom complet";
    const input = document.createElement("input"); input.type = "text"; input.maxLength = 100; input.required = true; input.value = user.full_name || ""; input.setAttribute("aria-label", `Nom complet de ${user.username || user.id}`);
    label.append(input); edit.append(label);
    const usernameLabel = document.createElement("label"); usernameLabel.textContent = "Nom d’utilisateur";
    const usernameInput = document.createElement("input"); usernameInput.type = "text"; usernameInput.minLength = 3; usernameInput.maxLength = 30; usernameInput.pattern = "[A-Za-z0-9._-]+"; usernameInput.required = true; usernameInput.value = user.username || ""; usernameLabel.append(usernameInput); edit.append(usernameLabel);
    const extra = document.createElement("div"); extra.className = "admin-user-extra";
    let subjectsInput = null, birthInput = null, genderInput = null;
    if (user.role === "teacher") {
      const l = document.createElement("label"); l.textContent = "Matières enseignées (séparées par des virgules)";
      subjectsInput = document.createElement("select"); subjectsInput.multiple = true; subjectsInput.size = 4; subjectsInput.className = "subject-multi-select";
      (subjectCatalog || []).forEach(subject => { const option = document.createElement("option"); option.value = subject.name; option.textContent = subject.name; option.selected = (user.subjects || []).includes(subject.name); subjectsInput.append(option); });
      l.textContent = "Matières enseignées"; l.append(subjectsInput); extra.append(l);
    } else {
      const lb = document.createElement("label"); lb.textContent = "Date de naissance";
      birthInput = document.createElement("input"); birthInput.type = "date"; birthInput.value = user.birth_date || ""; lb.append(birthInput);
      const lg = document.createElement("label"); lg.textContent = "Genre";
      genderInput = document.createElement("select"); genderInput.innerHTML = '<option value="">Non renseigné</option><option value="male">Masculin</option><option value="female">Féminin</option>'; genderInput.value = user.gender || ""; lg.append(genderInput);
      const age = document.createElement("p"); age.className = "admin-field-hint"; age.textContent = `Âge : ${calculateAge(user.birth_date) ?? "Non renseigné"}`;
      birthInput.addEventListener("change", () => age.textContent = `Âge : ${calculateAge(birthInput.value) ?? "Non renseigné"}`);
      extra.append(lb, lg, age);
    }
    const save = document.createElement("button"); save.type = "submit"; save.className = "secondary-button"; save.textContent = "Enregistrer";
    edit.append(extra, save);
    edit.addEventListener("submit", async event => {
      event.preventDefault();
      if (currentUser?.isAdmin !== true) return;
      const full_name = input.value.trim();
      const username = usernameInput.value.trim().toLowerCase();
      if (!full_name) { setAdminUsersMessage("Le nom complet est obligatoire.", "error"); return; }
      if (!/^[a-z0-9._-]{3,30}$/.test(username)) { setAdminUsersMessage("Nom d’utilisateur invalide (3 à 30 caractères).", "error"); return; }
      save.disabled = true; save.textContent = "Enregistrement…";
      if (username !== (user.username || "").toLowerCase()) {
        const usernameResult = await invokeManageUser({ action: "update_username", user_id: user.id, username });
        if (usernameResult.error) { save.disabled = false; save.textContent = "Enregistrer"; setAdminUsersMessage(usernameResult.error, "error"); return; }
      }
      const changes = { full_name, username };
      if (user.role === "teacher") changes.subjects = Array.from(subjectsInput.selectedOptions).map(option => option.value);
      else { changes.birth_date = birthInput.value || null; changes.gender = genderInput.value || null; }
      const result = await invokeManageUser({ action: "update_profile", user_id: user.id, full_name, subjects: changes.subjects, birth_date: changes.birth_date, gender: changes.gender });
      save.disabled = false; save.textContent = "Enregistrer";
      if (result.error) {
        console.error("Modification du profil :", result.error);
        setAdminUsersMessage(`Modification impossible : ${result.error}`, "error");
        return;
      }
      Object.assign(user, changes); name.textContent = full_name;
      setAdminUsersMessage("Informations du compte mises à jour et enregistrées.", "success");
      renderAdminUsers();
    });
    card.append(edit);

    const actions = document.createElement("div"); actions.className = "admin-user-actions";
    if (!user.is_admin && user.id !== currentUser?.id) {
      const passwordWrap = document.createElement("div"); passwordWrap.className = "admin-password-reset";
      const passwordInput = document.createElement("input"); passwordInput.type = "password"; passwordInput.minLength = 8; passwordInput.maxLength = 72; passwordInput.placeholder = "Nouveau mot de passe"; passwordInput.autocomplete = "new-password";
      const passwordButton = document.createElement("button"); passwordButton.type = "button"; passwordButton.className = "secondary-button"; passwordButton.textContent = "Changer le mot de passe";
      passwordButton.addEventListener("click", async () => {
        const value = passwordInput.value;
        if (value.length < 8 || value.length > 72) { setAdminUsersMessage("Le mot de passe doit contenir entre 8 et 72 caractères.", "error"); return; }
        if (!window.confirm(`Changer le mot de passe de ${user.full_name || user.username} ?`)) return;
        passwordButton.disabled = true;
        const result = await invokeManageUser({ action: "password", user_id: user.id, password: value });
        passwordButton.disabled = false;
        if (result.error) setAdminUsersMessage(result.error, "error");
        else { passwordInput.value = ""; setAdminUsersMessage("Mot de passe modifié avec succès.", "success"); }
      });
      passwordWrap.append(passwordInput, passwordButton); actions.append(passwordWrap);
    }
    if (user.role === "student") {
      const suspend = document.createElement("button");
      suspend.type = "button"; suspend.className = "secondary-button";
      suspend.textContent = user.is_suspended ? "Réactiver" : "Suspendre";
      suspend.addEventListener("click", () => manageAdminUser(user, user.is_suspended ? "restore" : "suspend"));
      actions.append(suspend);
    }
    if (!user.is_admin && user.id !== currentUser?.id) {
      const remove = document.createElement("button");
      remove.type = "button"; remove.className = "danger-button"; remove.textContent = "Supprimer";
      remove.addEventListener("click", () => manageAdminUser(user, "delete"));
      actions.append(remove);
    }
    if (actions.childElementCount) card.append(actions);
    list.append(card);
  });
}
async function manageAdminUser(user, action) {
  if (currentUser?.isAdmin !== true) return;
  const label = user.full_name || user.username || "ce compte";
  const prompt = action === "delete"
    ? `Supprimer définitivement le compte ${label} ? Cette opération est irréversible.`
    : action === "suspend"
      ? `Suspendre le compte élève ${label} ? Il ne pourra plus se connecter.`
      : `Réactiver le compte élève ${label} ? Il pourra de nouveau se connecter.`;
  if (!window.confirm(prompt)) return;
  setAdminUsersMessage(action === "delete" ? "Suppression en cours…" : "Mise à jour du compte…");
  const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
  const accessToken = sessionData?.session?.access_token;
  if (sessionError || !accessToken) {
    setAdminUsersMessage("Session expirée. Reconnectez-vous.", "error"); return;
  }
  const { data, error } = await supabaseClient.functions.invoke("manage-user", {
    body: { action, user_id: user.id },
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (error || data?.error) {
    console.error("Gestion du compte :", error || data?.error);
    setAdminUsersMessage(data?.error || error?.message || "Opération impossible.", "error"); return;
  }
  setAdminUsersMessage(action === "delete" ? "Compte supprimé." : action === "suspend" ? "Compte élève suspendu." : "Compte élève réactivé.", "success");
  await loadAdminUsers();
}
async function invokeManageUser(body) {
  const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
  const accessToken = sessionData?.session?.access_token;
  if (sessionError || !accessToken) return { error: "Session expirée. Reconnectez-vous." };
  const { data, error } = await supabaseClient.functions.invoke("manage-user", {
    body, headers: { Authorization: `Bearer ${accessToken}` }
  });
  return { data, error: data?.error || error?.message || null };
}

let subjectCatalog = [];
async function loadSubjectCatalog() {
  const { data, error } = await supabaseClient.from("subject_catalog").select("id,name").order("name");
  if (error) { console.error("Matières:", error); setSubjectMessage("Impossible de charger les matières. Vérifiez SQL_V29_ADMIN_TOOLS.sql.", "error"); return; }
  subjectCatalog = data || [];
  const select = $("new-teacher-subjects");
  if (select) {
    const selected = Array.from(select.selectedOptions).map(o => o.value);
    select.replaceChildren();
    subjectCatalog.forEach(subject => { const option = document.createElement("option"); option.value = subject.name; option.textContent = subject.name; option.selected = selected.includes(subject.name); select.append(option); });
  }
  renderSubjectCatalog();
  if (adminUsersCache.length) renderAdminUsers();
}
function setSubjectMessage(message="", type="") { const el=$("subject-message"); if(el){el.textContent=message;el.className=`form-message ${type}`.trim();} }
function renderSubjectCatalog() {
  const list=$("subject-list"); if(!list)return; list.replaceChildren();
  if(!subjectCatalog.length){list.textContent="Aucune matière enregistrée.";return;}
  subjectCatalog.forEach(subject=>{
    const row=document.createElement("div");row.className="subject-chip";
    const label=document.createElement("span");label.textContent=subject.name;
    const del=document.createElement("button");del.type="button";del.className="danger-button";del.textContent="Supprimer";
    del.addEventListener("click",async()=>{
      if(!confirm(`Supprimer la matière « ${subject.name} » du catalogue ? Les profils déjà enregistrés ne seront pas modifiés.`))return;
      const {error}=await supabaseClient.from("subject_catalog").delete().eq("id",subject.id);
      if(error){setSubjectMessage("Suppression impossible. Vérifiez les droits Admin.","error");return;}
      setSubjectMessage("Matière supprimée.","success");await loadSubjectCatalog();
    });row.append(label,del);list.append(row);
  });
}
$("subject-form")?.addEventListener("submit",async event=>{
  event.preventDefault();if(!currentUser?.isAdmin)return;
  const name=$("subject-new-name").value.trim();if(!name)return;
  const {error}=await supabaseClient.from("subject_catalog").insert({name});
  if(error){setSubjectMessage(/duplicate|unique/i.test(error.message)?"Cette matière existe déjà.":"Ajout impossible. Vérifiez les droits Admin.","error");return;}
  $("subject-new-name").value="";setSubjectMessage("Matière ajoutée.","success");await loadSubjectCatalog();
});

function downloadImportTemplate(role) {
  if (!window.XLSX) { bulkMessage("Le module Excel n’a pas pu être chargé.", "error"); return; }
  const isTeacher = role === "teacher";
  const headers = isTeacher
    ? ["full_name", "username", "password", "role", "subjects"]
    : ["full_name", "username", "password", "role", "birth_date", "gender", "class_name"];
  const example = isTeacher
    ? ["", "", "", "teacher", ""]
    : ["", "", "", "student", "", "", ""];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, example]);
  ws["!cols"] = headers.map(h => ({ wch: Math.max(16, h.length + 4) }));
  XLSX.utils.book_append_sheet(wb, ws, isTeacher ? "Professeurs" : "Eleves");
  const guide = XLSX.utils.aoa_to_sheet([
    ["Consignes d’importation EduClass"],
    ["Remplissez les cellules vides sous les titres. Gardez exactement les noms des colonnes."],
    ["Le mot de passe doit contenir au moins 8 caractères."],
    ...(isTeacher ? [["subjects : matières déjà présentes dans le catalogue, séparées par | ou ;"], ["role doit rester teacher."]] : [["birth_date : format AAAA-MM-JJ."], ["gender : male ou female."], ["class_name : nom exact d’une classe active."], ["role doit rester student."]]),
    ["username doit être unique (3 à 30 caractères : lettres, chiffres, point, tiret ou underscore)."]
  ]);
  guide["!cols"] = [{ wch: 105 }]; XLSX.utils.book_append_sheet(wb, guide, "Consignes");
  XLSX.writeFile(wb, isTeacher ? "Modele_Import_Professeurs_EduClass.xlsx" : "Modele_Import_Eleves_EduClass.xlsx");
}
$("download-teacher-template")?.addEventListener("click", () => downloadImportTemplate("teacher"));
$("download-student-template")?.addEventListener("click", () => downloadImportTemplate("student"));

let bulkRows = [];
function bulkMessage(message="",type=""){const el=$("bulk-import-message");if(el){el.textContent=message;el.className=`form-message ${type}`.trim();}}
$("bulk-preview-button")?.addEventListener("click",async()=>{
  const file=$("bulk-excel-file").files?.[0];if(!file){bulkMessage("Choisissez un fichier Excel ou CSV.","error");return;}
  if(!window.XLSX){bulkMessage("Le module Excel n’a pas pu être chargé. Actualisez la page.","error");return;}
  try{
    const buffer=await file.arrayBuffer();const workbook=XLSX.read(buffer,{type:"array",cellDates:false});
    const sheet=workbook.Sheets[workbook.SheetNames[0]];const rows=XLSX.utils.sheet_to_json(sheet,{defval:"",raw:false});
    const seen=new Set();bulkRows=rows.map((r,index)=>{
      const role=String(r.role||"").trim().toLowerCase();const username=String(r.username||"").trim().toLowerCase();
      let issue="";
      if(!["teacher","student"].includes(role))issue="role doit être teacher ou student";
      else if(!String(r.full_name||"").trim())issue="full_name obligatoire";
      else if(!/^[a-z0-9._-]{3,30}$/.test(username))issue="username invalide";
      else if(String(r.password||"").length<8)issue="password : 8 caractères minimum";
      else if(seen.has(username)||adminUsersCache.some(u=>(u.username||"").toLowerCase()===username))issue="username déjà utilisé / doublon";
      else if(role==="student"&&(!r.class_name||!r.birth_date||!(["male","female"].includes(String(r.gender||"").toLowerCase()))))issue="élève : class_name, birth_date et gender obligatoires";
      else if(role==="teacher"&&!String(r.subjects||"").trim())issue="professeur : subjects obligatoire";
      if(username)seen.add(username);
      return {...r,_role:role,_username:username,_issue:issue,_line:index+2};
    });
    const preview=$("bulk-import-preview");preview.replaceChildren();
    const summary=document.createElement("p");const valid=bulkRows.filter(r=>!r._issue).length;summary.textContent=`${bulkRows.length} ligne(s) analysée(s) · ${valid} valide(s) · ${bulkRows.length-valid} erreur(s)`;preview.append(summary);
    const table=document.createElement("div");table.className="bulk-preview-list";
    bulkRows.slice(0,100).forEach(r=>{const line=document.createElement("div");line.className=r._issue?"bulk-row-error":"bulk-row-valid";line.textContent=`Ligne ${r._line} · ${r.full_name||"Sans nom"} · ${r.username||"sans identifiant"} — ${r._issue||"Prêt"}`;table.append(line);});preview.append(table);
    $("bulk-import-button").hidden=valid===0;bulkMessage("Analyse terminée. Seules les lignes valides seront créées.","success");
  }catch(error){console.error(error);bulkMessage("Fichier illisible. Vérifiez la première feuille et les noms des colonnes.","error");}
});
$("bulk-import-button")?.addEventListener("click",async()=>{
  if(!currentUser?.isAdmin)return;
  const valid=bulkRows.filter(r=>!r._issue);if(!valid.length)return;
  const {data:sessionData}=await supabaseClient.auth.getSession();const token=sessionData?.session?.access_token;
  if(!token){bulkMessage("Session expirée. Reconnectez-vous.","error");return;}
  const button=$("bulk-import-button");button.disabled=true;let success=0;const errors=[];
  for(const row of valid){
    let class_id=null;
    if(row._role==="student"){
      const {data:classRows,error:classErr}=await supabaseClient.from("classes").select("id,name").eq("name",String(row.class_name).trim()).eq("is_active",true).limit(2);
      if(classErr||!classRows||classRows.length!==1){errors.push(`Ligne ${row._line}: classe introuvable ou nom non unique.`);continue;}
      class_id=classRows[0].id;
    }
    const subjects=row._role==="teacher"?String(row.subjects||"").split(/[|;,]/).map(x=>x.trim()).filter(Boolean):[];
    if(row._role==="teacher"&&subjects.some(x=>!subjectCatalog.some(s=>s.name.toLowerCase()===x.toLowerCase()))){errors.push(`Ligne ${row._line}: matière non présente dans le catalogue.`);continue;}
    const birth_date=row._role==="student"?normalizeExcelDate(row.birth_date):null;
    if(row._role==="student"&&(!birth_date||birth_date>new Date().toISOString().slice(0,10))){errors.push(`Ligne ${row._line}: date de naissance invalide (format AAAA-MM-JJ).`);continue;}
    const {data,error}=await supabaseClient.functions.invoke("create-user",{body:{role:row._role,full_name:String(row.full_name).trim(),username:row._username,password:String(row.password),class_id,subjects,birth_date,gender:row._role==="student"?String(row.gender).toLowerCase():null},headers:{Authorization:`Bearer ${token}`}});
    if(error||data?.error)errors.push(`Ligne ${row._line}: ${data?.error||error.message}`);else success++;
    bulkMessage(`Création en cours : ${success}/${valid.length}…`);
  }
  button.disabled=false;button.hidden=true;
  bulkMessage(`${success} compte(s) créé(s). ${errors.length} erreur(s). ${errors.slice(0,8).join(" | ")}`,errors.length?"error":"success");
  await loadAdminUsers();
});
function normalizeExcelDate(value){
  if(!value)return null;const raw=String(value).trim();
  if(/^\d{4}-\d{2}-\d{2}$/.test(raw))return raw;
  const m=raw.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/);if(m)return `${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
  return null;
}

async function loadAdminUsers() {
  if (currentUser?.isAdmin !== true) return;
  const list = $("admin-users-list");
  if (list) list.innerHTML = '<div class="classes-loading"><span>Chargement des comptes…</span></div>';
  setAdminUsersMessage();
  const { data, error } = await supabaseClient.from("profiles")
    .select("id,full_name,role,username,is_admin,is_suspended,subjects,birth_date,gender")
    .in("role", ["teacher", "student"]).order("role").order("full_name");
  if (error) {
    console.error("Chargement des comptes :", error);
    if (list) list.textContent = "Impossible de charger les comptes. Vérifiez la politique profiles_select_admin.";
    setAdminUsersMessage("Erreur de chargement des comptes.", "error");
    return;
  }
  adminUsersCache = data || [];
  $("admin-count-all").textContent = String(adminUsersCache.length);
  $("admin-count-teachers").textContent = String(adminUsersCache.filter(x => x.role === "teacher").length);
  $("admin-count-students").textContent = String(adminUsersCache.filter(x => x.role === "student").length);
  renderAdminUsers();
  populateTeacherAssignmentSelects();
  if ($("teacher-assignment-list")) await loadTeacherAssignments();
}
$("admin-refresh-users")?.addEventListener("click", loadAdminUsers);
$("admin-user-search")?.addEventListener("input", renderAdminUsers);
$("admin-user-role-filter")?.addEventListener("change", () => { document.querySelectorAll(".admin-list-tab").forEach(b => b.classList.toggle("active", b.dataset.role === $("admin-user-role-filter").value)); renderAdminUsers(); });
document.querySelectorAll(".admin-list-tab").forEach(button => button.addEventListener("click", () => { $("admin-user-role-filter").value = button.dataset.role; document.querySelectorAll(".admin-list-tab").forEach(b => b.classList.toggle("active", b === button)); renderAdminUsers(); }));
$("student-teachers-back")?.addEventListener("click", () => navigateTo("dashboard"));

$("new-student-birth-date")?.addEventListener("change", () => {
  const age = calculateAge($("new-student-birth-date").value);
  $("new-student-age").textContent = `Âge calculé automatiquement : ${age ?? "Non renseigné"}`;
});

$("new-user-role").addEventListener("change", () => {
  const isStudent = $("new-user-role").value === "student";
  $("new-user-class-wrap").hidden = !isStudent;
  $("new-user-class").required = isStudent;
  $("new-student-info-wrap").hidden = !isStudent;
  $("new-student-birth-date").required = isStudent;
  $("new-student-gender").required = isStudent;
  $("new-teacher-subjects-wrap").hidden = isStudent;
});
$("admin-create-user-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser?.isAdmin) return;
  const role = $("new-user-role").value;
  const full_name = $("new-user-name").value.trim();
  const username = $("new-username").value.trim().toLowerCase();
  const password = $("new-user-password").value;
  const class_id = role === "student" ? $("new-user-class").value : null;
  const subjects = role === "teacher" ? Array.from($("new-teacher-subjects").selectedOptions).map(option => option.value) : [];
  const birth_date = role === "student" ? ($("new-student-birth-date").value || null) : null;
  const gender = role === "student" ? ($("new-student-gender").value || null) : null;
  if (birth_date && birth_date > new Date().toISOString().slice(0,10)) { setAdminMessage("La date de naissance ne peut pas être dans le futur.", "error"); return; }
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    setAdminMessage("Le nom d’utilisateur doit contenir 3 à 30 caractères : lettres, chiffres, point, tiret ou underscore.", "error");
    return;
  }
  if (role === "student" && !class_id) {
    setAdminMessage("Choisissez la classe de l’élève.", "error");
    return;
  }
  if (role === "teacher" && !subjects.length) {
    setAdminMessage("Choisissez au moins une matière pour le professeur.", "error");
    return;
  }
  const button = $("admin-create-button");
  button.disabled = true;
  button.querySelector("span:first-child").textContent = "Création…";
  setAdminMessage();
  // Envoyer explicitement le JWT de la session Admin à l’Edge Function.
  const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
  const accessToken = sessionData?.session?.access_token;
  if (sessionError || !accessToken) {
    button.disabled = false;
    button.querySelector("span:first-child").textContent = "Créer le compte";
    setAdminMessage("Session expirée. Déconnectez-vous puis reconnectez-vous.", "error");
    return;
  }
  const { data, error } = await supabaseClient.functions.invoke("create-user", {
    body: { role, full_name, username, password, class_id, subjects, birth_date, gender },
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  button.disabled = false;
  button.querySelector("span:first-child").textContent = "Créer le compte";
  if (error || data?.error) {
    console.error("Création du compte :", error || data?.error);
    setAdminMessage(data?.error || error?.message || "La création du compte a échoué.", "error");
    return;
  }
  setAdminMessage(`Compte ${role === "teacher" ? "professeur" : "élève"} créé. Identifiant : ${username}`, "success");
  $("admin-create-user-form").reset();
  $("new-user-class-wrap").hidden = false;
  $("new-user-class").required = true;
  $("new-student-info-wrap").hidden = false;
  $("new-student-birth-date").required = true;
  $("new-student-gender").required = true;
  $("new-teacher-subjects-wrap").hidden = true;
  await Promise.all([loadAdminClasses(), loadAdminUsers(), loadSubjectCatalog()]);
});

async function loadProfile(user) {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, full_name, role, avatar_url, is_admin, username, is_suspended, subjects, birth_date, gender")
    .eq("id", user.id)
    .single();

  if (error) {
    console.error("Erreur de lecture du profil :", error);
    throw new Error("Votre session est active, mais votre profil est inaccessible. Vérifiez les politiques RLS de la table profiles.");
  }
  if (!data || !["teacher", "student"].includes(data.role)) {
    throw new Error("Profil EduClass invalide ou rôle non autorisé.");
  }
  if (data.role === "student" && data.is_suspended === true) {
    throw new Error("Votre compte a été suspendu par l’administrateur. Contactez votre établissement.");
  }
  return data;
}

function startSuspensionMonitor(userId) {
  if (suspensionCheckTimer) clearInterval(suspensionCheckTimer);
  if (!userId) return;
  suspensionCheckTimer = setInterval(async () => {
    if (suspensionCheckRunning || currentUser?.role !== "student" || currentUser?.id !== userId) return;
    suspensionCheckRunning = true;
    try {
      // La policy RLS restrictive bloque volontairement la lecture directe
      // de profiles pour un compte suspendu. On utilise donc la fonction
      // SECURITY DEFINER is_account_active() comme vérification centrale.
      const { data: isActive, error } = await supabaseClient.rpc("is_account_active");
      if (!error && isActive === false) {
        clearInterval(suspensionCheckTimer);
        suspensionCheckTimer = null;
        await supabaseClient.auth.signOut();
        showView("auth");
        showMessage("Votre compte a été suspendu par l’administrateur. Contactez votre établissement.", "error");
      } else if (error) {
        console.warn("Vérification du statut du compte impossible :", error);
      }
    } catch (error) {
      console.warn("Vérification du statut du compte impossible :", error);
    } finally {
      suspensionCheckRunning = false;
    }
  }, 5000);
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
    if (profile.role === "student") startSuspensionMonitor(profile.id);
    else if (suspensionCheckTimer) { clearInterval(suspensionCheckTimer); suspensionCheckTimer = null; }
    showView("dashboard");
    routingReady = true;
    await applyCurrentRoute();
  } catch (error) {
    console.error(error);
    await supabaseClient.auth.signOut();
    showView("auth");
    showMessage(error.message || "Impossible de charger votre profil.", "error");
  }
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const identifier = $("email").value.trim();
  const email = identifier.includes("@") ? identifier.toLowerCase() : `${identifier.toLowerCase()}@educlass.invalid`;
  const password = $("password").value;
  const button = $("login-button");
  button.disabled = true;
  button.querySelector("span:first-child").textContent = "Connexion…";
  showMessage("");

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  button.disabled = false;
  button.querySelector("span:first-child").textContent = "Se connecter";

  if (error) {
    showMessage("Connexion impossible : vérifiez votre e-mail/nom d’utilisateur et votre mot de passe.", "error");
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
  if (!email || !email.includes("@")) {
    showMessage("La réinitialisation par e-mail est réservée au compte administrateur. Contactez l’administrateur pour réinitialiser votre mot de passe.", "error");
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
  routingReady = false;
  history.replaceState(null, "", window.location.pathname + window.location.search);
  showView("auth");
  showMessage("Vous êtes déconnecté.", "success");
});

$("classes-back").addEventListener("click", backToDashboard);
$("lessons-back").addEventListener("click", () => navigateTo("dashboard"));
$("lessons-refresh").addEventListener("click", loadLessons);
$("lesson-create-form").addEventListener("submit", createLesson);
$("admin-back").addEventListener("click", () => navigateTo("dashboard"));
$("student-space-back").addEventListener("click", () => navigateTo("dashboard"));
$("class-detail-back").addEventListener("click", () => navigateTo("classes"));
$("create-class-open").addEventListener("click", openCreateClass);
$("create-class-empty").addEventListener("click", openCreateClass);
$("class-modal-close").addEventListener("click", closeClassModal);
$("class-cancel").addEventListener("click", closeClassModal);
$("class-form").addEventListener("submit", saveClass);


$("year").textContent = new Date().getFullYear();

window.addEventListener("hashchange", applyCurrentRoute);
window.addEventListener("popstate", applyCurrentRoute);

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
    if (suspensionCheckTimer) { clearInterval(suspensionCheckTimer); suspensionCheckTimer = null; }
    routingReady = false;
    currentUser = null;
    showView("auth");
    history.replaceState(null, "", window.location.pathname + window.location.search);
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
