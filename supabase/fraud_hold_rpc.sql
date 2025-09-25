-- RPC functions for managing fraud holds on coin balances

-- Apply fraud hold: move coins from balance to hold_balance
CREATE OR REPLACE FUNCTION public.apply_fraud_hold(
  p_user_id UUID,
  p_amount BIGINT,
  p_hold_until TIMESTAMPTZ
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Ensure wallet exists
  INSERT INTO public.wallets (user_id, coin_balance, hold_balance)
  VALUES (p_user_id, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Check if user has enough balance
  IF (SELECT coin_balance FROM public.wallets WHERE user_id = p_user_id) < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance for fraud hold';
  END IF;
  
  -- Move coins to hold
  UPDATE public.wallets 
  SET coin_balance = coin_balance - p_amount,
      hold_balance = hold_balance + p_amount,
      updated_at = NOW()
  WHERE user_id = p_user_id;
  
  -- Record hold in metadata (could be separate table in production)
  INSERT INTO public.ledger_entries (
    user_id, type, source, external_id, amount, currency, metadata
  ) VALUES (
    p_user_id, 'coin_debit', 'system', 'fraud_hold_' || gen_random_uuid(), 0, 'GBP',
    jsonb_build_object(
      'action', 'fraud_hold_applied',
      'amount_held', p_amount,
      'hold_until', p_hold_until
    )
  );
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE LOG 'Error applying fraud hold for %: %', p_user_id, SQLERRM;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Release fraud hold: move coins from hold_balance back to balance
CREATE OR REPLACE FUNCTION public.release_fraud_hold(
  p_user_id UUID,
  p_amount BIGINT
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if user has enough hold balance
  IF (SELECT hold_balance FROM public.wallets WHERE user_id = p_user_id) < p_amount THEN
    RAISE EXCEPTION 'Insufficient hold balance to release';
  END IF;
  
  -- Move coins back to available balance
  UPDATE public.wallets 
  SET coin_balance = coin_balance + p_amount,
      hold_balance = hold_balance - p_amount,
      updated_at = NOW()
  WHERE user_id = p_user_id;
  
  -- Record release in ledger
  INSERT INTO public.ledger_entries (
    user_id, type, source, external_id, amount, currency, metadata
  ) VALUES (
    p_user_id, 'coin_credit', 'system', 'fraud_release_' || gen_random_uuid(), 0, 'GBP',
    jsonb_build_object(
      'action', 'fraud_hold_released',
      'amount_released', p_amount
    )
  );
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE LOG 'Error releasing fraud hold for %: %', p_user_id, SQLERRM;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
