-- Input Validation & Sanitization Database Schema
-- Creates tables and functions for comprehensive input validation and security monitoring

-- Security events logging table for audit trails
CREATE TABLE IF NOT EXISTS security_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT NOT NULL CHECK (event_type IN (
        'XSS_ATTEMPT', 'SQL_INJECTION_ATTEMPT', 'MALWARE_UPLOAD', 'RATE_LIMIT_EXCEEDED',
        'AUTHENTICATION_FAILURE', 'AUTHORIZATION_FAILURE', 'INPUT_VALIDATION_FAILURE',
        'FILE_VALIDATION_FAILURE', 'SUSPICIOUS_ACTIVITY', 'API_REQUEST', 'SECURITY_ERROR'
    )),
    ip_address INET NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    user_agent TEXT,
    request_path TEXT,
    request_method TEXT,
    risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
    details JSONB DEFAULT '{}',
    blocked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Input validation rules for dynamic validation
CREATE TABLE IF NOT EXISTS input_validation_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    field_name TEXT NOT NULL,
    endpoint_pattern TEXT NOT NULL,
    validation_type TEXT NOT NULL CHECK (validation_type IN (
        'length', 'pattern', 'format', 'whitelist', 'blacklist', 'custom'
    )),
    rule_config JSONB NOT NULL DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Malware signatures for file scanning
CREATE TABLE IF NOT EXISTS malware_signatures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    signature_name TEXT NOT NULL UNIQUE,
    signature_type TEXT NOT NULL CHECK (signature_type IN (
        'hash', 'pattern', 'magic_bytes', 'behavioral'
    )),
    signature_data TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rate limiting configuration
CREATE TABLE IF NOT EXISTS rate_limit_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    endpoint_pattern TEXT NOT NULL,
    method TEXT NOT NULL CHECK (method IN ('GET', 'POST', 'PUT', 'DELETE', 'PATCH', '*')),
    requests_per_window INTEGER NOT NULL CHECK (requests_per_window > 0),
    window_minutes INTEGER NOT NULL CHECK (window_minutes > 0),
    user_tier TEXT CHECK (user_tier IN ('free', 'pro', 'elite', 'creator', 'admin', '*')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(endpoint_pattern, method, user_tier)
);

-- Blocked IPs and suspicious actors
CREATE TABLE IF NOT EXISTS blocked_ips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_address INET NOT NULL UNIQUE,
    block_reason TEXT NOT NULL,
    block_type TEXT NOT NULL CHECK (block_type IN ('temporary', 'permanent', 'whitelist')),
    blocked_until TIMESTAMPTZ,
    blocked_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- File quarantine log
CREATE TABLE IF NOT EXISTS quarantined_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_filename TEXT NOT NULL,
    quarantine_filename TEXT NOT NULL,
    file_hash TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type TEXT,
    quarantine_reason TEXT NOT NULL,
    uploaded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    quarantined_at TIMESTAMPTZ DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ,
    reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    status TEXT DEFAULT 'quarantined' CHECK (status IN ('quarantined', 'released', 'deleted')),
    admin_notes TEXT
);

-- Content moderation queue
CREATE TABLE IF NOT EXISTS content_moderation_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_type TEXT NOT NULL CHECK (content_type IN ('post', 'message', 'comment', 'bio', 'file')),
    content_id TEXT NOT NULL,
    flagged_reason TEXT NOT NULL,
    risk_score INTEGER CHECK (risk_score >= 0 AND risk_score <= 100),
    auto_flagged BOOLEAN DEFAULT TRUE,
    flagged_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    content_preview TEXT,
    moderation_status TEXT DEFAULT 'pending' CHECK (moderation_status IN (
        'pending', 'approved', 'rejected', 'needs_review', 'escalated'
    )),
    moderated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    moderated_at TIMESTAMPTZ,
    moderator_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- XSS and injection attempt tracking
CREATE TABLE IF NOT EXISTS attack_patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pattern_type TEXT NOT NULL CHECK (pattern_type IN ('xss', 'sqli', 'lfi', 'rfi', 'csrf', 'other')),
    pattern_signature TEXT NOT NULL,
    pattern_regex TEXT,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    description TEXT,
    references TEXT[], -- URLs to threat intelligence sources
    is_active BOOLEAN DEFAULT TRUE,
    detection_count INTEGER DEFAULT 0,
    last_detected TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User trust scores based on behavior
CREATE TABLE IF NOT EXISTS user_trust_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
    trust_score INTEGER DEFAULT 50 CHECK (trust_score >= 0 AND trust_score <= 100),
    risk_factors JSONB DEFAULT '{}',
    positive_signals INTEGER DEFAULT 0,
    negative_signals INTEGER DEFAULT 0,
    last_calculated TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_security_events_type_created ON security_events(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_ip_created ON security_events(ip_address, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_user_created ON security_events(user_id, created_at DESC) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_security_events_risk_level ON security_events(risk_level, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_blocked ON security_events(blocked, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_input_validation_rules_endpoint ON input_validation_rules(endpoint_pattern) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_input_validation_rules_field ON input_validation_rules(field_name) WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_malware_signatures_type ON malware_signatures(signature_type) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_malware_signatures_severity ON malware_signatures(severity) WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_rate_limit_rules_endpoint ON rate_limit_rules(endpoint_pattern, method) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_rate_limit_rules_tier ON rate_limit_rules(user_tier) WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_blocked_ips_address ON blocked_ips(ip_address);
CREATE INDEX IF NOT EXISTS idx_blocked_ips_type_until ON blocked_ips(block_type, blocked_until);

CREATE INDEX IF NOT EXISTS idx_quarantined_files_hash ON quarantined_files(file_hash);
CREATE INDEX IF NOT EXISTS idx_quarantined_files_status ON quarantined_files(status, quarantined_at DESC);
CREATE INDEX IF NOT EXISTS idx_quarantined_files_user ON quarantined_files(uploaded_by) WHERE uploaded_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_content_moderation_status ON content_moderation_queue(moderation_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_moderation_type ON content_moderation_queue(content_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_moderation_risk ON content_moderation_queue(risk_score DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_attack_patterns_type ON attack_patterns(pattern_type) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_attack_patterns_severity ON attack_patterns(severity, detection_count DESC);

CREATE INDEX IF NOT EXISTS idx_user_trust_scores_score ON user_trust_scores(trust_score, last_calculated DESC);
CREATE INDEX IF NOT EXISTS idx_user_trust_scores_updated ON user_trust_scores(updated_at DESC);

-- Create updated_at triggers
DROP TRIGGER IF EXISTS update_input_validation_rules_updated_at ON input_validation_rules;
CREATE TRIGGER update_input_validation_rules_updated_at
    BEFORE UPDATE ON input_validation_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_malware_signatures_updated_at ON malware_signatures;
CREATE TRIGGER update_malware_signatures_updated_at
    BEFORE UPDATE ON malware_signatures
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_rate_limit_rules_updated_at ON rate_limit_rules;
CREATE TRIGGER update_rate_limit_rules_updated_at
    BEFORE UPDATE ON rate_limit_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_blocked_ips_updated_at ON blocked_ips;
CREATE TRIGGER update_blocked_ips_updated_at
    BEFORE UPDATE ON blocked_ips
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_attack_patterns_updated_at ON attack_patterns;
CREATE TRIGGER update_attack_patterns_updated_at
    BEFORE UPDATE ON attack_patterns
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_trust_scores_updated_at ON user_trust_scores;
CREATE TRIGGER update_user_trust_scores_updated_at
    BEFORE UPDATE ON user_trust_scores
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE input_validation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE malware_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limit_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_ips ENABLE ROW LEVEL SECURITY;
ALTER TABLE quarantined_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_moderation_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE attack_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_trust_scores ENABLE ROW LEVEL SECURITY;

-- RLS Policies for security_events
CREATE POLICY "Admins can view all security events" ON security_events
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "Users can view their own security events" ON security_events
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert security events" ON security_events
    FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- RLS Policies for input_validation_rules
CREATE POLICY "Admins can manage validation rules" ON input_validation_rules
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE) OR
        auth.role() = 'service_role'
    );

-- RLS Policies for malware_signatures
CREATE POLICY "System only access to malware signatures" ON malware_signatures
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for rate_limit_rules
CREATE POLICY "Admins can manage rate limit rules" ON rate_limit_rules
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE) OR
        auth.role() = 'service_role'
    );

-- RLS Policies for blocked_ips
CREATE POLICY "Admins can manage blocked IPs" ON blocked_ips
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE) OR
        auth.role() = 'service_role'
    );

-- RLS Policies for quarantined_files
CREATE POLICY "Admins can view quarantined files" ON quarantined_files
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "Users can view their own quarantined files" ON quarantined_files
    FOR SELECT USING (auth.uid() = uploaded_by);

CREATE POLICY "System can manage quarantined files" ON quarantined_files
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for content_moderation_queue
CREATE POLICY "Admins can manage moderation queue" ON content_moderation_queue
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE) OR
        auth.role() = 'service_role'
    );

-- RLS Policies for attack_patterns
CREATE POLICY "System only access to attack patterns" ON attack_patterns
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for user_trust_scores
CREATE POLICY "Users can view own trust score" ON user_trust_scores
    FOR SELECT USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
    );

CREATE POLICY "System can manage trust scores" ON user_trust_scores
    FOR ALL USING (auth.role() = 'service_role');

-- Function to log security events
DROP FUNCTION IF EXISTS log_security_event(TEXT, INET, UUID, TEXT, TEXT, TEXT, TEXT, JSONB, BOOLEAN);
CREATE OR REPLACE FUNCTION log_security_event(
    p_event_type TEXT,
    p_ip_address INET,
    p_user_id UUID DEFAULT NULL,
    p_user_agent TEXT DEFAULT NULL,
    p_request_path TEXT DEFAULT NULL,
    p_request_method TEXT DEFAULT NULL,
    p_risk_level TEXT DEFAULT 'low',
    p_details JSONB DEFAULT '{}',
    p_blocked BOOLEAN DEFAULT FALSE
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_event_id UUID;
BEGIN
    INSERT INTO security_events (
        event_type,
        ip_address,
        user_id,
        user_agent,
        request_path,
        request_method,
        risk_level,
        details,
        blocked
    ) VALUES (
        p_event_type,
        p_ip_address,
        p_user_id,
        p_user_agent,
        p_request_path,
        p_request_method,
        p_risk_level,
        p_details,
        p_blocked
    ) RETURNING id INTO v_event_id;

    -- Update attack pattern detection count if applicable
    IF p_event_type IN ('XSS_ATTEMPT', 'SQL_INJECTION_ATTEMPT') THEN
        UPDATE attack_patterns 
        SET detection_count = detection_count + 1,
            last_detected = NOW()
        WHERE pattern_type = CASE 
            WHEN p_event_type = 'XSS_ATTEMPT' THEN 'xss'
            WHEN p_event_type = 'SQL_INJECTION_ATTEMPT' THEN 'sqli'
        END
        AND is_active = TRUE;
    END IF;

    -- Update user trust score if user is involved
    IF p_user_id IS NOT NULL AND p_risk_level IN ('medium', 'high', 'critical') THEN
        INSERT INTO user_trust_scores (user_id, trust_score, negative_signals)
        VALUES (p_user_id, 45, 1)
        ON CONFLICT (user_id) DO UPDATE SET
            trust_score = GREATEST(0, user_trust_scores.trust_score - 
                CASE p_risk_level 
                    WHEN 'medium' THEN 5
                    WHEN 'high' THEN 10
                    WHEN 'critical' THEN 20
                    ELSE 0
                END),
            negative_signals = user_trust_scores.negative_signals + 1,
            updated_at = NOW();
    END IF;

    RETURN v_event_id;
END;
$$;

-- Function to check if IP is blocked
DROP FUNCTION IF EXISTS is_ip_blocked(INET);
CREATE OR REPLACE FUNCTION is_ip_blocked(p_ip_address INET)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM blocked_ips 
        WHERE ip_address = p_ip_address 
        AND block_type IN ('temporary', 'permanent')
        AND (block_type = 'permanent' OR blocked_until > NOW())
    );
END;
$$;

-- Function to get user trust score
DROP FUNCTION IF EXISTS get_user_trust_score(UUID);
CREATE OR REPLACE FUNCTION get_user_trust_score(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_trust_score user_trust_scores%ROWTYPE;
BEGIN
    SELECT * INTO v_trust_score 
    FROM user_trust_scores 
    WHERE user_id = p_user_id;

    IF NOT FOUND THEN
        -- Create default trust score for new user
        INSERT INTO user_trust_scores (user_id, trust_score)
        VALUES (p_user_id, 50)
        RETURNING * INTO v_trust_score;
    END IF;

    RETURN jsonb_build_object(
        'trustScore', v_trust_score.trust_score,
        'riskFactors', v_trust_score.risk_factors,
        'positiveSignals', v_trust_score.positive_signals,
        'negativeSignals', v_trust_score.negative_signals,
        'lastCalculated', v_trust_score.last_calculated
    );
END;
$$;

-- Function to quarantine file
DROP FUNCTION IF EXISTS quarantine_file(TEXT, TEXT, TEXT, BIGINT, TEXT, TEXT, UUID);
CREATE OR REPLACE FUNCTION quarantine_file(
    p_original_filename TEXT,
    p_quarantine_filename TEXT,
    p_file_hash TEXT,
    p_file_size BIGINT,
    p_mime_type TEXT,
    p_quarantine_reason TEXT,
    p_uploaded_by UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_quarantine_id UUID;
BEGIN
    INSERT INTO quarantined_files (
        original_filename,
        quarantine_filename,
        file_hash,
        file_size,
        mime_type,
        quarantine_reason,
        uploaded_by
    ) VALUES (
        p_original_filename,
        p_quarantine_filename,
        p_file_hash,
        p_file_size,
        p_mime_type,
        p_quarantine_reason,
        p_uploaded_by
    ) RETURNING id INTO v_quarantine_id;

    RETURN v_quarantine_id;
END;
$$;

-- Function to add content to moderation queue
DROP FUNCTION IF EXISTS add_to_moderation_queue(TEXT, TEXT, TEXT, INTEGER, UUID, TEXT);
CREATE OR REPLACE FUNCTION add_to_moderation_queue(
    p_content_type TEXT,
    p_content_id TEXT,
    p_flagged_reason TEXT,
    p_risk_score INTEGER,
    p_flagged_by UUID DEFAULT NULL,
    p_content_preview TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_queue_id UUID;
BEGIN
    INSERT INTO content_moderation_queue (
        content_type,
        content_id,
        flagged_reason,
        risk_score,
        flagged_by,
        content_preview,
        auto_flagged
    ) VALUES (
        p_content_type,
        p_content_id,
        p_flagged_reason,
        p_risk_score,
        p_flagged_by,
        p_content_preview,
        p_flagged_by IS NULL
    ) RETURNING id INTO v_queue_id;

    RETURN v_queue_id;
END;
$$;
