-- Wallet Migration Script
-- This script ensures all existing users have proper wallet entries
-- Run this in your Supabase SQL Editor

-- ================================
-- 1. Create wallets for users who don't have them
-- ================================
INSERT INTO public.wallets (user_id, coin_balance, hold_balance, updated_at)
SELECT 
  p.id as user_id,
  COALESCE(p.coin_balance, 0) as coin_balance,
  0 as hold_balance,
  NOW() as updated_at
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.wallets w WHERE w.user_id = p.id
)
ON CONFLICT (user_id) DO NOTHING;

-- ================================
-- 2. Sync existing wallets with profile balances
-- ================================
UPDATE public.wallets 
SET 
  coin_balance = COALESCE(p.coin_balance, 0),
  updated_at = NOW()
FROM public.profiles p
WHERE wallets.user_id = p.id 
  AND wallets.coin_balance != COALESCE(p.coin_balance, 0);

-- ================================
-- 3. Show migration summary
-- ================================
SELECT 
  'Migration Summary' as status,
  (SELECT COUNT(*) FROM public.profiles) as total_users,
  (SELECT COUNT(*) FROM public.wallets) as users_with_wallets,
  (SELECT COUNT(*) FROM public.profiles p 
   JOIN public.wallets w ON p.id = w.user_id 
   WHERE COALESCE(p.coin_balance, 0) = w.coin_balance) as wallets_in_sync;

-- ================================
-- 4. Verification: Show any remaining mismatches
-- ================================
SELECT 
  p.id,
  p.username,
  p.coin_balance as profile_balance,
  w.coin_balance as wallet_balance,
  (COALESCE(p.coin_balance, 0) - w.coin_balance) as difference
FROM public.profiles p
LEFT JOIN public.wallets w ON p.id = w.user_id
WHERE w.user_id IS NULL 
   OR COALESCE(p.coin_balance, 0) != w.coin_balance
ORDER BY difference DESC
LIMIT 10;

SELECT 'Wallet migration completed successfully!' as result;
