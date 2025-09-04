-- Complete Platform Fee System Setup
-- This script creates the entire platform fee system from scratch
-- Run this in your Supabase SQL editor

-- Create platform_fee_configs table
CREATE TABLE IF NOT EXISTS platform_fee_configs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    fee_percentage DECIMAL(5,2) NOT NULL CHECK (fee_percentage >= 0 AND fee_percentage <= 100),
    minimum_fee DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (minimum_fee >= 0),
    maximum_fee DECIMAL(10,2) NOT NULL DEFAULT 1000 CHECK (maximum_fee >= 0),
    is_active BOOLEAN NOT NULL DEFAULT false,
    effective_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    -- Ensure only one active config at a time
    CONSTRAINT unique_active_config EXCLUDE (is_active WITH =) WHERE (is_active = true)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_platform_fee_configs_active ON platform_fee_configs(is_active);
CREATE INDEX IF NOT EXISTS idx_platform_fee_configs_effective_date ON platform_fee_configs(effective_date DESC);
CREATE INDEX IF NOT EXISTS idx_platform_fee_configs_created_by ON platform_fee_configs(created_by);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_platform_fee_configs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_platform_fee_configs_updated_at
    BEFORE UPDATE ON platform_fee_configs
    FOR EACH ROW
    EXECUTE FUNCTION update_platform_fee_configs_updated_at();

-- Enable Row Level Security
ALTER TABLE platform_fee_configs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Admins can view all fee configs
CREATE POLICY "Admins can view all platform fee configs" ON platform_fee_configs
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Admins can insert new fee configs
CREATE POLICY "Admins can create platform fee configs" ON platform_fee_configs
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
        AND (created_by = auth.uid() OR created_by IS NULL)
    );

-- Admins can update fee configs
CREATE POLICY "Admins can update platform fee configs" ON platform_fee_configs
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Admins can delete fee configs
CREATE POLICY "Admins can delete platform fee configs" ON platform_fee_configs
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Create a function to get current active fee config
CREATE OR REPLACE FUNCTION get_current_platform_fee_config()
RETURNS TABLE (
    id UUID,
    fee_percentage DECIMAL(5,2),
    minimum_fee DECIMAL(10,2),
    maximum_fee DECIMAL(10,2),
    is_active BOOLEAN,
    effective_date TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        pfc.id,
        pfc.fee_percentage,
        pfc.minimum_fee,
        pfc.maximum_fee,
        pfc.is_active,
        pfc.effective_date
    FROM platform_fee_configs pfc
    WHERE pfc.is_active = true
    ORDER BY pfc.effective_date DESC
    LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to calculate platform fee
CREATE OR REPLACE FUNCTION calculate_platform_fee(
    transaction_amount DECIMAL(10,2)
)
RETURNS TABLE (
    original_amount DECIMAL(10,2),
    fee_percentage DECIMAL(5,2),
    calculated_fee DECIMAL(10,2),
    final_fee DECIMAL(10,2),
    net_amount DECIMAL(10,2)
) AS $$
DECLARE
    current_config RECORD;
    calculated_fee DECIMAL(10,2);
    final_fee DECIMAL(10,2);
BEGIN
    -- Get current active fee config
    SELECT * INTO current_config FROM get_current_platform_fee_config();
    
    -- If no config found, use default values
    IF current_config IS NULL THEN
        current_config.fee_percentage := 5.00;
        current_config.minimum_fee := 0.00;
        current_config.maximum_fee := 1000.00;
    END IF;
    
    -- Calculate fee
    calculated_fee := (transaction_amount * current_config.fee_percentage) / 100;
    
    -- Apply minimum and maximum limits
    final_fee := GREATEST(current_config.minimum_fee, LEAST(calculated_fee, current_config.maximum_fee));
    
    RETURN QUERY SELECT
        transaction_amount,
        current_config.fee_percentage,
        calculated_fee,
        final_fee,
        transaction_amount - final_fee;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT SELECT ON platform_fee_configs TO authenticated;
GRANT EXECUTE ON FUNCTION get_current_platform_fee_config() TO authenticated;
GRANT EXECUTE ON FUNCTION calculate_platform_fee(DECIMAL) TO authenticated;

-- Create a view for easy access to current fee config
CREATE OR REPLACE VIEW current_platform_fee AS
SELECT 
    id,
    fee_percentage,
    minimum_fee,
    maximum_fee,
    effective_date
FROM platform_fee_configs
WHERE is_active = true
ORDER BY effective_date DESC
LIMIT 1;

-- Grant access to the view
GRANT SELECT ON current_platform_fee TO authenticated;

-- Insert default platform fee configuration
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
    1000.00, -- £1000 maximum fee
    true,  -- Active by default
    NOW(),
    NULL   -- No created_by initially, will be updated when first admin makes changes
WHERE NOT EXISTS (
    SELECT 1 FROM platform_fee_configs WHERE is_active = true
);

-- Verify the setup
SELECT 'Platform Fee System Setup Complete!' as status;

-- Show the created configuration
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
SELECT 'Fee Calculation Test:' as test_name;
SELECT * FROM calculate_platform_fee(100.00);

-- Test getting current fee config
SELECT 'Current Fee Config Test:' as test_name;
SELECT * FROM get_current_platform_fee_config();
