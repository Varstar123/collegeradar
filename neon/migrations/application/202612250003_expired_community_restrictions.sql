-- Realtime query identities must stay stable across capability renewals.
-- Clear only the signed-in actor's expired flags; never accept a target account.
CREATE FUNCTION public.community_clear_expired_restrictions() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 UPDATE public.profiles SET
 community_muted_until=CASE WHEN community_muted_until<=now() THEN NULL ELSE community_muted_until END,
 community_suspended_until=CASE WHEN community_suspended_until<=now() THEN NULL ELSE community_suspended_until END
 WHERE id=auth.uid() AND
 (community_muted_until<=now() OR community_suspended_until<=now());
$$;
REVOKE ALL ON FUNCTION public.community_clear_expired_restrictions() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_clear_expired_restrictions() TO authenticated;
