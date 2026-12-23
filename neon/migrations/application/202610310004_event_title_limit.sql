ALTER TABLE public.community_events DROP CONSTRAINT community_events_title_check;
ALTER TABLE public.community_events ADD CONSTRAINT community_events_title_check
CHECK(length(trim(title))>=5 AND length(title)<=500);
