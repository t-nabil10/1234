EduClass V3.0 — Affectation des professeurs aux classes

NOUVEAUTÉ
Dans Administration, une section « Affectation des professeurs » permet à l'Admin :
- de choisir un professeur ;
- de choisir une classe ;
- d'affecter le professeur à cette classe ;
- de consulter les affectations existantes ;
- de retirer une affectation.

ÉTAPE 1 — SUPABASE
Dans SQL Editor, exécuter : SQL_V30_TEACHER_ASSIGNMENTS.sql
Le script ajoute les droits RLS nécessaires à l'Admin sur teacher_class_access.
Les politiques existantes ne sont pas supprimées.

ÉTAPE 2 — GITHUB
Remplacer les fichiers du site par ceux de cette archive, en conservant les dossiers.
Faire Commit.

ÉTAPE 3 — TEST
Se connecter comme Admin > Administration > Affectation des professeurs.
Choisir un professeur et une classe, puis cliquer sur Affecter.
Le professeur doit ensuite retrouver cette classe dans « Mes classes ».

SÉCURITÉ
Aucune clé service_role n'est ajoutée au navigateur. Les affectations passent par
Supabase avec la session Admin et les politiques RLS.
