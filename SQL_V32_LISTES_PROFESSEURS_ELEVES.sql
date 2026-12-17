-- EduClass V3.2
-- RPC sécurisée : un élève récupère uniquement les noms, matières et classes
-- des professeurs affectés à ses propres inscriptions actives.
-- Aucun droit SELECT général supplémentaire n'est accordé sur profiles.

CREATE OR REPLACE FUNCTION public.get_my_class_teachers()
RETURNS TABLE (
  teacher_id uuid,
  full_name text,
  subjects text[],
  class_names text[]
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_account_active() THEN
    RAISE EXCEPTION 'Account is suspended';
  END IF;

  RETURN QUERY
  SELECT
    p.id AS teacher_id,
    p.full_name,
    COALESCE(p.subjects, ARRAY[]::text[]) AS subjects,
    ARRAY_AGG(DISTINCT c.name ORDER BY c.name) AS class_names
  FROM public.profiles p
  JOIN public.teacher_class_access tca ON tca.teacher_id = p.id
  JOIN public.enrollments e ON e.class_id = tca.class_id
  JOIN public.classes c ON c.id = tca.class_id
  WHERE p.role = 'teacher'
    AND e.student_id = auth.uid()
    AND e.status = 'active'
  GROUP BY p.id, p.full_name, p.subjects
  ORDER BY p.full_name;
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_class_teachers() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_class_teachers() TO authenticated;

-- Vérification
SELECT routine_name, security_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'get_my_class_teachers';
