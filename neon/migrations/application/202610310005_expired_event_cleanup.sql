-- Private, retryable storage-deletion outbox. Event rows are removed in the same
-- transaction that enqueues their unshared media, so failed storage calls cannot
-- bring expired events back or lose track of objects needing removal.
CREATE TABLE public.community_event_media_deletions(
 asset_id uuid PRIMARY KEY,object_key text NOT NULL,
 attempts integer NOT NULL DEFAULT 0,next_attempt_at timestamptz NOT NULL DEFAULT now(),
 lease_token uuid,leased_until timestamptz,created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.community_event_media_deletions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_event_media_deletions FROM PUBLIC,anon,authenticated;
CREATE INDEX community_event_cleanup_schedule ON public.community_events(ends_at,id);

CREATE OR REPLACE FUNCTION public.community_can_read_event(target uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.community_events e WHERE e.id=target AND e.deleted_at IS NULL AND e.ends_at>now() AND (
 (public.community_active(false) AND (public.is_account_admin() OR (e.author_id=auth.uid() AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role='student' AND p.college_id IS NOT NULL)))) OR
 (NOT e.moderation_hidden AND e.published_at IS NOT NULL AND e.status IN ('published','cancelled') AND (
 e.audience='public' OR (e.audience='college' AND public.can_read_campus(e.college_id)) OR
 (e.audience='students' AND public.community_active(false) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role='student' AND p.college_id IS NOT NULL))))));
$$;

CREATE FUNCTION public.community_purge_expired_events(batch_size integer DEFAULT 200) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE targets uuid[];assets uuid[];removed integer;
BEGIN
 targets=ARRAY(SELECT id FROM public.community_events WHERE ends_at<=now() ORDER BY ends_at,id LIMIT greatest(1,least(coalesce(batch_size,200),500)) FOR UPDATE SKIP LOCKED);
 IF cardinality(targets)=0 THEN RETURN 0;END IF;
 assets=ARRAY(SELECT asset_id FROM public.community_event_images WHERE event_id=ANY(targets) UNION SELECT poster_id FROM public.community_events WHERE id=ANY(targets) AND poster_id IS NOT NULL);
 -- Expired content is no longer retained in report evidence. Moderation decisions
 -- and appeals remain for the account workflow, without the event's contents.
 UPDATE public.community_reports SET evidence=NULL,evidence_expires_at=now() WHERE target_kind='event' AND target_id=ANY(targets);
 DELETE FROM public.community_events WHERE id=ANY(targets);
 GET DIAGNOSTICS removed=ROW_COUNT;
 -- Existing FKs cascade event images, saves, reactions and revision history.
 WITH unused AS (
  DELETE FROM public.community_poster_assets a WHERE a.id=ANY(assets)
  AND NOT EXISTS(SELECT 1 FROM public.community_event_images i WHERE i.asset_id=a.id)
  AND NOT EXISTS(SELECT 1 FROM public.community_events e WHERE e.poster_id=a.id)
  RETURNING a.id,a.object_key
 ) INSERT INTO public.community_event_media_deletions(asset_id,object_key) SELECT id,object_key FROM unused ON CONFLICT(asset_id) DO NOTHING;
 RETURN removed;
END;$$;
REVOKE ALL ON FUNCTION public.community_purge_expired_events(integer) FROM PUBLIC,anon,authenticated;
