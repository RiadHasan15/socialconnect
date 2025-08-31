-- ========================================
-- FIX FOR: Storage RLS and Bucket Issues
-- ========================================
--
-- This fixes the "new row violates row-level security policy" and "Bucket not found" errors
-- when uploading images/media files.
--
-- Execute this SQL in your Supabase Dashboard > SQL Editor
-- ========================================

-- First, let's check if storage schema exists and enable RLS
DO $$
BEGIN
    -- Enable RLS on storage.objects table if it exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'objects') THEN
        ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
    END IF;
    
    -- Enable RLS on storage.buckets table if it exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'buckets') THEN
        ALTER TABLE storage.buckets ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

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
-- STORAGE OBJECTS POLICIES
-- ========================================

-- Drop existing storage object policies
DROP POLICY IF EXISTS "Public objects are viewable" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload objects" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own objects" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own objects" ON storage.objects;

-- Allow public viewing of objects (for posts, avatars, etc.)
CREATE POLICY "Public objects are viewable" ON storage.objects
    FOR SELECT USING (true);

-- Allow authenticated users to upload objects
CREATE POLICY "Users can upload objects" ON storage.objects
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Allow users to update their own objects
CREATE POLICY "Users can update their own objects" ON storage.objects
    FOR UPDATE USING (auth.uid()::text = (storage.foldername(name))[1]);

-- Allow users to delete their own objects  
CREATE POLICY "Users can delete their own objects" ON storage.objects
    FOR DELETE USING (auth.uid()::text = (storage.foldername(name))[1]);

-- ========================================
-- ALTERNATIVE: More permissive policies for testing
-- ========================================
-- If the above policies don't work, uncomment these more permissive ones:

-- DROP POLICY IF EXISTS "Anyone can upload" ON storage.objects;
-- CREATE POLICY "Anyone can upload" ON storage.objects
--     FOR INSERT WITH CHECK (true);

-- DROP POLICY IF EXISTS "Anyone can update" ON storage.objects;  
-- CREATE POLICY "Anyone can update" ON storage.objects
--     FOR UPDATE USING (true);

-- ========================================
-- VERIFICATION QUERIES
-- ========================================
-- Run these after applying the fix to verify:

-- Check if policies exist
-- SELECT schemaname, tablename, policyname, permissive, cmd, qual
-- FROM pg_policies 
-- WHERE schemaname = 'storage';

-- Check if RLS is enabled
-- SELECT schemaname, tablename, rowsecurity, forcerowsecurity
-- FROM pg_tables 
-- WHERE schemaname = 'storage';
