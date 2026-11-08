-- Migration: Add billing and 14-day trial columns to public.profiles

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_status text DEFAULT 'trialing' CHECK (subscription_status IN ('trialing', 'active', 'past_due', 'canceled')),
  ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz DEFAULT (now() + interval '14 days'),
  ADD COLUMN IF NOT EXISTS customer_id text,
  ADD COLUMN IF NOT EXISTS subscription_id text,
  ADD COLUMN IF NOT EXISTS plan_id text;

-- Update existing profiles without a trial_ends_at
UPDATE public.profiles
SET 
  subscription_status = COALESCE(subscription_status, 'trialing'),
  trial_ends_at = COALESCE(trial_ends_at, now() + interval '14 days')
WHERE subscription_status IS NULL OR trial_ends_at IS NULL;
