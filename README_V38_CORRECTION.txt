EDUCLASS V3.8 — CORRECTION ENREGISTREMENT PAGE 1

Cette version corrige la valeur content_type lors de la création de la première page d’une leçon.
- content_type = editor
- content_html = contenu saisi
- file_path = null

Compatible avec les contraintes SQL lesson_page_content_check et lesson_pages_content_type_check décrites dans le diagnostic.
Aucune modification SQL ou RLS n’est nécessaire.

Installation : remplacer les fichiers du dépôt GitHub par le contenu du dossier edu_v33, puis recharger le site avec Ctrl+F5.
