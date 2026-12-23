ALTER TABLE public.community_events ADD COLUMN show_time boolean NOT NULL DEFAULT false;

CREATE FUNCTION public.community_save_event_card(input jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE target uuid;
BEGIN
 target=public.community_save_event(input);
 UPDATE public.community_events SET show_time=coalesce((input->>'show_time')::boolean,false)
 WHERE id=target AND author_id=auth.uid();
 RETURN target;
END;$$;
REVOKE ALL ON FUNCTION public.community_save_event_card(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_save_event_card(jsonb) TO authenticated;
