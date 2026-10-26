-- Public research candidates only; no student or private interview data.
create table public.colleges (
 id text primary key, name text not null, district text not null,
 type text not null check (type in ('Government','Aided','Private')),
 short text not null, color text not null default '#dce8e0',
 url text not null check (url ~ '^https://'),
 published boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.colleges enable row level security;
revoke all on public.colleges from anon, authenticated;
grant select on public.colleges to anon, authenticated;
create policy "Published colleges are public" on public.colleges
 for select to anon, authenticated using (published = true);
