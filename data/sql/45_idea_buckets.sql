-- Personal buckets: every user owns their buckets and keeps each idea in at most one of them.
-- Replaces the fixed stages in user_idea_progress, which is copied across and left untouched.
-- Safe to re-run: the copy only runs for users who have no buckets yet.
BEGIN;

CREATE TABLE IF NOT EXISTS public.idea_buckets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idea_buckets_user_name_uniq ON public.idea_buckets (user_id, lower(name));

CREATE TABLE IF NOT EXISTS public.idea_bucket_items (
  user_id uuid NOT NULL,
  idea_id uuid NOT NULL REFERENCES public.ideas(id) ON DELETE CASCADE,
  bucket_id uuid NOT NULL,
  moved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, idea_id),
  -- An item can only point at a bucket its own user owns.
  FOREIGN KEY (bucket_id, user_id) REFERENCES public.idea_buckets (id, user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idea_bucket_items_bucket_idx ON public.idea_bucket_items (bucket_id, moved_at DESC);
CREATE INDEX IF NOT EXISTS idea_bucket_items_idea_idx ON public.idea_bucket_items (idea_id);

ALTER TABLE public.idea_buckets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idea_bucket_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own idea buckets" ON public.idea_buckets;
CREATE POLICY "Users manage own idea buckets" ON public.idea_buckets FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Users manage own idea bucket items" ON public.idea_bucket_items;
CREATE POLICY "Users manage own idea bucket items" ON public.idea_bucket_items FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.idea_buckets, public.idea_bucket_items FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.idea_buckets, public.idea_bucket_items TO authenticated;

-- Carry existing stages over as buckets.
CREATE TEMP TABLE stage_map ON COMMIT DROP AS
SELECT p.user_id, p.idea_id, p.updated_at, CASE p.status
    WHEN 'To Review' THEN 'To review' WHEN 'Under Review' THEN 'In review' WHEN 'Potential' THEN 'Shortlisted'
    WHEN '🔥Ready for build' THEN 'Ready to build' WHEN 'Killed' THEN 'Rejected' ELSE p.status END AS bucket
FROM public.user_idea_progress p
WHERE NOT EXISTS (SELECT 1 FROM public.idea_buckets b WHERE b.user_id = p.user_id);

INSERT INTO public.idea_buckets (user_id, name, sort_order)
SELECT u.user_id, d.name, d.position
FROM (SELECT DISTINCT user_id FROM stage_map) u
CROSS JOIN (VALUES ('To review', 1), ('In review', 2), ('Shortlisted', 3), ('Ready to build', 4), ('Rejected', 5)) AS d(name, position)
ON CONFLICT DO NOTHING;

INSERT INTO public.idea_buckets (user_id, name, sort_order)
SELECT DISTINCT user_id, bucket, 100 FROM stage_map
ON CONFLICT DO NOTHING;

INSERT INTO public.idea_bucket_items (user_id, idea_id, bucket_id, moved_at)
SELECT m.user_id, m.idea_id, b.id, m.updated_at
FROM stage_map m JOIN public.idea_buckets b ON b.user_id = m.user_id AND lower(b.name) = lower(m.bucket)
ON CONFLICT DO NOTHING;

COMMIT;
