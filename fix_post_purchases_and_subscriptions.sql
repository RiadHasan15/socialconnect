-- Fix post_purchases: change post_id to uuid if posts use uuid
-- (Uncomment and adjust if your posts table uses uuid for id)
-- ALTER TABLE post_purchases
--   ALTER COLUMN post_id TYPE uuid USING post_id::uuid;

-- Fix subscriptions: ensure correct columns (example structure, adjust as needed)
-- (Uncomment and adjust as needed)
-- DROP TABLE IF EXISTS subscriptions CASCADE;
-- CREATE TABLE subscriptions (
--   id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
--   subscriber_id uuid REFERENCES users(id) ON DELETE CASCADE,
--   creator_id uuid REFERENCES users(id) ON DELETE CASCADE,
--   created_at timestamptz NOT NULL DEFAULT now()
-- );

-- Enable RLS and add select policy for both tables
ALTER TABLE post_purchases ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'select_post_purchases') THEN
    CREATE POLICY select_post_purchases ON post_purchases
      FOR SELECT USING (true);
  END IF;
END $$;

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'select_subscriptions') THEN
    CREATE POLICY select_subscriptions ON subscriptions
      FOR SELECT USING (true);
  END IF;
END $$;