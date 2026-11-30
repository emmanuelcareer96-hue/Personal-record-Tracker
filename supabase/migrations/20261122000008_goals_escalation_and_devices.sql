-- Migration: 20261122000008_goals_escalation_and_devices.sql
-- Description: Adds escalation contact fields to notification_preferences and creates registered_devices table for Capacitor native push/alarms.

-- 1. Extend notification_preferences with remote escalation settings
ALTER TABLE public.notification_preferences
  ADD COLUMN IF NOT EXISTS escalation_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS escalation_email text,
  ADD COLUMN IF NOT EXISTS telegram_chat_id text,
  ADD COLUMN IF NOT EXISTS whatsapp_phone text;

-- 2. Table: registered_devices (for Capacitor Android/iOS & PWA tracking)
CREATE TABLE IF NOT EXISTS public.registered_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('web', 'android', 'ios')),
  device_token text,
  device_name text,
  is_active boolean NOT NULL DEFAULT true,
  last_seen_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_registered_devices_user ON public.registered_devices(user_id);

-- 3. Enable RLS
ALTER TABLE public.registered_devices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own registered_devices if entitled" ON public.registered_devices;
CREATE POLICY "Users manage own registered_devices if entitled"
  ON public.registered_devices
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'))
  WITH CHECK (auth.uid() = user_id AND public.has_entitlement(auth.uid(), 'goals_command_center'));

DROP POLICY IF EXISTS "Service role full access registered_devices" ON public.registered_devices;
CREATE POLICY "Service role full access registered_devices"
  ON public.registered_devices
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
