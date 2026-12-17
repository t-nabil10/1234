-- EduClass — Authentification Admin (email) + Professeurs/Élèves (username)
-- À exécuter une seule fois dans Supabase > SQL Editor.
-- Le compte professeur existant ci-dessous est promu Admin sans perdre son rôle teacher.

begin;

alter table public.profiles
  add column if not exists username text,
  add column if not exists is_admin boolean not null default false;

create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username))
  where username is not null;

-- Promotion du compte professeur existant en administrateur.
-- ID du compte professeur utilisé dans le projet EduClass actuel.
do $block$
begin
  if not exists (
    select 1 from public.profiles
    where id = 'acf4ea39-a4ec-4ded-9ab5-320a671c9177'::uuid
      and role = 'teacher'
  ) then
    raise exception 'Compte professeur introuvable ou rôle différent. Vérifiez l’ID dans public.profiles avant de continuer.';
  end if;

  update public.profiles
  set is_admin = true
  where id = 'acf4ea39-a4ec-4ded-9ab5-320a671c9177'::uuid;
end;
$block$;

-- Fonction centrale utilisée par les politiques RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_admin = true
  );
$function$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Un utilisateur connecté ne peut jamais s'attribuer le statut Admin ni
-- modifier son propre username. Le service_role (Edge Function) et SQL Editor
-- restent autorisés car auth.uid() y est NULL.
create or replace function public.protect_admin_and_username()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if auth.uid() is not null then
    if new.is_admin is distinct from old.is_admin then
      raise exception 'Modification du statut administrateur interdite';
    end if;
    if new.username is distinct from old.username then
      raise exception 'Modification du nom utilisateur interdite';
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists protect_admin_and_username on public.profiles;
create trigger protect_admin_and_username
before update on public.profiles
for each row execute function public.protect_admin_and_username();

-- L'administrateur peut consulter les comptes et les classes pour les gérer.
drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin
on public.profiles for select to authenticated
using (public.is_admin());

drop policy if exists classes_select_admin on public.classes;
create policy classes_select_admin
on public.classes for select to authenticated
using (public.is_admin());

drop policy if exists enrollments_select_admin on public.enrollments;
create policy enrollments_select_admin
on public.enrollments for select to authenticated
using (public.is_admin());

-- Les élèves ne peuvent plus rejoindre une classe eux-mêmes avec un code.
-- La fonction est conservée pour compatibilité historique, mais inaccessible.
revoke execute on function public.join_class_with_code(text) from public, anon, authenticated;

commit;

-- Vérification après exécution :
select id, full_name, role, username, is_admin
from public.profiles
where id = 'acf4ea39-a4ec-4ded-9ab5-320a671c9177'::uuid;
