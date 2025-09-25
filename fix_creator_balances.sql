-- Fix Creator Balances for Withdraw Functionality
-- Run this in Supabase SQL Editor

-- ================================
-- 1. Create creator_balances table if missing
-- ================================
CREATE TABLE IF NOT EXISTS public.creator_balances (
  creator_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  available_amount BIGINT NOT NULL DEFAULT 0, -- in minor units (pence/cents)
  currency TEXT NOT NULL DEFAULT 'GBP',
  hold_amount BIGINT NOT NULL DEFAULT 0, -- amount on hold
  total_earned BIGINT NOT NULL DEFAULT 0, -- lifetime earnings
  last_payout_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.creator_balances ENABLE ROW LEVEL SECURITY;

-- Create policies
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'creator_balances' AND policyname = 'creator_balances_self_view'
  ) THEN
    CREATE POLICY creator_balances_self_view ON public.creator_balances
      FOR SELECT USING (auth.uid() = creator_id OR EXISTS(
        SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin = TRUE
      ));
  END IF;
END $$;

-- ================================
-- 2. Create payouts table if missing
-- ================================
CREATE TABLE IF NOT EXISTS public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL, -- in minor units
  currency TEXT NOT NULL DEFAULT 'GBP',
  method TEXT NOT NULL CHECK (method IN ('paypal', 'bank_transfer', 'stripe')),
  paypal_txn_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

-- Create policies
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'payouts' AND policyname = 'payouts_creator_view'
  ) THEN
    CREATE POLICY payouts_creator_view ON public.payouts
      FOR SELECT USING (auth.uid() = creator_id OR EXISTS(
        SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin = TRUE
      ));
  END IF;
END $$;

-- ================================
-- 3. Initialize creator balances for existing creators
-- ================================
INSERT INTO public.creator_balances (creator_id, available_amount, currency, total_earned)
SELECT 
  p.id,
  0, -- Start with 0 available (will be calculated from actual earnings)
  'GBP',
  0 -- Will be updated based on actual earnings
FROM public.profiles p
WHERE p.is_creator = TRUE
ON CONFLICT (creator_id) DO NOTHING;

-- ================================
-- 4. Add triggers for updated_at
-- ================================
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'creator_balances_touch_updated_at'
  ) THEN
    CREATE TRIGGER creator_balances_touch_updated_at
    BEFORE UPDATE ON public.creator_balances
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'payouts_touch_updated_at'
  ) THEN
    CREATE TRIGGER payouts_touch_updated_at
    BEFORE UPDATE ON public.payouts
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
  END IF;
END $$;

-- ================================
-- 5. Create indexes for performance
-- ================================
CREATE INDEX IF NOT EXISTS idx_creator_balances_creator_id ON public.creator_balances(creator_id);
CREATE INDEX IF NOT EXISTS idx_payouts_creator_id ON public.payouts(creator_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON public.payouts(status);
CREATE INDEX IF NOT EXISTS idx_payouts_created_at ON public.payouts(created_at DESC);

-- ================================
-- 6. Verification query
-- ================================
SELECT 
  'Creator Balances Setup' as status,
  (SELECT COUNT(*) FROM public.creator_balances) as creator_balance_records,
  (SELECT COUNT(*) FROM public.profiles WHERE is_creator = TRUE) as total_creators,
  (SELECT COUNT(*) FROM public.payouts) as total_payouts;

SELECT 'Creator balances and payouts setup completed!' as result;
