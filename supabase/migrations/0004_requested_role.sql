-- 0004: pharmacist / driver sign-up is a REQUEST that staff approve.
-- Self-signup always creates a customer (users.role keeps its default). The
-- chosen type is stored in requested_role, and only 'pharmacist' / 'driver'
-- are accepted — anything else in the signup metadata (e.g. 'admin') is ignored.
--
-- Approve a request (in the SQL editor); a pharmacist also needs a verified botica:
--   update users
--      set role = requested_role, requested_role = null, pharmacy_id = '<botica uuid>'
--    where email = '<their email>';
--   (driver: same, without pharmacy_id)

alter table users
  add column requested_role user_role
  check (requested_role in ('pharmacist', 'driver'));

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  requested text := new.raw_user_meta_data->>'requested_role';
begin
  insert into public.users (id, name, email, requested_role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    case when requested in ('pharmacist', 'driver') then requested::user_role end
  );
  return new;
end $$;
