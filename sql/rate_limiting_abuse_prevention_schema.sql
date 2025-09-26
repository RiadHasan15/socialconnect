-- =============================================
-- Rate Limiting & Abuse Prevention Schema
-- Phase 3.5.6: Comprehensive rate limiting and abuse detection
-- =============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================
-- RATE LIMITING TABLES
-- =============================================

-- Rate limit tracking table
CREATE TABLE IF NOT EXISTS rate_limits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    identifier VARCHAR(255) NOT NULL, -- IP, user ID, or custom key
    endpoint VARCHAR(100) NOT NULL,
    request_count INTEGER DEFAULT 0,
    data_size BIGINT DEFAULT 0, -- For file uploads
    window_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    window_end TIMESTAMP WITH TIME ZONE NOT NULL,
    violations INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_rate_limit_entry UNIQUE (identifier, endpoint, window_start)
);

-- Rate limit violations log
CREATE TABLE IF NOT EXISTS rate_limit_violations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    identifier VARCHAR(255) NOT NULL,
    endpoint VARCHAR(100) NOT NULL,
    violation_type VARCHAR(50) NOT NULL, -- 'rate_exceeded', 'size_exceeded', 'suspicious_pattern'
    request_count INTEGER,
    data_size BIGINT,
    user_agent TEXT,
    ip_address INET,
    punishment_applied VARCHAR(50), -- 'none', 'exponential', 'ban'
    punishment_duration INTEGER, -- in seconds
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Banned IPs and users
CREATE TABLE IF NOT EXISTS rate_limit_bans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ban_type VARCHAR(20) NOT NULL CHECK (ban_type IN ('ip', 'user')),
    identifier VARCHAR(255) NOT NULL, -- IP address or user ID
    reason TEXT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE,
    is_permanent BOOLEAN DEFAULT FALSE,
    violation_count INTEGER DEFAULT 1,
    manual_ban BOOLEAN DEFAULT FALSE,
    banned_by UUID REFERENCES auth.users(id),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_ban_entry UNIQUE (ban_type, identifier)
);

-- =============================================
-- ABUSE PREVENTION TABLES
-- =============================================

-- Suspicious behavior patterns
CREATE TABLE IF NOT EXISTS suspicious_patterns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pattern_type VARCHAR(50) NOT NULL,
    identifier VARCHAR(255) NOT NULL, -- IP or user ID
    pattern_data JSONB NOT NULL,
    confidence_score DECIMAL(3,2) CHECK (confidence_score >= 0 AND confidence_score <= 1),
    severity VARCHAR(20) CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'false_positive')),
    first_detected TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_detected TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    detection_count INTEGER DEFAULT 1,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User behavior tracking
CREATE TABLE IF NOT EXISTS user_behavior_tracking (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    behavior_type VARCHAR(50) NOT NULL,
    action_data JSONB NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    session_id VARCHAR(255),
    ip_address INET,
    user_agent TEXT,
    success BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content similarity tracking (for duplicate detection)
CREATE TABLE IF NOT EXISTS content_similarity (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content_hash VARCHAR(64) NOT NULL, -- SHA-256 hash of content
    content_type VARCHAR(50) NOT NULL, -- 'post', 'comment', 'message'
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    original_content_id UUID, -- Reference to original content
    similarity_score DECIMAL(3,2),
    content_excerpt TEXT, -- First 200 characters for reference
    flagged BOOLEAN DEFAULT FALSE,
    reviewed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    INDEX idx_content_hash (content_hash),
    INDEX idx_user_content (user_id, content_type, created_at)
);

-- Financial transaction velocity tracking
CREATE TABLE IF NOT EXISTS transaction_velocity (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    transaction_type VARCHAR(50) NOT NULL, -- 'tip', 'subscription', 'coin_purchase'
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    time_window VARCHAR(20) NOT NULL, -- '1h', '24h', '7d', '30d'
    cumulative_amount DECIMAL(10,2) NOT NULL,
    transaction_count INTEGER NOT NULL,
    window_start TIMESTAMP WITH TIME ZONE NOT NULL,
    window_end TIMESTAMP WITH TIME ZONE NOT NULL,
    risk_score DECIMAL(3,2) DEFAULT 0.0,
    flagged BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_velocity_window UNIQUE (user_id, transaction_type, time_window, window_start)
);

-- Abuse reports and false positive tracking
CREATE TABLE IF NOT EXISTS abuse_detection_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    detection_type VARCHAR(50) NOT NULL,
    target_type VARCHAR(50) NOT NULL, -- 'user', 'content', 'transaction', 'behavior'
    target_id VARCHAR(255) NOT NULL,
    confidence_score DECIMAL(3,2) NOT NULL,
    patterns_detected JSONB NOT NULL,
    action_taken VARCHAR(50), -- 'blocked', 'flagged', 'warned', 'none'
    human_reviewed BOOLEAN DEFAULT FALSE,
    human_verdict VARCHAR(20), -- 'confirmed', 'false_positive', 'pending'
    reviewer_id UUID REFERENCES auth.users(id),
    reviewer_notes TEXT,
    appeal_submitted BOOLEAN DEFAULT FALSE,
    appeal_status VARCHAR(20), -- 'pending', 'approved', 'denied'
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE
);

-- User trust scores
CREATE TABLE IF NOT EXISTS user_trust_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    trust_score DECIMAL(3,2) DEFAULT 0.5 CHECK (trust_score >= 0 AND trust_score <= 1),
    risk_level VARCHAR(20) DEFAULT 'low' CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
    violation_count INTEGER DEFAULT 0,
    positive_signals INTEGER DEFAULT 0, -- Verified actions, successful transactions, etc.
    negative_signals INTEGER DEFAULT 0, -- Violations, reports, etc.
    account_age_days INTEGER DEFAULT 0,
    last_violation TIMESTAMP WITH TIME ZONE,
    last_positive_signal TIMESTAMP WITH TIME ZONE,
    factors JSONB DEFAULT '{}', -- Detailed breakdown of trust factors
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_trust_score UNIQUE (user_id)
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Rate limiting indexes
CREATE INDEX IF NOT EXISTS idx_rate_limits_identifier_endpoint ON rate_limits(identifier, endpoint);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits(window_end);
CREATE INDEX IF NOT EXISTS idx_rate_limit_violations_identifier ON rate_limit_violations(identifier);
CREATE INDEX IF NOT EXISTS idx_rate_limit_violations_endpoint ON rate_limit_violations(endpoint);
CREATE INDEX IF NOT EXISTS idx_rate_limit_violations_created_at ON rate_limit_violations(created_at);
CREATE INDEX IF NOT EXISTS idx_rate_limit_bans_identifier ON rate_limit_bans(ban_type, identifier);
CREATE INDEX IF NOT EXISTS idx_rate_limit_bans_expires_at ON rate_limit_bans(expires_at);

-- Abuse prevention indexes
CREATE INDEX IF NOT EXISTS idx_suspicious_patterns_identifier ON suspicious_patterns(identifier);
CREATE INDEX IF NOT EXISTS idx_suspicious_patterns_type ON suspicious_patterns(pattern_type);
CREATE INDEX IF NOT EXISTS idx_suspicious_patterns_severity ON suspicious_patterns(severity);
CREATE INDEX IF NOT EXISTS idx_user_behavior_tracking_user_id ON user_behavior_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_user_behavior_tracking_timestamp ON user_behavior_tracking(timestamp);
CREATE INDEX IF NOT EXISTS idx_user_behavior_tracking_behavior_type ON user_behavior_tracking(behavior_type);
CREATE INDEX IF NOT EXISTS idx_transaction_velocity_user_id ON transaction_velocity(user_id);
CREATE INDEX IF NOT EXISTS idx_transaction_velocity_window ON transaction_velocity(window_start, window_end);
CREATE INDEX IF NOT EXISTS idx_abuse_detection_log_target ON abuse_detection_log(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_abuse_detection_log_created_at ON abuse_detection_log(created_at);
CREATE INDEX IF NOT EXISTS idx_user_trust_scores_risk_level ON user_trust_scores(risk_level);

-- =============================================
-- FUNCTIONS AND TRIGGERS
-- =============================================

-- Function to update trust scores based on behavior
CREATE OR REPLACE FUNCTION update_user_trust_score(
    p_user_id UUID,
    p_positive_signal BOOLEAN DEFAULT FALSE,
    p_violation BOOLEAN DEFAULT FALSE,
    p_violation_severity VARCHAR DEFAULT 'low'
)
RETURNS VOID AS $$
DECLARE
    v_current_score DECIMAL(3,2);
    v_new_score DECIMAL(3,2);
    v_risk_level VARCHAR(20);
BEGIN
    -- Get current trust score or create new one
    SELECT trust_score INTO v_current_score
    FROM user_trust_scores
    WHERE user_id = p_user_id;
    
    IF v_current_score IS NULL THEN
        v_current_score := 0.5; -- Default starting score
        
        INSERT INTO user_trust_scores (user_id, trust_score)
        VALUES (p_user_id, v_current_score);
    END IF;
    
    -- Calculate new score
    v_new_score := v_current_score;
    
    IF p_positive_signal THEN
        v_new_score := LEAST(1.0, v_current_score + 0.05); -- Increase by 0.05
        
        UPDATE user_trust_scores
        SET 
            trust_score = v_new_score,
            positive_signals = positive_signals + 1,
            last_positive_signal = NOW(),
            updated_at = NOW()
        WHERE user_id = p_user_id;
    END IF;
    
    IF p_violation THEN
        -- Decrease based on violation severity
        CASE p_violation_severity
            WHEN 'critical' THEN v_new_score := GREATEST(0.0, v_current_score - 0.3);
            WHEN 'high' THEN v_new_score := GREATEST(0.0, v_current_score - 0.2);
            WHEN 'medium' THEN v_new_score := GREATEST(0.0, v_current_score - 0.1);
            WHEN 'low' THEN v_new_score := GREATEST(0.0, v_current_score - 0.05);
        END CASE;
        
        -- Determine risk level
        IF v_new_score <= 0.2 THEN
            v_risk_level := 'critical';
        ELSIF v_new_score <= 0.4 THEN
            v_risk_level := 'high';
        ELSIF v_new_score <= 0.6 THEN
            v_risk_level := 'medium';
        ELSE
            v_risk_level := 'low';
        END IF;
        
        UPDATE user_trust_scores
        SET 
            trust_score = v_new_score,
            risk_level = v_risk_level,
            violation_count = violation_count + 1,
            negative_signals = negative_signals + 1,
            last_violation = NOW(),
            updated_at = NOW()
        WHERE user_id = p_user_id;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user/IP is banned
CREATE OR REPLACE FUNCTION is_banned(
    p_ban_type VARCHAR,
    p_identifier VARCHAR
)
RETURNS BOOLEAN AS $$
DECLARE
    v_banned BOOLEAN := FALSE;
BEGIN
    SELECT TRUE INTO v_banned
    FROM rate_limit_bans
    WHERE ban_type = p_ban_type
      AND identifier = p_identifier
      AND (is_permanent OR expires_at > NOW());
    
    RETURN COALESCE(v_banned, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user velocity limits
CREATE OR REPLACE FUNCTION get_transaction_velocity(
    p_user_id UUID,
    p_transaction_type VARCHAR,
    p_time_window VARCHAR
)
RETURNS TABLE (
    cumulative_amount DECIMAL(10,2),
    transaction_count INTEGER,
    risk_score DECIMAL(3,2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        tv.cumulative_amount,
        tv.transaction_count,
        tv.risk_score
    FROM transaction_velocity tv
    WHERE tv.user_id = p_user_id
      AND tv.transaction_type = p_transaction_type
      AND tv.time_window = p_time_window
      AND tv.window_end > NOW()
    ORDER BY tv.created_at DESC
    LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up expired data
CREATE OR REPLACE FUNCTION cleanup_rate_limit_data()
RETURNS VOID AS $$
BEGIN
    -- Clean up expired rate limit entries (older than 7 days)
    DELETE FROM rate_limits
    WHERE window_end < NOW() - INTERVAL '7 days';
    
    -- Clean up old violation logs (older than 30 days)
    DELETE FROM rate_limit_violations
    WHERE created_at < NOW() - INTERVAL '30 days';
    
    -- Clean up expired bans
    DELETE FROM rate_limit_bans
    WHERE NOT is_permanent AND expires_at < NOW();
    
    -- Clean up old behavior tracking (older than 30 days)
    DELETE FROM user_behavior_tracking
    WHERE created_at < NOW() - INTERVAL '30 days';
    
    -- Clean up old suspicious patterns (resolved, older than 30 days)
    DELETE FROM suspicious_patterns
    WHERE status = 'resolved' AND created_at < NOW() - INTERVAL '30 days';
    
    -- Clean up old velocity tracking (older than 7 days)
    DELETE FROM transaction_velocity
    WHERE window_end < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

-- Enable RLS on all tables
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limit_violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limit_bans ENABLE ROW LEVEL SECURITY;
ALTER TABLE suspicious_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_behavior_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_similarity ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_velocity ENABLE ROW LEVEL SECURITY;
ALTER TABLE abuse_detection_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_trust_scores ENABLE ROW LEVEL SECURITY;

-- RLS Policies for rate_limits (admin only)
CREATE POLICY "Admin can manage rate limits" ON rate_limits
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles p
            WHERE p.id = auth.uid()
            AND p.user_type = 'admin'
        )
    );

-- RLS Policies for user_behavior_tracking (users can see their own data)
CREATE POLICY "Users can view own behavior data" ON user_behavior_tracking
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "System can insert behavior data" ON user_behavior_tracking
    FOR INSERT WITH CHECK (TRUE);

-- RLS Policies for user_trust_scores (users can see their own score)
CREATE POLICY "Users can view own trust score" ON user_trust_scores
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "System can manage trust scores" ON user_trust_scores
    FOR ALL USING (TRUE);

-- RLS Policies for content_similarity (users can see their own data)
CREATE POLICY "Users can view own content similarity" ON content_similarity
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "System can manage content similarity" ON content_similarity
    FOR ALL USING (TRUE);

-- RLS Policies for transaction_velocity (users can see their own data)
CREATE POLICY "Users can view own transaction velocity" ON transaction_velocity
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "System can manage transaction velocity" ON transaction_velocity
    FOR ALL USING (TRUE);

-- RLS Policies for abuse_detection_log (admin and reviewers only)
CREATE POLICY "Admin can manage abuse detection log" ON abuse_detection_log
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles p
            WHERE p.id = auth.uid()
            AND p.user_type IN ('admin', 'moderator')
        )
    );

-- Other tables are system-only (no user access)
CREATE POLICY "System only access" ON rate_limit_violations FOR ALL USING (FALSE);
CREATE POLICY "System only access" ON rate_limit_bans FOR ALL USING (FALSE);
CREATE POLICY "System only access" ON suspicious_patterns FOR ALL USING (FALSE);

-- =============================================
-- SCHEDULED CLEANUP JOB
-- =============================================

-- Create a function to be called by a scheduled job
CREATE OR REPLACE FUNCTION scheduled_rate_limit_cleanup()
RETURNS VOID AS $$
BEGIN
    -- Run cleanup
    PERFORM cleanup_rate_limit_data();
    
    -- Log cleanup completion
    INSERT INTO system_logs (log_level, message, metadata)
    VALUES (
        'INFO',
        'Rate limit data cleanup completed',
        jsonb_build_object(
            'timestamp', NOW(),
            'task', 'rate_limit_cleanup'
        )
    );
EXCEPTION
    WHEN OTHERS THEN
        -- Log any errors
        INSERT INTO system_logs (log_level, message, metadata)
        VALUES (
            'ERROR',
            'Rate limit data cleanup failed: ' || SQLERRM,
            jsonb_build_object(
                'timestamp', NOW(),
                'task', 'rate_limit_cleanup',
                'error_code', SQLSTATE
            )
        );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- INITIAL DATA
-- =============================================

-- Create some sample rate limit configurations
INSERT INTO system_config (config_key, config_value, description) VALUES
('rate_limit.auth.login.requests', '5', 'Max login attempts per 15 minutes'),
('rate_limit.auth.login.window', '900', 'Login rate limit window in seconds'),
('rate_limit.financial.tip.free.requests', '10', 'Max tips per hour for free users'),
('rate_limit.financial.tip.pro.requests', '50', 'Max tips per hour for pro users'),
('rate_limit.content.post.free.requests', '10', 'Max posts per hour for free users'),
('rate_limit.content.upload.free.max_size', '104857600', 'Max upload size for free users (100MB)'),
('abuse_prevention.spam.duplicate_threshold', '0.85', 'Content similarity threshold for spam detection'),
('abuse_prevention.bot.behavior_score_threshold', '0.7', 'Minimum human behavior score'),
('abuse_prevention.financial.velocity_limit_daily', '1000', 'Daily transaction velocity limit in USD')

ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    description = EXCLUDED.description,
    updated_at = NOW();

COMMENT ON SCHEMA public IS 'Rate Limiting & Abuse Prevention Schema - Comprehensive protection against platform abuse';
