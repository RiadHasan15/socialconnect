-- Simple fix for media_moderation RLS policies
-- This script only updates the RLS policies to allow post creation

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "System can insert media moderation records" ON media_moderation;
DROP POLICY IF EXISTS "Admins can view all media moderation" ON media_moderation;
DROP POLICY IF EXISTS "Admins can update media moderation" ON media_moderation;
DROP POLICY IF EXISTS "Users can view their own media moderation" ON media_moderation;
DROP POLICY IF EXISTS "Only admins can insert media moderation" ON media_moderation;
DROP POLICY IF EXISTS "Only admins can view media moderation" ON media_moderation;
DROP POLICY IF EXISTS "Only admins can update media moderation" ON media_moderation;

-- Create more permissive policies that allow system operations

-- Allow system/service role and authenticated users to insert
CREATE POLICY "System can insert media moderation records" ON media_moderation
    FOR INSERT WITH CHECK (
        auth.role() = 'service_role' OR
        auth.role() = 'anon' OR
        auth.uid() IS NOT NULL
    );

-- Allow admins and service role to view all records
CREATE POLICY "Admins can view all media moderation" ON media_moderation
    FOR SELECT USING (
        auth.role() = 'service_role' OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND is_admin = TRUE
        )
    );

-- Allow admins and service role to update records
CREATE POLICY "Admins can update media moderation" ON media_moderation
    FOR UPDATE USING (
        auth.role() = 'service_role' OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND is_admin = TRUE
        )
    );

-- Allow users to view their own media moderation records
CREATE POLICY "Users can view their own media moderation" ON media_moderation
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM posts 
            WHERE id = media_moderation.post_id 
            AND user_id = auth.uid()
        )
    );

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE ON media_moderation TO authenticated;
GRANT SELECT, INSERT, UPDATE ON media_moderation TO anon;
GRANT ALL ON media_moderation TO service_role;
