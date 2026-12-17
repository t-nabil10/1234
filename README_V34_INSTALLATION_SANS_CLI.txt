EduClass V3.4 — Déploiement du correctif Matières (sans CLI)

Cette archive contient l’application V3.3 avec versionnement/cache V3.4 afin de forcer le chargement des fichiers actualisés. Le correctif de sauvegarde des profils utilise l’Edge Function manage-user côté serveur.

ÉTAPE A — Publier les fichiers du site
1. Décompresser cette archive sur votre ordinateur.
2. Remplacer dans le dépôt GitHub les fichiers du site par ceux de l’archive (conserver la structure des dossiers).
3. Vérifier que app.js, index.html, style.css, service-worker.js, manifest.json et assets/ sont bien publiés.

ÉTAPE B — Déployer manage-user depuis Supabase Dashboard (sans Supabase CLI)
1. Ouvrir Supabase Dashboard > Edge Functions > manage-user.
2. Ouvrir l’éditeur de code (Edit).
3. Remplacer tout le contenu de index.ts par le fichier : supabase/functions/manage-user/index.ts fourni dans cette archive.
4. Cliquer sur Deploy updates / Deploy function.
5. Laisser Verify JWT activé.
6. Dans Edge Function Secrets, vérifier que SUPABASE_SERVICE_ROLE_KEY est défini. Ne jamais mettre cette clé dans app.js ni dans GitHub.

ÉTAPE C — Actualiser
1. Ouvrir le site EduClass.
2. Faire Ctrl+Shift+R (ou Ctrl+F5).
3. Se déconnecter puis se reconnecter en Admin.
4. Modifier les matières d’un professeur non-admin, enregistrer, puis actualiser la page.
5. Se connecter au compte professeur et vérifier que les matières apparaissent dans son profil.

IMPORTANT
- Aucune modification SQL n’est nécessaire pour ce correctif.
- Ne pas supprimer ni désactiver les politiques RLS existantes.
- Le compte Admin lui-même est protégé contre la modification depuis la liste des utilisateurs.
- Si l’enregistrement échoue après ce déploiement, relever le message exact affiché et la réponse de manage-user dans les outils développeur.
