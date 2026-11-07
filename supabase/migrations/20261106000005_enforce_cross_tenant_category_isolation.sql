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
