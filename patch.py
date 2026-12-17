from pathlib import Path
p=Path('/mnt/data/educlass_work/index.html')
s=p.read_text()
s=s.replace('''          <div class="auth-switch"><span>Pas encore de compte élève ?</span> <button id="show-signup" class="text-button" type="button">Créer un compte</button></div>
          <form id="signup-form" hidden>
            <div class="card-heading signup-heading"><div class="small-label">INSCRIPTION ÉLÈVE</div><h2>Créer mon compte</h2><p>Inscrivez-vous pour rejoindre votre classe avec le code fourni par votre professeur.</p></div>
            <label for="signup-name">Nom et prénom</label>
            <input id="signup-name" name="full_name" type="text" maxlength="100" autocomplete="name" placeholder="Votre nom complet" required>
            <label for="signup-email">Adresse e-mail</label>
            <input id="signup-email" name="email" type="email" autocomplete="email" placeholder="exemple@email.com" required>
            <label for="signup-password">Mot de passe</label>
            <input id="signup-password" name="password" type="password" minlength="8" autocomplete="new-password" placeholder="8 caractères minimum" required>
            <button id="signup-button" class="primary-button" type="submit"><span>Créer mon compte élève</span><span aria-hidden="true">→</span></button>
            <div id="signup-message" class="form-message" role="status" aria-live="polite"></div>
            <div class="auth-switch"><span>Déjà inscrit ?</span> <button id="show-login" class="text-button" type="button">Se connecter</button></div>
          </form>''','''          <div class="auth-switch"><span>Les comptes élèves sont créés par l’administration.</span></div>''')
s=s.replace('''        <section id="student-space-view" class="classes-view" hidden>
          <div class="module-toolbar"><button id="student-space-back" class="text-button" type="button">← Retour au tableau de bord</button></div>
          <div class="classes-heading"><div><div class="small-label">ESPACE ÉLÈVE</div><h2>Ma classe</h2><p>Rejoignez une classe avec le code communiqué par votre professeur.</p></div></div>
          <form id="join-class-form" class="join-class-panel">
            <div><label for="student-join-code">Code d’inscription</label><input id="student-join-code" type="text" minlength="12" maxlength="12" autocomplete="off" placeholder="Ex. : A1B2C3D4E5F6" required></div>
            <button id="join-class-button" class="primary-button compact-button" type="submit"><span>Rejoindre la classe</span></button>
          </form>
          <div id="student-space-message" class="module-message" role="status" aria-live="polite"></div>''','''        <section id="student-space-view" class="classes-view" hidden>
          <div class="module-toolbar"><button id="student-space-back" class="text-button" type="button">← Retour au tableau de bord</button></div>
          <div class="classes-heading"><div><div class="small-label">ESPACE ÉLÈVE</div><h2>Ma classe</h2><p>Retrouvez les classes auxquelles l’administration vous a affecté.</p></div></div>
          <div id="student-space-message" class="module-message" role="status" aria-live="polite"></div>''')
# Add admin screen before class modal
needle='''        <div id="class-modal" class="modal-backdrop" hidden>'''
admin='''        <section id="admin-students-view" class="classes-view" hidden>
          <div class="module-toolbar"><button id="admin-back" class="text-button" type="button">← Retour au tableau de bord</button></div>
          <div class="classes-heading"><div><div class="small-label">ADMINISTRATION</div><h2>Gestion des élèves</h2><p>Créez les comptes et affectez directement les élèves à leurs classes.</p></div></div>
          <form id="admin-student-form" class="join-class-panel admin-student-form">
            <div><label for="admin-student-name">Nom et prénom</label><input id="admin-student-name" type="text" maxlength="100" autocomplete="name" required></div>
            <div><label for="admin-student-email">Adresse e-mail</label><input id="admin-student-email" type="email" autocomplete="email" required></div>
            <div><label for="admin-student-password">Mot de passe initial</label><input id="admin-student-password" type="password" minlength="8" autocomplete="new-password" required></div>
            <div><label for="admin-student-class">Classe</label><select id="admin-student-class" required><option value="">Chargement des classes…</option></select></div>
            <button id="admin-student-submit" class="primary-button compact-button" type="submit"><span>Créer le compte élève</span></button>
          </form>
          <div id="admin-students-message" class="module-message" role="status" aria-live="polite"></div>
          <div class="notice-card"><div class="notice-symbol">🔐</div><div><strong>Création sécurisée</strong><p>Le compte est créé côté serveur. La clé secrète Supabase n’est jamais exposée dans le navigateur.</p></div></div>
        </section>

'''+needle
s=s.replace(needle,admin)
p.write_text(s)

p=Path('/mnt/data/educlass_work/app.js'); s=p.read_text()
s=s.replace('''  if (role === "student") return "Espace élève";
  return "Compte EduClass";''','''  if (role === "student") return "Espace élève";
  if (role === "admin") return "Administration";
  return "Compte EduClass";''')
s=s.replace('''  if (role === "teacher") {
    return [''','''  if (role === "admin") return [["♙", "Gestion des élèves", "Créer les comptes et affecter les classes"]];
  if (role === "teacher") {
    return [''')
s=s.replace('''  $("dashboard-title").textContent = role === "teacher" ? "Tableau de bord professeur" : "Tableau de bord élève";
  $("dashboard-subtitle").textContent = `Bienvenue ${name}, heureux de vous retrouver.`;
  $("modules-title").textContent = role === "teacher" ? "Outils pédagogiques" : "Mon espace d’apprentissage";''','''  $("dashboard-title").textContent = role === "admin" ? "Tableau de bord administration" : role === "teacher" ? "Tableau de bord professeur" : "Tableau de bord élève";
  $("dashboard-subtitle").textContent = `Bienvenue ${name}, heureux de vous retrouver.`;
  $("modules-title").textContent = role === "admin" ? "Administration de la plateforme" : role === "teacher" ? "Outils pédagogiques" : "Mon espace d’apprentissage";''')
s=s.replace('''    card.disabled = !((role === "teacher" && title === "Mes classes") || (role === "student" && title === "Ma classe"));''','''    card.disabled = !((role === "teacher" && title === "Mes classes") || (role === "student" && title === "Ma classe") || (role === "admin" && title === "Gestion des élèves"));''')
s=s.replace('''    if (role === "student" && title === "Ma classe") {
      card.disabled = false;
      card.addEventListener("click", openStudentSpace);
    }''','''    if (role === "student" && title === "Ma classe") {
      card.disabled = false;
      card.addEventListener("click", openStudentSpace);
    }
    if (role === "admin" && title === "Gestion des élèves") {
      card.disabled = false;
      card.addEventListener("click", openAdminStudents);
    }''')
s=s.replace('''  $("classes-view").hidden = true;
  $("class-detail-view").hidden = true;
  $("module-grid").hidden = false;''','''  $("classes-view").hidden = true;
  $("class-detail-view").hidden = true;
  $("student-space-view").hidden = true;
  $("admin-students-view").hidden = true;
  $("module-grid").hidden = false;''',1)
s=s.replace('''  if (!data || !["teacher", "student"].includes(data.role)) {''','''  if (!data || !["admin", "teacher", "student"].includes(data.role)) {''')
# Remove old self-registration handlers and self-join handler registration. Keep existing dormant SQL RPC untouched.
start=s.find('$(
