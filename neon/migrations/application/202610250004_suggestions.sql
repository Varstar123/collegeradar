-- Suggestions are separate from chat messages; a unique key enforces one vote per account.
create table public.community_suggestions (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 author_name text not null default '',
 body text not null check(length(trim(body)) between 5 and 2000),
 created_at timestamptz not null default now()
);
create table public.community_suggestion_votes (
 suggestion_id uuid not null references public.community_suggestions(id) on delete cascade,
 voter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 value smallint not null check(value in (-1,1)),
 primary key(suggestion_id,voter_id)
);
create index community_suggestion_recent on public.community_suggestions(created_at desc);
alter table public.community_suggestions enable row level security;
alter table public.community_suggestion_votes enable row level security;
revoke all on public.community_suggestions,public.community_suggestion_votes from anon,authenticated;
grant insert(body) on public.community_suggestions to authenticated;
grant select,delete on public.community_suggestion_votes to authenticated;
grant insert(suggestion_id,voter_id,value),update(value) on public.community_suggestion_votes to authenticated;
create function public.can_suggest() returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from auth.users u join public.profiles p on p.id=u.id where u.id=auth.uid() and u.email_confirmed_at is not null);
$$;
revoke all on function public.can_suggest() from public;
grant execute on function public.can_suggest() to authenticated;
create policy "Confirmed users suggest" on public.community_suggestions for insert to authenticated with check(author_id=auth.uid() and public.can_suggest());
create policy "Read own suggestion votes" on public.community_suggestion_votes for select to authenticated using(voter_id=auth.uid());
create policy "Confirmed users vote" on public.community_suggestion_votes for insert to authenticated with check(voter_id=auth.uid() and public.can_suggest());
create policy "Change own vote" on public.community_suggestion_votes for update to authenticated using(voter_id=auth.uid()) with check(voter_id=auth.uid() and public.can_suggest());
create policy "Remove own vote" on public.community_suggestion_votes for delete to authenticated using(voter_id=auth.uid());
create function public.prepare_community_suggestion() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if not public.can_suggest() then raise exception 'Sign in with a confirmed email'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,1));
 if exists(select 1 from public.community_suggestions where author_id=auth.uid() and created_at>now()-interval '10 seconds') then raise exception 'Wait a few seconds before posting another idea'; end if;
 new.author_id=auth.uid();
 select p.display_name into new.author_name from public.profiles p where p.id=auth.uid();
 new.body=trim(new.body);new.created_at=now();return new;
end; $$;
revoke all on function public.prepare_community_suggestion() from public;
create trigger prepare_community_suggestion before insert on public.community_suggestions for each row execute function public.prepare_community_suggestion();
create function public.set_suggestion_vote(target uuid,choice integer) returns void language plpgsql security invoker set search_path = '' as $$
begin
 if choice is null or choice not in (-1,0,1) or auth.uid() is null then raise exception 'Invalid vote'; end if;
 if choice=0 then delete from public.community_suggestion_votes where suggestion_id=target and voter_id=auth.uid();
 else insert into public.community_suggestion_votes(suggestion_id,voter_id,value) values(target,auth.uid(),choice)
 on conflict(suggestion_id,voter_id) do update set value=excluded.value;
 end if;
end; $$;
revoke all on function public.set_suggestion_vote(uuid,integer) from public;
grant execute on function public.set_suggestion_vote(uuid,integer) to authenticated;
-- Public output includes aggregate counts and only the viewer's own vote, never voter IDs.
create function public.ranked_suggestions() returns table(id uuid,body text,author_name text,created_at timestamptz,upvotes bigint,downvotes bigint,score bigint,my_vote integer)
language sql stable security definer set search_path = '' as $$
 select s.id,s.body,s.author_name,s.created_at,
 count(*) filter(where v.value=1) as upvotes,count(*) filter(where v.value=-1) as downvotes,
 coalesce(sum(v.value),0) as score,coalesce(max(v.value) filter(where v.voter_id=auth.uid()),0)::integer as my_vote
 from public.community_suggestions s left join public.community_suggestion_votes v on v.suggestion_id=s.id
 group by s.id order by score desc,upvotes desc,s.created_at asc,s.id asc limit 100;
$$;
revoke all on function public.ranked_suggestions() from public;
grant execute on function public.ranked_suggestions() to anon,authenticated;
