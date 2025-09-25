-- Configurable fraud rules and blocklists
CREATE TABLE IF NOT EXISTS public.fraud_rules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  rule_type VARCHAR(50) NOT NULL, -- 'country_blocklist', 'velocity_limit', 'amount_threshold', 'ip_blocklist'
  rule_name VARCHAR(100) NOT NULL,
  rule_value JSONB NOT NULL, -- Flexible JSON storage for different rule types
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Fraud events log
CREATE TABLE IF NOT EXISTS public.fraud_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id),
  event_type VARCHAR(50) NOT NULL, -- 'velocity_exceeded', 'blocked_country', 'suspicious_amount', 'blocked_ip'
  risk_score INTEGER NOT NULL,
  triggered_rules TEXT[] NOT NULL, -- Array of rule names that triggered
  user_agent TEXT,
  ip_address INET,
  country_code VARCHAR(2),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_fraud_rules_type ON public.fraud_rules(rule_type);
CREATE INDEX IF NOT EXISTS idx_fraud_rules_active ON public.fraud_rules(is_active);
CREATE INDEX IF NOT EXISTS idx_fraud_events_user_id ON public.fraud_events(user_id);
CREATE INDEX IF NOT EXISTS idx_fraud_events_type ON public.fraud_events(event_type);
CREATE INDEX IF NOT EXISTS idx_fraud_events_created_at ON public.fraud_events(created_at);

-- RLS policies
ALTER TABLE public.fraud_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fraud_events ENABLE ROW LEVEL SECURITY;

-- Only admins can manage fraud rules
CREATE POLICY "Admins can manage fraud rules" ON public.fraud_rules
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Service role can read fraud rules (for API usage)
CREATE POLICY "Service can read fraud rules" ON public.fraud_rules
  FOR SELECT USING (auth.role() = 'service_role');

-- Only admins can view fraud events
CREATE POLICY "Admins can view fraud events" ON public.fraud_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Service role can insert fraud events
CREATE POLICY "Service can insert fraud events" ON public.fraud_events
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Seed default fraud rules
INSERT INTO public.fraud_rules (rule_type, rule_name, rule_value, is_active) VALUES
  ('country_blocklist', 'High Risk Countries', '{"countries": ["XX", "YY", "ZZ"]}', TRUE),
  ('velocity_limit', 'Hourly Coin Limit', '{"coins_per_hour": 10000, "transactions_per_hour": 10}', TRUE),
  ('velocity_limit', 'Daily Coin Limit', '{"coins_per_day": 50000, "transactions_per_day": 50}', TRUE),
  ('amount_threshold', 'Large Transaction', '{"coins": 5000, "risk_score": 20}', TRUE),
  ('amount_threshold', 'Suspicious Transaction', '{"coins": 10000, "risk_score": 40}', TRUE),
  ('ip_blocklist', 'Known Bad IPs', '{"ips": ["192.168.1.100", "10.0.0.1"]}', FALSE)
ON CONFLICT DO NOTHING;

-- Function to get active fraud rules by type
CREATE OR REPLACE FUNCTION public.get_fraud_rules(p_rule_type TEXT)
RETURNS TABLE(rule_name TEXT, rule_value JSONB) AS $$
BEGIN
  RETURN QUERY
  SELECT fr.rule_name::TEXT, fr.rule_value
  FROM public.fraud_rules fr
  WHERE fr.rule_type = p_rule_type 
    AND fr.is_active = TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log fraud event
CREATE OR REPLACE FUNCTION public.log_fraud_event(
  p_user_id UUID,
  p_event_type TEXT,
  p_risk_score INTEGER,
  p_triggered_rules TEXT[],
  p_ip_address INET DEFAULT NULL,
  p_country_code VARCHAR(2) DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
  event_id UUID;
BEGIN
  INSERT INTO public.fraud_events (
    user_id, event_type, risk_score, triggered_rules,
    ip_address, country_code, user_agent, metadata
  ) VALUES (
    p_user_id, p_event_type, p_risk_score, p_triggered_rules,
    p_ip_address, p_country_code, p_user_agent, p_metadata
  ) RETURNING id INTO event_id;
  
  RETURN event_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.get_fraud_rules(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.log_fraud_event(UUID, TEXT, INTEGER, TEXT[], INET, VARCHAR(2), TEXT, JSONB) TO service_role;

SELECT 'Fraud rules and events tables created' AS status;
