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
  return "Compte EduClass";
}

function modulesForRole(role) {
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
  $("user-name").textContent = name;
  $("user-role").textContent = roleLabel(role);
  $("user-avatar").textContent = name.charAt(0).toUpperCase();
  $("dashboard-title").textContent = role === "teacher" ? "Tableau de bord professeur" : "Tableau de bord élève";
  $("dashboard-subtitle").textContent = `Bienvenue ${name}, heureux de vous retrouver.`;
  $("modules-title").textContent = role === "teacher" ? "Outils pédagogiques" : "Mon espace d’apprentissage";

  const grid = $("module-grid");
  grid.replaceChildren();
  modulesForRole(role).forEach(([icon, title, description]) => {
    const card = document.createElement("article");
    card.className = "module-card";
    const iconEl = document.createElement("div");
    iconEl.className = "module-icon";
    iconEl.textContent = icon;
    const titleEl = document.createElement("strong");
    titleEl.textContent = title;
    const descEl = document.createElement("p");
    descEl.textContent = description;
    card.append(iconEl, titleEl, descEl);
    grid.append(card);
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
  if (!data || !["teacher", "student"].includes(data.role)) {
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
