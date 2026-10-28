-- The factual CEE directory also distinguishes self-financing institutions.
alter table public.colleges drop constraint colleges_type_check;
alter table public.colleges add constraint colleges_type_check check(type in ('Government','Aided','Private','Self-financing'));
