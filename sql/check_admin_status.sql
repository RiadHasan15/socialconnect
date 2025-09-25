-- Check current user's admin status
SELECT 
  id,
  username,
  email,
  is_admin,
  plan
FROM public.profiles 
WHERE email = 'innocentcity@gmail.com';

-- If the user is not an admin, uncomment and run this line:
-- UPDATE public.profiles SET is_admin = true WHERE email = 'innocentcity@gmail.com';

-- Check all admin users
SELECT 
  id,
  username,
  email,
  is_admin,
  plan
FROM public.profiles 
WHERE is_admin = true;
