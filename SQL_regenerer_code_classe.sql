-- EduClass : régénération sécurisée du code d'inscription d'une classe
-- À exécuter une seule fois dans Supabase SQL Editor.

CREATE OR REPLACE FUNCTION public.regenerate_class_join_code(p_class_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_code text;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.classes c
        WHERE c.id = p_class_id
          AND c.teacher_id = auth.uid()
    ) THEN
        RAISE EXCEPTION 'Class not found or access denied';
    END IF;

    v_code := upper(encode(extensions.gen_random_bytes(6), 'hex'));

    UPDATE public.classes
    SET join_code_hash = encode(
        extensions.digest(convert_to(v_code, 'UTF8'), 'sha256'),
        'hex'
    )
    WHERE id = p_class_id
      AND teacher_id = auth.uid();

    RETURN v_code;
END;
$function$;

REVOKE ALL ON FUNCTION public.regenerate_class_join_code(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.regenerate_class_join_code(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.regenerate_class_join_code(uuid) TO authenticated;

-- Vérifier les contraintes de suppression liées à classes avant d'autoriser
-- une suppression définitive qui pourrait effacer des données pédagogiques.
SELECT
    conrelid::regclass AS table_name,
    conname AS constraint_name,
    pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE contype = 'f'
  AND confrelid = 'public.classes'::regclass
ORDER BY conrelid::regclass::text, conname;
