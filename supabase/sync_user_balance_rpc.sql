-- RPC function to manually sync a specific user's coin balance from wallets to profiles
-- This can be called from the frontend after a payment to ensure immediate UI updates

CREATE OR REPLACE FUNCTION public.sync_user_coin_balance(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  wallet_balance BIGINT;
BEGIN
  -- Get the current balance from wallets table
  SELECT coin_balance INTO wallet_balance
  FROM public.wallets 
  WHERE user_id = p_user_id;
  
  -- If no wallet exists, create one with 0 balance
  IF wallet_balance IS NULL THEN
    INSERT INTO public.wallets (user_id, coin_balance)
    VALUES (p_user_id, 0)
    ON CONFLICT (user_id) DO NOTHING;
    wallet_balance := 0;
  END IF;
  
  -- Update the profile with the wallet balance
  UPDATE public.profiles 
  SET coin_balance = wallet_balance,
      updated_at = NOW()
  WHERE id = p_user_id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error and return false
    RAISE LOG 'Error syncing coin balance for user %: %', p_user_id, SQLERRM;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
