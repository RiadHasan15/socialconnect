-- Simple Creator Balances Setup
-- Run this in Supabase SQL Editor - Minimal version

-- ================================
-- 1. Create creator_balances table
-- ================================
CREATE TABLE IF NOT EXISTS public.creator_balances (
  creator_id UUID PRIMARY KEY,
  available_amount BIGINT DEFAULT 0,
  currency TEXT DEFAULT 'GBP',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ================================
-- 2. Create payouts table
-- ================================
CREATE TABLE IF NOT EXISTS public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL,
  amount BIGINT NOT NULL,
  currency TEXT DEFAULT 'GBP',
  method TEXT DEFAULT 'paypal',
  status TEXT DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ================================
-- 3. Enable RLS
-- ================================
ALTER TABLE public.creator_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

-- ================================
-- 4. Create basic policies
-- ================================
CREATE POLICY "Users can view own creator balance" ON public.creator_balances
  FOR SELECT USING (auth.uid() = creator_id);

CREATE POLICY "Users can view own payouts" ON public.payouts
  FOR SELECT USING (auth.uid() = creator_id);

-- ================================
-- 5. Grant permissions
-- ================================
GRANT ALL ON public.creator_balances TO authenticated;
GRANT ALL ON public.payouts TO authenticated;

-- ================================
-- 6. Initialize balances for creators
-- ================================
INSERT INTO public.creator_balances (creator_id, available_amount, currency)
SELECT 
  id,
  0,
  'GBP'
FROM public.profiles 
WHERE is_creator = TRUE
ON CONFLICT (creator_id) DO NOTHING;

-- ================================
-- 7. Check results
-- ================================
SELECT 
  'Setup Results' as status,
  COUNT(*) as creator_balances_created
FROM public.creator_balances;

SELECT 'Simple creator balances setup completed!' as result;
