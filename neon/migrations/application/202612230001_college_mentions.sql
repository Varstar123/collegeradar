-- Mentions are shared events, not a writable list of recipient accounts.
ALTER TABLE public.community_messages ADD COLUMN mentioned_colleges text[] NOT NULL DEFAULT '{}';
GRANT INSERT (mentioned_colleges) ON public.community_messages TO authenticated;
CREATE TABLE public.community_mention_reads (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 message_id uuid NOT NULL REFERENCES public.community_messages(id) ON DELETE CASCADE,
 PRIMARY KEY(user_id,message_id)
);
ALTER TABLE public.community_mention_reads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_mention_reads FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT ON public.community_mention_reads TO authenticated;
CREATE POLICY "Own mention receipts" ON public.community_mention_reads FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY "Acknowledge accessible college mentions" ON public.community_mention_reads FOR INSERT TO authenticated WITH CHECK(
 user_id=auth.uid() AND public.community_active(false) AND EXISTS(
 SELECT 1 FROM public.community_messages m JOIN public.profiles p ON p.id=auth.uid()
 WHERE m.id=message_id AND p.role IN ('student','faculty') AND p.college_id=ANY(m.mentioned_colleges)
 AND m.author_id<>auth.uid() AND NOT m.moderation_hidden AND public.can_read_community_space(m.space,m.college_id)));
CREATE INDEX community_mentions_lookup ON public.community_messages USING gin(mentioned_colleges);
CREATE FUNCTION public.prepare_college_mentions() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF cardinality(NEW.mentioned_colleges)>3 OR array_ndims(NEW.mentioned_colleges)>1 OR array_position(NEW.mentioned_colleges,NULL) IS NOT NULL THEN RAISE EXCEPTION 'Choose up to three colleges'; END IF;
 IF cardinality(NEW.mentioned_colleges)>0 THEN
  IF NEW.space NOT IN ('global','intercollege') OR NOT public.community_active(true) THEN RAISE EXCEPTION 'Mentions unavailable'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
  IF EXISTS(SELECT 1 FROM unnest(NEW.mentioned_colleges) x WHERE NOT EXISTS(SELECT 1 FROM public.colleges c WHERE c.id=x AND c.published)) THEN RAISE EXCEPTION 'College unavailable'; END IF;
  IF EXISTS(SELECT 1 FROM public.community_messages m WHERE m.author_id=auth.uid() AND cardinality(m.mentioned_colleges)>0 AND m.created_at>now()-interval '1 minute') THEN RAISE EXCEPTION 'Wait one minute between college mentions'; END IF;
  NEW.mentioned_colleges=ARRAY(SELECT DISTINCT x FROM unnest(NEW.mentioned_colleges) x);
 END IF;
 RETURN NEW;
END;$$;
REVOKE ALL ON FUNCTION public.prepare_college_mentions() FROM PUBLIC;
CREATE TRIGGER prepare_college_mentions BEFORE INSERT ON public.community_messages FOR EACH ROW EXECUTE FUNCTION public.prepare_college_mentions();
