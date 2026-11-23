-- Migration: 20261122000002_goals_schema_core.sql
-- Description: Core schema for Goal Plans, Templates, Goal Areas, Objectives, Key Results, Milestones, and Goal Schedule Rules.

-- 1. Table: plan_templates (reusable templates)
CREATE TABLE IF NOT EXISTS public.plan_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text,
  is_system boolean NOT NULL DEFAULT false,
  owner_only boolean NOT NULL DEFAULT false,
  definition jsonb NOT NULL,
  version int NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_plan_templates_slug ON public.plan_templates(slug);

-- 2. Table: goal_plans (user instances of an annual plan)
CREATE TABLE IF NOT EXISTS public.goal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  template_id uuid REFERENCES public.plan_templates(id) ON DELETE SET NULL,
  title text NOT NULL,
  vision_statement text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'completed', 'archived')),
  timezone text NOT NULL DEFAULT 'Africa/Lagos',
  commitment_signature text,
  commitment_signed_at timestamptz,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_goal_plans_user_status ON public.goal_plans(user_id, status);

-- 3. Table: goal_areas (business, financial, health, spiritual, material, custom)
CREATE TABLE IF NOT EXISTS public.goal_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  key text NOT NULL CHECK (key IN ('business', 'financial', 'health', 'spiritual', 'material', 'custom')),
  name text NOT NULL,
  color text NOT NULL DEFAULT '#6366f1',
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT uq_plan_area_key UNIQUE (plan_id, key)
);

CREATE INDEX IF NOT EXISTS idx_goal_areas_plan ON public.goal_areas(plan_id);

-- 4. Table: objectives (OKR-style grouped goals per area)
CREATE TABLE IF NOT EXISTS public.objectives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  area_id uuid NOT NULL REFERENCES public.goal_areas(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  quarter int CHECK (quarter IN (1, 2, 3, 4)),
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_objectives_area ON public.objectives(area_id);

-- 5. Table: key_results (measurable targets: counters, currency, chapters, hours)
CREATE TABLE IF NOT EXISTS public.key_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  objective_id uuid NOT NULL REFERENCES public.objectives(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  metric_type text NOT NULL CHECK (metric_type IN ('counter', 'currency', 'boolean', 'duration', 'chapter_range')),
  unit text NOT NULL,
  target_total numeric NOT NULL,
  stated_monthly_values jsonb NOT NULL DEFAULT '[]'::jsonb,
  stated_weekly_values jsonb NOT NULL DEFAULT '[]'::jsonb,
  stated_daily_values jsonb NOT NULL DEFAULT '[]'::jsonb,
  computed_daily_values jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_cumulative boolean NOT NULL DEFAULT true,
  aggregation text NOT NULL DEFAULT 'sum' CHECK (aggregation IN ('sum', 'last')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT uq_plan_kr_slug UNIQUE (plan_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_key_results_objective ON public.key_results(objective_id);

-- 6. Table: milestones (rank promotions, office opening, event milestones)
CREATE TABLE IF NOT EXISTS public.milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  area_id uuid NOT NULL REFERENCES public.goal_areas(id) ON DELETE CASCADE,
  title text NOT NULL,
  deadline_date date NOT NULL,
  rank_code text,
  main_achievement text NOT NULL,
  next_action text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'late')),
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_milestones_plan_deadline ON public.milestones(plan_id, deadline_date);

-- 7. Table: goal_schedule_rules (timetable schedules: early morning, morning basic, night sessions)
CREATE TABLE IF NOT EXISTS public.goal_schedule_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  key_result_id uuid REFERENCES public.key_results(id) ON DELETE SET NULL,
  title text NOT NULL,
  days_of_week int[] NOT NULL DEFAULT '{1,2,3,4,5,6,0}',
  start_time time NOT NULL,
  end_time time NOT NULL,
  duration_minutes int NOT NULL,
  monthly_night_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  task_category text NOT NULL DEFAULT 'routine',
  escalation_profile text NOT NULL DEFAULT 'standard',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_goal_schedule_rules_plan ON public.goal_schedule_rules(plan_id);

-- 8. Enable Row Level Security (RLS)
ALTER TABLE public.plan_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.key_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_schedule_rules ENABLE ROW LEVEL SECURITY;

-- 9. RLS Policies: plan_templates
DROP POLICY IF EXISTS "Public system templates viewable by authenticated users" ON public.plan_templates;
CREATE POLICY "Public system templates viewable by authenticated users"
  ON public.plan_templates
  FOR SELECT
  TO authenticated
  USING (
    is_system = true AND (
      owner_only = false OR EXISTS (
        SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'owner'
      )
    )
  );

DROP POLICY IF EXISTS "Service role manages templates" ON public.plan_templates;
CREATE POLICY "Service role manages templates"
  ON public.plan_templates
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 10. RLS Policies: User-owned goal plan tables
DROP POLICY IF EXISTS "Users can manage own goal_plans if entitled" ON public.goal_plans;
CREATE POLICY "Users can manage own goal_plans if entitled"
  ON public.goal_plans
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Users can manage own goal_areas if entitled" ON public.goal_areas;
CREATE POLICY "Users can manage own goal_areas if entitled"
  ON public.goal_areas
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Users can manage own objectives if entitled" ON public.objectives;
CREATE POLICY "Users can manage own objectives if entitled"
  ON public.objectives
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Users can manage own key_results if entitled" ON public.key_results;
CREATE POLICY "Users can manage own key_results if entitled"
  ON public.key_results
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Users can manage own milestones if entitled" ON public.milestones;
CREATE POLICY "Users can manage own milestones if entitled"
  ON public.milestones
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Users can manage own goal_schedule_rules if entitled" ON public.goal_schedule_rules;
CREATE POLICY "Users can manage own goal_schedule_rules if entitled"
  ON public.goal_schedule_rules
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

-- Service role bypass policies for background engines
DROP POLICY IF EXISTS "Service role full access goal_plans" ON public.goal_plans;
CREATE POLICY "Service role full access goal_plans" ON public.goal_plans FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access goal_areas" ON public.goal_areas;
CREATE POLICY "Service role full access goal_areas" ON public.goal_areas FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access objectives" ON public.objectives;
CREATE POLICY "Service role full access objectives" ON public.objectives FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access key_results" ON public.key_results;
CREATE POLICY "Service role full access key_results" ON public.key_results FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access milestones" ON public.milestones;
CREATE POLICY "Service role full access milestones" ON public.milestones FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access goal_schedule_rules" ON public.goal_schedule_rules;
CREATE POLICY "Service role full access goal_schedule_rules" ON public.goal_schedule_rules FOR ALL TO service_role USING (true) WITH CHECK (true);
