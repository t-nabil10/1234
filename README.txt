EDUCLASS — VERSION ADMIN + USERNAME

Cette version met en place le modèle suivant :
- Administrateur : connexion avec son véritable e-mail et son mot de passe.
- Professeurs : comptes créés par l’Admin, connexion avec username + mot de passe.
- Élèves : comptes créés par l’Admin, connexion avec username + mot de passe.
- Aucun e-mail personnel n’est demandé aux professeurs ou aux élèves.
- L’Admin conserve aussi son rôle de professeur et peut gérer ses propres classes.
- Un élève est affecté à une classe active dès la création de son compte.
- L’inscription publique et l’adhésion autonome par code ne sont plus proposées dans l’interface.

FICHIERS IMPORTANTS
- SQL_admin_username_auth.sql : migration SQL et promotion du compte Admin.
- README_ADMIN_USERNAME.txt : procédure complète d’installation.
- supabase/functions/create-user/index.ts : fonction serveur de création des comptes.
- index.html, app.js, style.css, service-worker.js : interface mise à jour.

INSTALLATION
Suivre intégralement README_ADMIN_USERNAME.txt dans l’ordre :
1. Exécuter le SQL dans Supabase SQL Editor.
2. Déployer la fonction Edge create-user avec Supabase CLI.
3. Désactiver les inscriptions publiques dans Supabase Authentication.
4. Déployer les fichiers du site et vider le cache navigateur.

SÉCURITÉ
La clé service_role n’est jamais intégrée au navigateur. Elle est utilisée uniquement par la fonction Edge côté serveur. Ne publiez jamais cette clé dans GitHub ou dans les fichiers du site.
