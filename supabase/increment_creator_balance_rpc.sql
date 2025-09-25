-- RPC function to safely increment creator balance
CREATE OR REPLACE FUNCTION public.increment_creator_balance(
  p_creator_id UUID,
  p_amount BIGINT
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Ensure creator_balances record exists
  INSERT INTO public.creator_balances (creator_id, available_amount, on_hold_amount, currency)
  VALUES (p_creator_id, 0, 0, 'GBP')
  ON CONFLICT (creator_id) DO NOTHING;
  
  -- Increment the available balance
  UPDATE public.creator_balances 
  SET available_amount = available_amount + p_amount,
      updated_at = NOW()
  WHERE creator_id = p_creator_id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE LOG 'Error incrementing creator balance for %: %', p_creator_id, SQLERRM;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
