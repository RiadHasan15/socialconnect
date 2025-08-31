-- Fix for "column reference 'user_id' is ambiguous" error
-- This occurs in the RLS policy for posts table when creating posts

-- Drop and recreate the problematic RLS policy with properly qualified column references
DROP POLICY IF EXISTS "Premium posts require authentication" ON posts;

CREATE POLICY "Premium posts require authentication" ON posts
    FOR SELECT USING (
        is_premium = FALSE OR 
        (auth.uid() IS NOT NULL AND (
            auth.uid() = posts.user_id OR
            EXISTS(
                SELECT 1 FROM subscriptions 
                WHERE subscriber_id = auth.uid() 
                AND creator_id = posts.user_id 
                AND status = 'active'
            )
        ))
    );

-- Also update other policies to be explicit about table qualification for consistency
DROP POLICY IF EXISTS "Users can insert their own posts" ON posts;
CREATE POLICY "Users can insert their own posts" ON posts
    FOR INSERT WITH CHECK (auth.uid() = posts.user_id);

DROP POLICY IF EXISTS "Users can update their own posts" ON posts;
CREATE POLICY "Users can update their own posts" ON posts
    FOR UPDATE USING (auth.uid() = posts.user_id);

DROP POLICY IF EXISTS "Users can delete their own posts" ON posts;
CREATE POLICY "Users can delete their own posts" ON posts
    FOR DELETE USING (auth.uid() = posts.user_id);
