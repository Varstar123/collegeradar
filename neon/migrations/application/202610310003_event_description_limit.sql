-- Keep existing descriptions intact; enforce the new limit when text is created or edited.
CREATE FUNCTION public.community_limit_event_description() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF char_length(NEW.description)>2000 THEN
  RAISE EXCEPTION 'Use at most 2,000 characters for the event description.' USING ERRCODE='22001';
 END IF;
 RETURN NEW;
END;$$;
CREATE TRIGGER limit_event_description BEFORE INSERT OR UPDATE OF description ON public.community_events
FOR EACH ROW EXECUTE FUNCTION public.community_limit_event_description();
