-- Phase 3.5.13 Additional Critical Security Measures
-- Database schema for WAF, bot detection, honeypots, threat intelligence, geofencing, and behavioral analysis

-- WAF Incidents table
CREATE TABLE IF NOT EXISTS waf_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id VARCHAR(255) NOT NULL,
    rule_name VARCHAR(255) NOT NULL,
    ip_address INET NOT NULL,
    user_agent TEXT,
    request_path TEXT NOT NULL,
    request_method VARCHAR(10) NOT NULL,
    matched_pattern TEXT,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    action VARCHAR(20) NOT NULL CHECK (action IN ('block', 'challenge', 'log', 'rate_limit')),
    blocked BOOLEAN DEFAULT FALSE,
    request_body TEXT,
    headers JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    country VARCHAR(2),
    isp VARCHAR(255),
    asn VARCHAR(50)
);

-- Bot Detection Behaviors table
CREATE TABLE IF NOT EXISTS bot_behaviors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_address INET NOT NULL,
    user_agent TEXT,
    device_fingerprint VARCHAR(255),
    request_count INTEGER DEFAULT 0,
    request_frequency DECIMAL(10,2) DEFAULT 0,
    average_response_time DECIMAL(10,2) DEFAULT 0,
    suspicious_patterns TEXT[],
    confidence INTEGER DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 100),
    is_bot BOOLEAN DEFAULT FALSE,
    bot_type VARCHAR(50),
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    first_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Honeypot Endpoints table
CREATE TABLE IF NOT EXISTS honeypot_endpoints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    path VARCHAR(500) NOT NULL,
    description TEXT,
    type VARCHAR(50) NOT NULL CHECK (type IN ('admin', 'api', 'login', 'file', 'database', 'custom')),
    enabled BOOLEAN DEFAULT TRUE,
    response_type VARCHAR(50) NOT NULL CHECK (response_type IN ('fake_data', 'error', 'redirect', 'delay')),
    fake_data JSONB,
    error_code INTEGER,
    redirect_url VARCHAR(500),
    delay_ms INTEGER,
    hit_count INTEGER DEFAULT 0,
    last_hit TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Honeypot Hits table
CREATE TABLE IF NOT EXISTS honeypot_hits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    endpoint_id UUID REFERENCES honeypot_endpoints(id) ON DELETE CASCADE,
    endpoint_name VARCHAR(255) NOT NULL,
    ip_address INET NOT NULL,
    user_agent TEXT,
    request_method VARCHAR(10) NOT NULL,
    request_path TEXT NOT NULL,
    request_body TEXT,
    headers JSONB,
    response_type VARCHAR(50) NOT NULL,
    response_time INTEGER,
    suspicious BOOLEAN DEFAULT FALSE,
    bot_detected BOOLEAN DEFAULT FALSE,
    country VARCHAR(2),
    isp VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Threat Intelligence Data table
CREATE TABLE IF NOT EXISTS threat_intelligence_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_address INET NOT NULL,
    country VARCHAR(2),
    country_code VARCHAR(2),
    region VARCHAR(255),
    region_code VARCHAR(10),
    city VARCHAR(255),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    timezone VARCHAR(50),
    isp VARCHAR(255),
    organization VARCHAR(255),
    asn VARCHAR(50),
    threat_level VARCHAR(20) NOT NULL CHECK (threat_level IN ('low', 'medium', 'high', 'critical')),
    threat_types TEXT[],
    reputation INTEGER DEFAULT 50 CHECK (reputation >= 0 AND reputation <= 100),
    confidence INTEGER DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 100),
    is_proxy BOOLEAN DEFAULT FALSE,
    is_tor BOOLEAN DEFAULT FALSE,
    is_vpn BOOLEAN DEFAULT FALSE,
    is_botnet BOOLEAN DEFAULT FALSE,
    is_malware BOOLEAN DEFAULT FALSE,
    is_spam BOOLEAN DEFAULT FALSE,
    is_phishing BOOLEAN DEFAULT FALSE,
    is_ddos BOOLEAN DEFAULT FALSE,
    is_brute_force BOOLEAN DEFAULT FALSE,
    is_scanning BOOLEAN DEFAULT FALSE,
    sources TEXT[],
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    first_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Geo Restrictions table
CREATE TABLE IF NOT EXISTS geo_restrictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) NOT NULL CHECK (type IN ('country', 'region', 'city', 'coordinates', 'isp', 'asn')),
    value TEXT NOT NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('allow', 'block', 'challenge', 'redirect')),
    priority INTEGER DEFAULT 100,
    enabled BOOLEAN DEFAULT TRUE,
    redirect_url VARCHAR(500),
    challenge_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Geo Fences table
CREATE TABLE IF NOT EXISTS geo_fences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) NOT NULL CHECK (type IN ('circle', 'polygon', 'rectangle')),
    coordinates JSONB NOT NULL, -- Array of {lat, lng} objects
    radius DECIMAL(10, 2), -- For circle type
    action VARCHAR(20) NOT NULL CHECK (action IN ('allow', 'block', 'challenge', 'redirect')),
    priority INTEGER DEFAULT 100,
    enabled BOOLEAN DEFAULT TRUE,
    redirect_url VARCHAR(500),
    challenge_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Behaviors table
CREATE TABLE IF NOT EXISTS user_behaviors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    session_id VARCHAR(255) NOT NULL,
    ip_address INET NOT NULL,
    user_agent TEXT,
    device_fingerprint VARCHAR(255),
    request_count INTEGER DEFAULT 0,
    request_frequency DECIMAL(10,2) DEFAULT 0,
    average_response_time DECIMAL(10,2) DEFAULT 0,
    error_rate DECIMAL(5,4) DEFAULT 0,
    suspicious_patterns TEXT[],
    risk_score INTEGER DEFAULT 0 CHECK (risk_score >= 0 AND risk_score <= 100),
    behavior_profile JSONB NOT NULL,
    is_bot BOOLEAN DEFAULT FALSE,
    is_suspicious BOOLEAN DEFAULT FALSE,
    is_blocked BOOLEAN DEFAULT FALSE,
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    first_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Behavioral Rules table
CREATE TABLE IF NOT EXISTS behavioral_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    pattern VARCHAR(100) NOT NULL,
    weight INTEGER DEFAULT 50 CHECK (weight >= 0 AND weight <= 100),
    enabled BOOLEAN DEFAULT TRUE,
    category VARCHAR(50) NOT NULL CHECK (category IN ('frequency', 'pattern', 'timing', 'content', 'session')),
    threshold DECIMAL(15, 2) NOT NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('monitor', 'challenge', 'block', 'alert')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Security Events table (for additional security measures)
CREATE TABLE IF NOT EXISTS additional_security_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(100) NOT NULL,
    source VARCHAR(100) NOT NULL, -- 'waf', 'bot_detection', 'honeypot', 'threat_intelligence', 'geofencing', 'behavioral'
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    ip_address INET,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    session_id VARCHAR(255),
    description TEXT,
    metadata JSONB,
    action_taken VARCHAR(100),
    resolved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_waf_incidents_ip_address ON waf_incidents(ip_address);
CREATE INDEX IF NOT EXISTS idx_waf_incidents_created_at ON waf_incidents(created_at);
CREATE INDEX IF NOT EXISTS idx_waf_incidents_severity ON waf_incidents(severity);
CREATE INDEX IF NOT EXISTS idx_waf_incidents_rule_id ON waf_incidents(rule_id);

CREATE INDEX IF NOT EXISTS idx_bot_behaviors_ip_address ON bot_behaviors(ip_address);
CREATE INDEX IF NOT EXISTS idx_bot_behaviors_is_bot ON bot_behaviors(is_bot);
CREATE INDEX IF NOT EXISTS idx_bot_behaviors_last_seen ON bot_behaviors(last_seen);

CREATE INDEX IF NOT EXISTS idx_honeypot_hits_ip_address ON honeypot_hits(ip_address);
CREATE INDEX IF NOT EXISTS idx_honeypot_hits_endpoint_id ON honeypot_hits(endpoint_id);
CREATE INDEX IF NOT EXISTS idx_honeypot_hits_created_at ON honeypot_hits(created_at);
CREATE INDEX IF NOT EXISTS idx_honeypot_hits_suspicious ON honeypot_hits(suspicious);

CREATE INDEX IF NOT EXISTS idx_threat_intelligence_ip_address ON threat_intelligence_data(ip_address);
CREATE INDEX IF NOT EXISTS idx_threat_intelligence_threat_level ON threat_intelligence_data(threat_level);
CREATE INDEX IF NOT EXISTS idx_threat_intelligence_reputation ON threat_intelligence_data(reputation);
CREATE INDEX IF NOT EXISTS idx_threat_intelligence_last_seen ON threat_intelligence_data(last_seen);

CREATE INDEX IF NOT EXISTS idx_geo_restrictions_type ON geo_restrictions(type);
CREATE INDEX IF NOT EXISTS idx_geo_restrictions_enabled ON geo_restrictions(enabled);
CREATE INDEX IF NOT EXISTS idx_geo_restrictions_priority ON geo_restrictions(priority);

CREATE INDEX IF NOT EXISTS idx_geo_fences_type ON geo_fences(type);
CREATE INDEX IF NOT EXISTS idx_geo_fences_enabled ON geo_fences(enabled);
CREATE INDEX IF NOT EXISTS idx_geo_fences_priority ON geo_fences(priority);

CREATE INDEX IF NOT EXISTS idx_user_behaviors_user_id ON user_behaviors(user_id);
CREATE INDEX IF NOT EXISTS idx_user_behaviors_session_id ON user_behaviors(session_id);
CREATE INDEX IF NOT EXISTS idx_user_behaviors_ip_address ON user_behaviors(ip_address);
CREATE INDEX IF NOT EXISTS idx_user_behaviors_risk_score ON user_behaviors(risk_score);
CREATE INDEX IF NOT EXISTS idx_user_behaviors_is_suspicious ON user_behaviors(is_suspicious);
CREATE INDEX IF NOT EXISTS idx_user_behaviors_is_bot ON user_behaviors(is_bot);

CREATE INDEX IF NOT EXISTS idx_behavioral_rules_category ON behavioral_rules(category);
CREATE INDEX IF NOT EXISTS idx_behavioral_rules_enabled ON behavioral_rules(enabled);

CREATE INDEX IF NOT EXISTS idx_additional_security_events_event_type ON additional_security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_additional_security_events_source ON additional_security_events(source);
CREATE INDEX IF NOT EXISTS idx_additional_security_events_severity ON additional_security_events(severity);
CREATE INDEX IF NOT EXISTS idx_additional_security_events_ip_address ON additional_security_events(ip_address);
CREATE INDEX IF NOT EXISTS idx_additional_security_events_created_at ON additional_security_events(created_at);

-- RLS Policies
ALTER TABLE waf_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_behaviors ENABLE ROW LEVEL SECURITY;
ALTER TABLE honeypot_endpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE honeypot_hits ENABLE ROW LEVEL SECURITY;
ALTER TABLE threat_intelligence_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE geo_restrictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE geo_fences ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_behaviors ENABLE ROW LEVEL SECURITY;
ALTER TABLE behavioral_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE additional_security_events ENABLE ROW LEVEL SECURITY;

-- WAF Incidents RLS
CREATE POLICY "Admins can view all WAF incidents" ON waf_incidents
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "Admins can insert WAF incidents" ON waf_incidents
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- Bot Behaviors RLS
CREATE POLICY "Admins can view all bot behaviors" ON bot_behaviors
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "Admins can insert bot behaviors" ON bot_behaviors
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- Honeypot Endpoints RLS
CREATE POLICY "Admins can manage honeypot endpoints" ON honeypot_endpoints
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- Honeypot Hits RLS
CREATE POLICY "Admins can view all honeypot hits" ON honeypot_hits
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "Admins can insert honeypot hits" ON honeypot_hits
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- Threat Intelligence Data RLS
CREATE POLICY "Admins can view all threat intelligence data" ON threat_intelligence_data
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "Admins can insert threat intelligence data" ON threat_intelligence_data
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- Geo Restrictions RLS
CREATE POLICY "Admins can manage geo restrictions" ON geo_restrictions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- Geo Fences RLS
CREATE POLICY "Admins can manage geo fences" ON geo_fences
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- User Behaviors RLS
CREATE POLICY "Users can view their own behaviors" ON user_behaviors
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can view all user behaviors" ON user_behaviors
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "System can insert user behaviors" ON user_behaviors
    FOR INSERT WITH CHECK (true);

CREATE POLICY "System can update user behaviors" ON user_behaviors
    FOR UPDATE USING (true);

-- Behavioral Rules RLS
CREATE POLICY "Admins can manage behavioral rules" ON behavioral_rules
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

-- Additional Security Events RLS
CREATE POLICY "Admins can view all additional security events" ON additional_security_events
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles p 
            WHERE p.id = auth.uid() 
            AND coalesce(p.is_admin, false) = true
        )
    );

CREATE POLICY "System can insert additional security events" ON additional_security_events
    FOR INSERT WITH CHECK (true);

-- Functions for additional security measures

-- Function to log WAF incident
CREATE OR REPLACE FUNCTION log_waf_incident(
    p_rule_id VARCHAR(255),
    p_rule_name VARCHAR(255),
    p_ip_address INET,
    p_user_agent TEXT,
    p_request_path TEXT,
    p_request_method VARCHAR(10),
    p_matched_pattern TEXT,
    p_severity VARCHAR(20),
    p_action VARCHAR(20),
    p_blocked BOOLEAN DEFAULT FALSE,
    p_request_body TEXT DEFAULT NULL,
    p_headers JSONB DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    incident_id UUID;
BEGIN
    INSERT INTO waf_incidents (
        rule_id, rule_name, ip_address, user_agent, request_path,
        request_method, matched_pattern, severity, action, blocked,
        request_body, headers
    ) VALUES (
        p_rule_id, p_rule_name, p_ip_address, p_user_agent, p_request_path,
        p_request_method, p_matched_pattern, p_severity, p_action, p_blocked,
        p_request_body, p_headers
    ) RETURNING id INTO incident_id;
    
    RETURN incident_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log bot behavior
CREATE OR REPLACE FUNCTION log_bot_behavior(
    p_ip_address INET,
    p_user_agent TEXT,
    p_device_fingerprint VARCHAR(255),
    p_request_count INTEGER,
    p_request_frequency DECIMAL(10,2),
    p_confidence INTEGER,
    p_is_bot BOOLEAN,
    p_bot_type VARCHAR(50) DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    behavior_id UUID;
BEGIN
    INSERT INTO bot_behaviors (
        ip_address, user_agent, device_fingerprint, request_count,
        request_frequency, confidence, is_bot, bot_type
    ) VALUES (
        p_ip_address, p_user_agent, p_device_fingerprint, p_request_count,
        p_request_frequency, p_confidence, p_is_bot, p_bot_type
    ) RETURNING id INTO behavior_id;
    
    RETURN behavior_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log honeypot hit
CREATE OR REPLACE FUNCTION log_honeypot_hit(
    p_endpoint_id UUID,
    p_endpoint_name VARCHAR(255),
    p_ip_address INET,
    p_user_agent TEXT,
    p_request_method VARCHAR(10),
    p_request_path TEXT,
    p_response_type VARCHAR(50),
    p_suspicious BOOLEAN DEFAULT FALSE,
    p_bot_detected BOOLEAN DEFAULT FALSE,
    p_request_body TEXT DEFAULT NULL,
    p_headers JSONB DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    hit_id UUID;
BEGIN
    INSERT INTO honeypot_hits (
        endpoint_id, endpoint_name, ip_address, user_agent, request_method,
        request_path, response_type, suspicious, bot_detected, request_body, headers
    ) VALUES (
        p_endpoint_id, p_endpoint_name, p_ip_address, p_user_agent, p_request_method,
        p_request_path, p_response_type, p_suspicious, p_bot_detected, p_request_body, p_headers
    ) RETURNING id INTO hit_id;
    
    -- Update endpoint hit count
    UPDATE honeypot_endpoints 
    SET hit_count = hit_count + 1, last_hit = NOW()
    WHERE id = p_endpoint_id;
    
    RETURN hit_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log threat intelligence data
CREATE OR REPLACE FUNCTION log_threat_intelligence(
    p_ip_address INET,
    p_country VARCHAR(2),
    p_country_code VARCHAR(2),
    p_region VARCHAR(255),
    p_city VARCHAR(255),
    p_latitude DECIMAL(10, 8),
    p_longitude DECIMAL(11, 8),
    p_isp VARCHAR(255),
    p_organization VARCHAR(255),
    p_asn VARCHAR(50),
    p_threat_level VARCHAR(20),
    p_threat_types TEXT[],
    p_reputation INTEGER,
    p_confidence INTEGER,
    p_is_proxy BOOLEAN DEFAULT FALSE,
    p_is_tor BOOLEAN DEFAULT FALSE,
    p_is_vpn BOOLEAN DEFAULT FALSE,
    p_sources TEXT[] DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    threat_id UUID;
BEGIN
    INSERT INTO threat_intelligence_data (
        ip_address, country, country_code, region, city, latitude, longitude,
        isp, organization, asn, threat_level, threat_types, reputation,
        confidence, is_proxy, is_tor, is_vpn, sources
    ) VALUES (
        p_ip_address, p_country, p_country_code, p_region, p_city, p_latitude, p_longitude,
        p_isp, p_organization, p_asn, p_threat_level, p_threat_types, p_reputation,
        p_confidence, p_is_proxy, p_is_tor, p_is_vpn, p_sources
    ) RETURNING id INTO threat_id;
    
    RETURN threat_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log user behavior
CREATE OR REPLACE FUNCTION log_user_behavior(
    p_user_id UUID,
    p_session_id VARCHAR(255),
    p_ip_address INET,
    p_user_agent TEXT,
    p_device_fingerprint VARCHAR(255),
    p_request_count INTEGER,
    p_request_frequency DECIMAL(10,2),
    p_risk_score INTEGER,
    p_behavior_profile JSONB,
    p_is_suspicious BOOLEAN DEFAULT FALSE,
    p_is_bot BOOLEAN DEFAULT FALSE
) RETURNS UUID AS $$
DECLARE
    behavior_id UUID;
BEGIN
    INSERT INTO user_behaviors (
        user_id, session_id, ip_address, user_agent, device_fingerprint,
        request_count, request_frequency, risk_score, behavior_profile,
        is_suspicious, is_bot
    ) VALUES (
        p_user_id, p_session_id, p_ip_address, p_user_agent, p_device_fingerprint,
        p_request_count, p_request_frequency, p_risk_score, p_behavior_profile,
        p_is_suspicious, p_is_bot
    ) RETURNING id INTO behavior_id;
    
    RETURN behavior_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log additional security event
CREATE OR REPLACE FUNCTION log_additional_security_event(
    p_event_type VARCHAR(100),
    p_source VARCHAR(100),
    p_severity VARCHAR(20),
    p_ip_address INET DEFAULT NULL,
    p_user_id UUID DEFAULT NULL,
    p_session_id VARCHAR(255) DEFAULT NULL,
    p_description TEXT DEFAULT NULL,
    p_metadata JSONB DEFAULT NULL,
    p_action_taken VARCHAR(100) DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    event_id UUID;
BEGIN
    INSERT INTO additional_security_events (
        event_type, source, severity, ip_address, user_id, session_id,
        description, metadata, action_taken
    ) VALUES (
        p_event_type, p_source, p_severity, p_ip_address, p_user_id, p_session_id,
        p_description, p_metadata, p_action_taken
    ) RETURNING id INTO event_id;
    
    RETURN event_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- View for security overview
CREATE OR REPLACE VIEW v_additional_security_overview AS
SELECT 
    'WAF Incidents' as category,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') as count_24h,
    COUNT(*) FILTER (WHERE severity = 'critical') as critical_count,
    COUNT(*) FILTER (WHERE blocked = true) as blocked_count
FROM waf_incidents
UNION ALL
SELECT 
    'Bot Behaviors' as category,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE last_seen > NOW() - INTERVAL '24 hours') as count_24h,
    COUNT(*) FILTER (WHERE confidence > 80) as critical_count,
    COUNT(*) FILTER (WHERE is_bot = true) as blocked_count
FROM bot_behaviors
UNION ALL
SELECT 
    'Honeypot Hits' as category,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') as count_24h,
    COUNT(*) FILTER (WHERE suspicious = true) as critical_count,
    COUNT(*) FILTER (WHERE bot_detected = true) as blocked_count
FROM honeypot_hits
UNION ALL
SELECT 
    'Threat Intelligence' as category,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE last_seen > NOW() - INTERVAL '24 hours') as count_24h,
    COUNT(*) FILTER (WHERE threat_level = 'critical') as critical_count,
    COUNT(*) FILTER (WHERE reputation < 30) as blocked_count
FROM threat_intelligence_data
UNION ALL
SELECT 
    'User Behaviors' as category,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE last_seen > NOW() - INTERVAL '24 hours') as count_24h,
    COUNT(*) FILTER (WHERE risk_score > 80) as critical_count,
    COUNT(*) FILTER (WHERE is_suspicious = true) as blocked_count
FROM user_behaviors
UNION ALL
SELECT 
    'Security Events' as category,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') as count_24h,
    COUNT(*) FILTER (WHERE severity = 'critical') as critical_count,
    COUNT(*) FILTER (WHERE resolved = false) as blocked_count
FROM additional_security_events;

-- Grant permissions
GRANT SELECT ON v_additional_security_overview TO authenticated;
GRANT SELECT ON v_additional_security_overview TO anon;

-- Comments
COMMENT ON TABLE waf_incidents IS 'Logs of Web Application Firewall incidents and blocked requests';
COMMENT ON TABLE bot_behaviors IS 'Behavioral analysis data for bot detection';
COMMENT ON TABLE honeypot_endpoints IS 'Configuration for honeypot endpoints';
COMMENT ON TABLE honeypot_hits IS 'Logs of honeypot endpoint hits and suspicious activity';
COMMENT ON TABLE threat_intelligence_data IS 'Threat intelligence data from external sources';
COMMENT ON TABLE geo_restrictions IS 'Geographic restrictions and blocking rules';
COMMENT ON TABLE geo_fences IS 'Geographic fence definitions for location-based access control';
COMMENT ON TABLE user_behaviors IS 'User behavior analysis and profiling data';
COMMENT ON TABLE behavioral_rules IS 'Rules for behavioral analysis and anomaly detection';
COMMENT ON TABLE additional_security_events IS 'Additional security events and incidents';
