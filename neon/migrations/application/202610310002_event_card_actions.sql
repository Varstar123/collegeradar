ALTER TABLE public.community_events ADD COLUMN deleted_at timestamptz;
CREATE OR REPLACE FUNCTION public.community_can_read_event(target uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.community_events e WHERE e.id=target AND e.deleted_at IS NULL AND (
 (public.community_active(false) AND (public.is_account_admin() OR (e.author_id=auth.uid() AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role='student' AND p.college_id IS NOT NULL)))) OR
 (NOT e.moderation_hidden AND e.published_at IS NOT NULL AND e.status IN ('published','cancelled') AND (
 e.audience='public' OR (e.audience='college' AND public.can_read_campus(e.college_id)) OR
 (e.audience='students' AND public.community_active(false) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role='student' AND p.college_id IS NOT NULL))))));
$$;

CREATE OR REPLACE FUNCTION public.community_save_event_card(input jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE target uuid;
BEGIN
 IF nullif(input->>'id','') IS NOT NULL THEN
  PERFORM 1 FROM public.community_events WHERE id=(input->>'id')::uuid FOR UPDATE;
  IF EXISTS(SELECT 1 FROM public.community_events WHERE id=(input->>'id')::uuid AND deleted_at IS NOT NULL) THEN RAISE EXCEPTION 'Event unavailable';END IF;
 END IF;
 target=public.community_save_event(input);
 UPDATE public.community_events SET show_time=coalesce((input->>'show_time')::boolean,false) WHERE id=target AND author_id=auth.uid();
 RETURN target;
END;$$;

CREATE TABLE public.community_event_saves(
 event_id uuid NOT NULL REFERENCES public.community_events(id) ON DELETE CASCADE,
 author_id uuid NOT NULL REFERENCES public.profiles(id),created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(event_id,author_id)
);
ALTER TABLE public.community_event_saves ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_event_saves FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.community_event_saves TO anon,authenticated;
CREATE POLICY "Own visible saved events" ON public.community_event_saves FOR SELECT USING(author_id=auth.uid() AND public.community_can_read_event(event_id));
CREATE FUNCTION public.community_save_event_preference(target uuid,saved boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.community_active(false) OR NOT public.community_can_read_event(target) OR saved IS NULL THEN RAISE EXCEPTION 'Event unavailable';END IF;
 IF saved THEN INSERT INTO public.community_event_saves(event_id,author_id) VALUES(target,auth.uid()) ON CONFLICT DO NOTHING;
 ELSE DELETE FROM public.community_event_saves WHERE event_id=target AND author_id=auth.uid();END IF;
END;$$;
REVOKE ALL ON FUNCTION public.community_save_event_preference(uuid,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_save_event_preference(uuid,boolean) TO authenticated;

CREATE FUNCTION public.community_delete_event(target uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.community_active(false) THEN RAISE EXCEPTION 'Active account required';END IF;
 PERFORM 1 FROM public.community_events WHERE id=target AND author_id=auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Only the creator can delete this event';END IF;
 UPDATE public.community_events SET deleted_at=coalesce(deleted_at,now()),updated_at=now() WHERE id=target;
 DELETE FROM public.community_event_saves WHERE event_id=target;
END;$$;
REVOKE ALL ON FUNCTION public.community_delete_event(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_delete_event(uuid) TO authenticated;

ALTER TABLE public.community_reports DROP CONSTRAINT community_reports_target_kind_check;
ALTER TABLE public.community_reports ADD CONSTRAINT community_reports_target_kind_check CHECK(target_kind IN ('message','review','suggestion','event'));
CREATE FUNCTION public.community_report_event(target uuid,report_reason text,description text DEFAULT '') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE existing uuid;content jsonb;result uuid;
BEGIN
 IF NOT public.community_active(false) OR NOT public.community_can_read_event(target) THEN RAISE EXCEPTION 'Event unavailable';END IF;
 IF report_reason NOT IN ('spam','harassment','misleading','privacy','other') OR report_reason IS NULL OR length(coalesce(description,''))>1000 THEN RAISE EXCEPTION 'Invalid report';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,32));
 SELECT id INTO existing FROM public.community_reports WHERE reporter_id=auth.uid() AND target_kind='event' AND target_id=target;
 IF existing IS NOT NULL THEN RETURN existing;END IF;
 IF (SELECT count(*) FROM public.community_reports WHERE reporter_id=auth.uid() AND created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'Please wait before submitting more reports';END IF;
 SELECT jsonb_build_object('body',e.description,'title',e.title) INTO content FROM public.community_events e WHERE e.id=target;
 INSERT INTO public.community_reports(reporter_id,target_kind,target_id,reason,detail,evidence) VALUES(auth.uid(),'event',target,report_reason,coalesce(description,''),content) RETURNING id INTO result;
 RETURN result;
END;$$;
REVOKE ALL ON FUNCTION public.community_report_event(uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_report_event(uuid,text,text) TO authenticated;

-- Existing moderation decisions and appeal safeguards also apply to event reports.
CREATE OR REPLACE FUNCTION public.community_decide_report(target_report uuid,decision text,note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE report public.community_reports;subject uuid;expiry timestamptz;decision_id uuid:=gen_random_uuid();
BEGIN
 PERFORM public.community_admin_required();
 IF decision NOT IN ('dismiss','hide','restore','warn','mute','suspend') OR decision IS NULL OR length(trim(coalesce(note,''))) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Choose a decision and give a reason of 5-500 characters';END IF;
 SELECT * INTO report FROM public.community_reports WHERE id=target_report FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'Report not found';END IF;
 IF report.target_kind='message' THEN SELECT author_id INTO subject FROM public.community_messages WHERE id=report.target_id;
 ELSIF report.target_kind='review' THEN SELECT author_id INTO subject FROM public.college_written_reviews WHERE id=report.target_id;
 ELSIF report.target_kind='event' THEN SELECT author_id INTO subject FROM public.community_events WHERE id=report.target_id;
 ELSE SELECT author_id INTO subject FROM public.community_suggestions WHERE id=report.target_id;END IF;
 IF subject IS NULL THEN
  IF decision<>'dismiss' THEN RAISE EXCEPTION 'The original content is no longer available';END IF;
  UPDATE public.community_reports SET status='resolved' WHERE id=report.id;
  INSERT INTO public.community_admin_audit(actor_id,action,target,details) VALUES(auth.uid(),'report.dismiss',report.id::text,jsonb_build_object('reason',note));RETURN;
 END IF;
 expiry=CASE WHEN decision='mute' THEN now()+interval '24 hours' WHEN decision='suspend' THEN now()+interval '7 days' ELSE NULL END;
 INSERT INTO public.community_decisions(id,report_id,subject_id,actor_id,action,reason,expires_at) VALUES(decision_id,report.id,subject,auth.uid(),decision,note,expiry);
 IF decision IN ('hide','restore') THEN
  IF report.target_kind='message' THEN UPDATE public.community_messages SET moderation_hidden=(decision='hide'),moderation_decision_id=decision_id WHERE id=report.target_id;
  ELSIF report.target_kind='review' THEN UPDATE public.college_written_reviews SET moderation_hidden=(decision='hide'),moderation_decision_id=decision_id WHERE id=report.target_id;
  ELSIF report.target_kind='event' THEN UPDATE public.community_events SET moderation_hidden=(decision='hide'),moderation_decision_id=decision_id WHERE id=report.target_id;
  ELSE UPDATE public.community_suggestions SET moderation_hidden=(decision='hide'),moderation_decision_id=decision_id WHERE id=report.target_id;END IF;
 ELSIF decision IN ('mute','suspend') THEN
  IF subject=auth.uid() OR EXISTS(SELECT 1 FROM public.profiles WHERE id=subject AND role='admin') THEN RAISE EXCEPTION 'An administrator cannot be restricted through this workflow';END IF;
  expiry=now()+CASE WHEN decision='mute' THEN interval '24 hours' ELSE interval '7 days' END;
  IF decision='mute' THEN UPDATE public.profiles SET community_muted_until=expiry WHERE id=subject;
  ELSE UPDATE public.profiles SET community_suspended_until=expiry WHERE id=subject;END IF;
 END IF;
 UPDATE public.community_reports SET status='resolved' WHERE id=report.id;
 INSERT INTO public.community_admin_audit(actor_id,action,target,details) VALUES(auth.uid(),'report.'||decision,report.id::text,jsonb_build_object('reason',note));
END;$$;

CREATE OR REPLACE FUNCTION public.community_resolve_appeal(target_appeal uuid,overturn boolean,note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE appeal public.community_appeals;decision public.community_decisions;report public.community_reports;
BEGIN
 PERFORM public.community_admin_required();IF length(trim(coalesce(note,''))) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Give a decision reason';END IF;
 SELECT * INTO appeal FROM public.community_appeals WHERE id=target_appeal FOR UPDATE;IF NOT FOUND OR appeal.status<>'open' THEN RAISE EXCEPTION 'Open appeal not found';END IF;
 SELECT * INTO decision FROM public.community_decisions WHERE id=appeal.decision_id;
 IF overturn THEN
  IF decision.action='mute' THEN UPDATE public.profiles SET community_muted_until=NULL WHERE id=decision.subject_id AND community_muted_until=decision.expires_at;
  ELSIF decision.action='suspend' THEN UPDATE public.profiles SET community_suspended_until=NULL WHERE id=decision.subject_id AND community_suspended_until=decision.expires_at;
  ELSIF decision.action='hide' THEN SELECT * INTO report FROM public.community_reports WHERE id=decision.report_id;
   IF report.target_kind='message' THEN UPDATE public.community_messages SET moderation_hidden=false,moderation_decision_id=NULL WHERE id=report.target_id AND moderation_decision_id=decision.id;
   ELSIF report.target_kind='review' THEN UPDATE public.college_written_reviews SET moderation_hidden=false,moderation_decision_id=NULL WHERE id=report.target_id AND moderation_decision_id=decision.id;
   ELSIF report.target_kind='event' THEN UPDATE public.community_events SET moderation_hidden=false,moderation_decision_id=NULL WHERE id=report.target_id AND moderation_decision_id=decision.id;
   ELSE UPDATE public.community_suggestions SET moderation_hidden=false,moderation_decision_id=NULL WHERE id=report.target_id AND moderation_decision_id=decision.id;END IF;
  END IF;
 END IF;
 UPDATE public.community_appeals SET status=CASE WHEN overturn THEN 'overturned' ELSE 'upheld' END,response=note WHERE id=appeal.id;
 INSERT INTO public.community_admin_audit(actor_id,action,target,details) VALUES(auth.uid(),'appeal.resolve',appeal.id::text,jsonb_build_object('overturned',overturn,'reason',note));
END;$$;

