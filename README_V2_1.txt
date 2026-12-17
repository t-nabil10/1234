EDUCLASS V2.1 — ADMIN EMAIL / PROFESSEURS ET ÉLÈVES USERNAME

ARCHITECTURE
- Admin : son vrai email + mot de passe. Le compte Admin conserve role=teacher et is_admin=true.
- Professeurs/élèves : username + mot de passe. Aucun email personnel demandé.
- Email technique interne : username@educlass.invalid.
- Création exclusivement via l'Edge Function create-user.
- Le JWT de la session Admin est envoyé explicitement depuis app.js.

A. EDGE FUNCTION — DÉPLOIEMENT
1) Supabase > Edge Functions > create-user > Code.
2) Remplacer index.ts par supabase/functions/create-user/index.ts de cette archive.
3) Deploy.
4) Vérifier que les secrets SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY existent dans Edge Function Secrets.
   Ne jamais mettre service_role dans le navigateur.
5) La fonction vérifie le vrai JWT puis profiles.is_admin=true.

B. SITE WEB
Remplacer les fichiers du site par index.html, app.js, style.css, service-worker.js et assets/ de cette archive.
Après publication : Ctrl+F5 / vider cache.

C. AUTHENTIFICATION
Admin se connecte avec son email habituel.
Prof/élève se connecte avec username et mot de passe.
Le formulaire transforme username en username@educlass.invalid en interne.

D. TEST
1) Se connecter au site avec l'email et mot de passe Admin.
2) Ouvrir Administration.
3) Créer d'abord un compte professeur de test (username unique, mot de passe >= 8 caractères).
4) Tester sa déconnexion puis connexion par username.
5) Créer ensuite un élève et choisir une classe active.

E. CURL (FACULTATIF)
Le publishable key n'est PAS un access token. Authorization doit contenir le JWT access_token de la session Admin.
Exemple PowerShell/curl :
curl -X POST 'https://gshqbnmgiobxneaplsme.supabase.co/functions/v1/create-user' ^
  -H 'apikey: VOTRE_PUBLISHABLE_KEY' ^
  -H 'Authorization: Bearer JWT_ACCESS_TOKEN_ADMIN' ^
  -H 'Content-Type: application/json' ^
  --data '{"role":"teacher","full_name":"Test Prof","username":"testprof01","password":"Test123456"}'
Ne jamais envoyer le publishable key dans Authorization.

IMPORTANT
- Le script SQL de promotion Admin a déjà été exécuté selon le résultat fourni : role=teacher, is_admin=true. Ne pas le réexécuter sans raison.
- Le SQL_admin_username_auth.sql inclus est conservé comme référence, mais ne le relancez pas si les colonnes et policies ont déjà été créées.
- La création d'élève ajoute une ligne enrollments avec class_id, student_id et status='active'.
- Si une erreur survient, lire le message retourné par l'Edge Function / Invocations.


Mise à jour sécurité classes :
- Exécuter SQL_ADMIN_ONLY_CREATE_CLASSES.sql dans Supabase SQL Editor.
- Seul le profil role=teacher ET is_admin=true peut créer une classe.
- Les professeurs ordinaires peuvent consulter les classes auxquelles ils ont accès, sans boutons de création/modification dans l'interface.
- EduClass est actuellement une application monopage (SPA) : les vues changent sans changer l'URL. Les modules non encore développés restent indisponibles.

MISE À JOUR V2.3 — ROUTING
Consulter README_V2_3_ROUTING.txt pour le système de navigation par URL.
Les routes utilisent #/ (ex. #/classes) afin de fonctionner directement avec GitHub Pages.
Le cache du Service Worker a été versionné pour charger les nouveaux fichiers.
