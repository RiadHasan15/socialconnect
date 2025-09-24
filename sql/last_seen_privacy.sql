-- Last Seen privacy toggle
-- NOTE: Run this manually. Adds a user-controlled flag to show/hide last seen.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS show_last_seen BOOLEAN DEFAULT true;

-- Optional: backfill nulls to true for existing rows
UPDATE profiles SET show_last_seen = COALESCE(show_last_seen, true);

-- Index for potential filtering
CREATE INDEX IF NOT EXISTS idx_profiles_show_last_seen ON profiles(show_last_seen);


