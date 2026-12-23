-- Account privileges belong to the database, never to editable auth metadata.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 80),
  role text not null default 'member' check (role in ('member','student','faculty','admin')),
  college_id text references public.colleges(id),
  created_at timestamptz not null default now(),
  check (role not in ('student','faculty') or college_id is not null)
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

create function public.is_account_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
revoke all on function public.is_account_admin() from public;
grant execute on function public.is_account_admin() to authenticated;
create policy "Read own profile or administer accounts" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_account_admin());

create function public.create_account_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name) values (
    new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), 'Member') || case when char_length(trim(new.raw_user_meta_data->>'display_name')) = 1 then ' ' else '' end, 80)
  );
  return new;
end;
$$;
revoke all on function public.create_account_profile() from public;
create trigger on_auth_account_created after insert on auth.users
  for each row execute procedure public.create_account_profile();
insert into public.profiles(id, display_name)
  select id, 'Member' from auth.users on conflict (id) do nothing;

create function public.assign_user_role(target_id uuid, new_role text, new_college text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_account_admin() then raise exception 'Administrator access required'; end if;
  if target_id = auth.uid() then raise exception 'Cannot change your own role'; end if;
  if new_role not in ('member','student','faculty','admin') or new_role is null then raise exception 'Invalid role'; end if;
  update public.profiles set role = new_role,
    college_id = case when new_role in ('student','faculty') then new_college else null end
    where id = target_id;
  if not found then raise exception 'Account not found'; end if;
end;
$$;
revoke all on function public.assign_user_role(uuid,text,text) from public;
grant execute on function public.assign_user_role(uuid,text,text) to authenticated;
