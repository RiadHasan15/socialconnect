-- Make a user admin by updating their profile
-- Replace 'your-email@example.com' with your actual email address

UPDATE profiles 
SET is_admin = true 
WHERE email = 'your-email@example.com';

-- Alternative: If you know your user ID, use this instead:
-- UPDATE profiles 
-- SET is_admin = true 
-- WHERE id = 'your-user-id-here';

-- Verify the change:
SELECT id, email, username, display_name, is_admin 
FROM profiles 
WHERE email = 'your-email@example.com';
