-- Seed data for admin banner system to verify end-to-end wiring

-- Ensure at least one category exists
INSERT INTO banner_categories (name, description, icon, sort_order, is_active)
VALUES ('gradient', 'Beautiful gradient backgrounds', 'Palette', 1, true)
ON CONFLICT (name) DO NOTHING;

-- Create a simple free, active banner template
-- Note: image_url can use any public URL; replace later with uploaded assets
INSERT INTO banner_templates (
  name,
  description,
  image_url,
  thumbnail_url,
  category,
  is_free,
  price_coins,
  access_level,
  is_active,
  is_featured,
  sort_order
)
VALUES (
  'Ocean Gradient',
  'Professional blue gradient banner',
  'https://picsum.photos/seed/ocean-gradient/1200/300',
  'https://picsum.photos/seed/ocean-gradient/1200/300',
  'gradient',
  true,
  0,
  'all',
  true,
  true,
  0
)
ON CONFLICT DO NOTHING;

-- Optional: another premium example (will appear locked for free users)
INSERT INTO banner_templates (
  name,
  description,
  image_url,
  thumbnail_url,
  category,
  is_free,
  price_coins,
  access_level,
  is_active,
  is_featured,
  sort_order
)
VALUES (
  'Golden Luxury',
  'Premium gold gradient banner',
  'https://picsum.photos/seed/golden-luxury/1200/300',
  'https://picsum.photos/seed/golden-luxury/1200/300',
  'gradient',
  false,
  250,
  'pro',
  true,
  false,
  1
)
ON CONFLICT DO NOTHING;

-- Classic basic color set (free)
INSERT INTO banner_templates (
  name,
  description,
  image_url,
  thumbnail_url,
  category,
  is_free,
  price_coins,
  access_level,
  is_active,
  is_featured,
  sort_order
)
VALUES 
  (
    'Purple Vibes',
    'Vibrant purple gradient banner',
    'https://picsum.photos/seed/purple-vibes/1200/300',
    'https://picsum.photos/seed/purple-vibes/1200/300',
    'gradient',
    true,
    0,
    'all',
    true,
    false,
    2
  ),
  (
    'Dark Minimalist',
    'Clean dark professional banner',
    'https://picsum.photos/seed/minimalist-dark/1200/300',
    'https://picsum.photos/seed/minimalist-dark/1200/300',
    'minimalist',
    true,
    0,
    'all',
    true,
    false,
    3
  ),
  (
    'Forest Nature',
    'Natural green forest banner',
    'https://picsum.photos/seed/forest-nature/1200/300',
    'https://picsum.photos/seed/forest-nature/1200/300',
    'nature',
    true,
    0,
    'all',
    true,
    false,
    4
  ),
  (
    'Sunset Orange',
    'Warm orange sunset gradient',
    'https://picsum.photos/seed/sunset-orange/1200/300',
    'https://picsum.photos/seed/sunset-orange/1200/300',
    'gradient',
    true,
    0,
    'all',
    true,
    false,
    5
  ),
  (
    'Aqua Teal',
    'Fresh teal aqua gradient',
    'https://picsum.photos/seed/aqua-teal/1200/300',
    'https://picsum.photos/seed/aqua-teal/1200/300',
    'gradient',
    true,
    0,
    'all',
    true,
    false,
    6
  )
ON CONFLICT DO NOTHING;


