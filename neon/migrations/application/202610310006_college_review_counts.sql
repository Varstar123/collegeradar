-- Count the same publicly visible population as college_written_review_feed,
-- independently of its 21-row pagination limit. Never expose author identities.
CREATE FUNCTION public.college_written_review_counts(target_college text)
RETURNS TABLE(total bigint,students bigint,alumni bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH visible AS (
  SELECT public.college_reviewer_kind(r.author_id,r.college_id) AS kind
  FROM public.college_written_reviews r
  WHERE r.college_id=target_college AND NOT r.moderation_hidden
 ) SELECT count(*),count(*) FILTER(WHERE kind='student'),count(*) FILTER(WHERE kind='alumni')
 FROM visible WHERE kind IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.college_written_review_counts(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.college_written_review_counts(text) TO anon,authenticated;
