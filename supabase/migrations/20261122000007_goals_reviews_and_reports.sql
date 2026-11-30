-- Migration: 20261122000007_goals_reviews_and_reports.sql
-- Description: Creates reviews, accountability_recipients, and report_deliveries tables with RLS.

-- 1. Table: reviews
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.goal_plans(id) ON DELETE CASCADE,
  review_type text NOT NULL CHECK (review_type IN ('daily', 'weekly', 'monthly', 'q1_3m', 'q2_6m', 'q3_9m', 'q4_12m', 'annual')),
  period_start date NOT NULL,
  period_end date NOT NULL,
  score_out_of_10 numeric NOT NULL DEFAULT 0,
  scores_by_area jsonb NOT NULL DEFAULT '{}'::jsonb,
  metrics_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  tomorrow_top_3 text[] NOT NULL DEFAULT '{}'::text[],
  wins text,
  misses text,
  lessons text,
  adjustments text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'overdue')),
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_user_type ON public.reviews(user_id, review_type, period_end DESC);

-- 2. Table: accountability_recipients
CREATE TABLE IF NOT EXISTS public.accountability_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('sponsor', 'upline', 'upline_director', 'mentor')),
  email text,
  phone text,
  cadence text NOT NULL CHECK (cadence IN ('weekly_friday', 'monthly_last_day', 'quarterly')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recipients_user ON public.accountability_recipients(user_id);

-- 3. Table: report_deliveries
CREATE TABLE IF NOT EXISTS public.report_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  review_id uuid NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  recipient_id uuid REFERENCES public.accountability_recipients(id) ON DELETE SET NULL,
  share_token text UNIQUE NOT NULL,
  token_expires_at timestamptz NOT NULL,
  approved_by_owner_at timestamptz,
  delivery_channel text NOT NULL DEFAULT 'share_link',
  delivery_status text NOT NULL DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'approved', 'sent', 'viewed')),
  sent_at timestamptz,
  first_viewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_report_deliveries_token ON public.report_deliveries(share_token);

-- 4. Enable RLS
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accountability_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_deliveries ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies
DROP POLICY IF EXISTS "Users manage own reviews if entitled" ON public.reviews;
CREATE POLICY "Users manage own reviews if entitled"
  ON public.reviews
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access reviews" ON public.reviews;
CREATE POLICY "Service role full access reviews"
  ON public.reviews
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Users manage own recipients if entitled" ON public.accountability_recipients;
CREATE POLICY "Users manage own recipients if entitled"
  ON public.accountability_recipients
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access recipients" ON public.accountability_recipients;
CREATE POLICY "Service role full access recipients"
  ON public.accountability_recipients
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Users manage own report_deliveries if entitled" ON public.report_deliveries;
CREATE POLICY "Users manage own report_deliveries if entitled"
  ON public.report_deliveries
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access report_deliveries" ON public.report_deliveries;
CREATE POLICY "Service role full access report_deliveries"
  ON public.report_deliveries
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
