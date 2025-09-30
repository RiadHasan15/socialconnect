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
('Pro Esports', 'Professional esports player avatar', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=400&fit=crop', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=200&h=200&fit=crop', 'Gaming', 0, 15, true, true, 'legendary', 'esports,pro,gaming,champion');