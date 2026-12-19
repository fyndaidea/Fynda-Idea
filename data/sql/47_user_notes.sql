-- Private notes a signed-in user keeps on any listing. Safe to re-run.
-- Run: psql $DATABASE_URL -f data/sql/47_user_notes.sql
CREATE TABLE IF NOT EXISTS public.user_notes (
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  item_key TEXT NOT NULL,
  body TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, item_key)
);
ALTER TABLE public.user_notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own notes" ON public.user_notes;
CREATE POLICY "Users manage own notes" ON public.user_notes FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
