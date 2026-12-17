EduClass V1 — Module Mes classes

Mise à jour :
- Affichage des classes de l'enseignant connecté.
- Création via la fonction RPC sécurisée create_class.
- Affichage unique du code d'inscription retourné à la création.
- Consultation des élèves inscrits.
- Modification du nom et de la description.
- Activation / désactivation d'une classe.
- Suppression d'une classe depuis sa page de détails (selon les règles RLS et contraintes SQL).

Important concernant le code :
Le code d'inscription n'est affiché qu'une seule fois à sa création, car la base conserve son empreinte (hash), et non le code en clair. C'est le comportement de sécurité attendu. Pour le rendre disponible à nouveau, il faut ajouter une fonction SQL sécurisée de renouvellement du code, en reprenant exactement l'algorithme de hachage utilisé par join_class_with_code. Cette fonction n'est pas incluse tant que la définition SQL actuelle de create_class et join_class_with_code n'a pas été vérifiée.

Configuration :
- Le projet utilise le Supabase URL et la publishable key configurés dans app.js.
- Ne jamais placer une clé service_role dans le frontend.
- Héberger les fichiers à la racine du site.
- Après déploiement, vider le cache du site / recharger avec Ctrl+F5 pour charger le nouveau service worker.

Mise à jour : régénération du code d'inscription
1. Exécuter SQL_regenerer_code_classe.sql dans Supabase SQL Editor.
2. Remplacer les fichiers de l'application par ceux de cette archive.
3. Ouvrir Mes classes > Voir la classe > Régénérer le code.
L'ancien code devient immédiatement invalide. Le nouveau code n'est affiché qu'une fois.


MISE A JOUR — INSCRIPTION DES ELEVES
- Le formulaire « Créer un compte » permet à un élève de créer son compte Auth.
- Le rôle élève reste attribué par le trigger Supabase handle_new_user ; le navigateur ne choisit jamais le rôle.
- Après connexion, l'élève ouvre « Ma classe », saisit le code de 12 caractères et rejoint la classe via join_class_with_code(p_code).
- Le professeur consulte les élèves inscrits dans les détails de chaque classe.
- Si la confirmation e-mail est activée dans Supabase, l'élève doit confirmer son adresse avant de se connecter.
- Aucun accès service_role n'est utilisé côté navigateur.
