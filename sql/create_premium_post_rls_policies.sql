-- Create RLS policies restricting premium post creation by user tier
-- This script adds additional security policies for premium post creation

-- =============================================
-- 1. ADD TIER-BASED PREMIUM POST CREATION POLICY
-- =============================================

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Users can insert their own posts" ON posts;

-- Create new policy that restricts premium post creation to Pro/Elite/Creator tiers
CREATE POLICY "Users can insert their own posts with tier restrictions" ON posts
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND (
            -- Allow non-premium posts for all users
            is_premium = FALSE OR
            -- Allow premium posts only for Pro/Elite/Creator tiers
            (is_premium = TRUE AND EXISTS(
                SELECT 1 FROM profiles 
                WHERE profiles.id = auth.uid() 
                AND (
                    profiles.plan IN ('pro', 'elite', 'creator') OR
                    profiles.is_creator = TRUE OR
                    profiles.creator_mode_status = 'approved'
                )
            ))
        )
    );

-- =============================================
-- 2. ADD TIER-BASED PREMIUM POST UPDATE POLICY
-- =============================================

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Users can update their own posts" ON posts;

-- Create new policy that restricts premium post updates to Pro/Elite/Creator tiers
CREATE POLICY "Users can update their own posts with tier restrictions" ON posts
    FOR UPDATE USING (
        auth.uid() = user_id AND (
            -- Allow updates to non-premium posts for all users
            is_premium = FALSE OR
            -- Allow updates to premium posts only for Pro/Elite/Creator tiers
            (is_premium = TRUE AND EXISTS(
                SELECT 1 FROM profiles 
                WHERE profiles.id = auth.uid() 
                AND (
                    profiles.plan IN ('pro', 'elite', 'creator') OR
                    profiles.is_creator = TRUE OR
                    profiles.creator_mode_status = 'approved'
                )
            ))
        )
    );

-- =============================================
-- 3. ADD PREMIUM POST ACCESS VALIDATION POLICY
-- =============================================

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Users can view premium posts they have access to" ON posts;

-- Create comprehensive premium post access policy
CREATE POLICY "Premium post access validation" ON posts
    FOR SELECT USING (
        -- Public posts are viewable by everyone
        is_premium = FALSE OR
        -- Premium posts are viewable by:
        (
            auth.uid() IS NOT NULL AND (
                -- Post owner can always view their own posts
                auth.uid() = user_id OR
                -- Users who purchased the post
                EXISTS(
                    SELECT 1 FROM post_purchases 
                    WHERE post_purchases.post_id = posts.id 
                    AND post_purchases.user_id = auth.uid()
                ) OR
                -- Users with active subscription to the creator
                EXISTS(
                    SELECT 1 FROM subscriptions 
                    WHERE subscriptions.subscriber_id = auth.uid() 
                    AND subscriptions.creator_id = posts.user_id 
                    AND subscriptions.status = 'active'
                )
            )
        )
    );

-- =============================================
-- 4. ADD PREMIUM POST PURCHASE VALIDATION
-- =============================================

-- Ensure post_purchases table has proper RLS policies
ALTER TABLE post_purchases ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own purchases" ON post_purchases;
DROP POLICY IF EXISTS "Users can view purchases for posts they own" ON post_purchases;
DROP POLICY IF EXISTS "System can insert purchases" ON post_purchases;

-- Create comprehensive purchase policies
CREATE POLICY "Users can view their own purchases" ON post_purchases
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Creators can view purchases for their posts" ON post_purchases
    FOR SELECT USING (
        EXISTS(
            SELECT 1 FROM posts 
            WHERE posts.id = post_purchases.post_id 
            AND posts.user_id = auth.uid()
        )
    );

CREATE POLICY "Authenticated users can purchase posts" ON post_purchases
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        -- Ensure the post exists and is premium
        EXISTS(
            SELECT 1 FROM posts 
            WHERE posts.id = post_purchases.post_id 
            AND posts.is_premium = TRUE
        ) AND
        -- Prevent duplicate purchases
        NOT EXISTS(
            SELECT 1 FROM post_purchases 
            WHERE post_purchases.post_id = post_purchases.post_id 
            AND post_purchases.user_id = auth.uid()
        )
    );

-- =============================================
-- 5. ADD AUDIT LOGGING FOR PREMIUM POST ACTIVITIES
-- =============================================

-- Create audit log table for premium post activities
CREATE TABLE IF NOT EXISTS premium_post_audit_log (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('create', 'update', 'purchase', 'access', 'refund')),
    details JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on audit log
ALTER TABLE premium_post_audit_log ENABLE ROW LEVEL SECURITY;

-- Create audit log policies
CREATE POLICY "Users can view their own audit logs" ON premium_post_audit_log
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Creators can view audit logs for their posts" ON premium_post_audit_log
    FOR SELECT USING (
        EXISTS(
            SELECT 1 FROM posts 
            WHERE posts.id = premium_post_audit_log.post_id 
            AND posts.user_id = auth.uid()
        )
    );

CREATE POLICY "System can insert audit logs" ON premium_post_audit_log
    FOR INSERT WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX idx_premium_post_audit_log_user_id ON premium_post_audit_log(user_id);
CREATE INDEX idx_premium_post_audit_log_post_id ON premium_post_audit_log(post_id);
CREATE INDEX idx_premium_post_audit_log_action ON premium_post_audit_log(action);
CREATE INDEX idx_premium_post_audit_log_created_at ON premium_post_audit_log(created_at DESC);

-- =============================================
-- 6. CREATE FUNCTIONS FOR PREMIUM POST VALIDATION
-- =============================================

-- Function to check if user can create premium posts
CREATE OR REPLACE FUNCTION can_user_create_premium_posts(user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS(
        SELECT 1 FROM profiles 
        WHERE profiles.id = user_uuid 
        AND (
            profiles.plan IN ('pro', 'elite', 'creator') OR
            profiles.is_creator = TRUE OR
            profiles.creator_mode_status = 'approved'
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user has access to premium post
CREATE OR REPLACE FUNCTION user_has_premium_post_access(user_uuid UUID, post_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS(
        SELECT 1 FROM posts 
        WHERE posts.id = post_uuid 
        AND (
            -- Post owner
            posts.user_id = user_uuid OR
            -- User purchased the post
            EXISTS(
                SELECT 1 FROM post_purchases 
                WHERE post_purchases.post_id = post_uuid 
                AND post_purchases.user_id = user_uuid
            ) OR
            -- User has active subscription
            EXISTS(
                SELECT 1 FROM subscriptions 
                WHERE subscriptions.subscriber_id = user_uuid 
                AND subscriptions.creator_id = posts.user_id 
                AND subscriptions.status = 'active'
            )
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- 7. CREATE TRIGGERS FOR AUDIT LOGGING
-- =============================================

-- Function to log premium post activities
CREATE OR REPLACE FUNCTION log_premium_post_activity()
RETURNS TRIGGER AS $$
BEGIN
    -- Log premium post creation
    IF TG_OP = 'INSERT' AND NEW.is_premium = TRUE THEN
        INSERT INTO premium_post_audit_log (user_id, post_id, action, details)
        VALUES (NEW.user_id, NEW.id, 'create', jsonb_build_object(
            'price', NEW.pay_per_post_price,
            'hashtags', NEW.hashtags,
            'location', NEW.location
        ));
    END IF;
    
    -- Log premium post updates
    IF TG_OP = 'UPDATE' AND (OLD.is_premium = TRUE OR NEW.is_premium = TRUE) THEN
        INSERT INTO premium_post_audit_log (user_id, post_id, action, details)
        VALUES (NEW.user_id, NEW.id, 'update', jsonb_build_object(
            'old_price', OLD.pay_per_post_price,
            'new_price', NEW.pay_per_post_price,
            'old_premium', OLD.is_premium,
            'new_premium', NEW.is_premium
        ));
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger for posts table
DROP TRIGGER IF EXISTS premium_post_audit_trigger ON posts;
CREATE TRIGGER premium_post_audit_trigger
    AFTER INSERT OR UPDATE ON posts
    FOR EACH ROW
    EXECUTE FUNCTION log_premium_post_activity();

-- Function to log premium post purchases
CREATE OR REPLACE FUNCTION log_premium_post_purchase()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO premium_post_audit_log (user_id, post_id, action, details)
    VALUES (NEW.user_id, NEW.post_id, 'purchase', jsonb_build_object(
        'amount_paid', NEW.amount_paid,
        'currency', NEW.currency
    ));
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for post_purchases table
DROP TRIGGER IF EXISTS premium_post_purchase_audit_trigger ON post_purchases;
CREATE TRIGGER premium_post_purchase_audit_trigger
    AFTER INSERT ON post_purchases
    FOR EACH ROW
    EXECUTE FUNCTION log_premium_post_purchase();

-- =============================================
-- 8. GRANT PERMISSIONS
-- =============================================

-- Grant permissions on new tables
GRANT ALL ON premium_post_audit_log TO authenticated;
GRANT SELECT ON premium_post_audit_log TO anon;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION can_user_create_premium_posts(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION user_has_premium_post_access(UUID, UUID) TO authenticated;

SELECT 'Premium post RLS policies and audit logging created successfully!' as status;
