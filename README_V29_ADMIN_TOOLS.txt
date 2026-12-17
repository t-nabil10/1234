EduClass V2.9 — Gestion Admin

NOUVEAUTÉS
- Modification des informations d'un professeur ou d'un élève.
- Changement du mot de passe d'un compte depuis sa fiche.
- Suppression de compte (fonction existante conservée).
- Catalogue des matières géré par Admin ; sélection multiple dans la fiche professeur.
- Importation en masse depuis Excel (.xlsx/.xls) ou CSV, avec aperçu, validation et détection des doublons.

ÉTAPES DE MISE À JOUR
1) Dans Supabase > SQL Editor, exécuter SQL_V29_ADMIN_TOOLS.sql.
2) Remplacer les fichiers du site par le contenu de cette archive et publier sur GitHub Pages.
3) Déployer les deux Edge Functions mises à jour :
   supabase functions deploy create-user
   supabase functions deploy manage-user
4) Recharger le site avec Ctrl+F5.

FORMAT EXCEL
La première feuille doit contenir une ligne d'en-têtes avec ces noms exacts :

Professeur :
full_name | username | password | role | subjects
Exemple role : teacher
subjects : noms du catalogue séparés par | ou ; ou ,

Élève :
full_name | username | password | role | class_name | birth_date | gender
Exemple role : student
birth_date : AAAA-MM-JJ (ex. 2012-05-23) ou JJ/MM/AAAA
 gender : male ou female
class_name : nom exact d'une classe active existante

RÈGLES
- username : 3 à 30 caractères, lettres minuscules/majuscules, chiffres, point, tiret ou underscore.
- password : 8 caractères minimum, 72 maximum.
- Les noms d'utilisateur existants et les doublons du fichier sont ignorés avec un motif d'erreur dans l'aperçu.
- Les lignes invalides ne sont pas importées. Les lignes valides sont créées une par une ; en cas d'erreur réseau, vérifier les comptes créés avant de relancer pour éviter les doublons.
- Les mots de passe sont présents en clair dans le fichier Excel : protéger le fichier et le supprimer de manière sécurisée après import.
- Aucun birth_date ni gender n'est utilisé pour les professeurs.

SÉCURITÉ
La clé service_role reste uniquement dans les secrets Supabase des Edge Functions. Ne jamais la mettre dans app.js ou dans GitHub.
