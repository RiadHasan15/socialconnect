-- Financial Transaction Security Database Functions
-- These functions provide atomic operations for secure financial transactions
-- with double-entry bookkeeping and comprehensive audit trails

-- Function: Create secure financial transaction with atomic operations
CREATE OR REPLACE FUNCTION create_secure_financial_transaction(
  p_sender_id UUID,
  p_recipient_id UUID,
  p_amount DECIMAL(10,2),
  p_transaction_type TEXT,
  p_description TEXT DEFAULT '',
  p_metadata JSONB DEFAULT '{}',
  p_reference_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_transaction_id UUID;
  v_sender_balance DECIMAL(10,2);
  v_sender_held DECIMAL(10,2);
  v_available_balance DECIMAL(10,2);
  v_result JSONB;
BEGIN
  -- Start atomic transaction
  BEGIN
    -- Generate transaction ID
    v_transaction_id := gen_random_uuid();
    
    -- Get sender's current balance with row lock to prevent race conditions
    SELECT coin_balance, COALESCE(held_balance, 0)
    INTO v_sender_balance, v_sender_held
    FROM profiles
    WHERE id = p_sender_id
    FOR UPDATE;
    
    -- Check if sender exists
    IF v_sender_balance IS NULL THEN
      RAISE EXCEPTION 'Sender not found or invalid';
    END IF;
    
    -- Calculate available balance
    v_available_balance := v_sender_balance - v_sender_held;
    
    -- Validate sufficient balance
    IF v_available_balance < p_amount THEN
      RAISE EXCEPTION 'Insufficient balance: available %, required %', v_available_balance, p_amount;
    END IF;
    
    -- Validate amount is positive
    IF p_amount <= 0 THEN
      RAISE EXCEPTION 'Invalid transaction amount: %', p_amount;
    END IF;
    
    -- Validate recipient exists (for non-system transactions)
    IF p_recipient_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM profiles WHERE id = p_recipient_id
    ) THEN
      RAISE EXCEPTION 'Recipient not found';
    END IF;
    
    -- Create the transaction record
    INSERT INTO financial_transactions (
      id,
      sender_id,
      recipient_id,
      amount,
      transaction_type,
      description,
      metadata,
      reference_id,
      status,
      created_at,
      updated_at
    )
    VALUES (
      v_transaction_id,
      p_sender_id,
      p_recipient_id,
      p_amount,
      p_transaction_type,
      p_description,
      p_metadata,
      p_reference_id,
      'completed',
      NOW(),
      NOW()
    );
    
    -- Update sender balance (debit)
    UPDATE profiles
    SET 
      coin_balance = coin_balance - p_amount,
      updated_at = NOW()
    WHERE id = p_sender_id;
    
    -- Update recipient balance (credit) - only if recipient exists
    IF p_recipient_id IS NOT NULL THEN
      UPDATE profiles
      SET 
        coin_balance = COALESCE(coin_balance, 0) + p_amount,
        updated_at = NOW()
      WHERE id = p_recipient_id;
      
      -- Verify recipient balance was updated
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Failed to update recipient balance';
      END IF;
    END IF;
    
    -- Create double-entry bookkeeping records
    
    -- Debit entry for sender
    INSERT INTO transaction_ledger (
      id,
      transaction_id,
      user_id,
      account_type,
      debit_amount,
      credit_amount,
      balance_after,
      description,
      created_at
    )
    SELECT 
      gen_random_uuid(),
      v_transaction_id,
      p_sender_id,
      'user_wallet',
      p_amount,
      0,
      coin_balance,
      'Debit: ' || p_description,
      NOW()
    FROM profiles
    WHERE id = p_sender_id;
    
    -- Credit entry for recipient (if exists)
    IF p_recipient_id IS NOT NULL THEN
      INSERT INTO transaction_ledger (
        id,
        transaction_id,
        user_id,
        account_type,
        debit_amount,
        credit_amount,
        balance_after,
        description,
        created_at
      )
      SELECT 
        gen_random_uuid(),
        v_transaction_id,
        p_recipient_id,
        'user_wallet',
        0,
        p_amount,
        coin_balance,
        'Credit: ' || p_description,
        NOW()
      FROM profiles
      WHERE id = p_recipient_id;
    END IF;
    
    -- Create audit log entry
    INSERT INTO transaction_audit_log (
      id,
      transaction_id,
      action,
      user_id,
      details,
      created_at
    )
    VALUES (
      gen_random_uuid(),
      v_transaction_id,
      'transaction_processed',
      p_sender_id,
      jsonb_build_object(
        'amount', p_amount,
        'recipient_id', p_recipient_id,
        'transaction_type', p_transaction_type,
        'sender_balance_before', v_sender_balance,
        'sender_balance_after', v_sender_balance - p_amount
      ),
      NOW()
    );
    
    -- Build success response
    v_result := jsonb_build_object(
      'success', true,
      'transaction_id', v_transaction_id,
      'amount', p_amount,
      'sender_balance_after', v_sender_balance - p_amount
    );
    
    RETURN v_result;
    
  EXCEPTION
    WHEN OTHERS THEN
      -- Log the error
      INSERT INTO transaction_audit_log (
        id,
        transaction_id,
        action,
        user_id,
        details,
        created_at
      )
      VALUES (
        gen_random_uuid(),
        COALESCE(v_transaction_id, gen_random_uuid()),
        'transaction_failed',
        p_sender_id,
        jsonb_build_object(
          'error', SQLERRM,
          'amount', p_amount,
          'recipient_id', p_recipient_id,
          'transaction_type', p_transaction_type
        ),
        NOW()
      );
      
      -- Return error response
      RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM
      );
  END;
END;
$$;

-- Function: Get user transaction limits based on tier
CREATE OR REPLACE FUNCTION get_user_transaction_limits(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_plan TEXT;
  v_daily_spent DECIMAL(10,2);
  v_monthly_spent DECIMAL(10,2);
  v_limits JSONB;
BEGIN
  -- Get user plan
  SELECT user_plan INTO v_user_plan
  FROM profiles
  WHERE id = p_user_id;
  
  IF v_user_plan IS NULL THEN
    v_user_plan := 'free';
  END IF;
  
  -- Calculate daily spending
  SELECT COALESCE(SUM(amount), 0)
  INTO v_daily_spent
  FROM financial_transactions
  WHERE sender_id = p_user_id
    AND created_at >= CURRENT_DATE
    AND status = 'completed';
  
  -- Calculate monthly spending
  SELECT COALESCE(SUM(amount), 0)
  INTO v_monthly_spent
  FROM financial_transactions
  WHERE sender_id = p_user_id
    AND created_at >= DATE_TRUNC('month', CURRENT_DATE)
    AND status = 'completed';
  
  -- Set limits based on user tier
  CASE v_user_plan
    WHEN 'pro' THEN
      v_limits := jsonb_build_object(
        'daily_limit', 500,
        'monthly_limit', 2500,
        'per_transaction_limit', 100
      );
    WHEN 'elite' THEN
      v_limits := jsonb_build_object(
        'daily_limit', 1000,
        'monthly_limit', 5000,
        'per_transaction_limit', 250
      );
    WHEN 'creator' THEN
      v_limits := jsonb_build_object(
        'daily_limit', 2000,
        'monthly_limit', 10000,
        'per_transaction_limit', 500
      );
    ELSE -- free tier
      v_limits := jsonb_build_object(
        'daily_limit', 100,
        'monthly_limit', 500,
        'per_transaction_limit', 25
      );
  END CASE;
  
  -- Add current spending to response
  v_limits := v_limits || jsonb_build_object(
    'daily_spent', v_daily_spent,
    'monthly_spent', v_monthly_spent,
    'user_plan', v_user_plan
  );
  
  RETURN v_limits;
END;
$$;

-- Function: Hold balance for pending transactions
CREATE OR REPLACE FUNCTION hold_user_balance(
  p_user_id UUID,
  p_amount DECIMAL(10,2),
  p_reason TEXT DEFAULT 'pending_transaction'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_balance DECIMAL(10,2);
  v_held_balance DECIMAL(10,2);
  v_available_balance DECIMAL(10,2);
  v_hold_id UUID;
BEGIN
  -- Get current balances with lock
  SELECT coin_balance, COALESCE(held_balance, 0)
  INTO v_current_balance, v_held_balance
  FROM profiles
  WHERE id = p_user_id
  FOR UPDATE;
  
  IF v_current_balance IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'User not found');
  END IF;
  
  v_available_balance := v_current_balance - v_held_balance;
  
  -- Check if sufficient balance available
  IF v_available_balance < p_amount THEN
    RETURN jsonb_build_object(
      'success', false, 
      'error', 'Insufficient available balance',
      'available', v_available_balance,
      'required', p_amount
    );
  END IF;
  
  -- Create hold record
  v_hold_id := gen_random_uuid();
  INSERT INTO balance_holds (
    id,
    user_id,
    amount,
    reason,
    status,
    created_at,
    expires_at
  )
  VALUES (
    v_hold_id,
    p_user_id,
    p_amount,
    p_reason,
    'active',
    NOW(),
    NOW() + INTERVAL '1 hour' -- Holds expire after 1 hour
  );
  
  -- Update held balance
  UPDATE profiles
  SET 
    held_balance = COALESCE(held_balance, 0) + p_amount,
    updated_at = NOW()
  WHERE id = p_user_id;
  
  RETURN jsonb_build_object(
    'success', true,
    'hold_id', v_hold_id,
    'amount_held', p_amount,
    'available_after_hold', v_available_balance - p_amount
  );
END;
$$;

-- Function: Release held balance
CREATE OR REPLACE FUNCTION release_balance_hold(p_hold_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_hold_record RECORD;
BEGIN
  -- Get hold record
  SELECT * INTO v_hold_record
  FROM balance_holds
  WHERE id = p_hold_id AND status = 'active';
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Hold not found or already released');
  END IF;
  
  -- Update hold status
  UPDATE balance_holds
  SET 
    status = 'released',
    updated_at = NOW()
  WHERE id = p_hold_id;
  
  -- Release held balance
  UPDATE profiles
  SET 
    held_balance = GREATEST(0, COALESCE(held_balance, 0) - v_hold_record.amount),
    updated_at = NOW()
  WHERE id = v_hold_record.user_id;
  
  RETURN jsonb_build_object(
    'success', true,
    'amount_released', v_hold_record.amount
  );
END;
$$;

-- Function: Clean up expired holds
CREATE OR REPLACE FUNCTION cleanup_expired_holds()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_expired_holds CURSOR FOR
    SELECT id, user_id, amount
    FROM balance_holds
    WHERE status = 'active' AND expires_at < NOW();
  v_hold_record RECORD;
  v_cleaned_count INTEGER := 0;
BEGIN
  FOR v_hold_record IN v_expired_holds LOOP
    -- Release the hold
    UPDATE profiles
    SET 
      held_balance = GREATEST(0, COALESCE(held_balance, 0) - v_hold_record.amount),
      updated_at = NOW()
    WHERE id = v_hold_record.user_id;
    
    -- Mark hold as expired
    UPDATE balance_holds
    SET 
      status = 'expired',
      updated_at = NOW()
    WHERE id = v_hold_record.id;
    
    v_cleaned_count := v_cleaned_count + 1;
  END LOOP;
  
  RETURN v_cleaned_count;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION create_secure_financial_transaction TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_transaction_limits TO authenticated;
GRANT EXECUTE ON FUNCTION hold_user_balance TO authenticated;
GRANT EXECUTE ON FUNCTION release_balance_hold TO authenticated;

-- Grant execute permission for cleanup function to service role only
GRANT EXECUTE ON FUNCTION cleanup_expired_holds TO service_role;
