EDUCLASS V3.2 — LISTES ET IMPORTATION EXCEL

NOUVEAUTÉS
1. Administration : filtres distincts Tous / Liste des élèves / Liste des professeurs.
2. Import Excel : téléchargement de deux modèles .xlsx séparés (professeurs et élèves).
3. Espace élève : module « Mes professeurs » affichant les professeurs affectés à ses classes, leurs matières et les classes concernées.

INSTALLATION
A. Supabase
- Ouvrir SQL Editor.
- Exécuter le fichier SQL_V32_LISTES_PROFESSEURS_ELEVES.sql.
- Cette migration crée une fonction RPC sécurisée qui renvoie uniquement le nom, les matières et les classes des professeurs de ses propres classes. Aucun droit SELECT général supplémentaire n’est accordé sur profiles.
- Elle ne modifie ni les rôles, ni les affectations, ni les données.

B. GitHub Pages
- Remplacer index.html, app.js, style.css et service-worker.js par les versions de cette archive.
- Commit / Push.
- Ouvrir EduClass et faire Ctrl + F5.

IMPORT EXCEL
- Télécharger le modèle Professeurs ou Élèves depuis Administration.
- Remplacer la ligne d'exemple ou la supprimer, sans modifier les noms des colonnes.
- Professeurs : subjects doit contenir des matières déjà ajoutées dans « Gestion des matières », séparées par | ou ;.
- Élèves : birth_date au format AAAA-MM-JJ, gender = male ou female, class_name = nom exact d'une classe active.
- username doit être unique ; password doit contenir au moins 8 caractères.
- Importer le fichier, cliquer sur « Analyser le fichier », vérifier les erreurs, puis créer les comptes valides.

AUCUNE redéploiement Edge Function n'est requis pour cette version.
