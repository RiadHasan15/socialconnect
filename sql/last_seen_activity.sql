-- Last Seen & Activity Status setup
-- NOTE: Create columns, indexes, and RPC for updating activity.

-- 1) Add columns to profiles if not present
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS last_seen TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT false;

-- 2) Helpful index for queries
CREATE INDEX IF NOT EXISTS idx_profiles_last_seen ON profiles(last_seen DESC);

-- 3) RPC to update user activity
CREATE OR REPLACE FUNCTION set_user_activity(p_user_id UUID, p_is_online BOOLEAN DEFAULT true)
RETURNS VOID AS $$
BEGIN
  UPDATE profiles
  SET last_seen = NOW(),
      is_online = p_is_online,
      updated_at = NOW()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

REVOKE ALL ON FUNCTION set_user_activity(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION set_user_activity(UUID, BOOLEAN) TO anon, authenticated;


