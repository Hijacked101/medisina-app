-- Missing user rows. users.id has its own default and isn't linked to Supabase auth. 
-- requireAuth looks the profile up by the auth user's id, so a fresh signup has no row. 
-- Their role silently fallskr back to customer, and order inserts fail on the users(id) foreign key. 
-- This is applied after initialization of database
alter table medicines alter column dosage_strength drop not null;
alter table medicines alter column form drop not null;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)), new.email);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
