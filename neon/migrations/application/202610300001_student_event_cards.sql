-- Student-authored event cards. Keep all media private; serve via audience checks.
ALTER TABLE public.community_events DROP CONSTRAINT community_events_audience_check;
ALTER TABLE public.community_events ADD CONSTRAINT community_events_audience_check CHECK(audience IN ('public','students','college'));

CREATE TABLE public.community_event_images(
 event_id uuid NOT NULL REFERENCES public.community_events(id) ON DELETE CASCADE,
 asset_id uuid NOT NULL REFERENCES public.community_poster_assets(id),
 position smallint NOT NULL CHECK(position BETWEEN 0 AND 2),
 PRIMARY KEY(event_id,asset_id), UNIQUE(event_id,position)
);
INSERT INTO public.community_event_images SELECT id,poster_id,0 FROM public.community_events WHERE poster_id IS NOT NULL;
CREATE INDEX community_event_image_asset ON public.community_event_images(asset_id);
ALTER TABLE public.community_event_images ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_event_images FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.community_can_read_event(target uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.community_events e WHERE e.id=target AND (
 (public.community_active(false) AND (public.is_account_admin() OR (e.author_id=auth.uid() AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role='student' AND p.college_id IS NOT NULL)))) OR
 (NOT e.moderation_hidden AND e.published_at IS NOT NULL AND e.status IN ('published','cancelled') AND (
 e.audience='public' OR (e.audience='college' AND public.can_read_campus(e.college_id)) OR
 (e.audience='students' AND public.community_active(false) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role='student' AND p.college_id IS NOT NULL))))));
$$;

CREATE OR REPLACE FUNCTION public.community_reserve_poster(target uuid,description text,w integer,h integer,bytes integer) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE key text;
BEGIN
 IF NOT public.community_active(true) OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role='student' AND college_id IS NOT NULL) THEN RAISE EXCEPTION 'Only verified college students can upload event images';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,37));
 IF (SELECT count(*) FROM public.community_poster_assets WHERE author_id=auth.uid() AND created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'Please wait before uploading more images';END IF;
 key='events/'||auth.uid()::text||'/'||target::text||'.webp';
 INSERT INTO public.community_poster_assets(id,author_id,object_key,alt,width,height,byte_size) VALUES(target,auth.uid(),key,description,w,h,bytes);
 RETURN key;
END;$$;

CREATE OR REPLACE FUNCTION public.community_poster_access(target uuid) RETURNS TABLE(object_key text,alt text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT a.object_key,a.alt FROM public.community_poster_assets a WHERE a.id=target AND a.ready AND (
 (a.author_id=auth.uid() AND public.community_active(false) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role='student' AND p.college_id IS NOT NULL)) OR (public.is_account_admin() AND public.community_active(false)) OR
 EXISTS(SELECT 1 FROM public.community_event_images i WHERE i.asset_id=a.id AND public.community_can_read_event(i.event_id)));
$$;

CREATE OR REPLACE FUNCTION public.community_save_event(input jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor public.profiles;old public.community_events;target uuid:=coalesce(nullif(input->>'id','')::uuid,gen_random_uuid());ids uuid[];image uuid;slot integer:=0;new_status text:='published';
BEGIN
 IF NOT public.community_active(true) THEN RAISE EXCEPTION 'Active student required';END IF;
 SELECT * INTO actor FROM public.profiles WHERE id=auth.uid();
 IF actor.role<>'student' OR actor.college_id IS NULL THEN RAISE EXCEPTION 'Only verified college students can create events';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(actor.id::text,38));
 PERFORM pg_advisory_xact_lock(hashtextextended(target::text,39));
 SELECT * INTO old FROM public.community_events WHERE id=target FOR UPDATE;
 IF old.id IS NOT NULL AND old.author_id<>actor.id THEN RAISE EXCEPTION 'Only the creator can edit this event';END IF;
 IF old.id IS NULL AND (SELECT count(*) FROM public.community_events WHERE author_id=actor.id AND created_at>now()-interval '1 day')>=10 THEN RAISE EXCEPTION 'Please wait before creating more events';END IF;
 IF NOT EXISTS(SELECT 1 FROM public.colleges WHERE id=actor.college_id AND published) THEN RAISE EXCEPTION 'College unavailable';END IF;
 IF input ? 'image_ids' THEN
  IF jsonb_typeof(input->'image_ids')<>'array' OR jsonb_array_length(input->'image_ids')>3 THEN RAISE EXCEPTION 'Use up to three images';END IF;
  ids=ARRAY(SELECT value::uuid FROM jsonb_array_elements_text(input->'image_ids'));
 ELSE ids=CASE WHEN nullif(input->>'poster_id','') IS NULL THEN '{}'::uuid[] ELSE ARRAY[(input->>'poster_id')::uuid] END;END IF;
 IF cardinality(ids)<>(SELECT count(DISTINCT value) FROM unnest(ids) value) THEN RAISE EXCEPTION 'Use different images';END IF;
 FOREACH image IN ARRAY ids LOOP
  IF NOT EXISTS(SELECT 1 FROM public.community_poster_assets WHERE id=image AND author_id=actor.id AND ready) OR EXISTS(SELECT 1 FROM public.community_event_images WHERE asset_id=image AND event_id<>target) THEN RAISE EXCEPTION 'Choose your own uploaded images, belonging to this event only';END IF;
 END LOOP;
 IF coalesce(input->>'registration_url','')<>'' AND ((input->>'registration_url')!~'^https://[^[:space:]@]+$' OR length(input->>'registration_url')>1000) THEN RAISE EXCEPTION 'Use a valid HTTPS registration link';END IF;
 IF old.status='cancelled' THEN new_status='cancelled';END IF;
 INSERT INTO public.community_events(id,author_id,college_id,title,description,organizer,venue,starts_at,ends_at,registration_url,registration_deadline,price,audience,poster_id,status,published_at)
 VALUES(target,actor.id,actor.college_id,trim(input->>'title'),trim(input->>'description'),trim(input->>'organizer'),trim(input->>'venue'),(input->>'starts_at')::timestamptz,(input->>'ends_at')::timestamptz,coalesce(input->>'registration_url',''),(input->>'registration_deadline')::timestamptz,coalesce(input->>'price',''),input->>'audience',ids[1],new_status,now())
 ON CONFLICT(id) DO UPDATE SET title=excluded.title,description=excluded.description,organizer=excluded.organizer,venue=excluded.venue,starts_at=excluded.starts_at,ends_at=excluded.ends_at,registration_url=excluded.registration_url,registration_deadline=excluded.registration_deadline,price=excluded.price,audience=excluded.audience,poster_id=excluded.poster_id,status=excluded.status,published_at=coalesce(community_events.published_at,now()),updated_at=now();
 DELETE FROM public.community_event_images WHERE event_id=target;
 FOREACH image IN ARRAY ids LOOP
  INSERT INTO public.community_event_images VALUES(target,image,slot);slot=slot+1;
 END LOOP;
 INSERT INTO public.community_event_revisions(event_id,actor_id,action,snapshot) SELECT target,actor.id,'save',to_jsonb(e) FROM public.community_events e WHERE id=target;
 RETURN target;
END;$$;

CREATE TABLE public.community_event_reactions(
 event_id uuid NOT NULL REFERENCES public.community_events(id) ON DELETE CASCADE,
 author_id uuid NOT NULL REFERENCES public.profiles(id),
 reaction text NOT NULL CHECK(reaction IN ('heart','thumbsup','laugh')),
 PRIMARY KEY(event_id,author_id,reaction)
);
ALTER TABLE public.community_event_reactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_event_reactions FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.community_react_event(target uuid,kind text,enabled boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.community_active(true) OR NOT public.community_can_read_event(target) THEN RAISE EXCEPTION 'Event unavailable';END IF;
 IF kind NOT IN ('heart','thumbsup','laugh') OR enabled IS NULL THEN RAISE EXCEPTION 'Invalid reaction';END IF;
 IF enabled THEN INSERT INTO public.community_event_reactions VALUES(target,auth.uid(),kind) ON CONFLICT DO NOTHING;
 ELSE DELETE FROM public.community_event_reactions WHERE event_id=target AND author_id=auth.uid() AND reaction=kind;END IF;
END;$$;
REVOKE ALL ON FUNCTION public.community_react_event(uuid,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_react_event(uuid,text,boolean) TO authenticated;

DROP FUNCTION public.community_event_feed();
CREATE FUNCTION public.community_event_feed() RETURNS TABLE(id uuid,author_id uuid,author_name text,college_id text,college_name text,title text,description text,organizer text,venue text,starts_at timestamptz,ends_at timestamptz,registration_url text,registration_deadline timestamptz,price text,audience text,poster_id uuid,status text,review_note text,created_at timestamptz,updated_at timestamptz,published_at timestamptz,moderation_hidden boolean,images jsonb,reactions jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT e.id,e.author_id,p.display_name,e.college_id,c.name,e.title,e.description,e.organizer,e.venue,e.starts_at,e.ends_at,e.registration_url,e.registration_deadline,e.price,e.audience,e.poster_id,e.status,e.review_note,e.created_at,e.updated_at,e.published_at,e.moderation_hidden,
 coalesce((SELECT jsonb_agg(jsonb_build_object('id',a.id,'alt',a.alt) ORDER BY i.position) FROM public.community_event_images i JOIN public.community_poster_assets a ON a.id=i.asset_id AND a.ready WHERE i.event_id=e.id),'[]'::jsonb),
 coalesce((SELECT jsonb_agg(jsonb_build_object('reaction',counts.reaction,'count',counts.total,'mine',counts.mine)) FROM (SELECT r.reaction,count(*) AS total,coalesce(bool_or(r.author_id=auth.uid()),false) AS mine FROM public.community_event_reactions r WHERE r.event_id=e.id GROUP BY r.reaction) counts),'[]'::jsonb)
 FROM public.community_events e JOIN public.profiles p ON p.id=e.author_id LEFT JOIN public.colleges c ON c.id=e.college_id
 WHERE public.community_can_read_event(e.id) ORDER BY e.created_at DESC,e.id LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.community_event_feed() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_event_feed() TO anon,authenticated;
