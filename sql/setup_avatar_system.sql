-- Avatar Management System Tables

-- Avatar Categories Table
CREATE TABLE IF NOT EXISTS avatar_categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Avatar Templates Table
CREATE TABLE IF NOT EXISTS avatar_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT NOT NULL,
    thumbnail_url TEXT,
    category TEXT NOT NULL,
    tags TEXT DEFAULT '',
    price_coins INTEGER DEFAULT 0,
    price_rubies INTEGER DEFAULT 0,
    is_premium BOOLEAN DEFAULT false,
    is_featured BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    rarity TEXT DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
    download_count INTEGER DEFAULT 0,
    purchase_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE
);

-- User Avatar Purchases Table
CREATE TABLE IF NOT EXISTS user_avatar_purchases (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    avatar_template_id UUID NOT NULL REFERENCES avatar_templates(id) ON DELETE CASCADE,
    purchase_price_coins INTEGER DEFAULT 0,
    purchase_price_rubies INTEGER DEFAULT 0,
    transaction_reference TEXT, -- Store transaction reference instead of foreign key
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id, avatar_template_id)
);

-- Add avatar_template_id to profiles for current avatar
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS current_avatar_id UUID REFERENCES avatar_templates(id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_avatar_templates_category ON avatar_templates(category);
CREATE INDEX IF NOT EXISTS idx_avatar_templates_is_active ON avatar_templates(is_active);
CREATE INDEX IF NOT EXISTS idx_avatar_templates_is_featured ON avatar_templates(is_featured);
CREATE INDEX IF NOT EXISTS idx_avatar_templates_rarity ON avatar_templates(rarity);
CREATE INDEX IF NOT EXISTS idx_avatar_templates_created_at ON avatar_templates(created_at);
CREATE INDEX IF NOT EXISTS idx_avatar_categories_sort_order ON avatar_categories(sort_order);
CREATE INDEX IF NOT EXISTS idx_user_avatar_purchases_user_id ON user_avatar_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_user_avatar_purchases_avatar_template_id ON user_avatar_purchases(avatar_template_id);

-- RLS Policies for Avatar Templates
ALTER TABLE avatar_templates ENABLE ROW LEVEL SECURITY;

-- Public read access for active avatar templates
CREATE POLICY "Avatar templates are viewable by everyone" ON avatar_templates
    FOR SELECT USING (is_active = true);

-- Only admins can insert/update/delete avatar templates
CREATE POLICY "Only admins can manage avatar templates" ON avatar_templates
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- RLS Policies for Avatar Categories
ALTER TABLE avatar_categories ENABLE ROW LEVEL SECURITY;

-- Public read access for active categories
CREATE POLICY "Avatar categories are viewable by everyone" ON avatar_categories
    FOR SELECT USING (is_active = true);

-- Only admins can manage categories
CREATE POLICY "Only admins can manage avatar categories" ON avatar_categories
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- RLS Policies for User Avatar Purchases
ALTER TABLE user_avatar_purchases ENABLE ROW LEVEL SECURITY;

-- Users can view their own purchases
CREATE POLICY "Users can view their own avatar purchases" ON user_avatar_purchases
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own purchases
CREATE POLICY "Users can purchase avatars" ON user_avatar_purchases
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admins can view all purchases
CREATE POLICY "Admins can view all avatar purchases" ON user_avatar_purchases
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.is_admin = true
        )
    );

-- Functions for incrementing counters
CREATE OR REPLACE FUNCTION increment_avatar_downloads(avatar_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE avatar_templates 
    SET download_count = download_count + 1,
        updated_at = NOW()
    WHERE id = avatar_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION increment_avatar_purchases(avatar_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE avatar_templates 
    SET purchase_count = purchase_count + 1,
        updated_at = NOW()
    WHERE id = avatar_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create storage bucket for avatars (run this in Supabase Dashboard if not exists)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);

-- Insert some default avatar categories
INSERT INTO avatar_categories (name, description, icon, sort_order) VALUES
('People', 'Human avatars and characters', 'User', 1),
('Animals', 'Animal and creature avatars', 'Cat', 2),
('Fantasy', 'Fantasy and mythical avatars', 'Crown', 3),
('Sci-Fi', 'Science fiction themed avatars', 'Zap', 4),
('Abstract', 'Abstract and artistic avatars', 'Palette', 5),
('Gaming', 'Gaming and esports avatars', 'Gamepad2', 6)
ON CONFLICT (name) DO NOTHING;

-- Insert sample avatar templates
INSERT INTO avatar_templates (name, description, image_url, thumbnail_url, category, price_coins, price_rubies, is_premium, is_featured, rarity, tags) VALUES
-- People Category
('Professional Avatar', 'Clean professional business avatar', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face', 'People', 0, 0, false, true, 'common', 'business,professional,formal'),
('Creative Portrait', 'Artistic creative professional portrait', 'https://images.unsplash.com/photo-1494790108755-2616b612b47c?w=400&h=400&fit=crop&crop=face', 'https://images.unsplash.com/photo-1494790108755-2616b612b47c?w=200&h=200&fit=crop&crop=face', 'People', 50, 0, false, false, 'common', 'creative,artistic,portrait'),
('Elite Executive', 'Premium executive business avatar', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face', 'People', 0, 5, true, false, 'rare', 'executive,premium,business'),
('Casual Style', 'Relaxed casual everyday avatar', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop&crop=face', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face', 'People', 30, 0, false, false, 'common', 'casual,relaxed,everyday'),

-- Animals Category  
('Cute Cat', 'Adorable orange tabby cat avatar', 'https://images.unsplash.com/photo-1574158622682-e40e69881006?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1574158622682-e40e69881006?w=200&h=200&fit=crop', 'Animals', 25, 0, false, true, 'common', 'cat,cute,pet,orange'),
('Majestic Wolf', 'Powerful wolf spirit avatar', 'https://images.unsplash.com/photo-1546026423-cc4642628d2b?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1546026423-cc4642628d2b?w=200&h=200&fit=crop', 'Animals', 0, 3, true, false, 'epic', 'wolf,wild,nature,powerful'),
('Golden Eagle', 'Legendary golden eagle avatar', 'https://images.unsplash.com/photo-1551522435-a13afa10f103?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1551522435-a13afa10f103?w=200&h=200&fit=crop', 'Animals', 0, 10, true, false, 'legendary', 'eagle,bird,golden,majestic'),

-- Fantasy Category
('Dragon Warrior', 'Mystical dragon-themed avatar', 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=200&h=200&fit=crop', 'Fantasy', 100, 0, false, true, 'epic', 'dragon,warrior,fantasy,mystical'),
('Elven Mage', 'Elegant elven magic user', 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=200&h=200&fit=crop', 'Fantasy', 0, 8, true, false, 'rare', 'elf,mage,magic,fantasy'),

-- Sci-Fi Category
('Cyber Punk', 'Futuristic cyberpunk avatar', 'https://images.unsplash.com/photo-1614028674026-a65e31bfd27c?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1614028674026-a65e31bfd27c?w=200&h=200&fit=crop', 'Sci-Fi', 75, 0, false, false, 'rare', 'cyberpunk,futuristic,neon,tech'),
('Space Explorer', 'Galactic space traveler avatar', 'https://images.unsplash.com/photo-1446776877081-d282a0f896e2?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1446776877081-d282a0f896e2?w=200&h=200&fit=crop', 'Sci-Fi', 0, 12, true, true, 'legendary', 'space,astronaut,galaxy,explorer'),

-- Abstract Category
('Neon Geometric', 'Colorful geometric pattern avatar', 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=200&h=200&fit=crop', 'Abstract', 40, 0, false, false, 'common', 'geometric,colorful,pattern,modern'),
('Fluid Art', 'Premium fluid art design', 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=200&h=200&fit=crop', 'Abstract', 0, 6, true, true, 'epic', 'fluid,art,abstract,premium'),

-- Gaming Category
('Retro Gamer', 'Classic 8-bit style avatar', 'https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=200&h=200&fit=crop', 'Gaming', 60, 0, false, false, 'rare', 'retro,8bit,gaming,classic'),
('Pro Esports', 'Professional esports player avatar', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=200&h=200&fit=crop', 'Gaming', 0, 15, true, true, 'legendary', 'esports,pro,gaming,champion')
ON CONFLICT (name) DO NOTHING;

-- Update triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_avatar_templates_updated_at ON avatar_templates;
CREATE TRIGGER update_avatar_templates_updated_at
    BEFORE UPDATE ON avatar_templates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_avatar_categories_updated_at ON avatar_categories;
CREATE TRIGGER update_avatar_categories_updated_at
    BEFORE UPDATE ON avatar_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();