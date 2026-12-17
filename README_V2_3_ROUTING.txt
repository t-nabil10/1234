EDUCLASS V2.3 — NAVIGATION PAR URL

Nouveauté
- Navigation avec des URLs partageables sous forme de hash routes, compatibles avec GitHub Pages.
- Les changements de section modifient désormais le lien et l'historique du navigateur.
- Les routes restent accessibles après Actualiser et avec les boutons Précédent/Suivant.
- La session Supabase reste la source d'authentification ; les routes protégées vérifient le rôle courant.

Exemples d'URL
- https://t-nabil10.github.io/1234/#/dashboard
- https://t-nabil10.github.io/1234/#/classes
- https://t-nabil10.github.io/1234/#/classes/ID_DE_LA_CLASSE
- https://t-nabil10.github.io/1234/#/admin
- https://t-nabil10.github.io/1234/#/student

Pourquoi #/ et non /classes ?
GitHub Pages ne fournit pas automatiquement de réécriture des URL vers index.html.
Les hash routes permettent donc d'avoir des liens directs et rechargeables sans ajouter
une configuration serveur ni provoquer une erreur 404.

Déploiement
1. Remplacer les fichiers du dossier du site par ceux de cette archive.
2. Ne pas modifier les clés publiques Supabase déjà présentes.
3. Garder le SQL_ADMIN_ONLY_CREATE_CLASSES.sql de la version précédente déjà exécuté.
4. Publier sur GitHub Pages puis faire Ctrl+F5.

Sécurité
- La navigation ne donne aucun droit supplémentaire.
- La page Administration reste réservée à un profil teacher avec is_admin=true.
- Mes classes reste réservée aux enseignants ; l'espace élève reste réservé aux élèves.
- Les règles RLS et la fonction SQL de création des classes restent nécessaires.

Vérification effectuée : node --check app.js (syntaxe JavaScript).
La connexion réelle à Supabase et les tests multi-comptes doivent être validés après déploiement.
