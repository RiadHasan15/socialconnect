-- =============================================
-- Fix Creator Verifications RLS Policies
-- This script fixes the RLS policy issues for creator_verifications table
-- =============================================

-- First, ensure the table exists and has the correct structure
CREATE TABLE IF NOT EXISTS creator_verifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
    verification_documents JSONB DEFAULT '[]',
    business_info JSONB DEFAULT '{}',
    personal_info JSONB DEFAULT '{}',
    review_notes TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewer_id UUID REFERENCES profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on the table
ALTER TABLE creator_verifications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view their own verifications" ON creator_verifications;
DROP POLICY IF EXISTS "Users can insert their own verifications" ON creator_verifications;
DROP POLICY IF EXISTS "Admins can view all verifications" ON creator_verifications;
DROP POLICY IF EXISTS "Admins can update verifications" ON creator_verifications;
DROP POLICY IF EXISTS "Users can delete their own verifications" ON creator_verifications;

-- Create comprehensive RLS policies
-- Users can view their own verifications
CREATE POLICY "Users can view their own verifications" ON creator_verifications
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own verifications (this is the critical one for the toggle)
CREATE POLICY "Users can insert their own verifications" ON creator_verifications
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own verifications (for status changes)
CREATE POLICY "Users can update their own verifications" ON creator_verifications
    FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own verifications (for cleanup)
CREATE POLICY "Users can delete their own verifications" ON creator_verifications
    FOR DELETE USING (auth.uid() = user_id);

-- Admins can view all verifications
CREATE POLICY "Admins can view all verifications" ON creator_verifications
    FOR SELECT USING (
        EXISTS(
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND is_admin = TRUE
        )
    );

-- Admins can update all verifications
CREATE POLICY "Admins can update all verifications" ON creator_verifications
    FOR UPDATE USING (
        EXISTS(
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND is_admin = TRUE
        )
    );

-- Admins can delete all verifications
CREATE POLICY "Admins can delete all verifications" ON creator_verifications
    FOR DELETE USING (
        EXISTS(
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND is_admin = TRUE
        )
    );

-- Create a function to check if user can create verification
CREATE OR REPLACE FUNCTION can_user_create_verification(user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    -- Check if user exists and is authenticated
    IF user_uuid IS NULL OR user_uuid != auth.uid() THEN
        RETURN FALSE;
    END IF;
    
    -- Check if user already has a pending verification
    IF EXISTS(
        SELECT 1 FROM creator_verifications 
        WHERE user_id = user_uuid AND status = 'pending'
    ) THEN
        RETURN FALSE;
    END IF;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a trigger to automatically set timestamps
CREATE OR REPLACE FUNCTION update_creator_verifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
DROP TRIGGER IF EXISTS update_creator_verifications_updated_at ON creator_verifications;
CREATE TRIGGER update_creator_verifications_updated_at
    BEFORE UPDATE ON creator_verifications
    FOR EACH ROW
    EXECUTE FUNCTION update_creator_verifications_updated_at();

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON creator_verifications TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Create an index for better performance
CREATE INDEX IF NOT EXISTS idx_creator_verifications_user_id ON creator_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_creator_verifications_status ON creator_verifications(status);
CREATE INDEX IF NOT EXISTS idx_creator_verifications_submitted_at ON creator_verifications(submitted_at);

-- Test the policies by checking if they exist
DO $$
BEGIN
    -- Check if policies were created successfully
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'creator_verifications' 
        AND policyname = 'Users can insert their own verifications'
    ) THEN
        RAISE EXCEPTION 'Failed to create RLS policies for creator_verifications table';
    END IF;
    
    RAISE NOTICE 'Creator verifications RLS policies created successfully';
END $$;
