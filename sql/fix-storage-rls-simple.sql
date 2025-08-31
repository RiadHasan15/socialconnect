-- ========================================
-- FIX FOR: Storage RLS Policies (Simplified)
-- ========================================
--
-- This creates storage policies without trying to modify table ownership
-- Execute this SQL in your Supabase Dashboard > SQL Editor
-- ========================================

-- ========================================
-- STORAGE BUCKET POLICIES
-- ========================================

-- Drop existing storage policies if they exist
DROP POLICY IF EXISTS "Public bucket access" ON storage.buckets;
DROP POLICY IF EXISTS "Users can view storage buckets" ON storage.buckets;

-- Allow public access to view buckets
CREATE POLICY "Public bucket access" ON storage.buckets
    FOR SELECT USING (true);

-- ========================================
-- STORAGE OBJECTS POLICIES (PERMISSIVE FOR DEVELOPMENT)
-- ========================================

-- Drop existing storage object policies
DROP POLICY IF EXISTS "Public objects are viewable" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload objects" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own objects" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own objects" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete" ON storage.objects;

-- Allow public viewing of objects (for posts, avatars, etc.)
CREATE POLICY "Public objects are viewable" ON storage.objects
    FOR SELECT USING (true);

-- Allow anyone to upload (permissive for development)
CREATE POLICY "Anyone can upload" ON storage.objects
    FOR INSERT WITH CHECK (true);

-- Allow anyone to update (permissive for development)  
CREATE POLICY "Anyone can update" ON storage.objects
    FOR UPDATE USING (true);

-- Allow anyone to delete (permissive for development)
CREATE POLICY "Anyone can delete" ON storage.objects
    FOR DELETE USING (true);

-- ========================================
-- VERIFICATION QUERIES
-- ========================================
-- Run these after applying the fix to verify:

-- Check if policies exist
SELECT schemaname, tablename, policyname, permissive, cmd
FROM pg_policies 
WHERE schemaname = 'storage'
ORDER BY tablename, policyname;

-- Show RLS status (simplified for compatibility)
SELECT schemaname, tablename, rowsecurity
FROM pg_tables 
WHERE schemaname = 'storage';
