-- Setup Platform Fee System
-- Simple setup script to initialize the platform fee system
-- Run this after creating the main platform_fee_configs table

-- First, ensure we have a default platform fee configuration
-- This will work even if no admin users exist yet
INSERT INTO platform_fee_configs (
    fee_percentage,
    minimum_fee,
    maximum_fee,
    is_active,
    effective_date,
    created_by
) 
SELECT 
    5.00,  -- 5% default fee
    0.00,  -- No minimum fee
    1000.00, -- $1000 maximum fee
    true,  -- Active by default
    NOW(),
    NULL   -- No created_by initially
WHERE NOT EXISTS (
    SELECT 1 FROM platform_fee_configs WHERE is_active = true
);

-- Verify the configuration was created
SELECT 
    id,
    fee_percentage,
    minimum_fee,
    maximum_fee,
    is_active,
    effective_date,
    created_by
FROM platform_fee_configs 
WHERE is_active = true;

-- Test the fee calculation function
SELECT * FROM calculate_platform_fee(100.00);

-- Test getting current fee config
SELECT * FROM get_current_platform_fee_config();
