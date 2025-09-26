-- Financial Transaction Security - Atomic wallet operations and ledger
-- Run with sufficient privileges. Uses SECURITY DEFINER for controlled access.

-- Ensure required tables exist (wallets, ledger_entries)
-- This migration focuses on functions and policies; tables assumed present.

-- Helper: assert positive integer
CREATE OR REPLACE FUNCTION public._assert_positive(amount integer)
RETURNS void AS $$
BEGIN
  IF amount IS NULL OR amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be a positive integer';
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Atomic coin credit
CREATE OR REPLACE FUNCTION public.credit_coins(
  p_user_id uuid,
  p_amount integer,
  p_reason text DEFAULT 'credit',
  p_metadata jsonb DEFAULT '{}'::jsonb
) RETURNS TABLE (new_balance integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public._assert_positive(p_amount);

  -- Ensure wallet row exists
  INSERT INTO public.wallets(user_id, coin_balance)
  VALUES (p_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  -- Atomic update
  UPDATE public.wallets
  SET coin_balance = wallets.coin_balance + p_amount
  WHERE user_id = p_user_id
  RETURNING wallets.coin_balance INTO new_balance;

  -- Ledger entry (system source, reporting aligned to coins)
  INSERT INTO public.ledger_entries(
    user_id, type, source, amount, currency, metadata
  ) VALUES (
    p_user_id, 'coin_credit', 'system', p_amount, 'COIN', jsonb_build_object('reason', p_reason) || COALESCE(p_metadata, '{}'::jsonb)
  );

  RETURN;
END;
$$;

-- Atomic coin spend (debit) with balance check
CREATE OR REPLACE FUNCTION public.spend_coins(
  p_user_id uuid,
  p_amount integer,
  p_reason text DEFAULT 'spend',
  p_metadata jsonb DEFAULT '{}'::jsonb
) RETURNS TABLE (new_balance integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current integer;
BEGIN
  PERFORM public._assert_positive(p_amount);

  -- Lock wallet row for update and ensure existence
  INSERT INTO public.wallets(user_id, coin_balance)
  VALUES (p_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT coin_balance INTO v_current
  FROM public.wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_current IS NULL THEN
    v_current := 0;
  END IF;

  IF v_current < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance: % < %', v_current, p_amount
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.wallets
  SET coin_balance = v_current - p_amount
  WHERE user_id = p_user_id
  RETURNING wallets.coin_balance INTO new_balance;

  -- Ledger entry
  INSERT INTO public.ledger_entries(
    user_id, type, source, amount, currency, metadata
  ) VALUES (
    p_user_id, 'coin_debit', 'system', -p_amount, 'COIN', jsonb_build_object('reason', p_reason) || COALESCE(p_metadata, '{}'::jsonb)
  );

  RETURN;
END;
$$;

-- Privileges
REVOKE ALL ON FUNCTION public.credit_coins(uuid, integer, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.spend_coins(uuid, integer, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.credit_coins(uuid, integer, text, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.spend_coins(uuid, integer, text, jsonb) TO authenticated, service_role;

-- RLS expectations: wallets and ledger_entries should enforce that users cannot arbitrarily mutate others' balances via direct DML.
-- These functions run as definer but only expose controlled mutations.


