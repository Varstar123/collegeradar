-- Written experiences are separate from the enrollment-verified numeric survey.
CREATE FUNCTION public.college_reviewer_kind(target_author uuid,target_college text) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE
 WHEN p.role='student' AND p.account_kind='student' AND p.college_id=target_college THEN 'student'
 WHEN p.role='member' AND p.account_kind='alumni' AND EXISTS(
  SELECT 1 FROM public.college_email_domains d WHERE d.college_id=target_college AND d.domain=lower(split_part(u.email,'@',2))
 ) THEN 'alumni' END
 FROM public.profiles p JOIN auth.users u ON u.id=p.id
 WHERE p.id=target_author AND u.email_confirmed_at IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.college_reviewer_kind(uuid,text) FROM PUBLIC,anon,authenticated;

CREATE TABLE public.college_written_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
 college_id text NOT NULL REFERENCES public.colleges(id),
 title text NOT NULL CHECK(length(trim(title)) BETWEEN 5 AND 100),
 body text NOT NULL CHECK(length(trim(body)) BETWEEN 40 AND 2000),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(author_id,college_id)
);
CREATE INDEX college_written_reviews_feed ON public.college_written_reviews(college_id,updated_at DESC,id);
ALTER TABLE public.college_written_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.college_written_reviews FROM PUBLIC,anon,authenticated;
GRANT SELECT,DELETE ON public.college_written_reviews TO authenticated;
GRANT INSERT(college_id,title,body),UPDATE(title,body) ON public.college_written_reviews TO authenticated;
CREATE POLICY "Own written review" ON public.college_written_reviews FOR SELECT TO authenticated USING(author_id=auth.uid());
CREATE POLICY "Delete own written review" ON public.college_written_reviews FOR DELETE TO authenticated USING(author_id=auth.uid());
-- Eligibility is checked in a SECURITY DEFINER trigger without exposing the private helper.
CREATE POLICY "Insert own written review" ON public.college_written_reviews FOR INSERT TO authenticated WITH CHECK(author_id=auth.uid());
CREATE POLICY "Update own written review" ON public.college_written_reviews FOR UPDATE TO authenticated USING(author_id=auth.uid()) WITH CHECK(author_id=auth.uid());
CREATE FUNCTION public.prepare_college_written_review() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF public.college_reviewer_kind(auth.uid(),NEW.college_id) IS NULL THEN RAISE EXCEPTION 'A college-linked student or alumni account is required'; END IF;
 IF NEW.author_id<>auth.uid() THEN RAISE EXCEPTION 'Own review required'; END IF;
 IF TG_OP='UPDATE' AND (NEW.author_id<>OLD.author_id OR NEW.college_id<>OLD.college_id OR NEW.id<>OLD.id) THEN RAISE EXCEPTION 'Review identity cannot change'; END IF;
 NEW.title=trim(NEW.title);NEW.body=trim(NEW.body);NEW.updated_at=now();RETURN NEW;
END;$$;
CREATE TRIGGER prepare_college_written_review BEFORE INSERT OR UPDATE ON public.college_written_reviews FOR EACH ROW EXECUTE FUNCTION public.prepare_college_written_review();

CREATE FUNCTION public.college_written_review_feed(target_college text,offset_count integer DEFAULT 0)
RETURNS TABLE(id uuid,college_id text,author_name text,author_kind text,title text,body text,updated_at timestamptz,mine boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT r.id,r.college_id,p.display_name,public.college_reviewer_kind(r.author_id,r.college_id),r.title,r.body,r.updated_at,coalesce(r.author_id=auth.uid(),false)
 FROM public.college_written_reviews r JOIN public.profiles p ON p.id=r.author_id
 WHERE r.college_id=target_college AND public.college_reviewer_kind(r.author_id,r.college_id) IS NOT NULL
 ORDER BY r.updated_at DESC,r.id LIMIT 21 OFFSET least(greatest(coalesce(offset_count,0),0),10000);
$$;
REVOKE ALL ON FUNCTION public.college_written_review_feed(text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.college_written_review_feed(text,integer) TO anon,authenticated;
