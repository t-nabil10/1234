-- EduClass V3.5
-- Les opérations de désactivation/réactivation et de suppression des classes
-- sont réservées à l'administrateur (profiles.is_admin = true).
-- Ces politiques RESTRICTIVE s'ajoutent aux politiques existantes :
-- elles empêchent une ancienne politique permissive d'autoriser un professeur.

DROP POLICY IF EXISTS classes_update_admin_only_v35 ON public.classes;
CREATE POLICY classes_update_admin_only_v35
ON public.classes
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS classes_delete_admin_only_v35 ON public.classes;
CREATE POLICY classes_delete_admin_only_v35
ON public.classes
AS RESTRICTIVE
FOR DELETE
TO authenticated
USING (public.is_admin());
