EDUCLASS — AUTHENTIFICATION ADMIN / PROFESSEURS / ÉLÈVES

FONCTIONNEMENT
- Admin : connexion avec son véritable e-mail + mot de passe.
- Professeurs et élèves : connexion avec username + mot de passe.
- Les comptes professeur/élève sont créés exclusivement depuis Administration.
- Aucun e-mail personnel n'est demandé aux professeurs ou aux élèves.
- Une adresse technique username@educlass.invalid est créée en interne pour Supabase Auth.
- L'Admin conserve aussi son rôle de professeur et peut gérer ses propres classes.
- Un élève est affecté à une classe dès la création de son compte.
- L'inscription libre et l'adhésion par code sont retirées de l'interface.

ÉTAPE 1 — SQL
1. Ouvrir Supabase > SQL Editor.
2. Ouvrir et exécuter SQL_admin_username_auth.sql.
3. Vérifier le résultat final : role doit être teacher et is_admin doit être true.
IMPORTANT : le script promeut le compte dont l'ID est celui du compte professeur actuellement utilisé dans le projet. Si ce n'est pas le compte Admin souhaité, remplacer l'UUID dans le script par l'ID exact du compte professeur voulu avant exécution.

ÉTAPE 2 — EDGE FUNCTION
Le code serveur est dans : supabase/functions/create-user/index.ts
Il utilise SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY comme secrets côté serveur.
Ne jamais copier la clé service_role dans app.js, index.html ou tout fichier public.

Déploiement avec Supabase CLI depuis le dossier qui contient le dossier supabase :
  supabase login
  supabase link --project-ref gshqbnmgiobxneaplsme
  supabase functions deploy create-user

Le secret SUPABASE_SERVICE_ROLE_KEY est normalement fourni automatiquement dans l'environnement Edge Functions du projet Supabase. Si la fonction signale une configuration manquante, ajouter ce secret dans Supabase > Edge Functions > Secrets.

ÉTAPE 3 — DÉSACTIVER L'INSCRIPTION PUBLIQUE
Dans Supabase > Authentication > Settings (ou Sign In / Providers selon l'interface), désactiver Allow new users to sign up / Enable Signups.
Les créations via l'API Admin de l'Edge Function restent possibles. Cela empêche les visiteurs de créer eux-mêmes un compte.

ÉTAPE 4 — DÉPLOYER LE SITE
Remplacer les fichiers du site par index.html, app.js, style.css, service-worker.js et assets/ de cette archive.
Ne pas publier la clé service_role. La publishable key existante reste côté navigateur.
Après déploiement, ouvrir le site avec Ctrl+F5 ou vider le cache du navigateur.

UTILISATION
1. Admin se connecte avec son e-mail existant.
2. Ouvre Administration.
3. Choisit Professeur ou Élève.
4. Saisit le nom complet, username et mot de passe initial.
5. Pour un élève, choisit obligatoirement une classe active.
6. Communique username et mot de passe à l'utilisateur.

NOTES DE SÉCURITÉ
- L'Edge Function vérifie le JWT et le champ profiles.is_admin avant toute création.
- La clé service_role reste uniquement côté serveur.
- Le navigateur ne peut pas s'attribuer is_admin ni modifier son username.
- Les politiques RLS existantes de classes, cours et données pédagogiques sont conservées.
- Le compte Admin reste role='teacher' avec is_admin=true : aucune rupture des règles existantes qui exigent role='teacher'.
