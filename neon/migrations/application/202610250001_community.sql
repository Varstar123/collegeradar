-- Self-described identity never grants a privileged role.
alter table public.profiles add column account_kind text not null default 'plus_two' check (account_kind in ('student','alumni','faculty','plus_two','parent'));
alter table public.profiles add column requested_college text;
create or replace function public.create_account_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id,display_name,account_kind,requested_college) values (
 new.id, left(case when length(trim(coalesce(new.raw_user_meta_data->>'display_name',''))) >= 2 then trim(new.raw_user_meta_data->>'display_name') else 'Member' end,80),
 case when new.raw_user_meta_data->>'account_kind' in ('student','alumni','faculty','plus_two','parent') then new.raw_user_meta_data->>'account_kind' else 'plus_two' end,
 left(new.raw_user_meta_data->>'requested_college',160));
 return new;
end; $$;
-- Populate only with independently validated STUDENT-ONLY domains. Shared staff/student
-- domains must stay out; admins can review those students manually.
create table public.student_email_domains (
 domain text primary key check (domain = lower(domain) and domain !~ '[@[:space:]]'),
 college_id text not null references public.colleges(id)
);
alter table public.student_email_domains enable row level security;
revoke all on public.student_email_domains from anon,authenticated;
create function public.verify_student_membership() returns void
language plpgsql security definer set search_path = '' as $$
begin
 update public.profiles p set role='student',college_id=d.college_id
 from auth.users u, public.student_email_domains d
 where p.id=auth.uid() and u.id=p.id and u.email_confirmed_at is not null
 and p.role='member' and p.account_kind='student'
 and lower(split_part(u.email,'@',2))=d.domain;
end; $$;
revoke all on function public.verify_student_membership() from public;
grant execute on function public.verify_student_membership() to authenticated;

create table public.community_messages (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null default auth.uid() references public.profiles(id),
 author_name text not null default '',
 author_role text not null default '',
 space text not null check(space in ('global','college','updates','events')),
 college_id text references public.colleges(id),
 body text not null check(length(trim(body)) between 1 and 2000),
 created_at timestamptz not null default now(),
 check ((space='college') = (college_id is not null))
);
create index community_message_feed on public.community_messages(space,created_at desc);
alter table public.community_messages enable row level security;
revoke all on public.community_messages from anon,authenticated;
grant select on public.community_messages to anon,authenticated;
grant insert (body,space,college_id) on public.community_messages to authenticated;
grant delete on public.community_messages to authenticated;
create function public.can_read_campus(target_college text) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and (p.role='admin' or (p.role in ('student','faculty') and p.college_id=target_college)));
$$;
revoke all on function public.can_read_campus(text) from public;
grant execute on function public.can_read_campus(text) to anon,authenticated;
create policy "Public conversations and verified campus readers" on public.community_messages for select using (
 space <> 'college' or public.can_read_campus(college_id)
);
create policy "Authorized contributors" on public.community_messages for insert to authenticated with check (
 author_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and (
 space='global' or p.role='admin' or (p.role in ('student','faculty') and ((space='college' and p.college_id=community_messages.college_id) or space='events'))))
);
create policy "Delete own messages" on public.community_messages for delete to authenticated using(author_id=auth.uid());
create function public.prepare_community_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p public.profiles;
begin
 if not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null) then raise exception 'Confirm your email before messaging'; end if;
 select * into p from public.profiles where id=auth.uid();
 -- Serialize sends per account so concurrent requests cannot bypass the cooldown.
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if exists(select 1 from public.community_messages where author_id=auth.uid() and created_at > now()-interval '3 seconds') then raise exception 'Please wait a few seconds before sending again'; end if;
 new.author_id := auth.uid(); new.author_name := p.display_name;
 new.author_role := case when p.role <> 'member' then p.role when p.account_kind='parent' then 'parent' when p.account_kind='plus_two' then 'Student after Plus Two' else 'member' end;
 new.body := trim(new.body); new.created_at := now();
 return new;
end; $$;
revoke all on function public.prepare_community_message() from public;
create trigger prepare_community_message before insert on public.community_messages for each row execute function public.prepare_community_message();

create function public.set_community_audience(audience text) returns void
language plpgsql security definer set search_path = '' as $$
begin
 if audience not in ('plus_two','parent') or audience is null then raise exception 'Invalid audience'; end if;
 update public.profiles set account_kind=audience where id=auth.uid() and role='member' and account_kind in ('plus_two','parent');
end; $$;
revoke all on function public.set_community_audience(text) from public;
grant execute on function public.set_community_audience(text) to authenticated;
