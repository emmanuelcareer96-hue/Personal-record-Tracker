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
