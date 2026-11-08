-- Migration: Seed default starter categories on user signup and populate existing profiles

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, timezone, week_start_day, currency, subscription_status, trial_ends_at)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'timezone', 'UTC'),
        COALESCE((NEW.raw_user_meta_data->>'week_start_day')::SMALLINT, 1),
        COALESCE(NEW.raw_user_meta_data->>'currency', 'USD'),
        'trialing',
        now() + interval '14 days'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Seed starter categories for the new user
    INSERT INTO public.categories (user_id, type, name, color)
    VALUES
        (NEW.id, 'task', 'Work Projects', '#3b82f6'),
        (NEW.id, 'task', 'Personal Errands', '#10b981'),
        (NEW.id, 'habit', 'Fitness & Health', '#ef4444'),
        (NEW.id, 'habit', 'Reading & Learning', '#8b5cf6'),
        (NEW.id, 'time', 'Deep Work', '#06b6d4'),
        (NEW.id, 'time', 'Meetings', '#f59e0b'),
        (NEW.id, 'money', 'Food & Dining', '#f97316'),
        (NEW.id, 'money', 'Income & Freelance', '#16a34a'),
        (NEW.id, 'journal', 'Daily Reflection', '#a855f7')
    ON CONFLICT (user_id, type, name) DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Seed default categories for existing profiles that have none
INSERT INTO public.categories (user_id, type, name, color)
SELECT p.id, c.type, c.name, c.color
FROM public.profiles p
CROSS JOIN (
    VALUES
        ('task'::text, 'Work Projects'::text, '#3b82f6'::varchar(7)),
        ('task'::text, 'Personal Errands'::text, '#10b981'::varchar(7)),
        ('habit'::text, 'Fitness & Health'::text, '#ef4444'::varchar(7)),
        ('habit'::text, 'Reading & Learning'::text, '#8b5cf6'::varchar(7)),
        ('time'::text, 'Deep Work'::text, '#06b6d4'::varchar(7)),
        ('time'::text, 'Meetings'::text, '#f59e0b'::varchar(7)),
        ('money'::text, 'Food & Dining'::text, '#f97316'::varchar(7)),
        ('money'::text, 'Income & Freelance'::text, '#16a34a'::varchar(7)),
        ('journal'::text, 'Daily Reflection'::text, '#a855f7'::varchar(7))
) AS c(type, name, color)
ON CONFLICT (user_id, type, name) DO NOTHING;
