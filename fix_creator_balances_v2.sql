-- Fix Creator Balances for Withdraw Functionality (Version 2)
-- Run this in Supabase SQL Editor

-- ================================
-- 1. Check existing tables first
-- ================================
SELECT 
  'Existing Tables Check' as status,
  table_name,
  column_name,
  data_type
FROM information_schema.columns 
WHERE table_name IN ('creator_balances', 'payouts')
  AND table_schema = 'public'
ORDER BY table_name, ordinal_position;

-- ================================
-- 2. Create creator_balances table (simplified)
-- ================================
CREATE TABLE IF NOT EXISTS public.creator_balances (
  creator_id UUID PRIMARY KEY,
  available_amount BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'GBP',
  hold_amount BIGINT NOT NULL DEFAULT 0,
  total_earned BIGINT NOT NULL DEFAULT 0,
  last_payout_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add foreign key constraint if it doesn't exist
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'creator_balances_creator_id_fkey'
    AND table_name = 'creator_balances'
  ) THEN
    ALTER TABLE public.creator_balances 
    ADD CONSTRAINT creator_balances_creator_id_fkey 
    FOREIGN KEY (creator_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- ================================
-- 3. Create payouts table (simplified)
-- ================================
CREATE TABLE IF NOT EXISTS public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL,
  amount BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'GBP',
  method TEXT NOT NULL,
  paypal_txn_id TEXT,
  status TEXT NOT NULL,
  notes TEXT,
  created_by UUID,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add foreign key constraints if they don't exist
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'payouts_creator_id_fkey'
    AND table_name = 'payouts'
  ) THEN
    ALTER TABLE public.payouts 
    ADD CONSTRAINT payouts_creator_id_fkey 
    FOREIGN KEY (creator_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'payouts_created_by_fkey'
    AND table_name = 'payouts'
  ) THEN
    ALTER TABLE public.payouts 
    ADD CONSTRAINT payouts_created_by_fkey 
    FOREIGN KEY (created_by) REFERENCES auth.users(id);
  END IF;
END $$;

-- ================================
-- 4. Add check constraints
-- ================================
DO $$ BEGIN
  -- Add method constraint
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints 
    WHERE constraint_name = 'payouts_method_check'
  ) THEN
    ALTER TABLE public.payouts 
    ADD CONSTRAINT payouts_method_check 
    CHECK (method IN ('paypal', 'bank_transfer', 'stripe'));
  END IF;
  
  -- Add status constraint
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints 
    WHERE constraint_name = 'payouts_status_check'
  ) THEN
    ALTER TABLE public.payouts 
    ADD CONSTRAINT payouts_status_check 
    CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled'));
  END IF;
END $$;

-- ================================
-- 5. Enable RLS and create policies
-- ================================
ALTER TABLE public.creator_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS creator_balances_self_view ON public.creator_balances;
DROP POLICY IF EXISTS payouts_creator_view ON public.payouts;

-- Create new policies
CREATE POLICY creator_balances_self_view ON public.creator_balances
  FOR SELECT USING (
    auth.uid() = creator_id OR 
    EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );

CREATE POLICY payouts_creator_view ON public.payouts
  FOR SELECT USING (
    auth.uid() = creator_id OR 
    EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );

-- ================================
-- 6. Create touch_updated_at function if it doesn't exist
-- ================================
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ================================
-- 7. Add triggers for updated_at
-- ================================
DROP TRIGGER IF EXISTS creator_balances_touch_updated_at ON public.creator_balances;
DROP TRIGGER IF EXISTS payouts_touch_updated_at ON public.payouts;

CREATE TRIGGER creator_balances_touch_updated_at
  BEFORE UPDATE ON public.creator_balances
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER payouts_touch_updated_at
  BEFORE UPDATE ON public.payouts
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ================================
-- 8. Create indexes
-- ================================
CREATE INDEX IF NOT EXISTS idx_creator_balances_creator_id ON public.creator_balances(creator_id);
CREATE INDEX IF NOT EXISTS idx_payouts_creator_id ON public.payouts(creator_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON public.payouts(status);
CREATE INDEX IF NOT EXISTS idx_payouts_created_at ON public.payouts(created_at DESC);

-- ================================
-- 9. Initialize creator balances for existing creators
-- ================================
INSERT INTO public.creator_balances (creator_id, available_amount, currency, total_earned)
SELECT 
  p.id,
  0,
  'GBP',
  0
FROM public.profiles p
WHERE p.is_creator = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM public.creator_balances cb WHERE cb.creator_id = p.id
  );

-- ================================
-- 10. Grant permissions
-- ================================
GRANT ALL ON public.creator_balances TO authenticated;
GRANT ALL ON public.creator_balances TO service_role;
GRANT ALL ON public.payouts TO authenticated;
GRANT ALL ON public.payouts TO service_role;

-- ================================
-- 11. Verification
-- ================================
SELECT 
  'Setup Complete' as status,
  (SELECT COUNT(*) FROM public.creator_balances) as creator_balance_records,
  (SELECT COUNT(*) FROM public.profiles WHERE is_creator = TRUE) as total_creators,
  (SELECT COUNT(*) FROM public.payouts) as total_payouts;

SELECT 'Creator balances and payouts setup completed successfully!' as result;
