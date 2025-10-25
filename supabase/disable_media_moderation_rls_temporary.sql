-- TEMPORARY FIX: Disable RLS on media_moderation table
-- WARNING: This reduces security but allows post creation to work
-- Use this only as a temporary measure while proper RLS policies are being set up

-- Disable RLS temporarily
ALTER TABLE media_moderation DISABLE ROW LEVEL SECURITY;

-- Grant all permissions to authenticated users
GRANT ALL ON media_moderation TO authenticated;
GRANT ALL ON media_moderation TO anon;
GRANT ALL ON media_moderation TO service_role;

-- Note: This is a temporary fix. The proper solution is to set up correct RLS policies
-- as defined in fix_media_moderation_rls_simple.sql
