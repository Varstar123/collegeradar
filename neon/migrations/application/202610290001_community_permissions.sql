ALTER TABLE public.profiles ADD COLUMN community_muted_until timestamptz;
ALTER TABLE public.profiles ADD COLUMN community_suspended_until timestamptz;
ALTER TABLE public.profiles ADD COLUMN community_access_version bigint NOT NULL DEFAULT 1;

CREATE FUNCTION public.community_active(contributing boolean DEFAULT false) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.profiles p JOIN auth.users u ON u.id=p.id
 WHERE p.id=auth.uid() AND u.email_confirmed_at IS NOT NULL
 AND (p.community_suspended_until IS NULL OR p.community_suspended_until<=now())
 AND (NOT contributing OR p.community_muted_until IS NULL OR p.community_muted_until<=now()));
$$;
REVOKE ALL ON FUNCTION public.community_active(boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_active(boolean) TO anon,authenticated;
CREATE OR REPLACE FUNCTION public.can_suggest() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT public.community_active(true); $$;
CREATE OR REPLACE FUNCTION public.can_read_campus(target_college text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.community_active(false) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND (p.role='admin' OR (p.role IN ('student','faculty') AND p.college_id=target_college)));
$$;
CREATE OR REPLACE FUNCTION public.can_read_community_space(target_space text,target_college text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN target_space='college' THEN public.can_read_campus(target_college)
 WHEN target_space='intercollege' THEN public.community_active(false) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND (p.role='admin' OR (p.role IN ('student','faculty') AND p.college_id IS NOT NULL)))
 WHEN target_space IN ('global','events','updates') THEN true ELSE false END;
$$;
CREATE POLICY "Active community contributors" ON public.community_messages AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK(public.community_active(true));

CREATE FUNCTION public.community_bump_access() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.role IS DISTINCT FROM OLD.role OR NEW.college_id IS DISTINCT FROM OLD.college_id OR NEW.community_muted_until IS DISTINCT FROM OLD.community_muted_until OR NEW.community_suspended_until IS DISTINCT FROM OLD.community_suspended_until THEN
 NEW.community_access_version=OLD.community_access_version+1;
 END IF;RETURN NEW;
END;$$;
CREATE TRIGGER community_access_changed BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.community_bump_access();
ALTER TABLE cr_live.members ADD COLUMN suspended_until timestamptz;
ALTER TABLE cr_live.members ADD COLUMN access_version bigint NOT NULL DEFAULT 1;
ALTER TABLE cr_live.members ADD COLUMN email_verified boolean NOT NULL DEFAULT false;
CREATE OR REPLACE FUNCTION cr_live.sync_member() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF tg_op='DELETE' THEN DELETE FROM cr_live.members WHERE id=old.id;RETURN old;END IF;
 INSERT INTO cr_live.members(id,role,college_id,suspended_until,access_version,email_verified) SELECT new.id,new.role,new.college_id,new.community_suspended_until,new.community_access_version,u.email_confirmed_at IS NOT NULL FROM auth.users u WHERE u.id=new.id
 ON CONFLICT(id) DO UPDATE SET role=excluded.role,college_id=excluded.college_id,suspended_until=excluded.suspended_until,access_version=excluded.access_version,email_verified=excluded.email_verified;RETURN new;
END;$$;
UPDATE cr_live.members m SET suspended_until=p.community_suspended_until,access_version=p.community_access_version,email_verified=u.email_confirmed_at IS NOT NULL FROM public.profiles p JOIN auth.users u ON u.id=p.id WHERE p.id=m.id;
CREATE FUNCTION public.community_email_changed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN UPDATE public.profiles SET community_access_version=community_access_version+1 WHERE id=NEW.id;RETURN NEW;END;$$;
CREATE TRIGGER community_email_changed AFTER UPDATE OF email,email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.community_email_changed();

CREATE TABLE public.community_publisher_grants (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 college_id text NOT NULL REFERENCES public.colleges(id),
 granted_by uuid NOT NULL REFERENCES public.profiles(id),
 granted_at timestamptz NOT NULL DEFAULT now(),expires_at timestamptz NOT NULL,
 PRIMARY KEY(user_id,college_id),CHECK(expires_at>granted_at)
);
ALTER TABLE public.community_publisher_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_publisher_grants FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.community_publisher_grants TO authenticated;
CREATE POLICY "Read own publisher grants" ON public.community_publisher_grants FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_account_admin());
CREATE FUNCTION public.community_can_publish(target_college text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.community_active(true) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND (p.role='admin' OR (p.role='faculty' AND p.college_id=target_college AND EXISTS(SELECT 1 FROM public.community_publisher_grants g WHERE g.user_id=p.id AND g.college_id=target_college AND g.expires_at>now()))));
$$;
REVOKE ALL ON FUNCTION public.community_can_publish(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_can_publish(text) TO authenticated;
CREATE FUNCTION public.community_grant_changed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN UPDATE public.profiles SET community_access_version=community_access_version+1 WHERE id=coalesce(NEW.user_id,OLD.user_id);RETURN coalesce(NEW,OLD);END;$$;
CREATE TRIGGER community_grant_changed AFTER INSERT OR UPDATE OR DELETE ON public.community_publisher_grants FOR EACH ROW EXECUTE FUNCTION public.community_grant_changed();
