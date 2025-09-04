-- Script to verify innocentcity@gmail.com as website owner
-- Run this in your Supabase SQL editor

-- First, find the user ID
SELECT id, email FROM auth.users WHERE email = 'innocentcity@gmail.com';

-- Update the profile to make them verified (replace USER_ID with the actual ID from above)
UPDATE profiles 
SET 
  creator_mode_status = 'approved',
  is_creator = true,
  is_admin = true,
  plan = 'elite'
WHERE id = (SELECT id FROM auth.users WHERE email = 'innocentcity@gmail.com');

-- Create verification record
INSERT INTO creator_verifications (
  user_id,
  status,
  submitted_at,
  reviewed_at,
  review_notes,
  verification_documents,
  business_info,
  personal_info
) VALUES (
  (SELECT id FROM auth.users WHERE email = 'innocentcity@gmail.com'),
  'approved',
  NOW(),
  NOW(),
  'Website owner - automatically verified',
  '[]',
  '{"type": "website_owner"}',
  '{"verified_by": "system"}'
);

-- Verify the changes
SELECT 
  p.id,
  p.email,
  p.username,
  p.display_name,
  p.creator_mode_status,
  p.is_creator,
  p.is_admin,
  p.plan,
  cv.status as verification_status
FROM profiles p
LEFT JOIN creator_verifications cv ON p.id = cv.user_id
WHERE p.email = 'innocentcity@gmail.com';
