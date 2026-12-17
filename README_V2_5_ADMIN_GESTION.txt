EDUCLASS V2.5 — GESTION DES COMPTES (ZIP SANS DOSSIER)

NOUVEAUTÉS
- Modification du nom complet d'un professeur ou d'un élève.
- Suppression définitive d'un professeur ou d'un élève (avec confirmation).
- Suspension et réactivation des comptes élèves. Un élève suspendu ne peut plus se connecter.
- Un professeur ayant encore des classes ne peut pas être supprimé : réaffectez/supprimez d'abord ses classes.
- Les comptes Admin et le compte Admin actuellement connecté sont protégés.
- Les actions sensibles passent par l'Edge Function manage-user ; aucune service_role key n'est incluse dans le navigateur.

ÉTAPES OBLIGATOIRES
1. Remplacer les fichiers du site GitHub Pages par le contenu de cette archive (racine du ZIP, sans dossier parent).
2. Dans Supabase > SQL Editor, exécuter SQL_ADMIN_V25_SUSPENSION.sql.
3. Déployer les deux Edge Functions depuis les dossiers fournis :
   - supabase/functions/create-user/index.ts (déjà existante, garder la version en place)
   - supabase/functions/manage-user/index.ts (nouvelle fonction à déployer)
   Avec Supabase CLI : supabase functions deploy manage-user
4. Vérifier que le secret SUPABASE_SERVICE_ROLE_KEY est configuré côté Edge Functions (Supabase le fournit normalement comme secret système ; ne jamais le mettre dans app.js).
5. Garder la vérification JWT activée (Verify JWT) : le navigateur transmet le JWT de session Admin, puis la fonction vérifie aussi le rôle Admin côté serveur.
6. Publier GitHub Pages, puis Ctrl+F5.

IMPORTANT
- La suppression d'un professeur possédant des classes est bloquée afin d'éviter de perdre l'accès pédagogique aux classes. Réaffectez ou supprimez ces classes avant.
- La suppression d'un compte est définitive et dépend aussi des contraintes FK de votre schéma. En cas de dépendance non cascade, la fonction affiche une erreur et ne prétend pas avoir supprimé le compte.
- La suspension est une interdiction de connexion Auth longue durée, et is_suspended sert à afficher l'état dans l'interface. La réactivation retire le ban.
- Le changement de nom est géré par la politique SQL admin_profiles_update de V2.4.
- Ne partagez jamais la clé service_role.

Tests locaux effectués : node --check app.js et contrôle du contenu ZIP. Les opérations Supabase réelles doivent être testées après déploiement.
