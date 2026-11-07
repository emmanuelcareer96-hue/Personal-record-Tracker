-- supabase/tests/rls_isolation_test.sql
-- Automated SQL verification of Row Level Security (RLS) isolation between User A and User B.
-- Run in Supabase SQL editor or via psql / pg_prove.

BEGIN;

-- 1. Setup mock users in auth.users if not present
INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES 
    ('00000000-0000-0000-0000-00000000000a'::uuid, 'user_a@example.com', '{"timezone": "America/New_York", "currency": "USD"}'::jsonb),
    ('00000000-0000-0000-0000-00000000000b'::uuid, 'user_b@example.com', '{"timezone": "Europe/London", "currency": "GBP"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Profiles are automatically created via handle_new_user trigger, but ensure they exist
INSERT INTO public.profiles (id, email, timezone, currency)
VALUES 
    ('00000000-0000-0000-0000-00000000000a'::uuid, 'user_a@example.com', 'America/New_York', 'USD'),
    ('00000000-0000-0000-0000-00000000000b'::uuid, 'user_b@example.com', 'Europe/London', 'GBP')
ON CONFLICT (id) DO NOTHING;

-- 2. Insert records under User A identity
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = '00000000-0000-0000-0000-00000000000a';

INSERT INTO public.categories (id, user_id, type, name, color)
VALUES ('11111111-1111-1111-1111-111111111111'::uuid, '00000000-0000-0000-0000-00000000000a'::uuid, 'task', 'Work A', '#3b82f6')
ON CONFLICT DO NOTHING;

INSERT INTO public.records (id, user_id, type, category_id, title, status)
VALUES ('22222222-2222-2222-2222-222222222222'::uuid, '00000000-0000-0000-0000-00000000000a'::uuid, 'task', '11111111-1111-1111-1111-111111111111'::uuid, 'User A Secret Task', 'todo')
ON CONFLICT DO NOTHING;

-- 3. Insert records under User B identity
SET LOCAL "request.jwt.claim.sub" = '00000000-0000-0000-0000-00000000000b';

INSERT INTO public.categories (id, user_id, type, name, color)
VALUES ('33333333-3333-3333-3333-333333333333'::uuid, '00000000-0000-0000-0000-00000000000b'::uuid, 'task', 'Work B', '#ef4444')
ON CONFLICT DO NOTHING;

INSERT INTO public.records (id, user_id, type, category_id, title, status)
VALUES ('44444444-4444-4444-4444-444444444444'::uuid, '00000000-0000-0000-0000-00000000000b'::uuid, 'task', '33333333-3333-3333-3333-333333333333'::uuid, 'User B Private Financials', 'done')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 4. TEST SUITE: Switch to User A and test access to User B's rows
-- ============================================================================
SET LOCAL "request.jwt.claim.sub" = '00000000-0000-0000-0000-00000000000a';

DO $$
DECLARE
    v_count INT;
    v_updated_rows INT;
    v_deleted_rows INT;
BEGIN
    -- Test 4.1: User A must NOT be able to SELECT User B's records
    SELECT COUNT(*) INTO v_count
    FROM public.records
    WHERE id = '44444444-4444-4444-4444-444444444444';

    IF v_count <> 0 THEN
        RAISE EXCEPTION 'RLS FAILED: User A was able to read User B record!';
    END IF;

    -- Test 4.2: User A must see exactly their own record
    SELECT COUNT(*) INTO v_count
    FROM public.records
    WHERE id = '22222222-2222-2222-2222-222222222222';

    IF v_count <> 1 THEN
        RAISE EXCEPTION 'RLS FAILED: User A cannot read their own record!';
    END IF;

    -- Test 4.3: User A attempting to UPDATE User B's record affects 0 rows
    UPDATE public.records
    SET title = 'Hacked by User A'
    WHERE id = '44444444-4444-4444-4444-444444444444';
    GET DIAGNOSTICS v_updated_rows = ROW_COUNT;

    IF v_updated_rows <> 0 THEN
        RAISE EXCEPTION 'RLS FAILED: User A was able to update User B record!';
    END IF;

    -- Test 4.4: User A attempting to DELETE User B's record affects 0 rows
    DELETE FROM public.records
    WHERE id = '44444444-4444-4444-4444-444444444444';
    GET DIAGNOSTICS v_deleted_rows = ROW_COUNT;

    IF v_deleted_rows <> 0 THEN
        RAISE EXCEPTION 'RLS FAILED: User A was able to delete User B record!';
    END IF;

    RAISE NOTICE 'SUCCESS: All RLS isolation tests passed cleanly for User A!';
END $$;

-- Test 4.5: User A attempting to spoof user_id on INSERT must fail RLS WITH CHECK
DO $$
BEGIN
    BEGIN
        INSERT INTO public.records (user_id, type, title)
        VALUES ('00000000-0000-0000-0000-00000000000b'::uuid, 'task', 'Spoofed Insert');
        RAISE EXCEPTION 'RLS FAILED: User A was able to insert a row with User B user_id!';
    EXCEPTION WHEN row_security_active_violation OR check_violation THEN
        RAISE NOTICE 'SUCCESS: User A spoofed INSERT was rejected by RLS!';
    END;
END $$;

-- Test 4.6: User A attempting to associate their record with User B's category must fail RLS WITH CHECK
DO $$
BEGIN
    BEGIN
        INSERT INTO public.records (user_id, type, category_id, title)
        VALUES ('00000000-0000-0000-0000-00000000000a'::uuid, 'task', '33333333-3333-3333-3333-333333333333'::uuid, 'Cross tenant category task');
        RAISE EXCEPTION 'RLS FAILED: User A was able to attach User B category!';
    EXCEPTION WHEN row_security_active_violation OR check_violation THEN
        RAISE NOTICE 'SUCCESS: Cross-tenant category association was rejected by RLS!';
    END;
END $$;

ROLLBACK;
