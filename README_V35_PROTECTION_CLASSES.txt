EduClass V3.5 — Protection des actions sur les classes

CORRECTION
- Les boutons « Désactiver la classe », « Réactiver la classe » et « Supprimer la classe » sont affichés uniquement pour le compte Admin.
- Les fonctions JavaScript vérifient également le statut Admin avant d'exécuter ces actions.
- Un script SQL ajoute des politiques RLS RESTRICTIVE pour réserver UPDATE et DELETE sur public.classes à l'administrateur.

INSTALLATION
1. Remplacez les fichiers de votre site GitHub Pages par ceux du dossier edu_v33 de cette archive (ou au minimum app.js si vous conservez les autres fichiers inchangés).
2. Dans Supabase Dashboard, ouvrez SQL Editor.
3. Ouvrez le fichier SQL_V35_PROTECTION_CLASSES_ADMIN.sql, copiez tout son contenu dans SQL Editor puis cliquez sur Run.
4. Rechargez le site avec Ctrl + F5.

IMPORTANT
- Le compte Admin doit conserver profiles.is_admin = true.
- Ne mettez jamais la clé service_role dans app.js.
- Les professeurs ordinaires gardent l'accès aux classes qui leur sont autorisées et à la liste des élèves, mais ne voient plus les commandes de désactivation/suppression.
