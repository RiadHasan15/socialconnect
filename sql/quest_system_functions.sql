-- Additional functions for Quest Rewards System

-- Function to handle quest completion with transaction safety
CREATE OR REPLACE FUNCTION public.complete_quest_transaction(
  p_user_id uuid,
  p_quest_id uuid,
  p_ruby_reward int,
  p_quest_slug text
) RETURNS jsonb AS $$
DECLARE
  transaction_id bigint;
BEGIN
  -- Insert currency transaction for ruby reward
  INSERT INTO public.currency_transactions (user_id, type, currency, amount, meta)
  VALUES (
    p_user_id,
    'quest_reward',
    'rubies',
    p_ruby_reward,
    jsonb_build_object(
      'quest_id', p_quest_id,
      'quest_slug', p_quest_slug,
      'reward_amount', p_ruby_reward
    )
  )
  RETURNING id INTO transaction_id;

  -- Update or insert user quest progress
  INSERT INTO public.user_quest_progress (user_id, quest_id, status, last_action_at, claims_count)
  VALUES (p_user_id, p_quest_id, 'claimed', now(), 1)
  ON CONFLICT (user_id, quest_id) 
  DO UPDATE SET
    status = 'claimed',
    last_action_at = now(),
    claims_count = user_quest_progress.claims_count + 1;

  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', transaction_id,
    'rubies_earned', p_ruby_reward
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to execute ruby to gold conversion
CREATE OR REPLACE FUNCTION public.execute_ruby_conversion(
  p_user_id uuid,
  p_rubies_to_convert int,
  p_gold_amount int,
  p_settings_snapshot jsonb,
  p_conversion_date date
) RETURNS jsonb AS $$
DECLARE
  rubies_transaction_id bigint;
  gold_transaction_id bigint;
  current_rubies int;
  current_daily_converted int;
  settings_record record;
BEGIN
  -- Parse settings from snapshot
  SELECT 
    (p_settings_snapshot->>'max_rubies_per_day')::int as max_rubies_per_day
  INTO settings_record;

  -- Lock user's balance row for update to prevent race conditions
  SELECT rubies INTO current_rubies
  FROM public.currencies_balance
  WHERE user_id = p_user_id
  FOR UPDATE;

  -- Check if user has enough rubies
  IF current_rubies < p_rubies_to_convert THEN
    RAISE EXCEPTION 'Insufficient rubies: % available, % requested', current_rubies, p_rubies_to_convert;
  END IF;

  -- Check daily conversion limit
  SELECT COALESCE(rubies_converted, 0) INTO current_daily_converted
  FROM public.user_conversion_daily
  WHERE user_id = p_user_id AND date = p_conversion_date;

  IF (current_daily_converted + p_rubies_to_convert) > settings_record.max_rubies_per_day THEN
    RAISE EXCEPTION 'Daily conversion limit exceeded: % already converted today', current_daily_converted;
  END IF;

  -- Insert rubies deduction transaction
  INSERT INTO public.currency_transactions (user_id, type, currency, amount, meta)
  VALUES (
    p_user_id,
    'conversion_r2g',
    'rubies',
    -p_rubies_to_convert,
    jsonb_build_object(
      'conversion_type', 'rubies_to_gold',
      'gold_received', p_gold_amount,
      'settings_snapshot', p_settings_snapshot,
      'conversion_date', p_conversion_date
    )
  )
  RETURNING id INTO rubies_transaction_id;

  -- Insert gold addition transaction  
  INSERT INTO public.currency_transactions (user_id, type, currency, amount, meta)
  VALUES (
    p_user_id,
    'conversion_r2g',
    'gold',
    p_gold_amount,
    jsonb_build_object(
      'conversion_type', 'rubies_to_gold',
      'rubies_spent', p_rubies_to_convert,
      'settings_snapshot', p_settings_snapshot,
      'conversion_date', p_conversion_date
    )
  )
  RETURNING id INTO gold_transaction_id;

  -- Update daily conversion tracking
  INSERT INTO public.user_conversion_daily (user_id, date, rubies_converted)
  VALUES (p_user_id, p_conversion_date, p_rubies_to_convert)
  ON CONFLICT (user_id, date)
  DO UPDATE SET rubies_converted = user_conversion_daily.rubies_converted + p_rubies_to_convert;

  RETURN jsonb_build_object(
    'success', true,
    'transaction_ids', jsonb_build_array(rubies_transaction_id, gold_transaction_id),
    'rubies_spent', p_rubies_to_convert,
    'gold_received', p_gold_amount
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user's currency balances with fallback
CREATE OR REPLACE FUNCTION public.get_user_currency_balance(p_user_id uuid)
RETURNS TABLE(user_id uuid, rubies bigint, gold bigint, updated_at timestamptz) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cb.user_id,
    cb.rubies,
    cb.gold,
    cb.updated_at
  FROM public.currencies_balance cb
  WHERE cb.user_id = p_user_id;

  -- If no record exists, return default values
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT 
      p_user_id,
      0::bigint as rubies,
      0::bigint as gold,
      now() as updated_at;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_currencies_balance_user_id ON public.currencies_balance(user_id);
CREATE INDEX IF NOT EXISTS idx_currency_transactions_user_id ON public.currency_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_currency_transactions_created_at ON public.currency_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_quest_progress_user_quest ON public.user_quest_progress(user_id, quest_id);
CREATE INDEX IF NOT EXISTS idx_user_conversion_daily_user_date ON public.user_conversion_daily(user_id, date);
CREATE INDEX IF NOT EXISTS idx_quests_active_slug ON public.quests(active, slug);

-- Grant permissions for authenticated users
GRANT EXECUTE ON FUNCTION public.complete_quest_transaction TO authenticated;
GRANT EXECUTE ON FUNCTION public.execute_ruby_conversion TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_currency_balance TO authenticated;