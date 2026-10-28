-- Neon Realtime currently rejects RLS-enabled source tables. Publish only
-- minimal change markers into a private schema; keep all content behind RLS.
create schema cr_live;
revoke all on schema cr_live from public,anon,authenticated;
create table cr_live.members(id uuid primary key, role text not null, college_id text);
create table cr_live.messages(id uuid primary key, created_at timestamptz not null, space text not null, college_id text);
create table cr_live.suggestions(id uuid primary key, created_at timestamptz not null);
revoke all on all tables in schema cr_live from public,anon,authenticated;

create function cr_live.sync_member() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then delete from cr_live.members where id=old.id;return old;end if;
 insert into cr_live.members(id,role,college_id) values(new.id,new.role,new.college_id) on conflict(id) do update set role=excluded.role,college_id=excluded.college_id;
 return new;
end $$;
create function cr_live.sync_message() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then delete from cr_live.messages where id=old.id;return old;end if;
 insert into cr_live.messages(id,created_at,space,college_id) values(new.id,new.created_at,new.space,new.college_id) on conflict(id) do update set created_at=excluded.created_at,space=excluded.space,college_id=excluded.college_id;
 return new;
end $$;
create function cr_live.sync_suggestion() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then delete from cr_live.suggestions where id=old.id;return old;end if;
 insert into cr_live.suggestions(id,created_at) values(new.id,new.created_at) on conflict(id) do update set created_at=excluded.created_at;
 return new;
end $$;
revoke all on all functions in schema cr_live from public,anon,authenticated;
create trigger cr_live_member after insert or update or delete on public.profiles for each row execute function cr_live.sync_member();
create trigger cr_live_message after insert or update or delete on public.community_messages for each row execute function cr_live.sync_message();
create trigger cr_live_suggestion after insert or update or delete on public.community_suggestions for each row execute function cr_live.sync_suggestion();
insert into cr_live.members select id,role,college_id from public.profiles;
insert into cr_live.messages select id,created_at,space,college_id from public.community_messages;
insert into cr_live.suggestions select id,created_at from public.community_suggestions;
