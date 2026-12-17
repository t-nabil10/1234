EduClass V3.6 — Module Cours et leçons

Cette version active la navigation vers le module Cours et leçons / Mes cours.
Professeur : liste les leçons accessibles, crée une leçon avec une première page, choisit brouillon ou publication.
Élève : consulte uniquement les leçons publiées appartenant à ses classes actives, selon les politiques RLS existantes.

INSTALLATION
1. Remplacer les fichiers du site par le contenu du dossier edu_v33.
2. Aucun nouveau script SQL n’est inclus : le module utilise les tables lessons et lesson_pages déjà présentes.
3. Faire Ctrl+F5 après le déploiement. Si l’ancien affichage persiste, fermer puis rouvrir le navigateur pour actualiser le Service Worker.

ATTENTION
Le module s’appuie sur les colonnes suivantes : lessons(id, class_id, teacher_id, title, description, subject, status, created_at) et lesson_pages(id, lesson_id, title, content, sort_order, is_published). Les pièces jointes PDF, éditeur HTML avancé, gestion multi-pages et progression élève ne sont pas encore inclus : ils constituent l’étape suivante.
Les politiques RLS Supabase restent la protection réelle des données. Ne jamais désactiver RLS et ne jamais placer service_role dans app.js.
