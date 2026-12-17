EduClass V3.3 — Correction de sauvegarde des matières

Cette version conserve les listes élèves/professeurs et les modèles d’import Excel de V3.2.

Correction : la modification du profil passe maintenant par l’Edge Function manage-user, qui vérifie le compte Admin puis enregistre les matières du professeur (et les informations de l’élève) côté serveur avec la clé service_role. La clé n’est jamais exposée dans app.js.

Installation :
1. Remplacer les fichiers du site par ceux de cette archive et publier sur GitHub Pages.
2. Déployer à nouveau l’Edge Function : supabase functions deploy manage-user
3. Vérifier que le secret SUPABASE_SERVICE_ROLE_KEY est bien configuré dans Supabase Edge Functions.
4. Faire Ctrl+F5.

Aucune nouvelle requête SQL n’est nécessaire.
