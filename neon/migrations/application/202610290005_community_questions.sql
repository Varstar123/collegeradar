CREATE TABLE public.community_topics(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),root_id uuid NOT NULL UNIQUE REFERENCES public.community_messages(id) ON DELETE CASCADE,author_id uuid NOT NULL REFERENCES public.profiles(id),title text NOT NULL CHECK(length(trim(title)) BETWEEN 10 AND 140),tag text NOT NULL CHECK(tag IN ('admissions','courses','fees','campus-life','career-guidance')),college_id text REFERENCES public.colleges(id),accepted_message_id uuid REFERENCES public.community_messages(id) ON DELETE SET NULL,created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.community_messages ADD COLUMN topic_id uuid REFERENCES public.community_topics(id) ON DELETE SET NULL;
ALTER TABLE public.community_messages ADD COLUMN thread_root_id uuid REFERENCES public.community_messages(id) ON DELETE SET NULL;
CREATE INDEX community_topic_messages ON public.community_messages(topic_id,created_at,id);
CREATE INDEX community_topic_feed ON public.community_topics(created_at DESC,id DESC);
CREATE INDEX community_message_search ON public.community_messages USING gin(to_tsvector('simple',body));
CREATE TABLE public.community_topic_preferences(topic_id uuid NOT NULL REFERENCES public.community_topics(id) ON DELETE CASCADE,user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,saved boolean NOT NULL DEFAULT false,following boolean NOT NULL DEFAULT false,PRIMARY KEY(topic_id,user_id));
ALTER TABLE public.community_topics ENABLE ROW LEVEL SECURITY;ALTER TABLE public.community_topic_preferences ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_topics,public.community_topic_preferences FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.community_topics TO anon,authenticated;GRANT SELECT ON public.community_topic_preferences TO authenticated;
CREATE POLICY "Own question preferences" ON public.community_topic_preferences FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE FUNCTION public.community_can_read_topic(target uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.community_topics t JOIN public.community_messages m ON m.id=t.root_id WHERE t.id=target AND m.space='global' AND NOT m.moderation_hidden);
$$;
REVOKE ALL ON FUNCTION public.community_can_read_topic(uuid) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_can_read_topic(uuid) TO anon,authenticated;
CREATE POLICY "Public question topics" ON public.community_topics FOR SELECT USING(public.community_can_read_topic(id));
CREATE FUNCTION public.community_thread_metadata() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE parent public.community_messages;
BEGIN
 IF NEW.reply_to IS NOT NULL THEN
  SELECT * INTO parent FROM public.community_messages WHERE id=NEW.reply_to AND NOT moderation_hidden;
  IF NOT FOUND OR NOT public.can_read_community_space(parent.space,parent.college_id) OR parent.space<>NEW.space OR parent.college_id IS DISTINCT FROM NEW.college_id THEN RAISE EXCEPTION 'The original message is unavailable in this conversation';END IF;
  NEW.topic_id=parent.topic_id;NEW.thread_root_id=coalesce(parent.thread_root_id,parent.id);
 ELSE NEW.topic_id=NULL;NEW.thread_root_id=NULL;END IF;RETURN NEW;
END;$$;
CREATE TRIGGER zz_community_thread_metadata BEFORE INSERT ON public.community_messages FOR EACH ROW EXECUTE FUNCTION public.community_thread_metadata();
CREATE FUNCTION public.community_create_question(question_title text,question_body text,question_tag text,target_college text DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE root uuid;topic uuid;
BEGIN
 IF NOT public.community_active(true) THEN RAISE EXCEPTION 'An active confirmed account is required';END IF;
 IF length(trim(coalesce(question_title,''))) NOT BETWEEN 10 AND 140 OR length(trim(coalesce(question_body,''))) NOT BETWEEN 20 AND 1700 OR question_tag IS NULL OR question_tag NOT IN ('admissions','courses','fees','campus-life','career-guidance') THEN RAISE EXCEPTION 'Check the question title, details and topic';END IF;
 IF target_college IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.colleges WHERE id=target_college AND published) THEN RAISE EXCEPTION 'College unavailable';END IF;
 INSERT INTO public.community_messages(space,body) VALUES('global',trim(question_title)||E'\n'||trim(question_body)) RETURNING id INTO root;
 INSERT INTO public.community_topics(root_id,author_id,title,tag,college_id) VALUES(root,auth.uid(),trim(question_title),question_tag,target_college) RETURNING id INTO topic;
 UPDATE public.community_messages SET topic_id=topic,thread_root_id=root WHERE id=root;RETURN topic;
END;$$;
REVOKE ALL ON FUNCTION public.community_create_question(text,text,text,text) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_create_question(text,text,text,text) TO authenticated;
CREATE FUNCTION public.community_question_feed(search_text text DEFAULT '',tag_filter text DEFAULT '',before_time timestamptz DEFAULT NULL,before_id uuid DEFAULT NULL,selected_topic uuid DEFAULT NULL)
RETURNS TABLE(id uuid,root_id uuid,title text,tag text,college_id text,author_name text,body text,created_at timestamptz,accepted_message_id uuid,reply_count bigint,mine boolean,saved boolean,following boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT t.id,t.root_id,t.title,t.tag,t.college_id,m.author_name,m.body,t.created_at,
 CASE WHEN EXISTS(SELECT 1 FROM public.community_messages a WHERE a.id=t.accepted_message_id AND NOT a.moderation_hidden AND a.topic_id=t.id) THEN t.accepted_message_id ELSE NULL END,
 (SELECT count(*) FROM public.community_messages r WHERE r.topic_id=t.id AND r.id<>t.root_id AND NOT r.moderation_hidden),coalesce(t.author_id=auth.uid(),false),coalesce(p.saved,false),coalesce(p.following,false)
 FROM public.community_topics t JOIN public.community_messages m ON m.id=t.root_id LEFT JOIN public.community_topic_preferences p ON p.topic_id=t.id AND p.user_id=auth.uid()
 WHERE m.space='global' AND NOT m.moderation_hidden AND (selected_topic IS NULL OR t.id=selected_topic)
 AND (tag_filter='' OR t.tag=left(tag_filter,30)) AND (search_text='' OR to_tsvector('simple',m.body)@@plainto_tsquery('simple',left(search_text,100)) OR t.title ILIKE '%'||left(search_text,100)||'%')
 AND (before_time IS NULL OR (t.created_at,t.id)<(before_time,before_id)) ORDER BY t.created_at DESC,t.id DESC LIMIT 21;
$$;
REVOKE ALL ON FUNCTION public.community_question_feed(text,text,timestamptz,uuid,uuid) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_question_feed(text,text,timestamptz,uuid,uuid) TO anon,authenticated;
CREATE FUNCTION public.community_question_preference(target uuid,is_saved boolean,is_following boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.community_active(false) OR NOT public.community_can_read_topic(target) OR is_saved IS NULL OR is_following IS NULL THEN RAISE EXCEPTION 'Question unavailable';END IF;
 INSERT INTO public.community_topic_preferences(topic_id,user_id,saved,following) VALUES(target,auth.uid(),is_saved,is_following) ON CONFLICT(topic_id,user_id) DO UPDATE SET saved=excluded.saved,following=excluded.following;
END;$$;
REVOKE ALL ON FUNCTION public.community_question_preference(uuid,boolean,boolean) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_question_preference(uuid,boolean,boolean) TO authenticated;
CREATE FUNCTION public.community_question_answer(target uuid,answer uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE topic public.community_topics;
BEGIN
 IF NOT public.community_active(true) OR NOT public.community_can_read_topic(target) THEN RAISE EXCEPTION 'Question unavailable';END IF;
 SELECT * INTO topic FROM public.community_topics WHERE id=target FOR UPDATE;
 IF topic.author_id<>auth.uid() AND NOT public.is_account_admin() THEN RAISE EXCEPTION 'Only the question author or an administrator can choose an answer';END IF;
 IF answer IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.community_messages m WHERE m.id=answer AND m.topic_id=target AND m.id<>topic.root_id AND NOT m.moderation_hidden) THEN RAISE EXCEPTION 'Choose a visible reply to this question';END IF;
 UPDATE public.community_topics SET accepted_message_id=answer WHERE id=target;
END;$$;
REVOKE ALL ON FUNCTION public.community_question_answer(uuid,uuid) FROM PUBLIC;GRANT EXECUTE ON FUNCTION public.community_question_answer(uuid,uuid) TO authenticated;
