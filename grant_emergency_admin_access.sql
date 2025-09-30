-- Emergency admin access script
-- Run this to grant admin access to your account

-- First, let's see what users we have (comment out the UPDATE below and run this first)
SELECT id, email, username, is_admin 
FROM profiles 
WHERE email ILIKE '%socialconnect%' 
   OR email ILIKE '%innocentcity%'
   OR email ILIKE '%admin%'
   OR email ILIKE '%powerbysocialconnect%'
ORDER BY created_at ASC;

-- Grant admin access to the first user (likely you)
-- Uncomment and run this after checking the SELECT above
-- UPDATE profiles 
-- SET is_admin = true 
-- WHERE id = (
--   SELECT id FROM profiles 
--   ORDER BY created_at ASC 
--   LIMIT 1
-- );

-- Or if you know your specific email, use this instead:
-- UPDATE profiles 
-- SET is_admin = true 
-- WHERE email = 'YOUR_EMAIL_HERE@example.com';

-- Verify the update worked
-- SELECT id, email, username, is_admin 
-- FROM profiles 
-- WHERE is_admin = true;