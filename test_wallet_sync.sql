-- Test Wallet Sync Script
-- Run this in Supabase SQL Editor to verify wallet-profile sync

-- ================================
-- 1. Check current sync status
-- ================================
SELECT 
  'Sync Status Check' as test,
  p.id,
  p.username,
  p.coin_balance as profile_balance,
  w.coin_balance as wallet_balance,
  CASE 
    WHEN p.coin_balance = w.coin_balance THEN '✅ Synced'
    ELSE '❌ Out of Sync'
  END as status
FROM public.profiles p
LEFT JOIN public.wallets w ON p.id = w.user_id
WHERE p.coin_balance IS NOT NULL OR w.coin_balance IS NOT NULL
ORDER BY p.username
LIMIT 10;

-- ================================
-- 2. Check if trigger exists
-- ================================
SELECT 
  'Trigger Check' as test,
  trigger_name,
  event_manipulation,
  action_timing,
  CASE 
    WHEN trigger_name = 'sync_wallet_to_profile_trigger' THEN '✅ Trigger Exists'
    ELSE '❓ Other Trigger'
  END as status
FROM information_schema.triggers 
WHERE event_object_table = 'wallets'
  AND trigger_schema = 'public';

-- ================================
-- 3. Force sync all wallets to profiles
-- ================================
UPDATE public.profiles 
SET coin_balance = w.coin_balance
FROM public.wallets w
WHERE profiles.id = w.user_id
  AND profiles.coin_balance != w.coin_balance;

-- ================================
-- 4. Check final sync status
-- ================================
SELECT 
  'Final Sync Check' as test,
  COUNT(*) as total_users,
  COUNT(CASE WHEN p.coin_balance = w.coin_balance THEN 1 END) as synced_users,
  COUNT(CASE WHEN p.coin_balance != w.coin_balance THEN 1 END) as out_of_sync_users
FROM public.profiles p
LEFT JOIN public.wallets w ON p.id = w.user_id
WHERE w.user_id IS NOT NULL;

SELECT 'Wallet sync test completed!' as result;
