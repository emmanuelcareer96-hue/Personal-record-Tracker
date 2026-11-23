-- Migration: 20261122000004_goals_carryovers_and_risks.sql
-- Description: Adds carryovers tracking table and risk_alerts table with RLS.

-- 1. Table: carryovers
CREATE TABLE IF NOT EXISTS public.carryovers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  origin_occurrence_id uuid NOT NULL REFERENCES public.occurrences(id) ON DELETE CASCADE,
  target_date date NOT NULL,
  goal_type text NOT NULL CHECK (goal_type IN ('cumulative_quantity', 'time_slot', 'binary_habit', 'milestone')),
  metric_category text NOT NULL,
  amount numeric NOT NULL,
  consecutive_days int NOT NULL DEFAULT 1,
  reason text,
  is_resolved boolean NOT NULL DEFAULT false,
  resolved_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_carryovers_user_target ON public.carryovers(user_id, target_date);
CREATE INDEX IF NOT EXISTS idx_carryovers_resolved ON public.carryovers(user_id, is_resolved);
CREATE INDEX IF NOT EXISTS idx_carryovers_category ON public.carryovers(user_id, metric_category);

-- 2. Table: risk_alerts
CREATE TABLE IF NOT EXISTS public.risk_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  alert_type text NOT NULL CHECK (alert_type IN ('snowball_backlog', 'pacing_catchup', 'burnout_warning', 'lagging_team', 'milestone_at_risk')),
  severity text NOT NULL DEFAULT 'warning' CHECK (severity IN ('info', 'warning', 'critical')),
  title text NOT NULL,
  message text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_dismissed boolean NOT NULL DEFAULT false,
  dismissed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_risk_alerts_user_active ON public.risk_alerts(user_id, is_dismissed, created_at DESC);

-- 3. Enable RLS
ALTER TABLE public.carryovers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_alerts ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies: carryovers
DROP POLICY IF EXISTS "Users can view own carryovers if entitled" ON public.carryovers;
CREATE POLICY "Users can view own carryovers if entitled"
  ON public.carryovers
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Users can manage own carryovers if entitled" ON public.carryovers;
CREATE POLICY "Users can manage own carryovers if entitled"
  ON public.carryovers
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access carryovers" ON public.carryovers;
CREATE POLICY "Service role full access carryovers"
  ON public.carryovers
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 5. RLS Policies: risk_alerts
DROP POLICY IF EXISTS "Users can view own risk_alerts if entitled" ON public.risk_alerts;
CREATE POLICY "Users can view own risk_alerts if entitled"
  ON public.risk_alerts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Users can update own risk_alerts if entitled" ON public.risk_alerts;
CREATE POLICY "Users can update own risk_alerts if entitled"
  ON public.risk_alerts
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access risk_alerts" ON public.risk_alerts;
CREATE POLICY "Service role full access risk_alerts"
  ON public.risk_alerts
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
