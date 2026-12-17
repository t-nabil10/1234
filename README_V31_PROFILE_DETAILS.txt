EduClass V3.1 — Informations des profils

Correctif : affichage des informations personnelles dans le tableau de bord après connexion.

Professeur :
- Nom d'utilisateur
- Matières enseignées (subjects)

Élève :
- Nom d'utilisateur
- Date de naissance
- Âge calculé automatiquement à partir de birth_date
- Genre

Aucune modification SQL n'est nécessaire : cette version lit les colonnes déjà créées dans profiles (subjects, birth_date, gender).

Mise à jour :
1. Remplacer les fichiers du site par ceux de cette archive en conservant les dossiers.
2. Publier les changements sur GitHub Pages.
3. Recharger le site avec Ctrl + F5. Le cache du service worker est renouvelé automatiquement.

Les Edge Functions ne nécessitent pas de redéploiement pour cette modification d'affichage.
