-- Venture Vault: each user's private projects, their entries and files. Safe to re-run.
-- Run: psql $DATABASE_URL -f data/sql/48_venture_vault.sql
CREATE TABLE IF NOT EXISTS public.vault_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT 'idea' CHECK (stage IN ('idea', 'planning', 'building', 'launched', 'paused')),
  url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.vault_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.vault_projects (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('idea', 'task', 'metric', 'reference')),
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'doing', 'done')),
  url TEXT NOT NULL DEFAULT '',
  value NUMERIC,
  happened_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE IF NOT EXISTS public.vault_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.vault_projects (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vault_projects_user_idx ON public.vault_projects (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS vault_items_project_idx ON public.vault_items (project_id);
CREATE INDEX IF NOT EXISTS vault_files_project_idx ON public.vault_files (project_id);
CREATE INDEX IF NOT EXISTS vault_files_user_idx ON public.vault_files (user_id);

ALTER TABLE public.vault_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_files ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own vault projects" ON public.vault_projects;
CREATE POLICY "Users manage own vault projects" ON public.vault_projects FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "Users manage own vault items" ON public.vault_items;
CREATE POLICY "Users manage own vault items" ON public.vault_items FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.vault_projects p WHERE p.id = project_id AND p.user_id = auth.uid()));
DROP POLICY IF EXISTS "Users manage own vault files" ON public.vault_files;
CREATE POLICY "Users manage own vault files" ON public.vault_files FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.vault_projects p WHERE p.id = project_id AND p.user_id = auth.uid()));
