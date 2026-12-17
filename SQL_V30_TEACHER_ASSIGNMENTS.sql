-- EduClass V3.0 : autoriser l'Admin à affecter et retirer des professeurs des classes.
-- Les politiques existantes restent en place. Ces politiques permissives ajoutent
-- uniquement les droits Admin nécessaires sur teacher_class_access.

ALTER TABLE public.teacher_class_access ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS teacher_class_access_admin_select ON public.teacher_class_access;
CREATE POLICY teacher_class_access_admin_select
  ON public.teacher_class_access
  FOR SELECT TO authenticated
  USING (public.is_admin() AND public.is_account_active());

DROP POLICY IF EXISTS teacher_class_access_admin_insert ON public.teacher_class_access;
CREATE POLICY teacher_class_access_admin_insert
  ON public.teacher_class_access
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND public.is_account_active());

DROP POLICY IF EXISTS teacher_class_access_admin_delete ON public.teacher_class_access;
CREATE POLICY teacher_class_access_admin_delete
  ON public.teacher_class_access
  FOR DELETE TO authenticated
  USING (public.is_admin() AND public.is_account_active());

GRANT SELECT, INSERT, DELETE ON public.teacher_class_access TO authenticated;
