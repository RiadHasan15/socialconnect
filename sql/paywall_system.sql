-- Paywall System for Premium Content
-- Allows creators to lock content behind subscriptions or one-time payments

-- Content access requirements table
CREATE TABLE IF NOT EXISTS content_paywalls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type VARCHAR(50) NOT NULL, -- 'post', 'photo', 'tiphighlight', 'profile_section'
  content_id TEXT NOT NULL, -- post_id, photo_url, highlight_id, or section identifier
  creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  -- Access requirements
  access_type VARCHAR(20) NOT NULL DEFAULT 'subscription', -- 'subscription', 'tip', 'both'
  minimum_tip_amount INTEGER DEFAULT 0, -- In coins, 0 = no tip required
  subscription_required BOOLEAN DEFAULT true,
  
  -- Paywall settings
  is_active BOOLEAN NOT NULL DEFAULT true,
  title TEXT, -- Custom paywall title
  description TEXT, -- Custom paywall description
  preview_enabled BOOLEAN DEFAULT true, -- Show blurred preview
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique paywall per content
  UNIQUE(content_type, content_id)
);

-- User content access tracking
CREATE TABLE IF NOT EXISTS content_access_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  paywall_id UUID NOT NULL REFERENCES content_paywalls(id) ON DELETE CASCADE,
  
  -- How access was granted
  access_method VARCHAR(20) NOT NULL, -- 'subscription', 'tip', 'creator'
  tip_amount INTEGER DEFAULT 0, -- Coins paid for tip-based access
  transaction_id UUID, -- Reference to coin transaction
  
  -- Access details
  granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE, -- NULL = permanent access
  is_active BOOLEAN NOT NULL DEFAULT true,
  
  -- Ensure unique access per user per paywall
  UNIQUE(user_id, paywall_id)
);

-- Paywall analytics
CREATE TABLE IF NOT EXISTS paywall_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paywall_id UUID NOT NULL REFERENCES content_paywalls(id) ON DELETE CASCADE,
  
  -- Metrics
  view_count INTEGER DEFAULT 0, -- Total views of locked content
  unlock_attempts INTEGER DEFAULT 0, -- Times users tried to unlock
  successful_unlocks INTEGER DEFAULT 0, -- Times content was unlocked
  tip_unlocks INTEGER DEFAULT 0, -- Unlocks via tips
  subscription_unlocks INTEGER DEFAULT 0, -- Unlocks via subscription
  
  -- Revenue tracking
  total_tip_revenue INTEGER DEFAULT 0, -- Total coins earned from tips
  
  -- Time tracking
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  
  -- Unique analytics per paywall per day
  UNIQUE(paywall_id, date)
);

-- RLS Policies
ALTER TABLE content_paywalls ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_access_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE paywall_analytics ENABLE ROW LEVEL SECURITY;

-- Creators can manage their own paywalls
CREATE POLICY "Creators manage own paywalls" ON content_paywalls
  FOR ALL USING (creator_id = auth.uid());

-- Public read access for active paywalls (needed to show paywall UI)
CREATE POLICY "Public read active paywalls" ON content_paywalls
  FOR SELECT USING (is_active = true);

-- Users can read their own access grants
CREATE POLICY "Users read own access grants" ON content_access_grants
  FOR SELECT USING (user_id = auth.uid());

-- Users can create their own access grants (when purchasing access)
CREATE POLICY "Users create own access grants" ON content_access_grants
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Creators can read access grants for their content
CREATE POLICY "Creators read own content access" ON content_access_grants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM content_paywalls 
      WHERE content_paywalls.id = paywall_id 
      AND content_paywalls.creator_id = auth.uid()
    )
  );

-- Creators can read analytics for their paywalls
CREATE POLICY "Creators read own paywall analytics" ON paywall_analytics
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM content_paywalls 
      WHERE content_paywalls.id = paywall_id 
      AND content_paywalls.creator_id = auth.uid()
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_content_paywalls_creator ON content_paywalls(creator_id);
CREATE INDEX IF NOT EXISTS idx_content_paywalls_content ON content_paywalls(content_type, content_id);
CREATE INDEX IF NOT EXISTS idx_content_paywalls_active ON content_paywalls(is_active);
CREATE INDEX IF NOT EXISTS idx_access_grants_user ON content_access_grants(user_id);
CREATE INDEX IF NOT EXISTS idx_access_grants_paywall ON content_access_grants(paywall_id);
CREATE INDEX IF NOT EXISTS idx_access_grants_active ON content_access_grants(is_active);
CREATE INDEX IF NOT EXISTS idx_paywall_analytics_paywall ON paywall_analytics(paywall_id);
CREATE INDEX IF NOT EXISTS idx_paywall_analytics_date ON paywall_analytics(date);

-- Functions for paywall management

-- Check if user has access to content
CREATE OR REPLACE FUNCTION check_content_access(
  p_user_id UUID,
  p_content_type TEXT,
  p_content_id TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  paywall_record content_paywalls%ROWTYPE;
  user_record profiles%ROWTYPE;
  has_access BOOLEAN := FALSE;
BEGIN
  -- Get paywall info
  SELECT * INTO paywall_record 
  FROM content_paywalls 
  WHERE content_type = p_content_type 
    AND content_id = p_content_id 
    AND is_active = true;
  
  -- If no paywall exists, content is free
  IF NOT FOUND THEN
    RETURN TRUE;
  END IF;
  
  -- If user is the creator, they always have access
  IF p_user_id = paywall_record.creator_id THEN
    RETURN TRUE;
  END IF;
  
  -- If user is not authenticated, no access
  IF p_user_id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Check if user has explicit access grant
  SELECT EXISTS(
    SELECT 1 FROM content_access_grants 
    WHERE user_id = p_user_id 
      AND paywall_id = paywall_record.id 
      AND is_active = true
      AND (expires_at IS NULL OR expires_at > NOW())
  ) INTO has_access;
  
  IF has_access THEN
    RETURN TRUE;
  END IF;
  
  -- Check subscription access if required
  IF paywall_record.subscription_required THEN
    SELECT EXISTS(
      SELECT 1 FROM subscriptions 
      WHERE subscriber_id = p_user_id 
        AND creator_id = paywall_record.creator_id 
        AND status = 'active'
    ) INTO has_access;
    
    IF has_access THEN
      RETURN TRUE;
    END IF;
  END IF;
  
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant access to content via tip
CREATE OR REPLACE FUNCTION grant_tip_access(
  p_content_type TEXT,
  p_content_id TEXT,
  p_tip_amount INTEGER
)
RETURNS JSON AS $$
DECLARE
  user_id UUID := auth.uid();
  paywall_record content_paywalls%ROWTYPE;
  user_record profiles%ROWTYPE;
  result JSON;
BEGIN
  -- Validate user
  IF user_id IS NULL THEN
    RETURN json_build_object('success', false, 'message', 'User not authenticated');
  END IF;
  
  -- Get paywall details
  SELECT * INTO paywall_record 
  FROM content_paywalls 
  WHERE content_type = p_content_type 
    AND content_id = p_content_id 
    AND is_active = true;
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'message', 'Paywall not found');
  END IF;
  
  -- Check if tip access is allowed
  IF paywall_record.access_type NOT IN ('tip', 'both') THEN
    RETURN json_build_object('success', false, 'message', 'Tip access not allowed for this content');
  END IF;
  
  -- Check minimum tip amount
  IF p_tip_amount < paywall_record.minimum_tip_amount THEN
    RETURN json_build_object(
      'success', false, 
      'message', 'Minimum tip amount is ' || paywall_record.minimum_tip_amount || ' coins'
    );
  END IF;
  
  -- Get user details
  SELECT * INTO user_record FROM profiles WHERE id = user_id;
  
  -- Check if user has enough coins
  IF user_record.coins < p_tip_amount THEN
    RETURN json_build_object('success', false, 'message', 'Insufficient coins');
  END IF;
  
  -- Check if user already has access
  IF check_content_access(user_id, p_content_type, p_content_id) THEN
    RETURN json_build_object('success', false, 'message', 'You already have access to this content');
  END IF;
  
  -- Deduct coins from user
  UPDATE profiles 
  SET coins = coins - p_tip_amount,
      updated_at = NOW()
  WHERE id = user_id;
  
  -- Add coins to creator
  UPDATE profiles 
  SET coins = coins + p_tip_amount,
      updated_at = NOW()
  WHERE id = paywall_record.creator_id;
  
  -- Grant access
  INSERT INTO content_access_grants (user_id, paywall_id, access_method, tip_amount)
  VALUES (user_id, paywall_record.id, 'tip', p_tip_amount)
  ON CONFLICT (user_id, paywall_id) 
  DO UPDATE SET 
    access_method = 'tip',
    tip_amount = EXCLUDED.tip_amount,
    granted_at = NOW(),
    is_active = true;
  
  -- Log transaction
  INSERT INTO coin_transactions (user_id, type, amount, description, metadata)
  VALUES (
    user_id, 
    'tip_unlock', 
    -p_tip_amount, 
    'Unlocked content: ' || p_content_type || ' ' || p_content_id,
    json_build_object(
      'content_type', p_content_type,
      'content_id', p_content_id,
      'creator_id', paywall_record.creator_id
    )
  );
  
  -- Update analytics
  INSERT INTO paywall_analytics (paywall_id, successful_unlocks, tip_unlocks, total_tip_revenue)
  VALUES (paywall_record.id, 1, 1, p_tip_amount)
  ON CONFLICT (paywall_id, date)
  DO UPDATE SET 
    successful_unlocks = paywall_analytics.successful_unlocks + 1,
    tip_unlocks = paywall_analytics.tip_unlocks + 1,
    total_tip_revenue = paywall_analytics.total_tip_revenue + p_tip_amount;
  
  RETURN json_build_object(
    'success', true, 
    'message', 'Access granted successfully',
    'new_balance', (SELECT coins FROM profiles WHERE id = user_id)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Track paywall view
CREATE OR REPLACE FUNCTION track_paywall_view(p_paywall_id UUID)
RETURNS VOID AS $$
BEGIN
  INSERT INTO paywall_analytics (paywall_id, view_count)
  VALUES (p_paywall_id, 1)
  ON CONFLICT (paywall_id, date)
  DO UPDATE SET view_count = paywall_analytics.view_count + 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Track unlock attempt
CREATE OR REPLACE FUNCTION track_unlock_attempt(p_paywall_id UUID)
RETURNS VOID AS $$
BEGIN
  INSERT INTO paywall_analytics (paywall_id, unlock_attempts)
  VALUES (p_paywall_id, 1)
  ON CONFLICT (paywall_id, date)
  DO UPDATE SET unlock_attempts = paywall_analytics.unlock_attempts + 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update trigger for content_paywalls
CREATE OR REPLACE FUNCTION update_content_paywalls_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER content_paywalls_updated_at
  BEFORE UPDATE ON content_paywalls
  FOR EACH ROW
  EXECUTE FUNCTION update_content_paywalls_updated_at();
