-- Migration: Add minimum entries requirement to raffles
-- This adds support for requiring minimum participation before raffles can be completed

-- Add min_entries_required column to raffles table
ALTER TABLE raffles 
ADD COLUMN IF NOT EXISTS min_entries_required INTEGER DEFAULT 0;

-- Add comment for documentation
COMMENT ON COLUMN raffles.min_entries_required IS 'Minimum number of entries required before raffle can be completed (0 = no minimum)';

-- Update existing raffles to have no minimum requirement (backward compatibility)
UPDATE raffles 
SET min_entries_required = 0 
WHERE min_entries_required IS NULL;