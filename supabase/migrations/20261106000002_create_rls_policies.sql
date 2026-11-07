-- 20261106000002_create_rls_policies.sql
-- Enable Row Level Security (RLS) on all tables and define strict user-isolation policies

-- ============================================================================
-- 1. PROFILES RLS
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- ============================================================================
-- 2. CATEGORIES RLS
-- ============================================================================
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own categories"
    ON public.categories FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create own categories"
    ON public.categories FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own categories"
    ON public.categories FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own categories"
    ON public.categories FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================================================
-- 3. RECORDS RLS
-- ============================================================================
ALTER TABLE public.records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own records"
    ON public.records FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create own records"
    ON public.records FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own records"
    ON public.records FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own records"
    ON public.records FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================================================
-- 4. SUMMARIES RLS
-- ============================================================================
ALTER TABLE public.summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own summaries"
    ON public.summaries FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create own summaries"
    ON public.summaries FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own summaries"
    ON public.summaries FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own summaries"
    ON public.summaries FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================================================
-- 5. GOALS RLS
-- ============================================================================
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own goals"
    ON public.goals FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create own goals"
    ON public.goals FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own goals"
    ON public.goals FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own goals"
    ON public.goals FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================================================
-- 6. RECURRING RULES RLS
-- ============================================================================
ALTER TABLE public.recurring_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own recurring rules"
    ON public.recurring_rules FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create own recurring rules"
    ON public.recurring_rules FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own recurring rules"
    ON public.recurring_rules FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own recurring rules"
    ON public.recurring_rules FOR DELETE
    USING (auth.uid() = user_id);
