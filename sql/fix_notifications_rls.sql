-- Check current RLS policies on notifications table
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'notifications';

-- Enable RLS on notifications table if not already enabled
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to recreate them properly)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'notifications' AND policyname = 'users_can_read_own_notifications') THEN
        DROP POLICY "users_can_read_own_notifications" ON public.notifications;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'notifications' AND policyname = 'users_can_delete_own_notifications') THEN
        DROP POLICY "users_can_delete_own_notifications" ON public.notifications;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'notifications' AND policyname = 'users_can_update_own_notifications') THEN
        DROP POLICY "users_can_update_own_notifications" ON public.notifications;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'notifications' AND policyname = 'system_can_create_notifications') THEN
        DROP POLICY "system_can_create_notifications" ON public.notifications;
    END IF;
END $$;

-- Create proper RLS policies for notifications table
CREATE POLICY "users_can_read_own_notifications" ON public.notifications
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "users_can_delete_own_notifications" ON public.notifications
    FOR DELETE USING (user_id = auth.uid());

CREATE POLICY "users_can_update_own_notifications" ON public.notifications
    FOR UPDATE USING (user_id = auth.uid());

-- Allow system/service role to create notifications (for server-side operations)
CREATE POLICY "system_can_create_notifications" ON public.notifications
    FOR INSERT WITH CHECK (true); -- Service role bypasses RLS

-- Allow system/service role to delete notifications (for admin operations)
CREATE POLICY "system_can_delete_notifications" ON public.notifications
    FOR DELETE USING (true); -- Service role bypasses RLS

-- Verify the policies were created
SELECT 
    policyname,
    cmd,
    roles,
    qual
FROM pg_policies 
WHERE tablename = 'notifications'
ORDER BY policyname;
