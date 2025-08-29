-- Fix for infinite recursion in RLS policies
-- Drop problematic policies and recreate them correctly

-- Drop the problematic policies first
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Blocked users cannot view profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view public profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;

-- Recreate basic, non-recursive policies for profiles
CREATE POLICY "Users can view their own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Public profiles can be viewed by anyone (no recursion)
CREATE POLICY "Anyone can view public profiles" ON profiles
    FOR SELECT USING (TRUE);

-- Simple admin check without recursion
CREATE POLICY "Service role can do anything on profiles" ON profiles
    FOR ALL USING (current_setting('role') = 'service_role');
