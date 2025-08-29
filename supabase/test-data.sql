-- Test Data for SocialConnect-Tip Live Integration
-- Run this to add sample data for testing the live feed

-- Insert a test post (you'll need to replace the user_id with a real UUID from your profiles table)
-- First, let's create a test user if none exists
INSERT INTO profiles (
    id,
    email,
    username,
    display_name,
    bio,
    plan,
    is_creator,
    avatar_url,
    created_at,
    updated_at
) VALUES (
    '00000000-0000-0000-0000-000000000001',
    'testuser@example.com',
    'testuser',
    'Test User',
    'This is a test user for development',
    'pro',
    true,
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
    NOW(),
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- Insert test posts
INSERT INTO posts (
    user_id,
    caption,
    content_text,
    media_urls,
    media_types,
    is_premium,
    hashtags,
    likes_count,
    comments_count,
    created_at,
    updated_at
) VALUES (
    '00000000-0000-0000-0000-000000000001',
    'Welcome to SocialConnect-Tip! 🎉 This is our first live post from the database.',
    'We are now successfully loading posts from Supabase instead of mock data!',
    '["https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80"]',
    '["image"]',
    false,
    ARRAY['welcome', 'supabase', 'live'],
    12,
    3,
    NOW(),
    NOW()
), (
    '00000000-0000-0000-0000-000000000001',
    'Check out this premium content! 💎 Only for subscribers.',
    'This is premium content that requires a subscription to view.',
    '["https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80"]',
    '["image"]',
    true,
    ARRAY['premium', 'exclusive', 'content'],
    25,
    8,
    NOW() - INTERVAL '2 hours',
    NOW() - INTERVAL '2 hours'
), (
    '00000000-0000-0000-0000-000000000001',
    'Beautiful sunset from my travels ✈️🌅',
    'Captured this amazing moment during my recent trip. The colors were absolutely breathtaking!',
    '["https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80"]',
    '["image"]',
    false,
    ARRAY['travel', 'sunset', 'photography'],
    89,
    15,
    NOW() - INTERVAL '1 day',
    NOW() - INTERVAL '1 day'
);

-- Add some test followers for the stats
INSERT INTO follows (
    follower_id,
    following_id,
    created_at
) VALUES (
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000001',
    NOW()
), (
    '00000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000001',
    NOW()
) ON CONFLICT (follower_id, following_id) DO NOTHING;

-- Create a second test user for diversity
INSERT INTO profiles (
    id,
    email,
    username,
    display_name,
    bio,
    plan,
    is_creator,
    avatar_url,
    monthly_subscription_price,
    created_at,
    updated_at
) VALUES (
    '00000000-0000-0000-0000-000000000002',
    'creator@example.com',
    'creativesoul',
    'Creative Soul',
    'Digital artist & content creator 🎨',
    'elite',
    true,
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
    19.99,
    NOW(),
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- Add a post from the second user
INSERT INTO posts (
    user_id,
    caption,
    content_text,
    media_urls,
    media_types,
    is_premium,
    hashtags,
    likes_count,
    comments_count,
    created_at,
    updated_at
) VALUES (
    '00000000-0000-0000-0000-000000000002',
    'New digital art piece! 🎨✨ What do you think?',
    'Spent hours perfecting this piece. Really happy with how the colors came together.',
    '["https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80"]',
    '["image"]',
    false,
    ARRAY['art', 'digital', 'creative'],
    45,
    7,
    NOW() - INTERVAL '6 hours',
    NOW() - INTERVAL '6 hours'
);

-- Verification: Check that everything was inserted correctly
SELECT 
    p.id,
    p.caption,
    p.is_premium,
    p.likes_count,
    pr.username,
    pr.display_name,
    pr.plan
FROM posts p
JOIN profiles pr ON p.user_id = pr.id
ORDER BY p.created_at DESC;
