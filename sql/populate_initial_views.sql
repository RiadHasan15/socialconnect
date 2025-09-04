-- Populate initial view data for testing analytics
-- Run this in your Supabase SQL Editor

-- Update your premium posts with some initial view counts for testing
UPDATE posts 
SET views_count = CASE 
  WHEN id = '6844edda-743e-4bdd-b0eb-9504362d8d60' THEN 25  -- First premium post
  WHEN id = 'ac0b449a-8ea5-4385-9e86-605b779f43fb' THEN 18  -- Second premium post
  ELSE views_count
END
WHERE user_id = 'ba191edd-18c5-461f-9886-13af56bbe9a8' 
AND is_premium = true;

-- Add some profile views for testing (replace with your actual user ID)
INSERT INTO profile_views (profile_user_id, viewed_at) VALUES
('ba191edd-18c5-461f-9886-13af56bbe9a8', NOW() - INTERVAL '1 day'),
('ba191edd-18c5-461f-9886-13af56bbe9a8', NOW() - INTERVAL '2 days'),
('ba191edd-18c5-461f-9886-13af56bbe9a8', NOW() - INTERVAL '3 days'),
('ba191edd-18c5-461f-9886-13af56bbe9a8', NOW() - INTERVAL '1 week'),
('ba191edd-18c5-461f-9886-13af56bbe9a8', NOW() - INTERVAL '2 weeks');

-- Verify the updates
SELECT 
  id,
  caption,
  is_premium,
  pay_per_post_price,
  views_count,
  created_at
FROM posts 
WHERE user_id = 'ba191edd-18c5-461f-9886-13af56bbe9a8' 
AND is_premium = true;

-- Check profile views count
SELECT 
  profile_user_id,
  COUNT(*) as total_views
FROM profile_views 
WHERE profile_user_id = 'ba191edd-18c5-461f-9886-13af56bbe9a8'
GROUP BY profile_user_id;
