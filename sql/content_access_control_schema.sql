-- Content Access Control Database Schema
-- Creates tables and functions for managing premium content access and protection

-- Content purchases table for pay-per-post transactions
CREATE TABLE IF NOT EXISTS content_purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    content_id TEXT NOT NULL,
    content_type TEXT NOT NULL CHECK (content_type IN (
        'post', 'message'
    )),
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    transaction_id UUID REFERENCES financial_transactions(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN (
        'pending', 'completed', 'failed', 'refunded'
    )),
    purchased_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ, -- For time-limited content access
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, content_id, content_type)
);

-- Content access logs for analytics and audit trail
CREATE TABLE IF NOT EXISTS content_access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    content_id TEXT NOT NULL,
    content_type TEXT NOT NULL CHECK (content_type IN (
        'post', 'message'
    )),
    access_granted BOOLEAN NOT NULL DEFAULT FALSE,
    access_type TEXT CHECK (access_type IN (
        'free', 'subscription', 'purchase', 'creator_own', 'admin', 'preview'
    )),
    reason TEXT,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Content encryption keys for premium content (future implementation)
CREATE TABLE IF NOT EXISTS content_encryption_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id TEXT NOT NULL,
    content_type TEXT NOT NULL,
    encryption_key TEXT NOT NULL, -- Encrypted with master key
    algorithm TEXT NOT NULL DEFAULT 'AES-256-GCM',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    UNIQUE(content_id, content_type)
);

-- Digital watermarks for protected content
CREATE TABLE IF NOT EXISTS content_watermarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id TEXT NOT NULL,
    content_type TEXT NOT NULL,
    watermark_type TEXT NOT NULL CHECK (watermark_type IN (
        'text', 'logo', 'pattern', 'invisible'
    )),
    watermark_data JSONB DEFAULT '{}',
    position TEXT DEFAULT 'bottom-right' CHECK (position IN (
        'top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'
    )),
    opacity DECIMAL(3,2) DEFAULT 0.5 CHECK (opacity >= 0 AND opacity <= 1),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(content_id, content_type)
);

-- Content access rules for complex access control
CREATE TABLE IF NOT EXISTS content_access_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id TEXT NOT NULL,
    content_type TEXT NOT NULL,
    rule_type TEXT NOT NULL CHECK (rule_type IN (
        'subscription_tier', 'user_plan', 'location', 'time_window', 'purchase_limit'
    )),
    rule_data JSONB NOT NULL DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Content sharing restrictions
CREATE TABLE IF NOT EXISTS content_sharing_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id TEXT NOT NULL,
    content_type TEXT NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    shared_to TEXT, -- Platform shared to (email, social media, etc.)
    sharing_method TEXT NOT NULL CHECK (sharing_method IN (
        'direct_link', 'email', 'social_media', 'download', 'screenshot'
    )),
    ip_address INET,
    user_agent TEXT,
    blocked BOOLEAN DEFAULT FALSE,
    block_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_content_purchases_user ON content_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_content_purchases_content ON content_purchases(content_id, content_type);
CREATE INDEX IF NOT EXISTS idx_content_purchases_status ON content_purchases(status);
CREATE INDEX IF NOT EXISTS idx_content_purchases_created_at ON content_purchases(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_content_access_logs_user ON content_access_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_content_access_logs_content ON content_access_logs(content_id, content_type);
CREATE INDEX IF NOT EXISTS idx_content_access_logs_created_at ON content_access_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_access_logs_access_granted ON content_access_logs(access_granted);

CREATE INDEX IF NOT EXISTS idx_content_encryption_keys_content ON content_encryption_keys(content_id, content_type);
CREATE INDEX IF NOT EXISTS idx_content_watermarks_content ON content_watermarks(content_id, content_type);
CREATE INDEX IF NOT EXISTS idx_content_access_rules_content ON content_access_rules(content_id, content_type);
CREATE INDEX IF NOT EXISTS idx_content_access_rules_active ON content_access_rules(is_active) WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_content_sharing_logs_content ON content_sharing_logs(content_id, content_type);
CREATE INDEX IF NOT EXISTS idx_content_sharing_logs_user ON content_sharing_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_content_sharing_logs_created_at ON content_sharing_logs(created_at DESC);

-- Create updated_at triggers
DROP TRIGGER IF EXISTS update_content_purchases_updated_at ON content_purchases;
CREATE TRIGGER update_content_purchases_updated_at
    BEFORE UPDATE ON content_purchases
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_content_access_rules_updated_at ON content_access_rules;
CREATE TRIGGER update_content_access_rules_updated_at
    BEFORE UPDATE ON content_access_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE content_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_encryption_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_watermarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_access_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_sharing_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for content_purchases
CREATE POLICY "Users can view own content purchases" ON content_purchases
    FOR SELECT USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "System can manage content purchases" ON content_purchases
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for content_access_logs
CREATE POLICY "Admins can view access logs" ON content_access_logs
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "System can insert access logs" ON content_access_logs
    FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- RLS Policies for content_encryption_keys
CREATE POLICY "System only access to encryption keys" ON content_encryption_keys
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for content_watermarks
CREATE POLICY "Creators can manage their content watermarks" ON content_watermarks
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM posts p 
            WHERE p.id::text = content_id AND p.user_id = auth.uid()
            AND content_type = 'post'
        ) OR
        EXISTS (
            SELECT 1 FROM messages m 
            WHERE m.id::text = content_id AND m.sender_id = auth.uid()
            AND content_type = 'message'
        ) OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE) OR
        auth.role() = 'service_role'
    );

-- RLS Policies for content_access_rules
CREATE POLICY "Creators can manage their content access rules" ON content_access_rules
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM posts p 
            WHERE p.id::text = content_id AND p.user_id = auth.uid()
            AND content_type = 'post'
        ) OR
        EXISTS (
            SELECT 1 FROM messages m 
            WHERE m.id::text = content_id AND m.sender_id = auth.uid()
            AND content_type = 'message'
        ) OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE) OR
        auth.role() = 'service_role'
    );

-- RLS Policies for content_sharing_logs
CREATE POLICY "Creators can view sharing logs for their content" ON content_sharing_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM posts p 
            WHERE p.id::text = content_id AND p.user_id = auth.uid()
            AND content_type = 'post'
        ) OR
        EXISTS (
            SELECT 1 FROM messages m 
            WHERE m.id::text = content_id AND m.sender_id = auth.uid()
            AND content_type = 'message'
        ) OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "System can manage sharing logs" ON content_sharing_logs
    FOR ALL USING (auth.role() = 'service_role');

-- Function to check content access permissions
DROP FUNCTION IF EXISTS check_content_access(UUID, TEXT, TEXT);
CREATE OR REPLACE FUNCTION check_content_access(
    p_user_id UUID,
    p_content_id TEXT,
    p_content_type TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSONB := '{"hasAccess": false, "accessType": "denied", "reason": "Access denied"}';
    v_content RECORD;
    v_subscription RECORD;
    v_purchase RECORD;
    v_user_profile RECORD;
BEGIN
    -- Get user profile
    SELECT * INTO v_user_profile FROM profiles WHERE id = p_user_id;
    
    IF NOT FOUND THEN
        RETURN '{"hasAccess": false, "accessType": "denied", "reason": "User not found"}';
    END IF;

    -- Check if user is admin
    IF v_user_profile.is_admin THEN
        RETURN '{"hasAccess": true, "accessType": "admin", "reason": "Admin access"}';
    END IF;

    -- Get content details based on type
    IF p_content_type = 'post' THEN
        SELECT p.*, p.user_id as creator_id 
        INTO v_content 
        FROM posts p 
        WHERE p.id::text = p_content_id;
    ELSIF p_content_type = 'message' THEN
        SELECT m.*, m.sender_id as creator_id 
        INTO v_content 
        FROM messages m 
        WHERE m.id::text = p_content_id;
    END IF;

    IF NOT FOUND THEN
        RETURN '{"hasAccess": false, "accessType": "denied", "reason": "Content not found"}';
    END IF;

    -- Check if user is the creator
    IF p_user_id = v_content.creator_id THEN
        RETURN '{"hasAccess": true, "accessType": "creator_own", "reason": "User is content creator"}';
    END IF;

    -- Check if content is free
    IF NOT COALESCE(v_content.is_premium, FALSE) AND NOT COALESCE(v_content.requires_subscription, FALSE) THEN
        RETURN '{"hasAccess": true, "accessType": "free", "reason": "Content is publicly available"}';
    END IF;

    -- Check subscription access
    IF COALESCE(v_content.requires_subscription, FALSE) THEN
        SELECT * INTO v_subscription 
        FROM subscriptions 
        WHERE subscriber_id = p_user_id 
        AND creator_id = v_content.creator_id 
        AND status = 'active'
        AND (expires_at IS NULL OR expires_at > NOW());

        IF FOUND THEN
            RETURN '{"hasAccess": true, "accessType": "subscription", "reason": "Active subscription found"}';
        END IF;
    END IF;

    -- Check purchase access
    IF COALESCE(v_content.is_premium, FALSE) AND COALESCE(v_content.pay_per_post_price, 0) > 0 THEN
        SELECT * INTO v_purchase 
        FROM content_purchases 
        WHERE user_id = p_user_id 
        AND content_id = p_content_id 
        AND content_type = p_content_type 
        AND status = 'completed'
        AND (expires_at IS NULL OR expires_at > NOW());

        IF FOUND THEN
            RETURN '{"hasAccess": true, "accessType": "purchase", "reason": "Content previously purchased"}';
        END IF;

        -- Content requires payment
        RETURN jsonb_build_object(
            'hasAccess', false,
            'accessType', 'purchase',
            'reason', 'Content requires payment to unlock',
            'requiresPayment', true,
            'paymentAmount', v_content.pay_per_post_price
        );
    END IF;

    -- Check if subscription is required
    IF COALESCE(v_content.requires_subscription, FALSE) THEN
        RETURN '{"hasAccess": false, "accessType": "subscription", "reason": "Content requires active subscription", "subscriptionRequired": true}';
    END IF;

    -- Default deny
    RETURN '{"hasAccess": false, "accessType": "denied", "reason": "Access denied"}';
END;
$$;

-- Function to log content access attempts
DROP FUNCTION IF EXISTS log_content_access(UUID, TEXT, TEXT, BOOLEAN, TEXT, TEXT, INET, TEXT);
CREATE OR REPLACE FUNCTION log_content_access(
    p_user_id UUID,
    p_content_id TEXT,
    p_content_type TEXT,
    p_access_granted BOOLEAN,
    p_access_type TEXT DEFAULT NULL,
    p_reason TEXT DEFAULT NULL,
    p_ip_address INET DEFAULT NULL,
    p_user_agent TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO content_access_logs (
        user_id,
        content_id,
        content_type,
        access_granted,
        access_type,
        reason,
        ip_address,
        user_agent
    ) VALUES (
        p_user_id,
        p_content_id,
        p_content_type,
        p_access_granted,
        p_access_type,
        p_reason,
        p_ip_address,
        p_user_agent
    );
END;
$$;

-- Function to create content purchase
DROP FUNCTION IF EXISTS create_content_purchase(UUID, TEXT, TEXT, DECIMAL, UUID);
CREATE OR REPLACE FUNCTION create_content_purchase(
    p_user_id UUID,
    p_content_id TEXT,
    p_content_type TEXT,
    p_amount DECIMAL(10,2),
    p_transaction_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_purchase_id UUID;
BEGIN
    INSERT INTO content_purchases (
        user_id,
        content_id,
        content_type,
        amount,
        transaction_id,
        status
    ) VALUES (
        p_user_id,
        p_content_id,
        p_content_type,
        p_amount,
        p_transaction_id,
        'completed'
    ) RETURNING id INTO v_purchase_id;

    RETURN v_purchase_id;
END;
$$;

-- Function to get content access stats for creators
DROP FUNCTION IF EXISTS get_content_access_stats(UUID, INTEGER);
CREATE OR REPLACE FUNCTION get_content_access_stats(
    p_creator_id UUID,
    p_timeframe_days INTEGER DEFAULT 7
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSONB;
    v_start_date TIMESTAMPTZ;
BEGIN
    v_start_date := NOW() - (p_timeframe_days || ' days')::INTERVAL;

    WITH content_ids AS (
        SELECT id::text as content_id, 'post' as content_type FROM posts WHERE user_id = p_creator_id
        UNION ALL
        SELECT id::text as content_id, 'message' as content_type FROM messages WHERE sender_id = p_creator_id
    ),
    access_stats AS (
        SELECT 
            COUNT(*) as total_views,
            COUNT(*) FILTER (WHERE access_granted) as granted_views,
            COUNT(*) FILTER (WHERE NOT access_granted) as denied_views,
            COUNT(*) FILTER (WHERE access_type = 'subscription') as subscription_views,
            COUNT(*) FILTER (WHERE access_type = 'purchase') as purchase_views,
            COUNT(*) FILTER (WHERE access_type = 'free') as free_views
        FROM content_access_logs cal
        JOIN content_ids ci ON cal.content_id = ci.content_id AND cal.content_type = ci.content_type
        WHERE cal.created_at >= v_start_date
    )
    SELECT jsonb_build_object(
        'totalViews', COALESCE(total_views, 0),
        'grantedViews', COALESCE(granted_views, 0),
        'deniedViews', COALESCE(denied_views, 0),
        'subscriptionViews', COALESCE(subscription_views, 0),
        'purchaseViews', COALESCE(purchase_views, 0),
        'freeViews', COALESCE(free_views, 0),
        'timeframeDays', p_timeframe_days
    ) INTO v_result
    FROM access_stats;

    RETURN COALESCE(v_result, '{"totalViews": 0, "grantedViews": 0, "deniedViews": 0, "subscriptionViews": 0, "purchaseViews": 0, "freeViews": 0}');
END;
$$;
