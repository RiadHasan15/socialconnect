// Simple script to verify the website owner
// This will be run manually in the Supabase dashboard or via SQL

console.log(`
To verify innocentcity@gmail.com as the website owner, run this SQL in your Supabase SQL editor:

-- First, find the user ID
SELECT id, email FROM auth.users WHERE email = 'innocentcity@gmail.com';

-- Then update their profile (replace USER_ID with the actual ID from above)
UPDATE profiles 
SET 
  creator_mode_status = 'approved',
  is_creator = true,
  is_admin = true,
  plan = 'elite'
WHERE id = 'USER_ID_FROM_ABOVE';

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
  'USER_ID_FROM_ABOVE',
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
`);

console.log('Copy and paste the SQL above into your Supabase SQL editor to verify the owner.');
