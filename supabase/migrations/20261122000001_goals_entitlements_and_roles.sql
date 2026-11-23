-- Migration: 20261122000001_goals_entitlements_and_roles.sql
-- Description: Adds user roles ('user', 'admin', 'owner'), entitlements, audit log, and RLS helper functions.

-- 1. Add role column to public.profiles if not present
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'owner'));

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- 2. Create public.entitlements table
CREATE TABLE IF NOT EXISTS public.entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  feature text NOT NULL,
  is_enabled boolean NOT NULL DEFAULT true,
  granted_by text NOT NULL DEFAULT 'system' CHECK (granted_by IN ('system', 'stripe', 'owner_override', 'manual')),
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT uq_user_feature UNIQUE (user_id, feature)
);

CREATE INDEX IF NOT EXISTS idx_entitlements_user_feature ON public.entitlements(user_id, feature);

-- 3. Create public.audit_log table
CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON public.audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);

-- 4. Enable Row Level Security
ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for entitlements
DROP POLICY IF EXISTS "Users can view their own entitlements" ON public.entitlements;
CREATE POLICY "Users can view their own entitlements"
  ON public.entitlements
  FOR SELECT
  USING (auth.uid() = user_id);

-- Only service_role can mutate entitlements
DROP POLICY IF EXISTS "Service role manages entitlements" ON public.entitlements;
CREATE POLICY "Service role manages entitlements"
  ON public.entitlements
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 6. RLS Policies for audit_log
DROP POLICY IF EXISTS "Users can view their own audit logs" ON public.audit_log;
CREATE POLICY "Users can view their own audit logs"
  ON public.audit_log
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can insert audit logs" ON public.audit_log;
CREATE POLICY "Service role can insert audit logs"
  ON public.audit_log
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 7. Database Function: has_entitlement
-- Evaluates whether a user has access to a specific premium module:
-- 1) 'owner' role always has full access with no payment record
-- 2) Active subscription or valid 14-day trial has access
-- 3) Explicit unexpired row in public.entitlements has access
CREATE OR REPLACE FUNCTION public.has_entitlement(
  target_user_id uuid,
  required_feature text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_sub_status text;
  v_trial_ends_at timestamptz;
  v_has_explicit_entitlement boolean := false;
BEGIN
  -- 1. Check user profile role and subscription
  SELECT role, subscription_status, trial_ends_at
  INTO v_role, v_sub_status, v_trial_ends_at
  FROM public.profiles
  WHERE id = target_user_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- 2. Owner role gets permanent unrestricted access
  IF v_role = 'owner' THEN
    RETURN true;
  END IF;

  -- 3. Check active commercial subscription or active trial
  IF v_sub_status = 'active' THEN
    RETURN true;
  END IF;

  IF v_sub_status = 'trialing' AND (v_trial_ends_at IS NULL OR v_trial_ends_at > now()) THEN
    RETURN true;
  END IF;

  -- 4. Check explicit entitlement grant
  SELECT EXISTS(
    SELECT 1 FROM public.entitlements
    WHERE user_id = target_user_id
      AND feature = required_feature
      AND is_enabled = true
      AND (expires_at IS NULL OR expires_at > now())
  ) INTO v_has_explicit_entitlement;

  RETURN v_has_explicit_entitlement;
END;
$$;
