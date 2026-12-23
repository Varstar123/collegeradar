-- Bind moderation restores to their actual decision, so an old appeal cannot
-- undo a newer, independent moderation action.
ALTER TABLE public.community_messages ADD COLUMN moderation_decision_id uuid REFERENCES public.community_decisions(id);
ALTER TABLE public.college_written_reviews ADD COLUMN moderation_decision_id uuid REFERENCES public.community_decisions(id);
ALTER TABLE public.community_suggestions ADD COLUMN moderation_decision_id uuid REFERENCES public.community_decisions(id);
ALTER TABLE public.community_suggestions ADD COLUMN status text NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','reviewing','planned','in-progress','shipped','declined'));
ALTER TABLE public.community_suggestions ADD COLUMN admin_reply text NOT NULL DEFAULT '' CHECK(length(admin_reply)<=1000);
CREATE FUNCTION public.community_suggestion_status(target uuid,new_status text,response text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM public.community_admin_required();
 IF new_status IS NULL OR new_status NOT IN ('submitted','reviewing','planned','in-progress','shipped','declined') OR response IS NULL OR length(response)>1000 OR (new_status='declined' AND length(trim(response))<5) THEN RAISE EXCEPTION 'Choose a status and explain declined ideas';END IF;
 UPDATE public.community_suggestions SET status=new_status,admin_reply=trim(response) WHERE id=target;
 IF NOT FOUND THEN RAISE EXCEPTION 'Suggestion not found';END IF;
 INSERT INTO public.community_admin_audit(actor_id,action,target,details) VALUES(auth.uid(),'suggestion.status',target::text,jsonb_build_object('status',new_status));
END;$$;
REVOKE ALL ON FUNCTION public.community_suggestion_status(uuid,text,text) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_suggestion_status(uuid,text,text) TO authenticated;
DROP FUNCTION public.ranked_suggestions();
CREATE FUNCTION public.ranked_suggestions() RETURNS TABLE(id uuid,body text,author_name text,created_at timestamptz,upvotes bigint,downvotes bigint,score bigint,my_vote integer,status text,admin_reply text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT s.id,s.body,s.author_name,s.created_at,count(*) FILTER(WHERE v.value=1),count(*) FILTER(WHERE v.value=-1),coalesce(sum(v.value),0),coalesce(max(v.value) FILTER(WHERE v.voter_id=auth.uid()),0)::integer,s.status,s.admin_reply
 FROM public.community_suggestions s LEFT JOIN public.community_suggestion_votes v ON v.suggestion_id=s.id WHERE NOT s.moderation_hidden GROUP BY s.id ORDER BY coalesce(sum(v.value),0) DESC,count(*) FILTER(WHERE v.value=1) DESC,s.created_at,s.id LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.ranked_suggestions() FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.ranked_suggestions() TO anon,authenticated;

CREATE OR REPLACE FUNCTION public.community_decide_report(target_report uuid,decision text,note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE report public.community_reports;subject uuid;expiry timestamptz;decision_id uuid:=gen_random_uuid();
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
 expiry=CASE WHEN decision='mute' THEN now()+interval '24 hours' WHEN decision='suspend' THEN now()+interval '7 days' ELSE NULL END;
 INSERT INTO public.community_decisions(id,report_id,subject_id,actor_id,action,reason,expires_at) VALUES(decision_id,report.id,subject,auth.uid(),decision,note,expiry);
 IF decision IN ('hide','restore') THEN
  IF report.target_kind='message' THEN UPDATE public.community_messages SET moderation_hidden=(decision='hide'),moderation_decision_id=decision_id WHERE id=report.target_id;
  ELSIF report.target_kind='review' THEN UPDATE public.college_written_reviews SET moderation_hidden=(decision='hide'),moderation_decision_id=decision_id WHERE id=report.target_id;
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
   ELSE UPDATE public.community_suggestions SET moderation_hidden=false,moderation_decision_id=NULL WHERE id=report.target_id AND moderation_decision_id=decision.id;END IF;
  END IF;
 END IF;
 UPDATE public.community_appeals SET status=CASE WHEN overturn THEN 'overturned' ELSE 'upheld' END,response=note WHERE id=appeal.id;
 INSERT INTO public.community_admin_audit(actor_id,action,target,details) VALUES(auth.uid(),'appeal.resolve',appeal.id::text,jsonb_build_object('overturned',overturn,'reason',note));
END;$$;

CREATE OR REPLACE FUNCTION public.community_admin_change(operation text,input jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE target uuid;changed integer;reason text:=trim(coalesce(input->>'reason',''));
BEGIN
 PERFORM public.community_admin_required();
 IF jsonb_typeof(input)<>'object' THEN RAISE EXCEPTION 'Invalid input';END IF;
 IF operation='college' THEN
  IF length(trim(coalesce(input->>'name',''))) NOT BETWEEN 3 AND 200 OR length(trim(coalesce(input->>'district',''))) NOT BETWEEN 1 AND 100 OR length(trim(coalesce(input->>'type',''))) NOT BETWEEN 1 AND 80 OR coalesce(input->>'url','') !~ '^https?://[^[:space:]]+$' OR length(input->>'url')>1000 THEN RAISE EXCEPTION 'Enter valid college details and website URL';END IF;
  IF length(coalesce(input->>'overview',''))>4000 OR length(coalesce(input->>'address',''))>500 OR length(coalesce(input->>'contact_email',''))>254 OR (coalesce(input->>'contact_email','')<>'' AND input->>'contact_email' !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') THEN RAISE EXCEPTION 'Check the overview, address and email';END IF;
  IF input->>'btech_course_count' IS NOT NULL AND ((input->>'btech_course_count')::integer NOT BETWEEN 0 AND 100) THEN RAISE EXCEPTION 'Invalid course count';END IF;
  UPDATE public.colleges SET name=trim(input->>'name'),district=trim(input->>'district'),type=trim(input->>'type'),url=input->>'url',overview=coalesce(input->>'overview',''),address=coalesce(input->>'address',''),contact_email=coalesce(input->>'contact_email',''),btech_course_count=(input->>'btech_course_count')::integer,published=coalesce((input->>'published')::boolean,false) WHERE id=input->>'id';
  IF NOT FOUND THEN RAISE EXCEPTION 'College not found';END IF;
 ELSIF operation='restrict' THEN
  target=(input->>'id')::uuid;
  IF target=auth.uid() OR EXISTS(SELECT 1 FROM public.profiles WHERE id=target AND role='admin') THEN RAISE EXCEPTION 'Administrator access cannot be suspended here';END IF;
  IF length(reason) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Give a reason of 5-500 characters';END IF;
  UPDATE public.profiles SET community_suspended_until=CASE WHEN (input->>'blocked')::boolean THEN now()+interval '7 days' ELSE NULL END WHERE id=target;
  IF NOT FOUND THEN RAISE EXCEPTION 'Account not found';END IF;
 ELSIF operation='message' THEN
  IF length(reason) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Give a reason of 5-500 characters';END IF;
  UPDATE public.community_messages SET moderation_hidden=(input->>'removed')::boolean,moderation_decision_id=NULL WHERE id=(input->>'id')::uuid;
  IF NOT FOUND THEN RAISE EXCEPTION 'Message not found';END IF;
 ELSIF operation='prompt' THEN
  target=coalesce(nullif(input->>'id','')::uuid,gen_random_uuid());
  IF length(trim(coalesce(input->>'label',''))) NOT BETWEEN 2 AND 60 OR length(trim(coalesce(input->>'text',''))) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Invalid prompt';END IF;
  IF NOT EXISTS(SELECT 1 FROM public.community_suggestion_prompts WHERE id=target) AND (SELECT count(*) FROM public.community_suggestion_prompts)>=30 THEN RAISE EXCEPTION 'Use up to 30 prompts';END IF;
  INSERT INTO public.community_suggestion_prompts(id,label,text) VALUES(target,trim(input->>'label'),trim(input->>'text')) ON CONFLICT(id) DO UPDATE SET label=excluded.label,text=excluded.text;
 ELSIF operation='remove-prompt' THEN DELETE FROM public.community_suggestion_prompts WHERE id=(input->>'id')::uuid;
 ELSIF operation='update' THEN
  target=coalesce(nullif(input->>'id','')::uuid,gen_random_uuid());
  IF length(trim(coalesce(input->>'title',''))) NOT BETWEEN 3 AND 160 OR length(trim(coalesce(input->>'body',''))) NOT BETWEEN 5 AND 4000 THEN RAISE EXCEPTION 'Invalid announcement';END IF;
  INSERT INTO public.community_announcements(id,title,body,author_id,published) VALUES(target,trim(input->>'title'),trim(input->>'body'),auth.uid(),coalesce((input->>'published')::boolean,false)) ON CONFLICT(id) DO UPDATE SET title=excluded.title,body=excluded.body,published=excluded.published,updated_at=now();
 ELSIF operation='remove-update' THEN DELETE FROM public.community_announcements WHERE id=(input->>'id')::uuid;
 ELSIF operation='publisher' THEN
  target=(input->>'id')::uuid;
  IF length(reason) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Give the verification decision reason';END IF;
  IF NOT EXISTS(SELECT 1 FROM public.profiles p JOIN auth.users u ON u.id=p.id WHERE p.id=target AND p.role='faculty' AND p.college_id=input->>'college' AND u.email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'A confirmed faculty account for this college is required';END IF;
  IF (input->>'enabled')::boolean THEN INSERT INTO public.community_publisher_grants(user_id,college_id,granted_by,expires_at) VALUES(target,input->>'college',auth.uid(),now()+interval '180 days') ON CONFLICT(user_id,college_id) DO UPDATE SET granted_by=auth.uid(),granted_at=now(),expires_at=now()+interval '180 days';
  ELSE DELETE FROM public.community_publisher_grants WHERE user_id=target AND college_id=input->>'college';END IF;
 ELSE RAISE EXCEPTION 'Unknown admin action';END IF;
 INSERT INTO public.community_admin_audit(actor_id,action,target,details) VALUES(auth.uid(),operation,coalesce(input->>'id',target::text),jsonb_build_object('reason',reason));
END;$$;
