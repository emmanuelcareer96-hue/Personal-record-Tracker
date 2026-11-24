-- Migration: 20261122000005_goals_notifications.sql
-- Description: Creates notification_schedule, notification_log, push_subscriptions, and notification_preferences.

-- 1. Table: notification_schedule
CREATE TABLE IF NOT EXISTS public.notification_schedule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  occurrence_id uuid REFERENCES public.occurrences(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('in_app', 'web_push', 'native_push', 'email', 'sms', 'whatsapp', 'telegram')),
  scheduled_for timestamptz NOT NULL,
  alert_tier text NOT NULL CHECK (alert_tier IN ('pre_alert', 'start_alert', 'nudge', 'strong_alarm', 'end_of_day_missed')),
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'dispatched', 'canceled', 'failed')),
  canceled_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notification_schedule_dispatch 
  ON public.notification_schedule(status, scheduled_for) 
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_notification_schedule_user 
  ON public.notification_schedule(user_id, scheduled_for);

CREATE INDEX IF NOT EXISTS idx_notification_schedule_occurrence 
  ON public.notification_schedule(occurrence_id);

-- 2. Table: notification_log
CREATE TABLE IF NOT EXISTS public.notification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id uuid REFERENCES public.notification_schedule(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  channel text NOT NULL,
  provider_message_id text,
  status text NOT NULL CHECK (status IN ('delivered', 'failed', 'bounced')),
  attempt_count int NOT NULL DEFAULT 1,
  error_message text,
  dispatched_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notification_log_user ON public.notification_log(user_id, dispatched_at DESC);

-- 3. Table: push_subscriptions
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subs_user ON public.push_subscriptions(user_id) WHERE is_active = true;

-- 4. Table: notification_preferences
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  sound_enabled boolean NOT NULL DEFAULT true,
  voice_enabled boolean NOT NULL DEFAULT true,
  voice_pitch numeric NOT NULL DEFAULT 1.0,
  voice_rate numeric NOT NULL DEFAULT 1.0,
  voice_name text,
  pre_alert_offset_minutes int NOT NULL DEFAULT 15,
  nudge_offset_minutes int NOT NULL DEFAULT 10,
  strong_alarm_offset_minutes int NOT NULL DEFAULT 30,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 5. Enable RLS
ALTER TABLE public.notification_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies: notification_schedule
DROP POLICY IF EXISTS "Users can view own notification_schedule" ON public.notification_schedule;
CREATE POLICY "Users can view own notification_schedule"
  ON public.notification_schedule
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Users can update own notification_schedule" ON public.notification_schedule;
CREATE POLICY "Users can update own notification_schedule"
  ON public.notification_schedule
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access notification_schedule" ON public.notification_schedule;
CREATE POLICY "Service role full access notification_schedule"
  ON public.notification_schedule
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 7. RLS Policies: notification_log
DROP POLICY IF EXISTS "Users can view own notification_log" ON public.notification_log;
CREATE POLICY "Users can view own notification_log"
  ON public.notification_log
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access notification_log" ON public.notification_log;
CREATE POLICY "Service role full access notification_log"
  ON public.notification_log
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 8. RLS Policies: push_subscriptions
DROP POLICY IF EXISTS "Users can manage own push_subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users can manage own push_subscriptions"
  ON public.push_subscriptions
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access push_subscriptions" ON public.push_subscriptions;
CREATE POLICY "Service role full access push_subscriptions"
  ON public.push_subscriptions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 9. RLS Policies: notification_preferences
DROP POLICY IF EXISTS "Users can manage own notification_preferences" ON public.notification_preferences;
CREATE POLICY "Users can manage own notification_preferences"
  ON public.notification_preferences
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access notification_preferences" ON public.notification_preferences;
CREATE POLICY "Service role full access notification_preferences"
  ON public.notification_preferences
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
