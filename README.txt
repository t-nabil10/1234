EduClass — Première base de l'application

Contenu :
- index.html : structure de l'interface
- style.css : design responsive
- app.js : connexion Supabase Auth et lecture du profil
- manifest.json : configuration PWA
- service-worker.js : cache de base de l'application

Configuration Supabase :
Le Project URL et la publishable key sont déjà renseignés dans app.js.
La publishable key est destinée au navigateur. Ne jamais y placer une clé service_role/secret.

Lancement :
1. Décompresser le dossier.
2. Publier le dossier sur Netlify ou GitHub Pages, OU lancer un serveur local.
3. Ne pas ouvrir index.html directement en file:// pour tester le Service Worker.
4. Se connecter avec un compte déjà créé dans Supabase Auth.
5. Le compte doit avoir un profil correspondant dans public.profiles avec role = teacher ou student.

Important :
- Cette première version ne crée pas de comptes et ne modifie pas les rôles.
- Les modules affichés sont des emplacements visuels, pas encore des fonctionnalités.
- L'arabe et le mode RTL seront ajoutés dans une version ultérieure.


Module ajouté — Mes classes :
- Consultation des classes de l'enseignant.
- Création via la fonction SQL sécurisée public.create_class.
- Affichage du code d'inscription retourné à la création (à copier immédiatement).
- Consultation des élèves inscrits et de leur date d'inscription.
- Modification du nom/de la description et activation/désactivation.
- Les listes sont filtrées par les politiques RLS Supabase.

La création frontend appelle create_class avec les paramètres nommés p_name et p_description.
Si la fonction SQL de votre projet utilise d'autres noms d'arguments, il faudra adapter ces deux clés
dans app.js à la signature exacte de la fonction.
