alter table public.community_messages add column reply_to uuid references public.community_messages(id) on delete set null;
alter table public.community_messages add column is_reply boolean not null default false;
alter table public.community_messages add column poll jsonb;
grant insert(reply_to,poll) on public.community_messages to authenticated;
create or replace function public.prepare_community_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p public.profiles; original public.community_messages; opt jsonb;
begin
 if not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null) then raise exception 'Confirm your email before messaging'; end if;
 select * into p from public.profiles where id=auth.uid();
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if exists(select 1 from public.community_messages where author_id=auth.uid() and created_at>now()-interval '3 seconds') then raise exception 'Please wait before sending again'; end if;
 if new.reply_to is not null then
  select * into original from public.community_messages where id=new.reply_to;
  if not found or original.space<>new.space or original.college_id is distinct from new.college_id then raise exception 'Reply must be in the same conversation'; end if;
 end if;
 new.is_reply=new.reply_to is not null;
 if new.poll is not null then
  if jsonb_typeof(new.poll)<>'object' or jsonb_typeof(new.poll->'options') is distinct from 'array' then raise exception 'Invalid poll'; end if;
  if jsonb_array_length(new.poll->'options') not between 2 and 4 then raise exception 'Choose two to four options'; end if;
  for opt in select value from jsonb_array_elements(new.poll->'options') loop
   if jsonb_typeof(opt)<>'string' or length(trim(opt#>>'{}')) not between 1 and 80 then raise exception 'Invalid poll option'; end if;
  end loop;
  if (select count(distinct lower(trim(value))) from jsonb_array_elements_text(new.poll->'options'))<>jsonb_array_length(new.poll->'options') then raise exception 'Duplicate options'; end if;
  new.poll=jsonb_build_object('options',new.poll->'options');
 end if;
 new.author_id=auth.uid();new.author_name=p.display_name;
 new.author_role=case when p.role<>'member' then p.role when p.account_kind='parent' then 'parent' when p.account_kind='plus_two' then 'Student after Plus Two' else 'member' end;
 new.body=trim(new.body);new.created_at=now();return new;
end; $$;
create table public.community_reactions(
 message_id uuid not null references public.community_messages(id) on delete cascade,
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 reaction text not null check(reaction in ('heart','thumbsup','laugh')),
 primary key(message_id,user_id,reaction)
);
create table public.community_poll_votes(
 message_id uuid not null references public.community_messages(id) on delete cascade,
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 option smallint not null check(option between 0 and 3),
 primary key(message_id,user_id)
);
alter table public.community_reactions enable row level security;
alter table public.community_poll_votes enable row level security;
revoke all on public.community_reactions,public.community_poll_votes from anon,authenticated;
grant select,delete on public.community_reactions,public.community_poll_votes to authenticated;
grant insert(message_id,user_id,reaction) on public.community_reactions to authenticated;
grant insert(message_id,user_id,option),update(option) on public.community_poll_votes to authenticated;
create function public.can_interact_message(target uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select public.can_suggest() and exists(select 1 from public.community_messages m where m.id=target and (m.space<>'college' or public.can_read_campus(m.college_id)));
$$;
revoke all on function public.can_interact_message(uuid) from public;
grant execute on function public.can_interact_message(uuid) to authenticated;
create policy "Own reactions" on public.community_reactions for select to authenticated using(user_id=auth.uid());
create policy "React to readable messages" on public.community_reactions for insert to authenticated with check(user_id=auth.uid() and public.can_interact_message(message_id));
create policy "Remove own reaction" on public.community_reactions for delete to authenticated using(user_id=auth.uid());
create policy "Own poll votes" on public.community_poll_votes for select to authenticated using(user_id=auth.uid());
create policy "Vote in readable poll" on public.community_poll_votes for insert to authenticated with check(user_id=auth.uid() and public.can_interact_message(message_id));
create policy "Change own poll vote" on public.community_poll_votes for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid() and public.can_interact_message(message_id));
create policy "Withdraw own poll vote" on public.community_poll_votes for delete to authenticated using(user_id=auth.uid());
create function public.check_poll_option() returns trigger language plpgsql security definer set search_path = '' as $$
declare options jsonb;
begin
 select poll->'options' into options from public.community_messages where id=new.message_id;
 if options is null or new.option>=jsonb_array_length(options) then raise exception 'Invalid poll option'; end if;
 return new;
end; $$;
create trigger check_poll_option before insert or update on public.community_poll_votes for each row execute function public.check_poll_option();
create function public.set_message_reaction(target uuid,kind text,enabled boolean) returns void language plpgsql security invoker set search_path = '' as $$
begin
 if enabled then insert into public.community_reactions(message_id,user_id,reaction) values(target,auth.uid(),kind) on conflict do nothing;
 else delete from public.community_reactions where message_id=target and user_id=auth.uid() and reaction=kind; end if;
end; $$;
create function public.set_poll_vote(target uuid,choice integer) returns void language plpgsql security invoker set search_path = '' as $$
begin
 if choice=-1 then delete from public.community_poll_votes where message_id=target and user_id=auth.uid();
 else insert into public.community_poll_votes(message_id,user_id,option) values(target,auth.uid(),choice) on conflict(message_id,user_id) do update set option=excluded.option; end if;
end; $$;
revoke all on function public.set_message_reaction(uuid,text,boolean),public.set_poll_vote(uuid,integer) from public;
grant execute on function public.set_message_reaction(uuid,text,boolean),public.set_poll_vote(uuid,integer) to authenticated;
create function public.message_reaction_summary(targets uuid[]) returns table(message_id uuid,reaction text,count bigint,mine boolean)
language sql stable security definer set search_path = '' as $$
 select r.message_id,r.reaction,count(*),bool_or(r.user_id=auth.uid()) from public.community_reactions r join public.community_messages m on m.id=r.message_id
 where m.id=any(targets[1:100]) and (m.space<>'college' or public.can_read_campus(m.college_id)) group by r.message_id,r.reaction;
$$;
create function public.message_poll_summary(targets uuid[]) returns table(message_id uuid,option smallint,count bigint,mine boolean)
language sql stable security definer set search_path = '' as $$
 select v.message_id,v.option,count(*),bool_or(v.user_id=auth.uid()) from public.community_poll_votes v join public.community_messages m on m.id=v.message_id
 where m.id=any(targets[1:100]) and (m.space<>'college' or public.can_read_campus(m.college_id)) group by v.message_id,v.option;
$$;
revoke all on function public.message_reaction_summary(uuid[]),public.message_poll_summary(uuid[]) from public;
grant execute on function public.message_reaction_summary(uuid[]),public.message_poll_summary(uuid[]) to anon,authenticated;
