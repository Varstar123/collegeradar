alter table public.colleges
  add column if not exists btech_course_count integer check (btech_course_count >= 0),
  add column if not exists autonomous boolean,
  add column if not exists image_url text;

comment on column public.colleges.btech_course_count is 'Number of distinct current B.Tech programmes. Leave null until verified.';
comment on column public.colleges.autonomous is 'Autonomous status, separate from ownership. Null means not yet verified.';
