-- Shared institution mailboxes prove affiliation, not student/faculty occupation.
-- Only independently reviewed student-only domains may auto-grant a student role.
-- Faculty and other student claims use the existing administrator role workflow.
CREATE OR REPLACE FUNCTION public.verify_student_membership() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 UPDATE public.profiles p SET role='student',college_id=d.college_id
 FROM auth.users u,public.student_email_domains d
 WHERE p.id=auth.uid() AND u.id=p.id AND u.email_confirmed_at IS NOT NULL
 AND p.role='member' AND p.account_kind='student'
 AND lower(split_part(u.email,'@',2))=d.domain;
END;$$;
REVOKE ALL ON FUNCTION public.verify_student_membership() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_student_membership() TO authenticated;
