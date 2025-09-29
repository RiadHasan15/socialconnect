-- Grant admin access to a user
-- Replace 'your-user-email@example.com' with the actual admin user's email

-- First, get the user ID (optional, for reference)
SELECT id, email FROM auth.users WHERE email = 'your-user-email@example.com';

-- Set admin flag for the user in profiles table
UPDATE profiles 
SET is_admin = true 
WHERE id = (
  SELECT id FROM auth.users WHERE email = 'your-user-email@example.com'
);

-- Verify the update
SELECT 
  u.email,
  p.username,
  p.is_admin,
  p.plan
FROM auth.users u
JOIN profiles p ON u.id = p.id
WHERE u.email = 'your-user-email@example.com';