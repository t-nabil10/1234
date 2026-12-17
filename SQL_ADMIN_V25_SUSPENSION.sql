-- EduClass V2.5 : statut de suspension visible dans Administration.
-- À exécuter une seule fois dans Supabase SQL Editor.
begin;
alter table public.profiles
  add column if not exists is_suspended boolean not null default false;

-- Les administrateurs peuvent lire le statut avec la politique SELECT admin déjà en place.
-- La modification du statut reste réservée à l'Edge Function service_role.
commit;

select column_name, data_type, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profiles'
  and column_name = 'is_suspended';
