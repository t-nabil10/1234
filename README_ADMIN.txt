EDUCLASS — Administration des élèves (V2)

CE QUI CHANGE
- Suppression de l'inscription autonome des élèves dans l'interface.
- Suppression du formulaire « Rejoindre une classe avec un code » côté élève.
- Nouveau rôle admin dans le tableau de bord.
- L'Admin crée un compte élève (nom, e-mail, mot de passe initial) et choisit sa classe.
- L'élève est automatiquement inscrit à la classe sélectionnée.
- Les élèves se connectent depuis le formulaire habituel.
- Le code join_class_with_code reste dans la base mais n'est plus utilisé par l'interface.

1) CONFIGURER LE RÔLE ADMIN
- Dans Supabase > Authentication > Sign In / Providers (ou User Signups), désactivez « Allow new users to sign up » pour bloquer les créations publiques. Les comptes créés par l’Admin API restent possibles.
- Dans Supabase > Authentication > Users, créez le compte de l'administrateur.
- Vérifiez que le compte a bien un profil public.profiles (le trigger handle_new_user le crée).
- Ouvrez SQL_ADMIN_ROLE.sql et remplacez REMPLACER_PAR_EMAIL_ADMIN par l'e-mail exact.
- Exécutez le script dans Supabase SQL Editor.
- Vérifiez que la dernière requête affiche role = admin.

2) DÉPLOYER LA FONCTION EDGE
Depuis le dossier du projet Supabase lié :
  supabase functions deploy admin-students
La fonction utilise les secrets serveur standards SUPABASE_URL, SUPABASE_ANON_KEY et SUPABASE_SERVICE_ROLE_KEY.
Ne copiez JAMAIS SUPABASE_SERVICE_ROLE_KEY dans app.js, HTML ou GitHub.

Si le projet CLI n'est pas encore initialisé :
  supabase init
Puis placez supabase/functions/admin-students/index.ts dans le projet et liez-le au projet Supabase avant le déploiement.

3) PUBLIER L'APPLICATION
- Remplacez les fichiers du site par les fichiers de cette archive.
- Publiez aussi le dossier supabase/functions dans votre dépôt de code (pas les secrets).
- Rechargez le site avec Ctrl+F5.

4) TEST
- Connectez-vous avec le compte Admin.
- Ouvrez « Gestion des élèves ».
- Choisissez une classe active, créez un élève et définissez son mot de passe initial.
- Déconnectez-vous et testez la connexion avec le compte élève créé.
- Le compte élève ne peut pas créer de compte ni rejoindre lui-même une classe.

SÉCURITÉ
- La fonction vérifie le JWT puis relit le rôle admin depuis profiles à chaque appel.
- La création Auth et l'affectation sont effectuées côté serveur avec service_role.
- Les classes ne sont jamais exposées aux comptes non-admin par cette fonction.
- Le script SQL révoque aussi l’exécution de join_class_with_code pour empêcher le contournement par appel direct de l’ancienne RPC.
