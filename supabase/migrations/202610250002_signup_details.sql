alter table public.profiles add column admission_year integer check (admission_year between 1950 and 2027);
-- Store signup details once without granting any membership privileges.
create or replace function public.create_account_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare admission text := new.raw_user_meta_data->>'admission_year';
begin
 insert into public.profiles(id,display_name,account_kind,requested_college,admission_year) values (
 new.id, left(case when length(trim(coalesce(new.raw_user_meta_data->>'display_name',''))) >= 2 then trim(new.raw_user_meta_data->>'display_name') else 'Member' end,80),
 case when new.raw_user_meta_data->>'account_kind' in ('student','alumni','faculty','plus_two','parent') then new.raw_user_meta_data->>'account_kind' else 'plus_two' end,
 left(new.raw_user_meta_data->>'requested_college',160),
 case when admission ~ '^[0-9]{4}$' then case when admission::integer between 1950 and 2027 then admission::integer else null end else null end);
 return new;
end; $$;
create function public.complete_community_profile(full_name text, kind text, college text, admission integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
 if auth.uid() is null or kind is null or kind not in ('student','alumni','faculty','plus_two','parent') or full_name is null or length(trim(full_name)) not between 2 and 80 then raise exception 'Invalid profile'; end if;
 if admission is not null and admission not between 1950 and 2027 then raise exception 'Invalid admission year'; end if;
 if kind in ('student','alumni','faculty') and (college is null or length(trim(college)) not between 1 and 160) then raise exception 'College required'; end if;
 -- Only fill a freshly created OAuth account. Existing verified identities stay intact.
 update public.profiles set display_name=trim(full_name),account_kind=kind,requested_college=left(college,160),admission_year=admission
 where id=auth.uid() and role='member' and created_at > now()-interval '10 minutes' and requested_college is null;
end; $$;
revoke all on function public.complete_community_profile(text,text,text,integer) from public;
grant execute on function public.complete_community_profile(text,text,text,integer) to authenticated;
