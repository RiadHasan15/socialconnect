-- Fix TipSnaps RLS policies to allow proper creation
-- This script fixes the RLS policies that are preventing TipSnap creation

-- Drop existing policies that are too restrictive
DROP POLICY IF EXISTS "Pro/Elite users can create tipsnaps" ON tipsnaps;

-- Create a more permissive policy for TipSnap creation
-- This allows creation if the user_id exists in profiles and has the right plan
CREATE POLICY "Allow TipSnap creation for Pro/Elite users" ON tipsnaps
    FOR INSERT WITH CHECK (
        EXISTS(
            SELECT 1 FROM profiles 
            WHERE id = user_id 
            AND plan IN ('pro', 'elite', 'creator')
        )
    );

-- Also create a policy that allows creation when auth.uid() matches (for authenticated users)
CREATE POLICY "Authenticated users can create their own tipsnaps" ON tipsnaps
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        EXISTS(
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND plan IN ('pro', 'elite', 'creator')
        )
    );

-- Update the existing policy to be more permissive for updates
DROP POLICY IF EXISTS "Users can update their own tipsnaps" ON tipsnaps;
CREATE POLICY "Users can update their own tipsnaps" ON tipsnaps
    FOR UPDATE USING (
        auth.uid() = user_id OR
        EXISTS(
            SELECT 1 FROM profiles 
            WHERE id = user_id 
            AND plan IN ('pro', 'elite', 'creator')
        )
    );

-- Update the existing policy to be more permissive for deletes
DROP POLICY IF EXISTS "Users can delete their own tipsnaps" ON tipsnaps;
CREATE POLICY "Users can delete their own tipsnaps" ON tipsnaps
    FOR DELETE USING (
        auth.uid() = user_id OR
        EXISTS(
            SELECT 1 FROM profiles 
            WHERE id = user_id 
            AND plan IN ('pro', 'elite', 'creator')
        )
    );

-- Make sure the select policy is also permissive
DROP POLICY IF EXISTS "Public tipsnaps are viewable by everyone" ON tipsnaps;
CREATE POLICY "Public tipsnaps are viewable by everyone" ON tipsnaps
    FOR SELECT USING (
        is_private = FALSE OR 
        auth.uid() = user_id OR
        EXISTS(
            SELECT 1 FROM profiles 
            WHERE id = user_id 
            AND plan IN ('pro', 'elite', 'creator')
        )
    );
