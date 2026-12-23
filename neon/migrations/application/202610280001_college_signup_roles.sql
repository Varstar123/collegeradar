-- Product policy: verified college email grants the student/faculty identity selected at signup.
-- Domain proves college affiliation; it does not independently prove the selected occupation.
create table public.college_email_domains (
 domain text primary key check(domain=lower(domain) and domain !~ '[@[:space:]]'),
 college_id text not null references public.colleges(id)
);
alter table public.college_email_domains enable row level security;
revoke all on public.college_email_domains from public,anon,authenticated;
insert into public.college_email_domains(domain,college_id) values
('geckkd.ac.in', 'geck'),
('cet.ac.in', 'cet'),
('gectcr.ac.in', 'gect'),
('tkmce.ac.in', 'tkm'),
('gcek.ac.in', 'cee-knr'),
('rit.ac.in', 'rit'),
('gecbh.ac.in', 'barton'),
('mec.ac.in', 'mec'),
('gecidukki.ac.in', 'cee-idk'),
('gecskp.ac.in', 'cee-pkd'),
('gecwyd.ac.in', 'cee-wyd'),
('mace.ac.in', 'mace'),
('nssce.ac.in', 'nss'),
('rajagiritech.ac.in', 'rajagiri'),
('mgits.ac.in', 'cee-mut');
create or replace function public.verify_student_membership() returns void
language plpgsql security definer set search_path = '' as $$
begin
 update public.profiles p set role=p.account_kind,college_id=d.college_id
 from auth.users u, public.college_email_domains d
 where p.id=auth.uid() and u.id=p.id and u.email_confirmed_at is not null
 and p.role='member' and p.account_kind in ('student','faculty')
 and lower(split_part(u.email,'@',2))=d.domain;
end; $$;
revoke all on function public.verify_student_membership() from public;
grant execute on function public.verify_student_membership() to authenticated;
-- Existing verified accounts receive the same access without signing up again.
update public.profiles p set role=p.account_kind,college_id=d.college_id
from auth.users u, public.college_email_domains d
where u.id=p.id and u.email_confirmed_at is not null and p.role='member'
and p.account_kind in ('student','faculty') and lower(split_part(u.email,'@',2))=d.domain;
