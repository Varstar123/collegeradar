ALTER TABLE public.colleges ADD COLUMN overview text NOT NULL DEFAULT '' CHECK(length(overview)<=4000);
ALTER TABLE public.colleges ADD COLUMN address text NOT NULL DEFAULT '' CHECK(length(address)<=500);
ALTER TABLE public.colleges ADD COLUMN contact_email text NOT NULL DEFAULT '' CHECK(length(contact_email)<=254);
ALTER TABLE public.community_messages ADD COLUMN moderation_hidden boolean NOT NULL DEFAULT false;
CREATE POLICY "Visible community messages" ON public.community_messages AS RESTRICTIVE FOR SELECT USING(NOT moderation_hidden);
CREATE TABLE public.community_admin_audit(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),actor_id uuid NOT NULL REFERENCES public.profiles(id),action text NOT NULL,target text,created_at timestamptz NOT NULL DEFAULT now(),details jsonb NOT NULL DEFAULT '{}');
CREATE TABLE public.community_suggestion_prompts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),label text NOT NULL CHECK(length(trim(label)) BETWEEN 2 AND 60),text text NOT NULL CHECK(length(trim(text)) BETWEEN 5 AND 500),created_at timestamptz NOT NULL DEFAULT now());
INSERT INTO public.community_suggestion_prompts(label,text) VALUES ('Compare colleges','Add a side-by-side college comparison with fees, courses and student ratings.'),('Campus photos','Let verified students share recent campus photos and facility updates.'),('Admission reminders','Add reminders for important admission dates and application deadlines.');
CREATE TABLE public.community_announcements(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL CHECK(length(trim(title)) BETWEEN 3 AND 160),body text NOT NULL CHECK(length(trim(body)) BETWEEN 5 AND 4000),author_id uuid NOT NULL REFERENCES public.profiles(id),published boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.community_admin_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_suggestion_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_announcements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_admin_audit,public.community_suggestion_prompts,public.community_announcements FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.community_suggestion_prompts,public.community_announcements TO anon,authenticated;
CREATE POLICY "Public idea prompts" ON public.community_suggestion_prompts FOR SELECT USING(true);
CREATE POLICY "Published notices" ON public.community_announcements FOR SELECT USING(published);
CREATE FUNCTION public.community_admin_required() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN IF NOT public.community_active(true) OR NOT public.is_account_admin() THEN RAISE EXCEPTION 'Administrator access required';END IF;END;$$;
REVOKE ALL ON FUNCTION public.community_admin_required() FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.community_admin_workspace() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 PERFORM public.community_admin_required();
 INSERT INTO public.community_admin_audit(actor_id,action) VALUES(auth.uid(),'workspace.read');
 SELECT jsonb_build_object('version',1,'local',false,
 'colleges',coalesce((SELECT jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'district',c.district,'type',c.type,'url',c.url,'btech_course_count',c.btech_course_count,'overview',c.overview,'address',c.address,'contact_email',c.contact_email,'published',c.published) ORDER BY c.name) FROM public.colleges c),'[]'::jsonb),
 'users',coalesce((SELECT jsonb_agg(x) FROM (SELECT p.id,p.display_name AS name,u.email,p.account_kind AS kind,p.college_id AS college,p.created_at AS last_seen,coalesce(p.community_suspended_until>now(),false) AS blocked FROM public.profiles p JOIN auth.users u ON u.id=p.id ORDER BY p.created_at DESC LIMIT 200)x),'[]'::jsonb),
 'messages',coalesce((SELECT jsonb_agg(x) FROM (SELECT id,author_id,author_name,author_role,body,space,created_at FROM public.community_messages ORDER BY created_at DESC LIMIT 200)x),'[]'::jsonb),
 'removed_messages',coalesce((SELECT jsonb_agg(id) FROM public.community_messages WHERE moderation_hidden),'[]'::jsonb),
 'prompts',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'label',label,'text',text) ORDER BY created_at) FROM public.community_suggestion_prompts),'[]'::jsonb),
 'updates',coalesce((SELECT jsonb_agg(x) FROM (SELECT a.id,a.title,a.body,a.published,a.created_at,a.updated_at,p.display_name AS author FROM public.community_announcements a JOIN public.profiles p ON p.id=a.author_id ORDER BY a.updated_at DESC LIMIT 100)x),'[]'::jsonb),
 'reactions','{}'::jsonb,'votes','{}'::jsonb,'college_reviews','[]'::jsonb)
 INTO result;RETURN result;
END;$$;
REVOKE ALL ON FUNCTION public.community_admin_workspace() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_admin_workspace() TO authenticated;

CREATE FUNCTION public.community_admin_change(operation text,input jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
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
  UPDATE public.community_messages SET moderation_hidden=(input->>'removed')::boolean WHERE id=(input->>'id')::uuid;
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
REVOKE ALL ON FUNCTION public.community_admin_change(text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_admin_change(text,jsonb) TO authenticated;
REVOKE SELECT ON public.community_announcements FROM anon,authenticated;
CREATE FUNCTION public.community_public_content() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('prompts',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'label',label,'text',text) ORDER BY created_at) FROM public.community_suggestion_prompts),'[]'::jsonb),'updates',coalesce((SELECT jsonb_agg(x) FROM (SELECT a.id,a.title,a.body,a.created_at,a.updated_at,p.display_name AS author FROM public.community_announcements a JOIN public.profiles p ON p.id=a.author_id WHERE a.published ORDER BY a.updated_at DESC LIMIT 20)x),'[]'::jsonb));
$$;
REVOKE ALL ON FUNCTION public.community_public_content() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_public_content() TO anon,authenticated;

CREATE OR REPLACE FUNCTION cr_live.sync_message() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF tg_op='DELETE' THEN DELETE FROM cr_live.messages WHERE id=old.id;RETURN old;END IF;
 IF new.moderation_hidden THEN DELETE FROM cr_live.messages WHERE id=new.id;RETURN new;END IF;
 INSERT INTO cr_live.messages(id,created_at,space,college_id) VALUES(new.id,new.created_at,new.space,new.college_id) ON CONFLICT(id) DO UPDATE SET created_at=excluded.created_at,space=excluded.space,college_id=excluded.college_id;RETURN new;
END;$$;
CREATE OR REPLACE FUNCTION public.can_interact_message(target uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.can_suggest() AND EXISTS(SELECT 1 FROM public.community_messages m WHERE m.id=target AND NOT m.moderation_hidden AND public.can_read_community_space(m.space,m.college_id));
$$;

create or replace function public.message_reaction_summary(targets uuid[]) returns table(message_id uuid,reaction text,count bigint,mine boolean)
language sql stable security definer set search_path = '' as $$
 select r.message_id,r.reaction,count(*),bool_or(r.user_id=auth.uid()) from public.community_reactions r join public.community_messages m on m.id=r.message_id
 where NOT m.moderation_hidden AND m.id=any(targets[1:100]) and public.can_read_community_space(m.space,m.college_id) group by r.message_id,r.reaction;
$$;
create or replace function public.message_poll_summary(targets uuid[]) returns table(message_id uuid,option smallint,count bigint,mine boolean)
language sql stable security definer set search_path = '' as $$
 select v.message_id,v.option,count(*),bool_or(v.user_id=auth.uid()) from public.community_poll_votes v join public.community_messages m on m.id=v.message_id
 where NOT m.moderation_hidden AND m.id=any(targets[1:100]) and public.can_read_community_space(m.space,m.college_id) group by v.message_id,v.option;
$$;
