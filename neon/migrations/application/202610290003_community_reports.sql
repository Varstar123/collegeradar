CREATE TABLE public.community_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),reporter_id uuid NOT NULL REFERENCES public.profiles(id),
 target_kind text NOT NULL CHECK(target_kind IN ('message','review','suggestion')),target_id uuid NOT NULL,
 reason text NOT NULL CHECK(reason IN ('spam','harassment','misleading','privacy','other')),
 detail text NOT NULL DEFAULT '' CHECK(length(detail)<=1000),status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved')),
 evidence jsonb,evidence_expires_at timestamptz NOT NULL DEFAULT now()+interval '30 days',created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(reporter_id,target_kind,target_id)
);
CREATE TABLE public.community_decisions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),report_id uuid REFERENCES public.community_reports(id),
 subject_id uuid NOT NULL REFERENCES public.profiles(id),actor_id uuid NOT NULL REFERENCES public.profiles(id),
 action text NOT NULL CHECK(action IN ('dismiss','hide','restore','warn','mute','suspend')),reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 5 AND 500),
 expires_at timestamptz,created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.community_appeals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),decision_id uuid NOT NULL UNIQUE REFERENCES public.community_decisions(id),author_id uuid NOT NULL REFERENCES public.profiles(id),body text NOT NULL CHECK(length(trim(body)) BETWEEN 10 AND 1500),status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','upheld','overturned')),response text,created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;ALTER TABLE public.community_decisions ENABLE ROW LEVEL SECURITY;ALTER TABLE public.community_appeals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_reports,public.community_decisions,public.community_appeals FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.community_decisions,public.community_appeals TO authenticated;
CREATE POLICY "Own moderation decisions" ON public.community_decisions FOR SELECT TO authenticated USING(subject_id=auth.uid());
CREATE POLICY "Own appeals" ON public.community_appeals FOR SELECT TO authenticated USING(author_id=auth.uid());
ALTER TABLE public.college_written_reviews ADD COLUMN moderation_hidden boolean NOT NULL DEFAULT false;
ALTER TABLE public.community_suggestions ADD COLUMN moderation_hidden boolean NOT NULL DEFAULT false;
DROP TRIGGER prepare_college_written_review ON public.college_written_reviews;
CREATE TRIGGER prepare_college_written_review BEFORE INSERT OR UPDATE OF title,body ON public.college_written_reviews FOR EACH ROW EXECUTE FUNCTION public.prepare_college_written_review();

CREATE FUNCTION public.community_report(kind text,target uuid,report_reason text,description text DEFAULT '') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE content jsonb;existing uuid;result uuid;
BEGIN
 IF NOT public.community_active(false) THEN RAISE EXCEPTION 'Sign in with an active confirmed account to report content';END IF;
 IF report_reason NOT IN ('spam','harassment','misleading','privacy','other') OR report_reason IS NULL OR length(coalesce(description,''))>1000 THEN RAISE EXCEPTION 'Invalid report';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,32));
 SELECT id INTO existing FROM public.community_reports WHERE reporter_id=auth.uid() AND target_kind=kind AND target_id=target;
 IF existing IS NOT NULL THEN RETURN existing;END IF;
 IF (SELECT count(*) FROM public.community_reports WHERE reporter_id=auth.uid() AND created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'Please wait before submitting more reports';END IF;
 IF kind='message' THEN SELECT jsonb_build_object('body',m.body,'space',m.space,'author',m.author_name) INTO content FROM public.community_messages m WHERE m.id=target AND NOT m.moderation_hidden AND public.can_read_community_space(m.space,m.college_id);
 ELSIF kind='review' THEN SELECT jsonb_build_object('body',r.body,'title',r.title) INTO content FROM public.college_written_reviews r WHERE r.id=target AND NOT r.moderation_hidden AND public.college_reviewer_kind(r.author_id,r.college_id) IS NOT NULL;
 ELSIF kind='suggestion' THEN SELECT jsonb_build_object('body',s.body) INTO content FROM public.community_suggestions s WHERE s.id=target AND NOT s.moderation_hidden;
 ELSE RAISE EXCEPTION 'Unknown report target';END IF;
 IF content IS NULL THEN RAISE EXCEPTION 'Content is unavailable or you cannot access it';END IF;
 INSERT INTO public.community_reports(reporter_id,target_kind,target_id,reason,detail,evidence) VALUES(auth.uid(),kind,target,report_reason,coalesce(description,''),content) RETURNING id INTO result;RETURN result;
END;$$;
REVOKE ALL ON FUNCTION public.community_report(text,uuid,text,text) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_report(text,uuid,text,text) TO authenticated;

CREATE FUNCTION public.community_moderation_inbox() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM public.community_admin_required();
 UPDATE public.community_reports SET evidence=NULL WHERE evidence_expires_at<=now() AND evidence IS NOT NULL;
 INSERT INTO public.community_admin_audit(actor_id,action) VALUES(auth.uid(),'reports.read');
 RETURN jsonb_build_object('reports',coalesce((SELECT jsonb_agg(x) FROM (SELECT id,target_kind,target_id,reason,detail,status,evidence,created_at FROM public.community_reports ORDER BY (status='open') DESC,created_at DESC LIMIT 100)x),'[]'::jsonb),'appeals',coalesce((SELECT jsonb_agg(x) FROM (SELECT a.id,a.decision_id,a.body,a.status,a.response,a.created_at,d.action,d.reason FROM public.community_appeals a JOIN public.community_decisions d ON d.id=a.decision_id ORDER BY (a.status='open') DESC,a.created_at DESC LIMIT 100)x),'[]'::jsonb));
END;$$;
REVOKE ALL ON FUNCTION public.community_moderation_inbox() FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_moderation_inbox() TO authenticated;

CREATE FUNCTION public.community_decide_report(target_report uuid,decision text,note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE report public.community_reports;subject uuid;expiry timestamptz;
BEGIN
 PERFORM public.community_admin_required();
 IF decision NOT IN ('dismiss','hide','restore','warn','mute','suspend') OR decision IS NULL OR length(trim(coalesce(note,''))) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Choose a decision and give a reason of 5-500 characters';END IF;
 SELECT * INTO report FROM public.community_reports WHERE id=target_report FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'Report not found';END IF;
 IF report.target_kind='message' THEN SELECT author_id INTO subject FROM public.community_messages WHERE id=report.target_id;
 ELSIF report.target_kind='review' THEN SELECT author_id INTO subject FROM public.college_written_reviews WHERE id=report.target_id;
 ELSE SELECT author_id INTO subject FROM public.community_suggestions WHERE id=report.target_id;END IF;
 IF subject IS NULL THEN
  IF decision<>'dismiss' THEN RAISE EXCEPTION 'The original content is no longer available';END IF;
  UPDATE public.community_reports SET status='resolved' WHERE id=report.id;
  INSERT INTO public.community_admin_audit(actor_id,action,target,details) VALUES(auth.uid(),'report.dismiss',report.id::text,jsonb_build_object('reason',note));RETURN;
 END IF;
 IF decision IN ('hide','restore') THEN
  IF report.target_kind='message' THEN UPDATE public.community_messages SET moderation_hidden=(decision='hide') WHERE id=report.target_id;
  ELSIF report.target_kind='review' THEN UPDATE public.college_written_reviews SET moderation_hidden=(decision='hide') WHERE id=report.target_id;
  ELSE UPDATE public.community_suggestions SET moderation_hidden=(decision='hide') WHERE id=report.target_id;END IF;
 ELSIF decision IN ('mute','suspend') THEN
  IF subject=auth.uid() OR EXISTS(SELECT 1 FROM public.profiles WHERE id=subject AND role='admin') THEN RAISE EXCEPTION 'An administrator cannot be restricted through this workflow';END IF;
  expiry=now()+CASE WHEN decision='mute' THEN interval '24 hours' ELSE interval '7 days' END;
  IF decision='mute' THEN UPDATE public.profiles SET community_muted_until=expiry WHERE id=subject;
  ELSE UPDATE public.profiles SET community_suspended_until=expiry WHERE id=subject;END IF;
 END IF;
 INSERT INTO public.community_decisions(report_id,subject_id,actor_id,action,reason,expires_at) VALUES(report.id,subject,auth.uid(),decision,note,expiry);
 UPDATE public.community_reports SET status='resolved' WHERE id=report.id;
 INSERT INTO public.community_admin_audit(actor_id,action,target,details) VALUES(auth.uid(),'report.'||decision,report.id::text,jsonb_build_object('reason',note));
END;$$;
REVOKE ALL ON FUNCTION public.community_decide_report(uuid,text,text) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_decide_report(uuid,text,text) TO authenticated;

CREATE FUNCTION public.community_appeal(target_decision uuid,explanation text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR length(trim(coalesce(explanation,''))) NOT BETWEEN 10 AND 1500 OR NOT EXISTS(SELECT 1 FROM public.community_decisions WHERE id=target_decision AND subject_id=auth.uid() AND action<>'dismiss') THEN RAISE EXCEPTION 'Choose your own decision and explain the appeal';END IF;
 INSERT INTO public.community_appeals(decision_id,author_id,body) VALUES(target_decision,auth.uid(),trim(explanation)) ON CONFLICT(decision_id) DO NOTHING;
END;$$;
REVOKE ALL ON FUNCTION public.community_appeal(uuid,text) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_appeal(uuid,text) TO authenticated;
CREATE FUNCTION public.community_resolve_appeal(target_appeal uuid,overturn boolean,note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE appeal public.community_appeals;decision public.community_decisions;report public.community_reports;
BEGIN
 PERFORM public.community_admin_required();IF length(trim(coalesce(note,''))) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Give a decision reason';END IF;
 SELECT * INTO appeal FROM public.community_appeals WHERE id=target_appeal FOR UPDATE;IF NOT FOUND OR appeal.status<>'open' THEN RAISE EXCEPTION 'Open appeal not found';END IF;
 SELECT * INTO decision FROM public.community_decisions WHERE id=appeal.decision_id;
 IF overturn THEN
  IF decision.action='mute' THEN UPDATE public.profiles SET community_muted_until=NULL WHERE id=decision.subject_id AND community_muted_until=decision.expires_at;
  ELSIF decision.action='suspend' THEN UPDATE public.profiles SET community_suspended_until=NULL WHERE id=decision.subject_id AND community_suspended_until=decision.expires_at;
  ELSIF decision.action='hide' THEN SELECT * INTO report FROM public.community_reports WHERE id=decision.report_id;
   IF report.target_kind='message' THEN UPDATE public.community_messages SET moderation_hidden=false WHERE id=report.target_id;
   ELSIF report.target_kind='review' THEN UPDATE public.college_written_reviews SET moderation_hidden=false WHERE id=report.target_id;
   ELSE UPDATE public.community_suggestions SET moderation_hidden=false WHERE id=report.target_id;END IF;
  END IF;
 END IF;
 UPDATE public.community_appeals SET status=CASE WHEN overturn THEN 'overturned' ELSE 'upheld' END,response=note WHERE id=appeal.id;
 INSERT INTO public.community_admin_audit(actor_id,action,target,details) VALUES(auth.uid(),'appeal.resolve',appeal.id::text,jsonb_build_object('overturned',overturn,'reason',note));
END;$$;
REVOKE ALL ON FUNCTION public.community_resolve_appeal(uuid,boolean,text) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_resolve_appeal(uuid,boolean,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.college_written_review_feed(target_college text,offset_count integer DEFAULT 0)
RETURNS TABLE(id uuid,college_id text,author_name text,author_kind text,title text,body text,updated_at timestamptz,mine boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT r.id,r.college_id,p.display_name,public.college_reviewer_kind(r.author_id,r.college_id),r.title,r.body,r.updated_at,coalesce(r.author_id=auth.uid(),false)
 FROM public.college_written_reviews r JOIN public.profiles p ON p.id=r.author_id
 WHERE NOT r.moderation_hidden AND r.college_id=target_college AND public.college_reviewer_kind(r.author_id,r.college_id) IS NOT NULL
 ORDER BY r.updated_at DESC,r.id LIMIT 21 OFFSET least(greatest(coalesce(offset_count,0),0),10000);
$$;

create or replace function public.ranked_suggestions() returns table(id uuid,body text,author_name text,created_at timestamptz,upvotes bigint,downvotes bigint,score bigint,my_vote integer)
language sql stable security definer set search_path = '' as $$
 select s.id,s.body,s.author_name,s.created_at,
 count(*) filter(where v.value=1) as upvotes,count(*) filter(where v.value=-1) as downvotes,
 coalesce(sum(v.value),0) as score,coalesce(max(v.value) filter(where v.voter_id=auth.uid()),0)::integer as my_vote
 from public.community_suggestions s left join public.community_suggestion_votes v on v.suggestion_id=s.id
 WHERE NOT s.moderation_hidden group by s.id order by score desc,upvotes desc,s.created_at asc,s.id asc limit 100;
$$;
