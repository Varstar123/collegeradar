-- Application-owned identity bridge. Only the Next.js server can synchronize it
-- from a verified Neon Auth session; browser requests cannot write these rows.
do $$ begin
 if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
 if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
grant anon, authenticated to current_user;
create schema auth;
create table auth.users (
 id uuid primary key,
 external_id text not null unique,
 email text not null,
 email_confirmed_at timestamptz,
 raw_user_meta_data jsonb not null default '{}',
 created_at timestamptz not null default now()
);
revoke all on schema auth from public;
revoke all on auth.users from public,anon,authenticated;
grant usage on schema auth, public to anon,authenticated;
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('cr.account_id',true),'')::uuid;
$$;
grant execute on function auth.uid() to anon,authenticated;
