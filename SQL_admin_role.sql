-- EduClass : activer le rôle admin sans modifier les rôles existants.
-- À exécuter une seule fois dans Supabase > SQL Editor.

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'profiles'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE public.profiles DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('admin', 'teacher', 'student'));

-- Après avoir créé le compte Admin dans Supabase > Authentication > Users,
-- remplacez l'adresse ci-dessous par son e-mail puis exécutez cette requête.
UPDATE public.profiles p
SET role = 'admin'
FROM auth.users u
WHERE u.id = p.id
  AND lower(u.email) = lower('REMPLACER_PAR_EMAIL_ADMIN');

-- Vérification : doit renvoyer une ligne avec role = admin.
SELECT p.id, p.full_name, u.email, p.role
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
WHERE p.role = 'admin';

-- Désactiver l'ancien mécanisme d'auto-inscription par code.
-- Les élèves sont désormais affectés exclusivement par la fonction Edge Admin.
REVOKE ALL ON FUNCTION public.join_class_with_code(text) FROM PUBLIC, anon, authenticated;
