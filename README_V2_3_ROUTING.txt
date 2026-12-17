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


MISE À JOUR V2.4 — ADMINISTRATION DES COMPTES

La page Administration comprend maintenant :
- Création de comptes professeur et élève (Edge Function create-user existante).
- Liste des comptes avec compteurs total / professeurs / élèves.
- Recherche par nom complet ou nom d'utilisateur.
- Filtre par rôle.
- Modification du nom complet affiché d'un compte.
- Actualisation de la liste après création et à la demande.

SQL À EXÉCUTER
- Exécuter SQL_ADMIN_USERS_MANAGEMENT.sql dans Supabase SQL Editor.
- Cette migration autorise l'Admin à modifier uniquement full_name.
- Le trigger protect_admin_and_username continue de protéger username et is_admin.
- Aucun mot de passe ni clé service_role n'est exposé au navigateur.

Limite volontaire de cette version : suppression de comptes et réinitialisation de mot de passe
ne sont pas proposées dans l'interface, car ces opérations doivent passer par une Edge Function
serveur utilisant service_role. Elles ne doivent jamais être exécutées directement depuis le navigateur.

Vérifications locales : node --check app.js. Connexion réelle, droits RLS et Edge Function
à vérifier après déploiement dans le projet Supabase.
