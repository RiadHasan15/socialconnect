-- Migration script to fix content_reports table structure
-- This handles the case where an older version of the table exists

-- First, let's check what we're dealing with
DO $$
DECLARE 
    table_exists BOOLEAN;
    column_exists BOOLEAN;
BEGIN
    -- Check if table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'content_reports'
    ) INTO table_exists;
    
    IF table_exists THEN
        RAISE NOTICE '✅ content_reports table exists';
        
        -- Check if target_type column exists
        SELECT EXISTS (
            SELECT FROM information_schema.columns 
            WHERE table_name = 'content_reports' 
            AND column_name = 'target_type'
        ) INTO column_exists;
        
        IF column_exists THEN
            RAISE NOTICE '✅ target_type column exists - schema is correct';
        ELSE
            RAISE NOTICE '❌ target_type column missing - need to migrate table';
        END IF;
    ELSE
        RAISE NOTICE '❌ content_reports table does not exist';
    END IF;
END $$;

-- Option 1: If you have no important data, DROP and RECREATE (DESTRUCTIVE!)
-- Uncomment the lines below ONLY if you want to lose all existing data
/*
DROP TABLE IF EXISTS content_reports CASCADE;
DROP TABLE IF EXISTS admin_messages CASCADE;
DROP TABLE IF EXISTS report_actions CASCADE;
*/

-- Option 2: ALTER existing table to add missing columns (SAFE)
-- This adds missing columns if they don't exist

-- Check and add target_type column
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'target_type'
    ) THEN
        ALTER TABLE content_reports 
        ADD COLUMN target_type VARCHAR(50) DEFAULT 'post' 
        CHECK (target_type IN ('post', 'comment', 'message', 'conversation', 'profile', 'tipsnap_comment'));
        
        RAISE NOTICE '✅ Added target_type column';
    END IF;
END $$;

-- Check and add target_id column  
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'target_id'
    ) THEN
        ALTER TABLE content_reports 
        ADD COLUMN target_id UUID;
        
        RAISE NOTICE '✅ Added target_id column';
    END IF;
END $$;

-- Check and add reason column
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'reason'
    ) THEN
        ALTER TABLE content_reports 
        ADD COLUMN reason VARCHAR(100) DEFAULT 'other'
        CHECK (reason IN (
            'spam', 'harassment', 'hate_speech', 'violence', 'nudity', 'fake_news',
            'copyright', 'impersonation', 'scam', 'inappropriate_content', 'other'
        ));
        
        RAISE NOTICE '✅ Added reason column';
    END IF;
END $$;

-- Check and add notes column
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'notes'
    ) THEN
        ALTER TABLE content_reports ADD COLUMN notes TEXT;
        RAISE NOTICE '✅ Added notes column';
    END IF;
END $$;

-- Check and add status column
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'status'
    ) THEN
        ALTER TABLE content_reports 
        ADD COLUMN status VARCHAR(20) DEFAULT 'pending' 
        CHECK (status IN ('pending', 'reviewed', 'actioned', 'dismissed'));
        
        RAISE NOTICE '✅ Added status column';
    END IF;
END $$;

-- Check and add priority column
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'priority'
    ) THEN
        ALTER TABLE content_reports 
        ADD COLUMN priority VARCHAR(20) DEFAULT 'medium' 
        CHECK (priority IN ('low', 'medium', 'high', 'urgent'));
        
        RAISE NOTICE '✅ Added priority column';
    END IF;
END $$;

-- Add missing critical columns for your specific schema
DO $$
BEGIN
    -- Add reporter_id if missing
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'reporter_id'
    ) THEN
        ALTER TABLE content_reports 
        ADD COLUMN reporter_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
        
        RAISE NOTICE '✅ Added reporter_id column';
    END IF;
END $$;

DO $$
BEGIN
    -- Add assigned_to if missing
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'assigned_to'
    ) THEN
        ALTER TABLE content_reports 
        ADD COLUMN assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL;
        
        RAISE NOTICE '✅ Added assigned_to column';
    END IF;
END $$;

DO $$
BEGIN
    -- Add action_taken if missing
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'action_taken'
    ) THEN
        ALTER TABLE content_reports ADD COLUMN action_taken VARCHAR(100);
        RAISE NOTICE '✅ Added action_taken column';
    END IF;
END $$;

DO $$
BEGIN
    -- Add action_details if missing
    IF NOT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'action_details'
    ) THEN
        ALTER TABLE content_reports ADD COLUMN action_details JSONB;
        RAISE NOTICE '✅ Added action_details column';
    END IF;
END $$;

-- Migrate existing data from old schema to new schema
DO $$
BEGIN
    -- Check if we have post_id column (old schema) and need to migrate
    IF EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'content_reports' AND column_name = 'post_id'
    ) THEN
        -- Step 1: Migrate data from post_id to target_id
        UPDATE content_reports 
        SET target_id = post_id, target_type = 'post' 
        WHERE target_id IS NULL AND post_id IS NOT NULL;
        
        RAISE NOTICE '✅ Migrated data from post_id to target_id';
        
        -- Step 2: Migrate description to notes (if notes column exists)
        IF EXISTS (
            SELECT FROM information_schema.columns 
            WHERE table_name = 'content_reports' AND column_name = 'notes'
        ) AND EXISTS (
            SELECT FROM information_schema.columns 
            WHERE table_name = 'content_reports' AND column_name = 'description'
        ) THEN
            UPDATE content_reports 
            SET notes = description 
            WHERE notes IS NULL AND description IS NOT NULL;
            
            RAISE NOTICE '✅ Migrated data from description to notes';
        END IF;
    END IF;
END $$;

-- Final verification
DO $$
DECLARE 
    column_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO column_count
    FROM information_schema.columns 
    WHERE table_name = 'content_reports' 
    AND column_name IN ('target_type', 'target_id', 'reason', 'status', 'priority');
    
    RAISE NOTICE '';
    RAISE NOTICE '=== MIGRATION COMPLETE ===';
    RAISE NOTICE 'Found % of 5 required columns', column_count;
    
    IF column_count = 5 THEN
        RAISE NOTICE '✅ content_reports table structure is now correct!';
    ELSE
        RAISE NOTICE '❌ Some columns are still missing. You may need to run the full setup script.';
    END IF;
END $$;