-- Fix Missing Database Tables for Post Purchase System
-- Run this entire script in your Supabase SQL Editor

-- ================================
-- 1. Create wallets table (from platform-managed payments)
-- ================================
CREATE TABLE IF NOT EXISTS public.wallets (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  coin_balance BIGINT NOT NULL DEFAULT 0,
  hold_balance BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

-- Create policies only if they don't exist
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'wallets' AND policyname = 'wallets_self_select'
  ) THEN
    CREATE POLICY wallets_self_select ON public.wallets
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'wallets' AND policyname = 'wallets_self_update'
  ) THEN
    CREATE POLICY wallets_self_update ON public.wallets
      FOR UPDATE USING (auth.uid() = user_id);
  END IF;
END $$;

-- ================================
-- 2. Create ledger_entries table (from platform-managed payments)
-- ================================
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  creator_id UUID REFERENCES auth.users(id),
  type TEXT NOT NULL CHECK (type IN (
    'payment_in',
    'coin_credit',
    'coin_debit',
    'commission',
    'refund',
    'chargeback',
    'payout_record'
  )),
  source TEXT NOT NULL CHECK (source IN ('stripe','paypal','system')),
  external_id TEXT,
  amount BIGINT NOT NULL, -- minor units (e.g., pence)
  currency TEXT NOT NULL,
  fx_rate NUMERIC(18,8), -- to reporting currency
  reporting_amount BIGINT, -- amount * fx_rate in minor units of reporting currency
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;

-- Create policies only if they don't exist
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'ledger_entries' AND policyname = 'ledger_entries_user_view'
  ) THEN
    CREATE POLICY ledger_entries_user_view ON public.ledger_entries
      FOR SELECT
      USING (
        auth.uid() = user_id OR auth.uid() = creator_id OR EXISTS(
          SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin = TRUE
        )
      );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'ledger_entries' AND policyname = 'ledger_entries_insert_system'
  ) THEN
    CREATE POLICY ledger_entries_insert_system ON public.ledger_entries
      FOR INSERT
      WITH CHECK (true);
  END IF;
END $$;

-- ================================
-- 3. Create post_purchases table
-- ================================
CREATE TABLE IF NOT EXISTS public.post_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_paid NUMERIC NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'COINS',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.post_purchases ENABLE ROW LEVEL SECURITY;

-- Create policies only if they don't exist
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'post_purchases' AND policyname = 'Users can view their own purchases'
  ) THEN
    CREATE POLICY "Users can view their own purchases" ON public.post_purchases
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'post_purchases' AND policyname = 'Users can view purchases for posts they own'
  ) THEN
    CREATE POLICY "Users can view purchases for posts they own" ON public.post_purchases
      FOR SELECT USING (
        EXISTS(
          SELECT 1 FROM public.posts 
          WHERE posts.id = post_purchases.post_id 
          AND posts.user_id = auth.uid()
        )
      );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'post_purchases' AND policyname = 'System can insert purchases'
  ) THEN
    CREATE POLICY "System can insert purchases" ON public.post_purchases
      FOR INSERT WITH CHECK (true);
  END IF;
END $$;

-- Grant permissions
GRANT ALL ON public.post_purchases TO authenticated;
GRANT SELECT ON public.post_purchases TO anon;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_post_purchases_post_id ON public.post_purchases(post_id);
CREATE INDEX IF NOT EXISTS idx_post_purchases_user_id ON public.post_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_post_purchases_created_at ON public.post_purchases(created_at DESC);

-- Create unique constraint to prevent duplicate purchases
DROP INDEX IF EXISTS idx_post_purchases_unique;
CREATE UNIQUE INDEX idx_post_purchases_unique ON public.post_purchases(post_id, user_id);

-- ================================
-- 4. Create entitlements table (for subscriptions)
-- ================================
CREATE TABLE IF NOT EXISTS public.entitlements (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('active','canceled','expired','past_due')),
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  last_invoice_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, creator_id)
);

ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;

-- Create policy only if it doesn't exist
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'entitlements' AND policyname = 'entitlements_self_view'
  ) THEN
    CREATE POLICY entitlements_self_view ON public.entitlements
      FOR SELECT USING (auth.uid() = user_id OR auth.uid() = creator_id OR EXISTS(
        SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin = TRUE
      ));
  END IF;
END $$;

-- ================================
-- 5. Create coin_packs table (if missing)
-- ================================
CREATE TABLE IF NOT EXISTS public.coin_packs (
  pack_id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  coins INTEGER NOT NULL,
  amount_minor INTEGER NOT NULL, -- Price in pence/cents
  currency TEXT NOT NULL DEFAULT 'GBP',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default coin packs if they don't exist
INSERT INTO public.coin_packs (pack_id, label, coins, amount_minor, currency, is_active)
VALUES 
  ('small_gbp', 'Small Pack', 500, 499, 'GBP', true),
  ('medium_gbp', 'Medium Pack', 1200, 999, 'GBP', true),
  ('large_gbp', 'Large Pack', 2500, 1999, 'GBP', true)
ON CONFLICT (pack_id) DO NOTHING;

-- ================================
-- 6. Add trigger function for updated_at maintenance
-- ================================
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at maintenance
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'wallets_touch_updated_at'
  ) THEN
    CREATE TRIGGER wallets_touch_updated_at
    BEFORE UPDATE ON public.wallets
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'entitlements_touch_updated_at'
  ) THEN
    CREATE TRIGGER entitlements_touch_updated_at
    BEFORE UPDATE ON public.entitlements
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
  END IF;
END $$;

-- ================================
-- 7. Create wallet sync trigger
-- ================================
-- Trigger to sync wallets.coin_balance to profiles.coin_balance
CREATE OR REPLACE FUNCTION sync_coin_balance_to_profile()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the profiles table with the new balance
  UPDATE public.profiles 
  SET coin_balance = NEW.coin_balance
  WHERE id = NEW.user_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger if it doesn't exist
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'sync_wallet_to_profile_trigger'
  ) THEN
    CREATE TRIGGER sync_wallet_to_profile_trigger
    AFTER INSERT OR UPDATE ON public.wallets
    FOR EACH ROW EXECUTE FUNCTION sync_coin_balance_to_profile();
  END IF;
END $$;

-- ================================
-- 8. Helpful indexes
-- ================================
CREATE INDEX IF NOT EXISTS idx_ledger_entries_user ON public.ledger_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_creator ON public.ledger_entries(creator_id);
CREATE INDEX IF NOT EXISTS idx_wallets_user_id ON public.wallets(user_id);

-- ================================
-- 9. Initialize wallets for existing users
-- ================================
-- Create wallet entries for users who don't have them yet
INSERT INTO public.wallets (user_id, coin_balance, hold_balance)
SELECT 
  p.id,
  COALESCE(p.coin_balance, 0),
  0
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.wallets w WHERE w.user_id = p.id
)
ON CONFLICT (user_id) DO NOTHING;

SELECT 'All missing tables created and configured successfully!' as status;
