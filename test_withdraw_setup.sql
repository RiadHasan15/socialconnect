-- Test Withdraw Setup
-- Run this to verify everything is working

-- ================================
-- 1. Check if tables exist and have data
-- ================================
SELECT 
  'Table Status' as check_type,
  'creator_balances' as table_name,
  COUNT(*) as record_count
FROM public.creator_balances
UNION ALL
SELECT 
  'Table Status' as check_type,
  'payouts' as table_name,
  COUNT(*) as record_count
FROM public.payouts;

-- ================================
-- 2. Check creator balances for existing creators
-- ================================
SELECT 
  'Creator Balances' as check_type,
  p.username,
  cb.available_amount,
  cb.currency,
  cb.created_at
FROM public.creator_balances cb
JOIN public.profiles p ON p.id = cb.creator_id
ORDER BY cb.created_at DESC;

-- ================================
-- 3. Check RLS policies
-- ================================
SELECT 
  'RLS Policies' as check_type,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename IN ('creator_balances', 'payouts')
ORDER BY tablename, policyname;

-- ================================
-- 4. Test permissions (this will show if you can access the data)
-- ================================
SELECT 
  'Permission Test' as check_type,
  'creator_balances' as table_name,
  COUNT(*) as accessible_records
FROM public.creator_balances;

SELECT 
  'Permission Test' as check_type,
  'payouts' as table_name,
  COUNT(*) as accessible_records
FROM public.payouts;

-- ================================
-- 5. Summary
-- ================================
SELECT 'Withdraw setup verification completed!' as result;
