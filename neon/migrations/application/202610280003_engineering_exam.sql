-- Private, server-owned guest attempts. Browser roles must never read answer mappings.
CREATE TABLE IF NOT EXISTS public.engineering_exam_attempts (
 owner_hash text PRIMARY KEY CHECK (owner_hash ~ '^[a-f0-9]{64}$'),
 payload jsonb NOT NULL CHECK (jsonb_typeof(payload)='object'),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.engineering_exam_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.engineering_exam_attempts FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS engineering_exam_attempts_updated_idx ON public.engineering_exam_attempts(updated_at);
