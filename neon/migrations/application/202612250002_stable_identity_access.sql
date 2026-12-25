-- Reading a session must not invalidate that session's community caches.
-- Only an email or verification-state change requires permission invalidation.
DROP TRIGGER community_email_changed ON auth.users;
CREATE TRIGGER community_email_changed
AFTER UPDATE OF email,email_confirmed_at ON auth.users
FOR EACH ROW WHEN (
 OLD.email IS DISTINCT FROM NEW.email OR
 (OLD.email_confirmed_at IS NOT NULL) IS DISTINCT FROM (NEW.email_confirmed_at IS NOT NULL)
) EXECUTE FUNCTION public.community_email_changed();
