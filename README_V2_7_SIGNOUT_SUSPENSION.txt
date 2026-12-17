EduClass V2.7 — Déconnexion automatique après suspension

Correctif : le contrôle périodique du compte élève n'interroge plus directement
la table public.profiles. Cette lecture est désormais bloquée par la policy RLS
restrictive pour les comptes suspendus.

Le contrôle appelle la fonction SQL existante :
  public.is_account_active()

Si la fonction renvoie false, l'application exécute signOut(), arrête le contrôle
périodique et affiche le message de suspension sur l'écran de connexion.

Aucun changement de schéma SQL supplémentaire n'est requis si la fonction
is_account_active() et son droit EXECUTE pour authenticated ont bien été créés
avec le SQL exécuté à l'étape précédente.

Déploiement : remplacer les fichiers du site par ceux de cette archive, en
conservant la structure des dossiers. L'archive contient les fichiers à sa
racine (pas de dossier parent supplémentaire).

Vérification : node --check app.js — OK.
