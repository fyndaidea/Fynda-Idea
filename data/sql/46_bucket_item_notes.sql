-- A reason kept with an item in a bucket; the No Build bucket requires one. Safe to re-run.
-- Run: psql $DATABASE_URL -f data/sql/46_bucket_item_notes.sql
ALTER TABLE public.idea_bucket_items ADD COLUMN IF NOT EXISTS note TEXT NOT NULL DEFAULT '';
