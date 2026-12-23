-- Survey eligibility requires confirmed email AND a reviewed, current enrollment.
alter table public.profiles add column student_verified_until timestamptz;
create function public.verify_current_enrollment(target_id uuid, valid_until timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
 if not public.is_account_admin() then raise exception 'Administrator required'; end if;
 if valid_until is not null and (valid_until <= now() or valid_until > now()+interval '366 days') then raise exception 'Verification must expire within a year'; end if;
 update public.profiles set student_verified_until=valid_until where id=target_id and role='student' and college_id is not null;
 if not found then raise exception 'Verified college student required'; end if;
end; $$;
revoke all on function public.verify_current_enrollment(uuid,timestamptz) from public;
grant execute on function public.verify_current_enrollment(uuid,timestamptz) to authenticated;
create function public.is_current_student(target_college text) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=auth.uid() and p.role='student' and p.college_id=target_college and p.student_verified_until>now() and u.email_confirmed_at is not null);
$$;
revoke all on function public.is_current_student(text) from public;
grant execute on function public.is_current_student(text) to authenticated;
create function public.valid_college_ratings(ratings jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare item record;
begin
 if ratings is null or jsonb_typeof(ratings)<>'object' then return false; end if;
 if not (ratings ?& array['faculty','classrooms','campus_life']) then return false; end if;
 for item in select key,value from jsonb_each(ratings) loop
  if item.key <> all(array['faculty','classrooms','labs','library','internet','sports','campus_life','events','hostels','canteen','healthcare','local_amenities','transport','accessibility','safety','placements','internships','alumni']) then return false; end if;
  if jsonb_typeof(item.value)<>'number' then return false; end if;
  if (item.value::text)::numeric < 1 or (item.value::text)::numeric > 10 or (item.value::text)::numeric <> trunc((item.value::text)::numeric) then return false; end if;
 end loop;
 return true;
end; $$;
create table public.college_surveys (
 student_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
 college_id text not null references public.colleges(id),
 ratings jsonb not null check(public.valid_college_ratings(ratings)),
 enrolled_attestation boolean not null check(enrolled_attestation),
 updated_at timestamptz not null default now()
);
alter table public.college_surveys enable row level security;
revoke all on public.college_surveys from anon,authenticated;
grant select,delete on public.college_surveys to authenticated;
grant insert(student_id,college_id,ratings,enrolled_attestation),update(college_id,ratings,enrolled_attestation) on public.college_surveys to authenticated;
create policy "Read own survey" on public.college_surveys for select to authenticated using(student_id=auth.uid());
create policy "Current students submit own college" on public.college_surveys for insert to authenticated with check(student_id=auth.uid() and public.is_current_student(college_id));
create policy "Current students update own survey" on public.college_surveys for update to authenticated using(student_id=auth.uid()) with check(student_id=auth.uid() and public.is_current_student(college_id));
create policy "Withdraw own survey" on public.college_surveys for delete to authenticated using(student_id=auth.uid());
create function public.stamp_college_survey() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at=now(); return new; end; $$;
create trigger stamp_college_survey before insert or update on public.college_surveys for each row execute function public.stamp_college_survey();
create function public.college_survey_summary(target_college text)
returns table(category text,average numeric,responses bigint,latest_response timestamptz)
language sql stable security definer set search_path = '' as $$
 select item.key, round(avg((item.value::text)::numeric),1), count(*), max(s.updated_at)
 from public.college_surveys s join public.profiles p on p.id=s.student_id join auth.users u on u.id=p.id,
 lateral jsonb_each(s.ratings) item
 where s.college_id=target_college and p.college_id=s.college_id and p.role='student'
 and p.student_verified_until>now() and u.email_confirmed_at is not null and s.updated_at>now()-interval '12 months'
 group by item.key;
$$;
revoke all on function public.college_survey_summary(text) from public;
grant execute on function public.college_survey_summary(text) to anon,authenticated;
create function public.submit_college_survey(scores jsonb,attestation boolean) returns void
language plpgsql security invoker set search_path = '' as $$
declare own_college text;
begin
 select college_id into own_college from public.profiles where id=auth.uid();
 if own_college is null then raise exception 'College verification required'; end if;
 insert into public.college_surveys(student_id,college_id,ratings,enrolled_attestation) values(auth.uid(),own_college,scores,attestation)
 on conflict(student_id) do update set college_id=excluded.college_id,ratings=excluded.ratings,enrolled_attestation=excluded.enrolled_attestation;
end; $$;
revoke all on function public.submit_college_survey(jsonb,boolean) from public;
grant execute on function public.submit_college_survey(jsonb,boolean) to authenticated;
-- Enrollment verification belongs to one role and college, never to a new assignment.
create function public.reset_student_verification() returns trigger
language plpgsql set search_path = '' as $$
begin
 if new.role is distinct from old.role or new.college_id is distinct from old.college_id then new.student_verified_until=null; end if;
 return new;
end; $$;
create trigger reset_student_verification before update of role,college_id on public.profiles for each row execute function public.reset_student_verification();
