-- Admin Banner Management System
-- This system allows admins to upload banners, set prices, and manage user access

-- Banner templates table (admin-managed)
CREATE TABLE IF NOT EXISTS banner_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL,
  thumbnail_url TEXT,
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  
  -- Pricing and access
  is_free BOOLEAN NOT NULL DEFAULT true,
  price_coins INTEGER DEFAULT 0, -- Price in coins (0 = free)
  access_level VARCHAR(20) NOT NULL DEFAULT 'all', -- 'all', 'pro', 'elite', 'creator'
  
  -- Admin metadata
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  
  -- Analytics
  download_count INTEGER DEFAULT 0,
  purchase_count INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User banner purchases/unlocks
CREATE TABLE IF NOT EXISTS user_banner_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  banner_id UUID NOT NULL REFERENCES banner_templates(id) ON DELETE CASCADE,
  
  -- Purchase details
  price_paid INTEGER NOT NULL DEFAULT 0, -- Coins paid
  purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(user_id, banner_id)
);

-- Banner categories for organization
CREATE TABLE IF NOT EXISTS banner_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  icon VARCHAR(50), -- Icon name for UI
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default categories
INSERT INTO banner_categories (name, description, icon, sort_order) VALUES
  ('gradient', 'Beautiful gradient backgrounds', 'Palette', 1),
  ('minimalist', 'Clean and simple designs', 'Minus', 2),
  ('creative', 'Artistic and unique styles', 'Sparkles', 3),
  ('luxury', 'Premium and elegant designs', 'Crown', 4),
  ('nature', 'Natural and organic themes', 'Leaf', 5),
  ('business', 'Professional business themes', 'Briefcase', 6),
  ('gaming', 'Gaming and esports themes', 'Gamepad2', 7),
  ('seasonal', 'Holiday and seasonal designs', 'Calendar', 8)
ON CONFLICT (name) DO NOTHING;

-- RLS Policies
ALTER TABLE banner_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_banner_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE banner_categories ENABLE ROW LEVEL SECURITY;

-- Public read access for banner templates (active ones only)
CREATE POLICY "Public read banner templates" ON banner_templates
  FOR SELECT USING (is_active = true);

-- Admin full access to banner templates
CREATE POLICY "Admin full access banner templates" ON banner_templates
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = true
    )
  );

-- Users can read their own purchases
CREATE POLICY "Users read own banner purchases" ON user_banner_purchases
  FOR SELECT USING (user_id = auth.uid());

-- Users can create their own purchases
CREATE POLICY "Users create own banner purchases" ON user_banner_purchases
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Public read access for banner categories
CREATE POLICY "Public read banner categories" ON banner_categories
  FOR SELECT USING (is_active = true);

-- Admin full access to banner categories
CREATE POLICY "Admin full access banner categories" ON banner_categories
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = true
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_banner_templates_category ON banner_templates(category);
CREATE INDEX IF NOT EXISTS idx_banner_templates_active ON banner_templates(is_active);
CREATE INDEX IF NOT EXISTS idx_banner_templates_featured ON banner_templates(is_featured);
CREATE INDEX IF NOT EXISTS idx_banner_templates_sort_order ON banner_templates(sort_order);
CREATE INDEX IF NOT EXISTS idx_user_banner_purchases_user_id ON user_banner_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_user_banner_purchases_banner_id ON user_banner_purchases(banner_id);

-- Functions for banner management
CREATE OR REPLACE FUNCTION get_user_banner_access(user_id UUID, banner_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  banner_record banner_templates%ROWTYPE;
  user_record profiles%ROWTYPE;
  has_purchase BOOLEAN := FALSE;
BEGIN
  -- Get banner details
  SELECT * INTO banner_record 
  FROM banner_templates 
  WHERE id = banner_id AND is_active = true;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- If banner is free, everyone has access
  IF banner_record.is_free THEN
    RETURN TRUE;
  END IF;
  
  -- Get user details
  SELECT * INTO user_record 
  FROM profiles 
  WHERE id = user_id;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- Check if user has purchased this banner
  SELECT EXISTS(
    SELECT 1 FROM user_banner_purchases 
    WHERE user_banner_purchases.user_id = get_user_banner_access.user_id 
    AND user_banner_purchases.banner_id = get_user_banner_access.banner_id
  ) INTO has_purchase;
  
  IF has_purchase THEN
    RETURN TRUE;
  END IF;
  
  -- Check access level requirements
  CASE banner_record.access_level
    WHEN 'all' THEN
      RETURN TRUE;
    WHEN 'pro' THEN
      RETURN user_record.plan IN ('pro', 'elite', 'creator');
    WHEN 'elite' THEN
      RETURN user_record.plan IN ('elite', 'creator');
    WHEN 'creator' THEN
      RETURN user_record.plan = 'creator' OR user_record.is_creator = true;
    ELSE
      RETURN FALSE;
  END CASE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to purchase a banner
CREATE OR REPLACE FUNCTION purchase_banner(banner_id UUID)
RETURNS JSON AS $$
DECLARE
  user_id UUID := auth.uid();
  banner_record banner_templates%ROWTYPE;
  user_record profiles%ROWTYPE;
  result JSON;
BEGIN
  -- Validate user
  IF user_id IS NULL THEN
    RETURN json_build_object('success', false, 'message', 'User not authenticated');
  END IF;
  
  -- Get banner details
  SELECT * INTO banner_record 
  FROM banner_templates 
  WHERE id = banner_id AND is_active = true;
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'message', 'Banner not found');
  END IF;
  
  -- Check if banner is free
  IF banner_record.is_free THEN
    RETURN json_build_object('success', false, 'message', 'This banner is free');
  END IF;
  
  -- Get user details
  SELECT * INTO user_record 
  FROM profiles 
  WHERE id = user_id;
  
  -- Check if user already owns this banner
  IF EXISTS(SELECT 1 FROM user_banner_purchases WHERE user_banner_purchases.user_id = purchase_banner.user_id AND user_banner_purchases.banner_id = purchase_banner.banner_id) THEN
    RETURN json_build_object('success', false, 'message', 'You already own this banner');
  END IF;
  
  -- Check if user has enough coins
  IF user_record.coins < banner_record.price_coins THEN
    RETURN json_build_object('success', false, 'message', 'Insufficient coins');
  END IF;
  
  -- Deduct coins from user
  UPDATE profiles 
  SET coins = coins - banner_record.price_coins,
      updated_at = NOW()
  WHERE id = user_id;
  
  -- Create purchase record
  INSERT INTO user_banner_purchases (user_id, banner_id, price_paid)
  VALUES (user_id, banner_id, banner_record.price_coins);
  
  -- Update banner purchase count
  UPDATE banner_templates 
  SET purchase_count = purchase_count + 1,
      updated_at = NOW()
  WHERE id = banner_id;
  
  -- Log transaction
  INSERT INTO coin_transactions (user_id, type, amount, description, metadata)
  VALUES (
    user_id, 
    'purchase', 
    -banner_record.price_coins, 
    'Purchased banner: ' || banner_record.name,
    json_build_object('banner_id', banner_id, 'banner_name', banner_record.name)
  );
  
  RETURN json_build_object(
    'success', true, 
    'message', 'Banner purchased successfully',
    'new_balance', (SELECT coins FROM profiles WHERE id = user_id)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to track banner downloads
CREATE OR REPLACE FUNCTION track_banner_download(banner_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE banner_templates 
  SET download_count = download_count + 1,
      updated_at = NOW()
  WHERE id = banner_id AND is_active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update trigger for banner_templates
CREATE OR REPLACE FUNCTION update_banner_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER banner_templates_updated_at
  BEFORE UPDATE ON banner_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_banner_templates_updated_at();
