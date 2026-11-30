-- Migration: 20261122000006_goals_domain_trackers.sql
-- Description: Creates domain tracker tables (prospects, team_members, income_entries, bible_progress, reading_logs, health_logs, material_goals, event_tasks) with RLS.

-- 1. Table: prospects
CREATE TABLE IF NOT EXISTS public.prospects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  stage text NOT NULL DEFAULT 'names_list' CHECK (stage IN ('names_list', 'contacted', 'presentation_done', 'follow_up', 'enrolled', 'declined')),
  source text NOT NULL DEFAULT 'warm_market' CHECK (source IN ('warm_market', 'online', 'referral', 'outreach')),
  presentation_date date,
  next_follow_up_at timestamptz,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_prospects_user_stage ON public.prospects(user_id, stage);

-- 2. Table: team_members
CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  team_number int NOT NULL DEFAULT 1,
  current_rank text NOT NULL DEFAULT 'Distributor',
  join_date date NOT NULL DEFAULT CURRENT_DATE,
  downlines_count int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'lagging', 'inactive')),
  last_contact_at timestamptz DEFAULT now(),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_team_members_user ON public.team_members(user_id, team_number);

-- 3. Table: income_entries
CREATE TABLE IF NOT EXISTS public.income_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  amount_usd numeric NOT NULL DEFAULT 0,
  savings_allocated_usd numeric NOT NULL DEFAULT 0,
  source text NOT NULL DEFAULT 'Business Commission',
  notes text,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_income_entries_user_date ON public.income_entries(user_id, entry_date DESC);

-- 4. Table: bible_progress
CREATE TABLE IF NOT EXISTS public.bible_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  book_name text NOT NULL,
  chapters_read int NOT NULL DEFAULT 0,
  total_chapters int NOT NULL DEFAULT 1,
  last_read_date date,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, book_name)
);

-- 5. Table: reading_logs (4 Books)
CREATE TABLE IF NOT EXISTS public.reading_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  book_title text NOT NULL,
  author text,
  total_pages int NOT NULL DEFAULT 250,
  pages_read int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'reading', 'completed')),
  started_at date,
  completed_at date,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 6. Table: health_logs
CREATE TABLE IF NOT EXISTS public.health_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  log_date date NOT NULL DEFAULT CURRENT_DATE,
  sleep_hours numeric DEFAULT 6.5,
  water_liters numeric DEFAULT 2.5,
  exercise_minutes int DEFAULT 30,
  checkup_label text,
  checkup_done boolean DEFAULT false,
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, log_date)
);

-- 7. Table: material_goals
CREATE TABLE IF NOT EXISTS public.material_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  title text NOT NULL,
  target_month text NOT NULL,
  target_date date,
  estimated_budget_usd numeric NOT NULL DEFAULT 0,
  saved_amount_usd numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'saving', 'purchased')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 8. Table: event_tasks ("Shaping the Future of Young Minds")
CREATE TABLE IF NOT EXISTS public.event_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  event_name text NOT NULL DEFAULT 'Shaping the Future of Young Minds',
  title text NOT NULL,
  due_date date,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'done')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 9. Enable RLS on all domain tables
ALTER TABLE public.prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.income_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bible_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_tasks ENABLE ROW LEVEL SECURITY;

-- 10. RLS Policies
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'prospects', 'team_members', 'income_entries', 'bible_progress',
    'reading_logs', 'health_logs', 'material_goals', 'event_tasks'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Users manage own %I if entitled" ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Users manage own %I if entitled" ON public.%I FOR ALL TO authenticated USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), ''goals_command_center'')) WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), ''goals_command_center''));',
      tbl, tbl
    );
    EXECUTE format('DROP POLICY IF EXISTS "Service role full access %I" ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Service role full access %I" ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
      tbl, tbl
    );
  END LOOP;
END $$;
