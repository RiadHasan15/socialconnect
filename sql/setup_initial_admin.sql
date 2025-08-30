-- One-time admin setup function
-- This function can only be run by service role and sets up the first admin

CREATE OR REPLACE FUNCTION setup_initial_admin(admin_email TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Check if any admin already exists
  IF EXISTS (SELECT 1 FROM profiles WHERE is_admin = true) THEN
    RAISE EXCEPTION 'An admin already exists. Use Supabase dashboard to manage admin privileges.';
  END IF;
  
  -- Update the specified user to be admin
  UPDATE profiles 
  SET is_admin = true 
  WHERE email = admin_email;
  
  -- Check if the update was successful
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User with email % not found', admin_email;
  END IF;
  
  RETURN TRUE;
END;
$$;

-- Grant execute permission to service role only
GRANT EXECUTE ON FUNCTION setup_initial_admin(TEXT) TO service_role;

-- Example usage (run this in Supabase SQL Editor):
-- SELECT setup_initial_admin('your-email@example.com');

-- After setting up your admin, you can drop this function for security:
-- DROP FUNCTION IF EXISTS setup_initial_admin(TEXT);
