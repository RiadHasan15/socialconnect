-- Sync coin balances from wallets table to profiles table
-- This ensures the UI (which reads from profiles) shows updated balances

-- Create a function to sync wallets.coin_balance to profiles.coin_balance
CREATE OR REPLACE FUNCTION public.sync_coin_balance_to_profile()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the profiles table with the new coin balance from wallets
  UPDATE public.profiles 
  SET coin_balance = NEW.coin_balance,
      updated_at = NOW()
  WHERE id = NEW.user_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically sync when wallets.coin_balance changes
DROP TRIGGER IF EXISTS sync_wallet_to_profile ON public.wallets;
CREATE TRIGGER sync_wallet_to_profile
  AFTER INSERT OR UPDATE OF coin_balance ON public.wallets
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_coin_balance_to_profile();

-- Backfill existing wallet balances to profiles
-- (Safe to run multiple times)
UPDATE public.profiles 
SET coin_balance = w.coin_balance,
    updated_at = NOW()
FROM public.wallets w 
WHERE profiles.id = w.user_id 
  AND profiles.coin_balance != w.coin_balance;

-- Create wallets entries for existing users who don't have them
INSERT INTO public.wallets (user_id, coin_balance)
SELECT p.id, p.coin_balance
FROM public.profiles p
LEFT JOIN public.wallets w ON w.user_id = p.id
WHERE w.user_id IS NULL
ON CONFLICT (user_id) DO NOTHING;

SELECT 'Coin balance sync configured' AS status;
