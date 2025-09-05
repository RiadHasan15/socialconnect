-- Create Premium Post Settings Tables
-- This script creates all necessary tables for premium post settings functionality

-- 1. Creator Settings Table (for default pricing preferences)
CREATE TABLE IF NOT EXISTS creator_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    setting_type TEXT NOT NULL,
    default_pay_per_post_price DECIMAL(5,2),
    enable_default_pricing BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, setting_type)
);

-- 2. Pricing Templates Table
CREATE TABLE IF NOT EXISTS pricing_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    price DECIMAL(5,2) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Auto-Pricing Rules Table
CREATE TABLE IF NOT EXISTS auto_pricing_rules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    enabled BOOLEAN DEFAULT true,
    content_type TEXT NOT NULL CHECK (content_type IN ('image', 'video', 'text', 'mixed')),
    min_length INTEGER,
    max_length INTEGER,
    base_price DECIMAL(5,2) NOT NULL,
    length_multiplier DECIMAL(3,2),
    media_count_multiplier DECIMAL(3,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Revenue Goals Table
CREATE TABLE IF NOT EXISTS revenue_goals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    monthly_goal DECIMAL(10,2) DEFAULT 0,
    yearly_goal DECIMAL(10,2) DEFAULT 0,
    enable_notifications BOOLEAN DEFAULT true,
    current_monthly_revenue DECIMAL(10,2) DEFAULT 0,
    current_yearly_revenue DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- 5. Create Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_creator_settings_user_id ON creator_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_creator_settings_type ON creator_settings(setting_type);
CREATE INDEX IF NOT EXISTS idx_pricing_templates_user_id ON pricing_templates(user_id);
CREATE INDEX IF NOT EXISTS idx_auto_pricing_rules_user_id ON auto_pricing_rules(user_id);
CREATE INDEX IF NOT EXISTS idx_auto_pricing_rules_enabled ON auto_pricing_rules(enabled);
CREATE INDEX IF NOT EXISTS idx_revenue_goals_user_id ON revenue_goals(user_id);

-- 6. Create RLS Policies

-- Creator Settings RLS
ALTER TABLE creator_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own creator settings" ON creator_settings
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own creator settings" ON creator_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own creator settings" ON creator_settings
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own creator settings" ON creator_settings
    FOR DELETE USING (auth.uid() = user_id);

-- Pricing Templates RLS
ALTER TABLE pricing_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own pricing templates" ON pricing_templates
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own pricing templates" ON pricing_templates
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pricing templates" ON pricing_templates
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own pricing templates" ON pricing_templates
    FOR DELETE USING (auth.uid() = user_id);

-- Auto-Pricing Rules RLS
ALTER TABLE auto_pricing_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own auto-pricing rules" ON auto_pricing_rules
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own auto-pricing rules" ON auto_pricing_rules
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own auto-pricing rules" ON auto_pricing_rules
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own auto-pricing rules" ON auto_pricing_rules
    FOR DELETE USING (auth.uid() = user_id);

-- Revenue Goals RLS
ALTER TABLE revenue_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own revenue goals" ON revenue_goals
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own revenue goals" ON revenue_goals
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own revenue goals" ON revenue_goals
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own revenue goals" ON revenue_goals
    FOR DELETE USING (auth.uid() = user_id);

-- 7. Create Functions for Auto-Updating Timestamps

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_creator_settings_updated_at 
    BEFORE UPDATE ON creator_settings 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pricing_templates_updated_at 
    BEFORE UPDATE ON pricing_templates 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_auto_pricing_rules_updated_at 
    BEFORE UPDATE ON auto_pricing_rules 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_revenue_goals_updated_at 
    BEFORE UPDATE ON revenue_goals 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 8. Create Function to Calculate Suggested Price Based on Auto-Pricing Rules
CREATE OR REPLACE FUNCTION calculate_suggested_price(
    p_user_id UUID,
    p_content_type TEXT,
    p_caption_length INTEGER DEFAULT 0,
    p_media_count INTEGER DEFAULT 1
)
RETURNS DECIMAL(5,2) AS $$
DECLARE
    suggested_price DECIMAL(5,2) := 1.99; -- Default base price
    rule_record RECORD;
BEGIN
    -- Find the first matching auto-pricing rule for the user
    SELECT * INTO rule_record
    FROM auto_pricing_rules
    WHERE user_id = p_user_id
        AND enabled = true
        AND content_type = p_content_type
        AND (min_length IS NULL OR p_caption_length >= min_length)
        AND (max_length IS NULL OR p_caption_length <= max_length)
    ORDER BY created_at DESC
    LIMIT 1;

    -- If a rule is found, apply it
    IF rule_record IS NOT NULL THEN
        suggested_price := rule_record.base_price;
        
        -- Apply length multiplier if caption is long enough
        IF rule_record.length_multiplier IS NOT NULL AND p_caption_length > 0 THEN
            suggested_price := suggested_price + (p_caption_length * rule_record.length_multiplier);
        END IF;
        
        -- Apply media count multiplier
        IF rule_record.media_count_multiplier IS NOT NULL AND p_media_count > 1 THEN
            suggested_price := suggested_price + ((p_media_count - 1) * rule_record.media_count_multiplier);
        END IF;
    ELSE
        -- Fallback to default pricing logic
        IF p_content_type = 'video' THEN
            suggested_price := 2.99;
        ELSIF p_content_type = 'mixed' THEN
            suggested_price := 2.49;
        END IF;
        
        -- Add length-based pricing
        IF p_caption_length > 100 THEN
            suggested_price := suggested_price + ((p_caption_length - 100) * 0.01);
        END IF;
        
        -- Add media-based pricing
        IF p_media_count > 1 THEN
            suggested_price := suggested_price + ((p_media_count - 1) * 0.5);
        END IF;
    END IF;

    -- Ensure price is within bounds
    suggested_price := GREATEST(0.99, LEAST(99.99, suggested_price));
    
    RETURN suggested_price;
END;
$$ LANGUAGE plpgsql;

-- 9. Create Function to Update Revenue Goals Progress
CREATE OR REPLACE FUNCTION update_revenue_goals_progress()
RETURNS TRIGGER AS $$
DECLARE
    current_month_start DATE := DATE_TRUNC('month', CURRENT_DATE);
    current_year_start DATE := DATE_TRUNC('year', CURRENT_DATE);
    monthly_revenue DECIMAL(10,2);
    yearly_revenue DECIMAL(10,2);
BEGIN
    -- Calculate current monthly revenue from post purchases
    SELECT COALESCE(SUM(amount), 0) INTO monthly_revenue
    FROM post_purchases pp
    JOIN posts p ON pp.post_id = p.id
    WHERE p.user_id = NEW.user_id
        AND pp.created_at >= current_month_start;
    
    -- Calculate current yearly revenue from post purchases
    SELECT COALESCE(SUM(amount), 0) INTO yearly_revenue
    FROM post_purchases pp
    JOIN posts p ON pp.post_id = p.id
    WHERE p.user_id = NEW.user_id
        AND pp.created_at >= current_year_start;
    
    -- Update revenue goals with current progress
    INSERT INTO revenue_goals (user_id, current_monthly_revenue, current_yearly_revenue)
    VALUES (NEW.user_id, monthly_revenue, yearly_revenue)
    ON CONFLICT (user_id) 
    DO UPDATE SET 
        current_monthly_revenue = EXCLUDED.current_monthly_revenue,
        current_yearly_revenue = EXCLUDED.current_yearly_revenue,
        updated_at = NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 10. Create Trigger to Update Revenue Goals When Posts are Purchased
-- Note: This assumes a post_purchases table exists. If not, this trigger will be created when that table is set up.
-- CREATE TRIGGER trigger_update_revenue_goals
--     AFTER INSERT ON post_purchases
--     FOR EACH ROW EXECUTE FUNCTION update_revenue_goals_progress();

-- 11. Insert Default Pricing Templates for New Users
CREATE OR REPLACE FUNCTION create_default_pricing_templates()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert default pricing templates for new users
    INSERT INTO pricing_templates (user_id, name, price, description) VALUES
    (NEW.id, 'Standard Post', 2.99, 'For regular content posts'),
    (NEW.id, 'Premium Content', 4.99, 'For high-quality exclusive content'),
    (NEW.id, 'VIP Access', 9.99, 'For premium subscribers only');
    
    -- Insert default auto-pricing rules
    INSERT INTO auto_pricing_rules (user_id, name, enabled, content_type, base_price, length_multiplier, media_count_multiplier) VALUES
    (NEW.id, 'Image Posts', true, 'image', 1.99, 0.01, 0.5),
    (NEW.id, 'Video Content', true, 'video', 2.99, 0.01, 0.3),
    (NEW.id, 'Text Posts', true, 'text', 1.49, 0.02, 0.0),
    (NEW.id, 'Mixed Media', true, 'mixed', 2.49, 0.01, 0.4);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to set up default templates for new users
-- Note: This will be activated when a user signs up and gets a profile
-- CREATE TRIGGER trigger_create_default_templates
--     AFTER INSERT ON profiles
--     FOR EACH ROW EXECUTE FUNCTION create_default_pricing_templates();

-- 12. Grant necessary permissions
GRANT ALL ON creator_settings TO authenticated;
GRANT ALL ON pricing_templates TO authenticated;
GRANT ALL ON auto_pricing_rules TO authenticated;
GRANT ALL ON revenue_goals TO authenticated;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION calculate_suggested_price TO authenticated;
GRANT EXECUTE ON FUNCTION update_revenue_goals_progress TO authenticated;
GRANT EXECUTE ON FUNCTION create_default_pricing_templates TO authenticated;

COMMENT ON TABLE creator_settings IS 'Stores creator-specific settings like default pricing preferences';
COMMENT ON TABLE pricing_templates IS 'Reusable pricing templates for quick post pricing';
COMMENT ON TABLE auto_pricing_rules IS 'Automatic pricing rules based on content type and characteristics';
COMMENT ON TABLE revenue_goals IS 'Revenue goals and progress tracking for creators';
COMMENT ON FUNCTION calculate_suggested_price IS 'Calculates suggested price based on auto-pricing rules and content characteristics';
COMMENT ON FUNCTION update_revenue_goals_progress IS 'Updates revenue goals progress when posts are purchased';
COMMENT ON FUNCTION create_default_pricing_templates IS 'Creates default pricing templates and rules for new users';
