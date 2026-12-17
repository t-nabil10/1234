-- EduClass V2.9 : catalogue des matières (Admin uniquement pour la gestion)
-- Les utilisateurs authentifiés actifs peuvent lire la liste pour les menus déroulants.

CREATE TABLE IF NOT EXISTS public.subject_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT subject_catalog_name_not_blank CHECK (length(btrim(name)) BETWEEN 1 AND 80)
);

CREATE UNIQUE INDEX IF NOT EXISTS subject_catalog_name_lower_unique
  ON public.subject_catalog (lower(name));

ALTER TABLE public.subject_catalog ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS subject_catalog_read_active ON public.subject_catalog;
CREATE POLICY subject_catalog_read_active
  ON public.subject_catalog
  FOR SELECT TO authenticated
  USING (public.is_account_active());

DROP POLICY IF EXISTS subject_catalog_admin_insert ON public.subject_catalog;
CREATE POLICY subject_catalog_admin_insert
  ON public.subject_catalog
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND public.is_account_active());

DROP POLICY IF EXISTS subject_catalog_admin_update ON public.subject_catalog;
CREATE POLICY subject_catalog_admin_update
  ON public.subject_catalog
  FOR UPDATE TO authenticated
  USING (public.is_admin() AND public.is_account_active())
  WITH CHECK (public.is_admin() AND public.is_account_active());

DROP POLICY IF EXISTS subject_catalog_admin_delete ON public.subject_catalog;
CREATE POLICY subject_catalog_admin_delete
  ON public.subject_catalog
  FOR DELETE TO authenticated
  USING (public.is_admin() AND public.is_account_active());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.subject_catalog TO authenticated;
