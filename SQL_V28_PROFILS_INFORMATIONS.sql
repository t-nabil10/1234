-- EduClass V2.8 : matières des professeurs et informations des élèves
begin;

alter table public.profiles
  add column if not exists subjects text[] not null default '{}',
  add column if not exists birth_date date,
  add column if not exists gender text;

-- L'Admin peut modifier uniquement les champs de profil autorisés.
grant update (full_name, subjects, birth_date, gender) on public.profiles to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_gender_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_gender_check
      check (gender is null or gender in ('male', 'female'));
  end if;
end $$;

commit;

select column_name, data_type, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles'
  and column_name in ('subjects', 'birth_date', 'gender')
order by column_name;
