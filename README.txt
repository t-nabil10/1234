EduClass V2 — Administration des élèves

Cette version remplace l'inscription autonome par une gestion centralisée :
- L'Admin crée les comptes élèves et les affecte aux classes.
- Les élèves se connectent avec leurs identifiants, sans inscription autonome ni code de classe.
- Les professeurs conservent leur espace « Mes classes » et voient les élèves inscrits dans leurs propres classes.

Fichiers principaux :
- index.html, style.css, app.js : application web
- supabase/functions/admin-students/index.ts : création sécurisée des comptes et affectation
- SQL_admin_role.sql : activation du rôle admin et attribution initiale
- README_ADMIN.txt : procédure de configuration et de déploiement

IMPORTANT : déployer la fonction Edge et exécuter SQL_admin_role.sql avant de tester le module Admin.
Ne jamais placer la clé service_role dans le navigateur ou dans le dépôt GitHub.
