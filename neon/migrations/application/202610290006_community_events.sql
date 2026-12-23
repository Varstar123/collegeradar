CREATE TABLE public.community_poster_assets(id uuid PRIMARY KEY,author_id uuid NOT NULL REFERENCES public.profiles(id),object_key text NOT NULL UNIQUE,alt text NOT NULL CHECK(length(trim(alt)) BETWEEN 5 AND 500),width integer NOT NULL CHECK(width BETWEEN 1 AND 2400),height integer NOT NULL CHECK(height BETWEEN 1 AND 2400),byte_size integer NOT NULL CHECK(byte_size BETWEEN 1 AND 2097152),ready boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.community_events(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),author_id uuid NOT NULL REFERENCES public.profiles(id),college_id text REFERENCES public.colleges(id),title text NOT NULL CHECK(length(trim(title)) BETWEEN 5 AND 160),description text NOT NULL CHECK(length(trim(description)) BETWEEN 20 AND 3000),organizer text NOT NULL CHECK(length(trim(organizer)) BETWEEN 3 AND 120),venue text NOT NULL CHECK(length(trim(venue)) BETWEEN 3 AND 200),starts_at timestamptz NOT NULL,ends_at timestamptz NOT NULL,registration_url text NOT NULL DEFAULT '' CHECK(registration_url='' OR registration_url ~ '^https://[^[:space:]]+$'),registration_deadline timestamptz,price text NOT NULL DEFAULT '' CHECK(length(price)<=100),audience text NOT NULL CHECK(audience IN ('public','college')),poster_id uuid REFERENCES public.community_poster_assets(id),status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','submitted','changes-requested','approved','published','cancelled')),review_note text NOT NULL DEFAULT '' CHECK(length(review_note)<=1000),moderation_hidden boolean NOT NULL DEFAULT false,moderation_decision_id uuid REFERENCES public.community_decisions(id),created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),CHECK(ends_at>starts_at),CHECK(registration_deadline IS NULL OR registration_deadline<=starts_at),CHECK(audience<>'college' OR college_id IS NOT NULL));
CREATE INDEX community_event_schedule ON public.community_events(status,starts_at,id);
ALTER TABLE public.community_events ADD COLUMN published_at timestamptz;
CREATE TABLE public.community_event_revisions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),event_id uuid NOT NULL REFERENCES public.community_events(id) ON DELETE CASCADE,actor_id uuid NOT NULL REFERENCES public.profiles(id),action text NOT NULL,snapshot jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.community_events ENABLE ROW LEVEL SECURITY;ALTER TABLE public.community_poster_assets ENABLE ROW LEVEL SECURITY;ALTER TABLE public.community_event_revisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_events,public.community_poster_assets,public.community_event_revisions FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.community_can_read_event(target uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.community_events e WHERE e.id=target AND (
 (public.community_active(false) AND (e.author_id=auth.uid() OR public.is_account_admin() OR public.community_can_publish(e.college_id))) OR
 (NOT e.moderation_hidden AND e.published_at IS NOT NULL AND e.status IN ('published','cancelled') AND (e.audience='public' OR public.can_read_campus(e.college_id)))));
$$;
REVOKE ALL ON FUNCTION public.community_can_read_event(uuid) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_can_read_event(uuid) TO anon,authenticated;
GRANT SELECT ON public.community_events TO anon,authenticated;
CREATE POLICY "Audience scoped event reads" ON public.community_events FOR SELECT USING(public.community_can_read_event(id));
GRANT SELECT ON public.community_poster_assets TO authenticated;
CREATE POLICY "Own poster metadata" ON public.community_poster_assets FOR SELECT TO authenticated USING(author_id=auth.uid());

CREATE FUNCTION public.community_reserve_poster(target uuid,description text,w integer,h integer,bytes integer) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE key text;
BEGIN
 IF NOT public.community_active(true) OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND (role='admin' OR (role IN ('student','faculty') AND college_id IS NOT NULL))) THEN RAISE EXCEPTION 'A college-linked contributor is required';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,37));
 IF (SELECT count(*) FROM public.community_poster_assets WHERE author_id=auth.uid() AND created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'Please wait before uploading more posters';END IF;
 key='events/'||auth.uid()::text||'/'||target::text||'.webp';
 INSERT INTO public.community_poster_assets(id,author_id,object_key,alt,width,height,byte_size) VALUES(target,auth.uid(),key,description,w,h,bytes);RETURN key;
END;$$;
REVOKE ALL ON FUNCTION public.community_reserve_poster(uuid,text,integer,integer,integer) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_reserve_poster(uuid,text,integer,integer,integer) TO authenticated;
CREATE FUNCTION public.community_ready_poster(target uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN IF NOT public.community_active(true) THEN RAISE EXCEPTION 'Active contributor required';END IF;UPDATE public.community_poster_assets SET ready=true WHERE id=target AND author_id=auth.uid();IF NOT FOUND THEN RAISE EXCEPTION 'Poster unavailable';END IF;END;$$;
REVOKE ALL ON FUNCTION public.community_ready_poster(uuid) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_ready_poster(uuid) TO authenticated;
CREATE FUNCTION public.community_poster_access(target uuid) RETURNS TABLE(object_key text,alt text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT a.object_key,a.alt FROM public.community_poster_assets a WHERE a.id=target AND a.ready AND ((a.author_id=auth.uid() AND public.community_active(false)) OR (public.is_account_admin() AND public.community_active(false)) OR EXISTS(SELECT 1 FROM public.community_events e WHERE e.poster_id=a.id AND public.community_can_read_event(e.id)));
$$;
REVOKE ALL ON FUNCTION public.community_poster_access(uuid) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_poster_access(uuid) TO anon,authenticated;

CREATE FUNCTION public.community_save_event(input jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor public.profiles;old public.community_events;target uuid:=coalesce(nullif(input->>'id','')::uuid,gen_random_uuid());campus text;poster uuid:=(input->>'poster_id')::uuid;new_status text:='draft';
BEGIN
 IF NOT public.community_active(true) THEN RAISE EXCEPTION 'Active contributor required';END IF;
 SELECT * INTO actor FROM public.profiles WHERE id=auth.uid();
 IF actor.role<>'admin' AND (actor.role NOT IN ('student','faculty') OR actor.college_id IS NULL) THEN RAISE EXCEPTION 'Only college-linked students and faculty can submit events';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(actor.id::text,38));
 PERFORM pg_advisory_xact_lock(hashtextextended(target::text,39));
 SELECT * INTO old FROM public.community_events WHERE id=target FOR UPDATE;
 IF old.id IS NULL AND (SELECT count(*) FROM public.community_events WHERE author_id=actor.id AND created_at>now()-interval '1 day')>=10 THEN RAISE EXCEPTION 'Please wait before creating more events';END IF;
 IF old.id IS NOT NULL AND old.author_id<>actor.id AND NOT public.is_account_admin() THEN RAISE EXCEPTION 'Only the organizer or an administrator can edit this event';END IF;
 campus=CASE WHEN actor.role='admin' THEN coalesce(input->>'college_id',old.college_id) ELSE actor.college_id END;
 IF campus IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.colleges WHERE id=campus AND published) THEN RAISE EXCEPTION 'College unavailable';END IF;
 IF poster IS NOT NULL AND poster IS DISTINCT FROM old.poster_id AND NOT EXISTS(SELECT 1 FROM public.community_poster_assets WHERE id=poster AND ready AND author_id=actor.id) THEN RAISE EXCEPTION 'Choose your own validated poster';END IF;
 IF old.id IS NOT NULL THEN
  new_status=CASE WHEN old.status='published' AND public.community_can_publish(campus) THEN 'published' WHEN old.status IN ('submitted','approved','published') THEN 'submitted' ELSE 'draft' END;
 END IF;
 INSERT INTO public.community_events(id,author_id,college_id,title,description,organizer,venue,starts_at,ends_at,registration_url,registration_deadline,price,audience,poster_id,status)
 VALUES(target,actor.id,campus,trim(input->>'title'),trim(input->>'description'),trim(input->>'organizer'),trim(input->>'venue'),(input->>'starts_at')::timestamptz,(input->>'ends_at')::timestamptz,coalesce(input->>'registration_url',''),(input->>'registration_deadline')::timestamptz,coalesce(input->>'price',''),input->>'audience',poster,new_status)
 ON CONFLICT(id) DO UPDATE SET college_id=excluded.college_id,title=excluded.title,description=excluded.description,organizer=excluded.organizer,venue=excluded.venue,starts_at=excluded.starts_at,ends_at=excluded.ends_at,registration_url=excluded.registration_url,registration_deadline=excluded.registration_deadline,price=excluded.price,audience=excluded.audience,poster_id=excluded.poster_id,status=excluded.status,review_note='',updated_at=now();
 INSERT INTO public.community_event_revisions(event_id,actor_id,action,snapshot) SELECT target,actor.id,'save',to_jsonb(e) FROM public.community_events e WHERE id=target;RETURN target;
END;$$;
REVOKE ALL ON FUNCTION public.community_save_event(jsonb) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_save_event(jsonb) TO authenticated;
CREATE FUNCTION public.community_event_action(target uuid,action text,note text DEFAULT '') RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE event public.community_events;next_status text;publisher boolean;
BEGIN
 IF NOT public.community_active(true) THEN RAISE EXCEPTION 'Active contributor required';END IF;
 SELECT * INTO event FROM public.community_events WHERE id=target FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'Event unavailable';END IF;
 IF NOT public.community_can_read_event(target) THEN RAISE EXCEPTION 'Event unavailable';END IF;
 publisher=public.community_can_publish(event.college_id);
 IF (action='submit' AND event.status='submitted' AND event.author_id=auth.uid()) OR (action='approve' AND event.status='approved' AND publisher) OR (action='publish' AND event.status='published' AND publisher) OR (action='cancel' AND event.status='cancelled' AND (event.author_id=auth.uid() OR publisher)) THEN RETURN;END IF;
 IF length(coalesce(note,''))>1000 THEN RAISE EXCEPTION 'Use a shorter review note';END IF;
 IF action='submit' AND event.author_id=auth.uid() AND event.status IN ('draft','changes-requested') THEN next_status='submitted';
 ELSIF action='approve' AND publisher AND event.status='submitted' THEN next_status='approved';
 ELSIF action='publish' AND publisher AND event.status='approved' AND event.ends_at>now() AND NOT event.moderation_hidden THEN next_status='published';
 ELSIF action='changes' AND publisher AND event.status IN ('submitted','approved') AND length(trim(note))>=5 THEN next_status='changes-requested';
 ELSIF action='cancel' AND (event.author_id=auth.uid() OR publisher) AND event.status<>'cancelled' AND length(trim(note))>=5 THEN next_status='cancelled';
 ELSE RAISE EXCEPTION 'This event action is not allowed in its current state';END IF;
 UPDATE public.community_events SET status=next_status,review_note=coalesce(note,''),updated_at=now(),published_at=CASE WHEN next_status='published' THEN coalesce(published_at,now()) ELSE published_at END WHERE id=target;
 INSERT INTO public.community_event_revisions(event_id,actor_id,action,snapshot) SELECT target,auth.uid(),action,to_jsonb(e) FROM public.community_events e WHERE id=target;
 INSERT INTO public.community_admin_audit(actor_id,action,target,details) VALUES(auth.uid(),'event.'||action,target::text,jsonb_build_object('reason',coalesce(note,'')));
END;$$;
REVOKE ALL ON FUNCTION public.community_event_action(uuid,text,text) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_event_action(uuid,text,text) TO authenticated;
CREATE FUNCTION public.community_event_feed() RETURNS TABLE(id uuid,author_id uuid,author_name text,college_id text,title text,description text,organizer text,venue text,starts_at timestamptz,ends_at timestamptz,registration_url text,registration_deadline timestamptz,price text,audience text,poster_id uuid,status text,review_note text,created_at timestamptz,updated_at timestamptz,moderation_hidden boolean,can_publish boolean,poster_alt text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT e.id,e.author_id,p.display_name,e.college_id,e.title,e.description,e.organizer,e.venue,e.starts_at,e.ends_at,e.registration_url,e.registration_deadline,e.price,e.audience,e.poster_id,e.status,e.review_note,e.created_at,e.updated_at,e.moderation_hidden,coalesce(public.community_can_publish(e.college_id),false),coalesce(a.alt,'')
 FROM public.community_events e JOIN public.profiles p ON p.id=e.author_id LEFT JOIN public.community_poster_assets a ON a.id=e.poster_id
 WHERE public.community_can_read_event(e.id) ORDER BY (e.ends_at>now() AND e.status='published') DESC,e.starts_at DESC,e.id LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.community_event_feed() FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_event_feed() TO anon,authenticated;
