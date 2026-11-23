-- Migration: 20261122000003_goals_occurrences_and_events.sql
-- Description: Creates occurrences (dated task instances) and progress_events (event-sourced immutable log).

-- 1. Table: occurrences
CREATE TABLE IF NOT EXISTS public.occurrences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id uuid REFERENCES public.goal_schedule_rules(id) ON DELETE SET NULL,
  plan_id uuid NOT NULL REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  key_result_id uuid REFERENCES public.key_results(id) ON DELETE SET NULL,
  date date NOT NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  title text NOT NULL,
  task_category text NOT NULL DEFAULT 'routine',
  target_value numeric NOT NULL DEFAULT 1,
  actual_value numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'task',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'done', 'partial', 'missed', 'skipped', 'carried')),
  carried_from_id uuid REFERENCES public.occurrences(id) ON DELETE SET NULL,
  carry_count int NOT NULL DEFAULT 0,
  skip_reason text,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_occurrences_user_date ON public.occurrences(user_id, date);
CREATE INDEX IF NOT EXISTS idx_occurrences_user_status ON public.occurrences(user_id, status);
CREATE INDEX IF NOT EXISTS idx_occurrences_plan_start ON public.occurrences(plan_id, start_at);

-- 2. Table: progress_events (Immutable event log)
CREATE TABLE IF NOT EXISTS public.progress_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  occurrence_id uuid REFERENCES public.occurrences(id) ON DELETE SET NULL,
  key_result_id uuid REFERENCES public.key_results(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  delta_value numeric NOT NULL DEFAULT 1,
  idempotency_key text UNIQUE NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  device_id text,
  occurred_at timestamptz NOT NULL,
  synced_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_progress_events_user_occurred ON public.progress_events(user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_progress_events_idempotency ON public.progress_events(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_progress_events_occurrence ON public.progress_events(occurrence_id);

-- 3. Enable RLS
ALTER TABLE public.occurrences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress_events ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies: occurrences
DROP POLICY IF EXISTS "Users can manage own occurrences if entitled" ON public.occurrences;
CREATE POLICY "Users can manage own occurrences if entitled"
  ON public.occurrences
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access occurrences" ON public.occurrences;
CREATE POLICY "Service role full access occurrences"
  ON public.occurrences
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 5. RLS Policies: progress_events
DROP POLICY IF EXISTS "Users can view own progress_events if entitled" ON public.progress_events;
CREATE POLICY "Users can view own progress_events if entitled"
  ON public.progress_events
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Users can insert own progress_events if entitled" ON public.progress_events;
CREATE POLICY "Users can insert own progress_events if entitled"
  ON public.progress_events
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access progress_events" ON public.progress_events;
CREATE POLICY "Service role full access progress_events"
  ON public.progress_events
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
