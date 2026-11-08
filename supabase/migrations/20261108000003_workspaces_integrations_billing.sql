-- Migration: 20261108000003_workspaces_integrations_billing.sql
-- Adds Workspaces, Workspace Members, Workspace Invites, API Keys, Calendar Feed Tokens, Webhooks, and Dual Billing Provider

-- 1. Profiles additions: API Key & Calendar Feed Token & Billing Provider
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS api_key text UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  ADD COLUMN IF NOT EXISTS calendar_token text UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  ADD COLUMN IF NOT EXISTS billing_provider text DEFAULT 'stripe' CHECK (billing_provider IN ('stripe', 'lemonsqueezy'));

-- Ensure any existing profiles get tokens if null
UPDATE public.profiles
SET api_key = encode(gen_random_bytes(24), 'hex')
WHERE api_key IS NULL;

UPDATE public.profiles
SET calendar_token = encode(gen_random_bytes(24), 'hex')
WHERE calendar_token IS NULL;

-- 2. Workspaces table
CREATE TABLE IF NOT EXISTS public.workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_family boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 3. Workspace Members table
CREATE TABLE IF NOT EXISTS public.workspace_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(workspace_id, user_id)
);

-- 4. Workspace Invitations table
CREATE TABLE IF NOT EXISTS public.workspace_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member', 'viewer')),
  token text UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'revoked')),
  invited_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  expires_at timestamptz DEFAULT (now() + interval '7 days'),
  created_at timestamptz DEFAULT now()
);

-- 5. Outbound Webhooks table
CREATE TABLE IF NOT EXISTS public.webhooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE,
  url text NOT NULL,
  events text[] NOT NULL DEFAULT ARRAY['record.created', 'summary.daily'],
  secret text NOT NULL DEFAULT encode(gen_random_bytes(24), 'hex'),
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- 6. Add workspace_id column to records and categories
ALTER TABLE public.records
  ADD COLUMN IF NOT EXISTS workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE;

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_records_workspace_id ON public.records(workspace_id);
CREATE INDEX IF NOT EXISTS idx_categories_workspace_id ON public.categories(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON public.workspace_members(user_id);

-- 7. Enable RLS on new tables
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhooks ENABLE ROW LEVEL SECURITY;

-- 8. Workspaces RLS
DROP POLICY IF EXISTS "Users can view workspaces they belong to" ON public.workspaces;
CREATE POLICY "Users can view workspaces they belong to"
  ON public.workspaces FOR SELECT
  USING (
    owner_id = auth.uid() OR
    id IN (SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can create workspaces" ON public.workspaces;
CREATE POLICY "Users can create workspaces"
  ON public.workspaces FOR INSERT
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "Owners and admins can update workspaces" ON public.workspaces;
CREATE POLICY "Owners and admins can update workspaces"
  ON public.workspaces FOR UPDATE
  USING (
    owner_id = auth.uid() OR
    id IN (SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin'))
  );

DROP POLICY IF EXISTS "Only owners can delete workspaces" ON public.workspaces;
CREATE POLICY "Only owners can delete workspaces"
  ON public.workspaces FOR DELETE
  USING (owner_id = auth.uid());

-- 9. Workspace Members RLS
DROP POLICY IF EXISTS "Members can view other members in their workspaces" ON public.workspace_members;
CREATE POLICY "Members can view other members in their workspaces"
  ON public.workspace_members FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
      UNION
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners and admins can manage members" ON public.workspace_members;
CREATE POLICY "Owners and admins can manage members"
  ON public.workspace_members FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
      UNION
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

DROP POLICY IF EXISTS "Owners and admins can delete members or members leave" ON public.workspace_members;
CREATE POLICY "Owners and admins can delete members or members leave"
  ON public.workspace_members FOR DELETE
  USING (
    user_id = auth.uid() OR
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
      UNION
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- 10. Workspace Invites RLS
DROP POLICY IF EXISTS "Members can view invites for their workspace" ON public.workspace_invites;
CREATE POLICY "Members can view invites for their workspace"
  ON public.workspace_invites FOR SELECT
  USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
      UNION
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins can create invites" ON public.workspace_invites;
CREATE POLICY "Admins can create invites"
  ON public.workspace_invites FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
      UNION
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- 11. Webhooks RLS
DROP POLICY IF EXISTS "Users manage their own webhooks" ON public.webhooks;
CREATE POLICY "Users manage their own webhooks"
  ON public.webhooks FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 12. Update Records RLS to support Workspaces
DROP POLICY IF EXISTS "Users can view own records" ON public.records;
CREATE POLICY "Users can view own records"
  ON public.records FOR SELECT
  USING (
    auth.uid() = user_id OR
    (workspace_id IS NOT NULL AND workspace_id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    ))
  );

DROP POLICY IF EXISTS "Users can create own records" ON public.records;
CREATE POLICY "Users can create own records"
  ON public.records FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND (
      workspace_id IS NULL OR
      workspace_id IN (
        SELECT workspace_id FROM public.workspace_members 
        WHERE user_id = auth.uid() AND role IN ('owner', 'admin', 'member')
      )
    )
  );

DROP POLICY IF EXISTS "Users can update own records" ON public.records;
CREATE POLICY "Users can update own records"
  ON public.records FOR UPDATE
  USING (
    auth.uid() = user_id OR
    (workspace_id IS NOT NULL AND workspace_id IN (
      SELECT workspace_id FROM public.workspace_members 
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin', 'member')
    ))
  )
  WITH CHECK (
    auth.uid() = user_id OR
    (workspace_id IS NOT NULL AND workspace_id IN (
      SELECT workspace_id FROM public.workspace_members 
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin', 'member')
    ))
  );

DROP POLICY IF EXISTS "Users can delete own records" ON public.records;
CREATE POLICY "Users can delete own records"
  ON public.records FOR DELETE
  USING (
    auth.uid() = user_id OR
    (workspace_id IS NOT NULL AND workspace_id IN (
      SELECT workspace_id FROM public.workspace_members 
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    ))
  );

-- 13. Update Categories RLS to support Workspaces
DROP POLICY IF EXISTS "Users can view own categories" ON public.categories;
CREATE POLICY "Users can view own categories"
  ON public.categories FOR SELECT
  USING (
    auth.uid() = user_id OR
    (workspace_id IS NOT NULL AND workspace_id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    ))
  );

DROP POLICY IF EXISTS "Users can create own categories" ON public.categories;
CREATE POLICY "Users can create own categories"
  ON public.categories FOR INSERT
  WITH CHECK (
    auth.uid() = user_id AND (
      workspace_id IS NULL OR
      workspace_id IN (
        SELECT workspace_id FROM public.workspace_members 
        WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
      )
    )
  );
