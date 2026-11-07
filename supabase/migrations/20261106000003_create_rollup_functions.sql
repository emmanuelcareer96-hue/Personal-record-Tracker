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
