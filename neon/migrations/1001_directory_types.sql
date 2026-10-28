alter table public.colleges drop constraint colleges_type_check;
alter table public.colleges add constraint colleges_type_check check(type in ('Government','Aided','Private','Self-financing','Government / aided','Government-controlled self-financing'));
