-- 20261106000001_create_base_schema.sql
-- Base schema for Personal Records Tracker

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    timezone TEXT NOT NULL DEFAULT 'UTC',
    week_start_day SMALLINT NOT NULL DEFAULT 1 CHECK (week_start_day IN (0, 1)), -- 0 = Sunday, 1 = Monday
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    email_digest_weekly BOOLEAN NOT NULL DEFAULT false,
    email_digest_monthly BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Function and trigger to automatically create a profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, timezone, week_start_day, currency)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'timezone', 'UTC'),
        COALESCE((NEW.raw_user_meta_data->>'week_start_day')::SMALLINT, 1),
        COALESCE(NEW.raw_user_meta_data->>'currency', 'USD')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 2. CATEGORIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('task', 'habit', 'time', 'money', 'journal')),
    name TEXT NOT NULL CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 60),
    color VARCHAR(7) NOT NULL DEFAULT '#64748b' CHECK (color ~* '^#[0-9a-f]{6}$'),
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_categories_user_type_name UNIQUE (user_id, type, name)
);

CREATE INDEX IF NOT EXISTS idx_categories_user ON public.categories(user_id, type) WHERE is_archived = false;

-- ============================================================================
-- 3. RECORDS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('task', 'habit', 'time', 'money', 'journal')),
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    title TEXT NOT NULL CHECK (char_length(trim(title)) > 0 AND char_length(title) <= 255),
    numeric_value NUMERIC CHECK (numeric_value IS NULL OR numeric_value >= 0),
    unit TEXT,
    status TEXT CHECK (status IS NULL OR status IN ('todo', 'doing', 'done')),
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    deleted_at TIMESTAMPTZ DEFAULT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_records_user_occurred ON public.records(user_id, occurred_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_records_user_type_occurred ON public.records(user_id, type, occurred_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_records_category ON public.records(category_id) WHERE deleted_at IS NULL;

-- ============================================================================
-- 4. SUMMARIES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    period_type TEXT NOT NULL CHECK (period_type IN ('day', 'week', 'month')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
    computed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_summaries_user_period UNIQUE (user_id, period_type, period_start)
);

CREATE INDEX IF NOT EXISTS idx_summaries_user_lookup ON public.summaries(user_id, period_type, period_start DESC);

-- ============================================================================
-- 5. GOALS TABLE (Should Have)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category_id UUID REFERENCES public.categories(id) ON DELETE CASCADE,
    period_type TEXT NOT NULL CHECK (period_type IN ('day', 'week', 'month')),
    target_value NUMERIC NOT NULL CHECK (target_value >= 0),
    operator TEXT NOT NULL DEFAULT 'gte' CHECK (operator IN ('gte', 'lte')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 6. RECURRING_RULES TABLE (Should Have)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.recurring_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
    record_template JSONB NOT NULL,
    next_due_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_records_updated_at ON public.records;
CREATE TRIGGER trg_records_updated_at BEFORE UPDATE ON public.records FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_summaries_updated_at ON public.summaries;
CREATE TRIGGER trg_summaries_updated_at BEFORE UPDATE ON public.summaries FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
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
-- 20261106000003_create_rollup_functions.sql
-- Atomic, Idempotent PL/pgSQL stored procedures for Daily, Weekly, and Monthly rollups

CREATE OR REPLACE FUNCTION public.compute_user_rollups(p_user_id UUID, p_target_date DATE)
RETURNS VOID AS $$
DECLARE
    v_timezone TEXT;
    v_week_start_day INT;
    
    -- Day boundaries (UTC)
    v_day_start_utc TIMESTAMPTZ;
    v_day_end_utc TIMESTAMPTZ;
    v_day_metrics JSONB;

    -- Week boundaries
    v_dow INT;
    v_week_offset INT;
    v_week_start DATE;
    v_week_end DATE;
    v_week_start_utc TIMESTAMPTZ;
    v_week_end_utc TIMESTAMPTZ;
    v_week_metrics JSONB;

    -- Month boundaries
    v_month_start DATE;
    v_month_end DATE;
    v_month_start_utc TIMESTAMPTZ;
    v_month_end_utc TIMESTAMPTZ;
    v_month_metrics JSONB;
BEGIN
    -- 1. Fetch user preferences
    SELECT COALESCE(timezone, 'UTC'), COALESCE(week_start_day, 1)
    INTO v_timezone, v_week_start_day
    FROM public.profiles
    WHERE id = p_user_id;

    IF v_timezone IS NULL THEN
        v_timezone := 'UTC';
        v_week_start_day := 1;
    END IF;

    -- ========================================================================
    -- 2. COMPUTE DAILY ROLLUP
    -- ========================================================================
    v_day_start_utc := (p_target_date::text || ' 00:00:00')::timestamp AT TIME ZONE v_timezone;
    v_day_end_utc := ((p_target_date + 1)::text || ' 00:00:00')::timestamp AT TIME ZONE v_timezone;

    WITH day_records AS (
        SELECT r.*, c.name AS category_name
        FROM public.records r
        LEFT JOIN public.categories c ON r.category_id = c.id
        WHERE r.user_id = p_user_id
          AND r.deleted_at IS NULL
          AND r.occurred_at >= v_day_start_utc
          AND r.occurred_at < v_day_end_utc
    )
    SELECT jsonb_build_object(
        'tasks', jsonb_build_object(
            'total', COUNT(*) FILTER (WHERE type = 'task'),
            'completed', COUNT(*) FILTER (WHERE type = 'task' AND status = 'done'),
            'doing', COUNT(*) FILTER (WHERE type = 'task' AND status = 'doing'),
            'todo', COUNT(*) FILTER (WHERE type = 'task' AND status = 'todo'),
            'completion_rate', CASE 
                WHEN COUNT(*) FILTER (WHERE type = 'task') > 0 
                THEN ROUND((COUNT(*) FILTER (WHERE type = 'task' AND status = 'done')::numeric / COUNT(*) FILTER (WHERE type = 'task')::numeric), 4)
                ELSE 0 
            END,
            'by_priority', jsonb_build_object(
                'high', COUNT(*) FILTER (WHERE type = 'task' AND payload->>'priority' = 'high'),
                'medium', COUNT(*) FILTER (WHERE type = 'task' AND payload->>'priority' = 'medium'),
                'low', COUNT(*) FILTER (WHERE type = 'task' AND payload->>'priority' = 'low')
            )
        ),
        'habits', jsonb_build_object(
            'total_logged', COUNT(*) FILTER (WHERE type = 'habit'),
            'completed_count', COUNT(*) FILTER (WHERE type = 'habit' AND (status = 'done' OR COALESCE(numeric_value, 0) > 0))
        ),
        'time', jsonb_build_object(
            'total_minutes', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'time'), 0),
            'total_hours', ROUND(COALESCE(SUM(numeric_value) FILTER (WHERE type = 'time'), 0) / 60.0, 2),
            'by_category', COALESCE((
                SELECT jsonb_object_agg(COALESCE(category_name, 'Uncategorized'), total_mins)
                FROM (
                    SELECT category_name, SUM(numeric_value) AS total_mins
                    FROM day_records
                    WHERE type = 'time'
                    GROUP BY category_name
                ) cat_time
            ), '{}'::jsonb)
        ),
        'money', jsonb_build_object(
            'income', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'income'), 0),
            'expense', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'expense'), 0),
            'net', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'income'), 0) -
                   COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'expense'), 0),
            'by_category', COALESCE((
                SELECT jsonb_object_agg(COALESCE(category_name, 'Uncategorized'), total_amt)
                FROM (
                    SELECT category_name, SUM(numeric_value) AS total_amt
                    FROM day_records
                    WHERE type = 'money' AND payload->>'transaction_type' = 'expense'
                    GROUP BY category_name
                ) cat_money
            ), '{}'::jsonb)
        ),
        'journal', jsonb_build_object(
            'count', COUNT(*) FILTER (WHERE type = 'journal'),
            'average_mood', CASE 
                WHEN COUNT(*) FILTER (WHERE type = 'journal' AND (payload->>'mood') IS NOT NULL) > 0 
                THEN ROUND(AVG((payload->>'mood')::numeric) FILTER (WHERE type = 'journal' AND (payload->>'mood') IS NOT NULL), 2)
                ELSE NULL 
            END
        )
    )
    INTO v_day_metrics
    FROM day_records;

    -- Upsert daily summary
    INSERT INTO public.summaries (user_id, period_type, period_start, period_end, metrics, computed_at)
    VALUES (p_user_id, 'day', p_target_date, p_target_date, v_day_metrics, now())
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET 
        period_end = EXCLUDED.period_end,
        metrics = EXCLUDED.metrics,
        computed_at = now(),
        updated_at = now();

    -- ========================================================================
    -- 3. COMPUTE WEEKLY ROLLUP
    -- ========================================================================
    -- 0 = Sunday, 1 = Monday ... 6 = Saturday in Postgres EXTRACT(DOW)
    v_dow := EXTRACT(DOW FROM p_target_date)::INT;
    IF v_week_start_day = 1 THEN
        -- Week starts on Monday
        v_week_offset := (v_dow + 6) % 7;
    ELSE
        -- Week starts on Sunday
        v_week_offset := v_dow;
    END IF;

    v_week_start := p_target_date - v_week_offset;
    v_week_end := v_week_start + 6;
    v_week_start_utc := (v_week_start::text || ' 00:00:00')::timestamp AT TIME ZONE v_timezone;
    v_week_end_utc := ((v_week_end + 1)::text || ' 00:00:00')::timestamp AT TIME ZONE v_timezone;

    WITH week_records AS (
        SELECT r.*, c.name AS category_name
        FROM public.records r
        LEFT JOIN public.categories c ON r.category_id = c.id
        WHERE r.user_id = p_user_id
          AND r.deleted_at IS NULL
          AND r.occurred_at >= v_week_start_utc
          AND r.occurred_at < v_week_end_utc
    )
    SELECT jsonb_build_object(
        'tasks', jsonb_build_object(
            'total', COUNT(*) FILTER (WHERE type = 'task'),
            'completed', COUNT(*) FILTER (WHERE type = 'task' AND status = 'done'),
            'doing', COUNT(*) FILTER (WHERE type = 'task' AND status = 'doing'),
            'todo', COUNT(*) FILTER (WHERE type = 'task' AND status = 'todo'),
            'completion_rate', CASE 
                WHEN COUNT(*) FILTER (WHERE type = 'task') > 0 
                THEN ROUND((COUNT(*) FILTER (WHERE type = 'task' AND status = 'done')::numeric / COUNT(*) FILTER (WHERE type = 'task')::numeric), 4)
                ELSE 0 
            END
        ),
        'habits', jsonb_build_object(
            'total_logged', COUNT(*) FILTER (WHERE type = 'habit'),
            'completed_count', COUNT(*) FILTER (WHERE type = 'habit' AND (status = 'done' OR COALESCE(numeric_value, 0) > 0))
        ),
        'time', jsonb_build_object(
            'total_minutes', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'time'), 0),
            'total_hours', ROUND(COALESCE(SUM(numeric_value) FILTER (WHERE type = 'time'), 0) / 60.0, 2),
            'by_category', COALESCE((
                SELECT jsonb_object_agg(COALESCE(category_name, 'Uncategorized'), total_mins)
                FROM (
                    SELECT category_name, SUM(numeric_value) AS total_mins
                    FROM week_records
                    WHERE type = 'time'
                    GROUP BY category_name
                ) cat_time
            ), '{}'::jsonb)
        ),
        'money', jsonb_build_object(
            'income', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'income'), 0),
            'expense', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'expense'), 0),
            'net', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'income'), 0) -
                   COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'expense'), 0),
            'by_category', COALESCE((
                SELECT jsonb_object_agg(COALESCE(category_name, 'Uncategorized'), total_amt)
                FROM (
                    SELECT category_name, SUM(numeric_value) AS total_amt
                    FROM week_records
                    WHERE type = 'money' AND payload->>'transaction_type' = 'expense'
                    GROUP BY category_name
                ) cat_money
            ), '{}'::jsonb)
        ),
        'journal', jsonb_build_object(
            'count', COUNT(*) FILTER (WHERE type = 'journal'),
            'average_mood', CASE 
                WHEN COUNT(*) FILTER (WHERE type = 'journal' AND (payload->>'mood') IS NOT NULL) > 0 
                THEN ROUND(AVG((payload->>'mood')::numeric) FILTER (WHERE type = 'journal' AND (payload->>'mood') IS NOT NULL), 2)
                ELSE NULL 
            END
        )
    )
    INTO v_week_metrics
    FROM week_records;

    INSERT INTO public.summaries (user_id, period_type, period_start, period_end, metrics, computed_at)
    VALUES (p_user_id, 'week', v_week_start, v_week_end, v_week_metrics, now())
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET 
        period_end = EXCLUDED.period_end,
        metrics = EXCLUDED.metrics,
        computed_at = now(),
        updated_at = now();

    -- ========================================================================
    -- 4. COMPUTE MONTHLY ROLLUP
    -- ========================================================================
    v_month_start := date_trunc('month', p_target_date)::DATE;
    v_month_end := (date_trunc('month', p_target_date) + interval '1 month - 1 day')::DATE;
    v_month_start_utc := (v_month_start::text || ' 00:00:00')::timestamp AT TIME ZONE v_timezone;
    v_month_end_utc := ((v_month_end + 1)::text || ' 00:00:00')::timestamp AT TIME ZONE v_timezone;

    WITH month_records AS (
        SELECT r.*, c.name AS category_name
        FROM public.records r
        LEFT JOIN public.categories c ON r.category_id = c.id
        WHERE r.user_id = p_user_id
          AND r.deleted_at IS NULL
          AND r.occurred_at >= v_month_start_utc
          AND r.occurred_at < v_month_end_utc
    )
    SELECT jsonb_build_object(
        'tasks', jsonb_build_object(
            'total', COUNT(*) FILTER (WHERE type = 'task'),
            'completed', COUNT(*) FILTER (WHERE type = 'task' AND status = 'done'),
            'doing', COUNT(*) FILTER (WHERE type = 'task' AND status = 'doing'),
            'todo', COUNT(*) FILTER (WHERE type = 'task' AND status = 'todo'),
            'completion_rate', CASE 
                WHEN COUNT(*) FILTER (WHERE type = 'task') > 0 
                THEN ROUND((COUNT(*) FILTER (WHERE type = 'task' AND status = 'done')::numeric / COUNT(*) FILTER (WHERE type = 'task')::numeric), 4)
                ELSE 0 
            END
        ),
        'habits', jsonb_build_object(
            'total_logged', COUNT(*) FILTER (WHERE type = 'habit'),
            'completed_count', COUNT(*) FILTER (WHERE type = 'habit' AND (status = 'done' OR COALESCE(numeric_value, 0) > 0))
        ),
        'time', jsonb_build_object(
            'total_minutes', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'time'), 0),
            'total_hours', ROUND(COALESCE(SUM(numeric_value) FILTER (WHERE type = 'time'), 0) / 60.0, 2),
            'by_category', COALESCE((
                SELECT jsonb_object_agg(COALESCE(category_name, 'Uncategorized'), total_mins)
                FROM (
                    SELECT category_name, SUM(numeric_value) AS total_mins
                    FROM month_records
                    WHERE type = 'time'
                    GROUP BY category_name
                ) cat_time
            ), '{}'::jsonb)
        ),
        'money', jsonb_build_object(
            'income', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'income'), 0),
            'expense', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'expense'), 0),
            'net', COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'income'), 0) -
                   COALESCE(SUM(numeric_value) FILTER (WHERE type = 'money' AND payload->>'transaction_type' = 'expense'), 0),
            'by_category', COALESCE((
                SELECT jsonb_object_agg(COALESCE(category_name, 'Uncategorized'), total_amt)
                FROM (
                    SELECT category_name, SUM(numeric_value) AS total_amt
                    FROM month_records
                    WHERE type = 'money' AND payload->>'transaction_type' = 'expense'
                    GROUP BY category_name
                ) cat_money
            ), '{}'::jsonb)
        ),
        'journal', jsonb_build_object(
            'count', COUNT(*) FILTER (WHERE type = 'journal'),
            'average_mood', CASE 
                WHEN COUNT(*) FILTER (WHERE type = 'journal' AND (payload->>'mood') IS NOT NULL) > 0 
                THEN ROUND(AVG((payload->>'mood')::numeric) FILTER (WHERE type = 'journal' AND (payload->>'mood') IS NOT NULL), 2)
                ELSE NULL 
            END
        )
    )
    INTO v_month_metrics
    FROM month_records;

    INSERT INTO public.summaries (user_id, period_type, period_start, period_end, metrics, computed_at)
    VALUES (p_user_id, 'month', v_month_start, v_month_end, v_month_metrics, now())
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET 
        period_end = EXCLUDED.period_end,
        metrics = EXCLUDED.metrics,
        computed_at = now(),
        updated_at = now();

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to run rollups for all users
CREATE OR REPLACE FUNCTION public.compute_all_active_rollups()
RETURNS VOID AS $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN SELECT id FROM public.profiles LOOP
        PERFORM public.compute_user_rollups(r.id, CURRENT_DATE);
        -- Also recompute yesterday just in case of late records
        PERFORM public.compute_user_rollups(r.id, CURRENT_DATE - 1);
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- 20261106000004_create_cron_jobs.sql
-- Configure pg_cron scheduled jobs for nightly automated rollups

DO $$
BEGIN
    -- Check if pg_cron extension is available/enabled
    IF EXISTS (
        SELECT 1 FROM pg_extension WHERE extname = 'pg_cron'
    ) THEN
        -- Unschedule existing job if present
        PERFORM cron.unschedule('nightly_user_rollups')
        WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'nightly_user_rollups');

        -- Schedule rollup job every day at 00:05 UTC
        PERFORM cron.schedule(
            'nightly_user_rollups',
            '5 0 * * *',
            'SELECT public.compute_all_active_rollups();'
        );
    END IF;
END $$;
-- 20261106000005_enforce_cross_tenant_category_isolation.sql
-- Tighten RLS policies on public.records to prevent cross-tenant category association

DROP POLICY IF EXISTS "Users can create own records" ON public.records;
CREATE POLICY "Users can create own records"
    ON public.records FOR INSERT
    WITH CHECK (
        auth.uid() = user_id AND (
            category_id IS NULL OR EXISTS (
                SELECT 1 FROM public.categories c
                WHERE c.id = category_id AND c.user_id = auth.uid()
            )
        )
    );

DROP POLICY IF EXISTS "Users can update own records" ON public.records;
CREATE POLICY "Users can update own records"
    ON public.records FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (
        auth.uid() = user_id AND (
            category_id IS NULL OR EXISTS (
                SELECT 1 FROM public.categories c
                WHERE c.id = category_id AND c.user_id = auth.uid()
            )
        )
    );
