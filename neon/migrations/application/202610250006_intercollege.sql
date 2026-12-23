-- Intercollege is a NEW shared space. Historical college messages remain private.
alter table public.community_messages drop constraint community_messages_space_check;
alter table public.community_messages add constraint community_messages_space_check check(space in ('global','college','intercollege','updates','events'));
alter table public.community_messages add column author_college_name text;
create function public.can_read_community_space(target_space text,target_college text) returns boolean
language sql stable security definer set search_path = '' as $$
 select case
 when target_space='college' then public.can_read_campus(target_college)
 when target_space='intercollege' then exists(select 1 from public.profiles p where p.id=auth.uid() and (p.role='admin' or (p.role in ('student','faculty') and p.college_id is not null)))
 else true end;
$$;
revoke all on function public.can_read_community_space(text,text) from public;
grant execute on function public.can_read_community_space(text,text) to anon,authenticated;
drop policy "Public conversations and verified campus readers" on public.community_messages;
create policy "Read authorized community spaces" on public.community_messages for select using(public.can_read_community_space(space,college_id));
drop policy "Authorized contributors" on public.community_messages;
create policy "Authorized contributors" on public.community_messages for insert to authenticated with check(
 author_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and (
 space='global' or p.role='admin' or (p.role in ('student','faculty') and p.college_id is not null and (
 space in ('intercollege','events') or (space='college' and p.college_id=community_messages.college_id)))))
);
-- Sender college is derived from the trusted account, never from submitted text.
create function public.stamp_message_college() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if new.space<>'intercollege' then new.author_college_name=null;return new;end if;
 select c.name into new.author_college_name from public.profiles p join public.colleges c on c.id=p.college_id where p.id=auth.uid();
 return new;
end; $$;
revoke all on function public.stamp_message_college() from public;
create trigger stamp_message_college before insert on public.community_messages for each row execute function public.stamp_message_college();
create or replace function public.can_interact_message(target uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select public.can_suggest() and exists(select 1 from public.community_messages m where m.id=target and public.can_read_community_space(m.space,m.college_id));
$$;
create or replace function public.message_reaction_summary(targets uuid[]) returns table(message_id uuid,reaction text,count bigint,mine boolean)
language sql stable security definer set search_path = '' as $$
 select r.message_id,r.reaction,count(*),bool_or(r.user_id=auth.uid()) from public.community_reactions r join public.community_messages m on m.id=r.message_id
 where m.id=any(targets[1:100]) and public.can_read_community_space(m.space,m.college_id) group by r.message_id,r.reaction;
$$;
create or replace function public.message_poll_summary(targets uuid[]) returns table(message_id uuid,option smallint,count bigint,mine boolean)
language sql stable security definer set search_path = '' as $$
 select v.message_id,v.option,count(*),bool_or(v.user_id=auth.uid()) from public.community_poll_votes v join public.community_messages m on m.id=v.message_id
 where m.id=any(targets[1:100]) and public.can_read_community_space(m.space,m.college_id) group by v.message_id,v.option;
$$;
