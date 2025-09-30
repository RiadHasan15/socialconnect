-- Quest Rewards & Currency System Migration
-- Creates tables for Rubies/Gold currency system with quest rewards

-- Currencies balance table
CREATE TABLE IF NOT EXISTS public.currencies_balance (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  rubies bigint NOT NULL DEFAULT 0 CHECK (rubies >= 0),
  gold bigint NOT NULL DEFAULT 0 CHECK (gold >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Quests table
CREATE TABLE IF NOT EXISTS public.quests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text,
  ruby_reward int NOT NULL CHECK (ruby_reward > 0),
  active boolean NOT NULL DEFAULT true,
  starts_at timestamptz,
  ends_at timestamptz,
  max_claims_per_user int NOT NULL DEFAULT 1,
  cooldown_seconds int NOT NULL DEFAULT 0,
  verification_type text NOT NULL DEFAULT 'server', -- 'server' | 'manual' | 'webhook'
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- User quest progress
CREATE TABLE IF NOT EXISTS public.user_quest_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_id uuid NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'in_progress', -- 'in_progress' | 'completed' | 'claimed' | 'rejected'
  last_action_at timestamptz NOT NULL DEFAULT now(),
  claims_count int NOT NULL DEFAULT 0,
  UNIQUE (user_id, quest_id)
);

-- Currency transactions (source of truth for balances)
CREATE TABLE IF NOT EXISTS public.currency_transactions (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL, -- 'quest_reward' | 'conversion_r2g' | 'admin_adjust' | 'spend' | 'rollback'
  currency text NOT NULL, -- 'rubies' | 'gold'
  amount bigint NOT NULL CHECK (amount <> 0), -- positive earn, negative spend
  meta jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Exchange settings (single active row)
CREATE TABLE IF NOT EXISTS public.exchange_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mode text NOT NULL DEFAULT 'ratio', -- 'ratio' | 'percent'
  base_rubies int NOT NULL DEFAULT 1000 CHECK (base_rubies > 0),
  gold_per_base int NOT NULL DEFAULT 25 CHECK (gold_per_base >= 0),
  percent_rate numeric(6,4) NOT NULL DEFAULT 0.025, -- 2.5% => 0.025
  min_rubies_per_conversion int NOT NULL DEFAULT 100, -- guardrail
  max_rubies_per_day bigint NOT NULL DEFAULT 100000, -- per user guardrail
  is_active boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Daily per-user conversion cap tracker
CREATE TABLE IF NOT EXISTS public.user_conversion_daily (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date date NOT NULL,
  rubies_converted bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, date)
);

-- Trigger to maintain balance integrity
CREATE OR REPLACE FUNCTION public.apply_currency_txn() RETURNS trigger AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO public.currencies_balance AS b (user_id, rubies, gold)
    VALUES (NEW.user_id,
            CASE WHEN NEW.currency='rubies' THEN GREATEST(0, NEW.amount) ELSE 0 END,
            CASE WHEN NEW.currency='gold' THEN GREATEST(0, NEW.amount) ELSE 0 END)
    ON CONFLICT (user_id) DO UPDATE SET
      rubies = b.rubies + CASE WHEN NEW.currency='rubies' THEN NEW.amount ELSE 0 END,
      gold   = b.gold   + CASE WHEN NEW.currency='gold' THEN NEW.amount ELSE 0 END,
      updated_at = now();
    
    -- Prevent negative result
    IF (SELECT rubies FROM public.currencies_balance WHERE user_id=NEW.user_id) < 0
       OR (SELECT gold FROM public.currencies_balance WHERE user_id=NEW.user_id) < 0 THEN
      RAISE EXCEPTION 'Insufficient funds';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_apply_currency_txn ON public.currency_transactions;
CREATE TRIGGER trg_apply_currency_txn
AFTER INSERT ON public.currency_transactions
FOR EACH ROW EXECUTE FUNCTION public.apply_currency_txn();

-- RLS Policies
ALTER TABLE public.currencies_balance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_quest_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.currency_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_conversion_daily ENABLE ROW LEVEL SECURITY;

-- currencies_balance policies
CREATE POLICY "Users can view own balance" ON public.currencies_balance
  FOR SELECT USING (auth.uid() = user_id);

-- quests policies  
CREATE POLICY "Anyone can view active quests" ON public.quests
  FOR SELECT USING (active = true);

-- user_quest_progress policies
CREATE POLICY "Users can view own progress" ON public.user_quest_progress
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own progress" ON public.user_quest_progress
  FOR ALL USING (auth.uid() = user_id);

-- currency_transactions policies
CREATE POLICY "Users can view own transactions" ON public.currency_transactions
  FOR SELECT USING (auth.uid() = user_id);

-- exchange_settings policies
CREATE POLICY "Anyone can view exchange settings" ON public.exchange_settings
  FOR SELECT USING (is_active = true);

-- user_conversion_daily policies
CREATE POLICY "Users can view own conversion history" ON public.user_conversion_daily
  FOR SELECT USING (auth.uid() = user_id);

-- Insert default exchange settings
INSERT INTO public.exchange_settings (mode, base_rubies, gold_per_base, percent_rate, min_rubies_per_conversion, max_rubies_per_day, is_active)
VALUES ('ratio', 1000, 25, 0.025, 100, 100000, true)
ON CONFLICT DO NOTHING;

-- Insert sample quests
INSERT INTO public.quests (slug, title, description, ruby_reward, active, verification_type)
VALUES 
  ('daily_login', 'Daily Login', 'Log in to the platform daily', 50, true, 'server'),
  ('first_post', 'Create Your First Post', 'Share your first content with the community', 200, true, 'server'),
  ('profile_complete', 'Complete Your Profile', 'Add avatar, bio, and social links', 150, true, 'manual'),
  ('invite_friend', 'Invite a Friend', 'Refer a friend to join the platform', 300, true, 'webhook'),
  ('weekly_active', 'Weekly Active User', 'Be active for 7 consecutive days', 500, true, 'server')
ON CONFLICT (slug) DO NOTHING;