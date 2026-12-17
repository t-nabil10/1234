-- EduClass : réserver la création des classes au compte Admin uniquement.
-- Le compte Admin conserve role='teacher' et is_admin=true.

create or replace function public.create_class(
    p_name text,
    p_description text default null
)
returns table(class_id uuid, join_code text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
    v_code text;
    v_class_id uuid;
begin
    if auth.uid() is null then
        raise exception 'Authentication required';
    end if;

    if not exists (
        select 1
        from public.profiles
        where id = auth.uid()
          and role = 'teacher'
          and is_admin = true
    ) then
        raise exception 'Administrator account required to create classes';
    end if;

    if length(trim(coalesce(p_name, ''))) = 0 then
        raise exception 'Class name is required';
    end if;

    v_code := upper(encode(extensions.gen_random_bytes(6), 'hex'));

    insert into public.classes (
        teacher_id, name, description, join_code_hash
    ) values (
        auth.uid(),
        trim(p_name),
        p_description,
        encode(extensions.digest(convert_to(v_code, 'UTF8'), 'sha256'), 'hex')
    )
    returning id into v_class_id;

    return query select v_class_id, v_code;
end;
$function$;

-- منع أي INSERT مباشر من الأستاذ العادي، حتى لو تجاوز الواجهة.
drop policy if exists classes_insert on public.classes;
create policy classes_insert
on public.classes
for insert
to authenticated
with check (
    teacher_id = auth.uid()
    and public.is_admin()
);
