-- Create a database function to trigger quest checks on profile updates
CREATE OR REPLACE FUNCTION trigger_profile_completion_quest()
RETURNS TRIGGER AS $$
BEGIN
  -- Only trigger if the profile was actually updated with meaningful fields
  IF (OLD.display_name IS DISTINCT FROM NEW.display_name) OR
     (OLD.bio IS DISTINCT FROM NEW.bio) OR
     (OLD.avatar_url IS DISTINCT FROM NEW.avatar_url) OR
     (OLD.profession IS DISTINCT FROM NEW.profession) THEN
    
    -- Insert into a queue table for processing (non-blocking)
    INSERT INTO quest_triggers (user_id, trigger_type, created_at)
    VALUES (NEW.id, 'profile_update', NOW())
    ON CONFLICT (user_id, trigger_type) DO UPDATE SET
      created_at = NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the quest triggers table if it doesn't exist
CREATE TABLE IF NOT EXISTS quest_triggers (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  trigger_type VARCHAR(50) NOT NULL,
  processed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, trigger_type)
);

-- Create the trigger on profiles table
DROP TRIGGER IF EXISTS profile_completion_quest_trigger ON profiles;
CREATE TRIGGER profile_completion_quest_trigger
  AFTER UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION trigger_profile_completion_quest();

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_quest_triggers_unprocessed 
ON quest_triggers (trigger_type, created_at) 
WHERE processed_at IS NULL;