-- supabase/seed.sql
-- Realistic 60-day seed dataset covering all 5 record types and pre-calculated rollups

DO $$
DECLARE
    v_demo_user_id UUID := 'd0000000-0000-0000-0000-000000000001'::uuid;
    v_cat_work_task UUID := gen_random_uuid();
    v_cat_personal_task UUID := gen_random_uuid();
    v_cat_health_habit UUID := gen_random_uuid();
    v_cat_mind_habit UUID := gen_random_uuid();
    v_cat_coding_time UUID := gen_random_uuid();
    v_cat_meeting_time UUID := gen_random_uuid();
    v_cat_food_expense UUID := gen_random_uuid();
    v_cat_tech_expense UUID := gen_random_uuid();
    v_cat_salary_income UUID := gen_random_uuid();
    v_cat_journal UUID := gen_random_uuid();

    v_day_offset INT;
    v_current_date DATE := CURRENT_DATE;
    v_record_date DATE;
    v_ts TIMESTAMPTZ;
    v_mood INT;
BEGIN
    -- 1. Ensure Demo User Exists in Auth & Profiles
    INSERT INTO auth.users (id, email, raw_user_meta_data)
    VALUES (v_demo_user_id, 'demo@example.com', '{"timezone": "America/New_York", "currency": "USD", "week_start_day": 1}'::jsonb)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.profiles (id, email, timezone, week_start_day, currency, email_digest_weekly, email_digest_monthly)
    VALUES (v_demo_user_id, 'demo@example.com', 'America/New_York', 1, 'USD', true, true)
    ON CONFLICT (id) DO UPDATE SET timezone = 'America/New_York', currency = 'USD';

    -- 2. Insert Default Categories
    INSERT INTO public.categories (id, user_id, type, name, color) VALUES
        (v_cat_work_task, v_demo_user_id, 'task', 'Work Projects', '#3b82f6'),
        (v_cat_personal_task, v_demo_user_id, 'task', 'Personal Errands', '#10b981'),
        (v_cat_health_habit, v_demo_user_id, 'habit', 'Fitness & Health', '#ef4444'),
        (v_cat_mind_habit, v_demo_user_id, 'habit', 'Reading & Learning', '#8b5cf6'),
        (v_cat_coding_time, v_demo_user_id, 'time', 'Deep Coding', '#06b6d4'),
        (v_cat_meeting_time, v_demo_user_id, 'time', 'Team Syncs', '#f59e0b'),
        (v_cat_food_expense, v_demo_user_id, 'money', 'Dining & Groceries', '#f97316'),
        (v_cat_tech_expense, v_demo_user_id, 'money', 'Software & Gear', '#6366f1'),
        (v_cat_salary_income, v_demo_user_id, 'money', 'Consulting & Salary', '#22c55e'),
        (v_cat_journal, v_demo_user_id, 'journal', 'Daily Reflections', '#ec4899')
    ON CONFLICT (user_id, type, name) DO NOTHING;

    -- Clean existing records for clean idempotent seed
    DELETE FROM public.records WHERE user_id = v_demo_user_id;

    -- 3. Populate 60 Days of Records
    FOR v_day_offset IN 0..59 LOOP
        v_record_date := v_current_date - v_day_offset;
        v_ts := (v_record_date::text || ' 09:30:00')::timestamp AT TIME ZONE 'America/New_York';

        -- A. Tasks (2 to 4 tasks per day)
        INSERT INTO public.records (user_id, type, category_id, occurred_at, title, status, payload)
        VALUES 
            (v_demo_user_id, 'task', v_cat_work_task, v_ts, 
             'Review pull requests & architectural specs', 
             CASE WHEN v_day_offset = 0 THEN 'doing' ELSE 'done' END, 
             '{"priority": "high", "due_date": null}'::jsonb),
            (v_demo_user_id, 'task', v_cat_personal_task, v_ts + interval '2 hours', 
             'Review weekly budget and financial targets', 
             'done', 
             '{"priority": "medium", "due_date": null}'::jsonb);

        IF (v_day_offset % 3 = 0) THEN
            INSERT INTO public.records (user_id, type, category_id, occurred_at, title, status, payload)
            VALUES (v_demo_user_id, 'task', v_cat_work_task, v_ts + interval '4 hours', 
                    'Write automated end-to-end smoke test', 'done', '{"priority": "high"}'::jsonb);
        END IF;

        -- B. Habits (2 habits per day)
        INSERT INTO public.records (user_id, type, category_id, occurred_at, title, numeric_value, unit, status, payload)
        VALUES 
            (v_demo_user_id, 'habit', v_cat_health_habit, v_ts + interval '1 hour', 
             'Morning Workout & Stretching', 1, 'times', 'done', 
             '{"target_daily": 1, "target_weekly": 5, "habit_type": "boolean"}'::jsonb),
            (v_demo_user_id, 'habit', v_cat_mind_habit, v_ts + interval '11 hours', 
             'Read technical book (30 mins)', 1, 'times', 
             CASE WHEN (v_day_offset % 5 = 0) THEN 'todo' ELSE 'done' END, 
             '{"target_daily": 1, "target_weekly": 7, "habit_type": "boolean"}'::jsonb);

        -- C. Time Logs (Deep Coding + Meetings)
        INSERT INTO public.records (user_id, type, category_id, occurred_at, title, numeric_value, unit, payload)
        VALUES 
            (v_demo_user_id, 'time', v_cat_coding_time, v_ts + interval '1 hour', 
             'Feature engineering and refactoring', 120 + (v_day_offset % 4) * 30, 'minutes', 
             '{"activity": "Coding", "duration_minutes": 180}'::jsonb);

        IF (v_day_offset % 2 = 0) THEN
            INSERT INTO public.records (user_id, type, category_id, occurred_at, title, numeric_value, unit, payload)
            VALUES (v_demo_user_id, 'time', v_cat_meeting_time, v_ts + interval '5 hours', 
                    'Sprint planning & alignment sync', 45, 'minutes', 
                    '{"activity": "Team Sync", "duration_minutes": 45}'::jsonb);
        END IF;

        -- D. Money Records (Food, Tech, periodic Income)
        INSERT INTO public.records (user_id, type, category_id, occurred_at, title, numeric_value, unit, payload)
        VALUES (v_demo_user_id, 'money', v_cat_food_expense, v_ts + interval '3 hours', 
                'Lunch & healthy groceries', 24.50 + (v_day_offset % 15), 'USD', 
                '{"transaction_type": "expense", "note": "Daily food & dining"}'::jsonb);

        -- Bi-weekly consulting income
        IF (v_day_offset = 1 OR v_day_offset = 15 OR v_day_offset = 30 OR v_day_offset = 45) THEN
            INSERT INTO public.records (user_id, type, category_id, occurred_at, title, numeric_value, unit, payload)
            VALUES (v_demo_user_id, 'money', v_cat_salary_income, v_ts + interval '1 hour', 
                    'Client retainer disbursement', 3500.00, 'USD', 
                    '{"transaction_type": "income", "note": "Consulting milestone"}'::jsonb);
        END IF;

        -- E. Journal / Note Entries (Mood 1-5)
        v_mood := 3 + ((v_day_offset * 3) % 3); -- Alternates 3, 4, 5
        INSERT INTO public.records (user_id, type, category_id, occurred_at, title, payload)
        VALUES (v_demo_user_id, 'journal', v_cat_journal, v_ts + interval '12 hours', 
                'Daily evening log & energy recap', 
                jsonb_build_object(
                    'mood', v_mood,
                    'body', 'Great productivity cadence today. Finished key deliverables and stayed focused on core priorities.'
                ));

        -- 4. Calculate rollups for each seeded date
        PERFORM public.compute_user_rollups(v_demo_user_id, v_record_date);
    END LOOP;

    RAISE NOTICE 'Seed completed successfully: 60 days of rich sample data generated for demo user %', v_demo_user_id;
END $$;
