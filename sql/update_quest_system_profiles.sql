-- Update quest system to work with profiles table for currency balances

-- Ensure ruby_balance column exists in profiles table
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'ruby_balance') THEN
        ALTER TABLE public.profiles ADD COLUMN ruby_balance BIGINT DEFAULT 0;
    END IF;
END $$;

-- Update quest completion function to use profiles table
CREATE OR REPLACE FUNCTION public.complete_quest_transaction(
  p_user_id uuid,
  p_quest_id uuid,
  p_ruby_reward int,
  p_quest_slug text
) RETURNS jsonb AS $$
DECLARE
  transaction_id bigint;
  current_ruby_balance bigint;
BEGIN
  -- Get current ruby balance from profiles
  SELECT ruby_balance INTO current_ruby_balance
  FROM public.profiles
  WHERE id = p_user_id;
  
  -- If user doesn't exist, return error
  IF current_ruby_balance IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User not found'
    );
  END IF;

  -- Update user's ruby balance in profiles table
  UPDATE public.profiles
  SET ruby_balance = COALESCE(ruby_balance, 0) + p_ruby_reward
  WHERE id = p_user_id;

  -- Insert currency transaction for record keeping (optional)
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

-- Ensure proper permissions
GRANT EXECUTE ON FUNCTION public.complete_quest_transaction TO authenticated;