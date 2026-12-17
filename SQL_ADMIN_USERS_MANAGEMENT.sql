-- EduClass V2.4 — autoriser l'Admin à modifier le nom affiché des comptes.
-- Exécuter dans Supabase > SQL Editor avec le compte propriétaire du projet.
-- Le rôle, le username et is_admin restent protégés par le trigger existant.

begin;

grant update (full_name) on public.profiles to authenticated;

drop policy if exists admin_profiles_update on public.profiles;
create policy admin_profiles_update
on public.profiles
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

commit;

-- Vérification : le compte Admin doit toujours avoir role=teacher et is_admin=true.
select id, full_name, username, role, is_admin
from public.profiles
where id = auth.uid();
