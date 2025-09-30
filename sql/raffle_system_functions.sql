-- Raffle System Supabase Functions
-- Secure server-side functions for raffle operations

-- Function to check if user has completed profile
CREATE OR REPLACE FUNCTION is_profile_complete(user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
    profile_complete BOOLEAN := FALSE;
BEGIN
    SELECT 
        (display_name IS NOT NULL AND display_name != '' AND
         bio IS NOT NULL AND bio != '' AND
         avatar_url IS NOT NULL AND avatar_url != '')
    INTO profile_complete
    FROM profiles 
    WHERE user_id = user_uuid;
    
    RETURN COALESCE(profile_complete, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to enter raffle with currency (coins or rubies)
CREATE OR REPLACE FUNCTION enter_raffle_with_currency(
    p_raffle_id UUID,
    p_entry_count INTEGER DEFAULT 1,
    p_currency TEXT DEFAULT 'coins' -- 'coins' or 'rubies'
)
RETURNS JSON AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_raffle raffles%ROWTYPE;
    v_user_entries INTEGER := 0;
    v_total_cost INTEGER := 0;
    v_user_balance INTEGER := 0;
    v_i INTEGER;
    v_transaction_id UUID;
    v_entry_id UUID;
    v_result JSON;
BEGIN
    -- Check authentication
    IF v_user_id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Not authenticated');
    END IF;
    
    -- Check if profile is complete
    IF NOT is_profile_complete(v_user_id) THEN
        RETURN json_build_object('success', false, 'error', 'Profile must be completed to enter raffles');
    END IF;
    
    -- Get raffle details
    SELECT * INTO v_raffle FROM raffles WHERE id = p_raffle_id;
    
    IF v_raffle.id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Raffle not found');
    END IF;
    
    -- Check if raffle is live
    IF v_raffle.status != 'live' THEN
        RETURN json_build_object('success', false, 'error', 'Raffle is not currently active');
    END IF;
    
    -- Check timing
    IF NOW() < v_raffle.start_time OR NOW() > v_raffle.end_time THEN
        RETURN json_build_object('success', false, 'error', 'Raffle is not within entry period');
    END IF;
    
    -- Check user entry limit
    SELECT COUNT(*) INTO v_user_entries 
    FROM raffle_entries 
    WHERE raffle_id = p_raffle_id AND user_id = v_user_id;
    
    IF v_user_entries + p_entry_count > v_raffle.max_entries_per_user THEN
        RETURN json_build_object('success', false, 'error', 'Would exceed maximum entries per user');
    END IF;
    
    -- Check total entry limit
    IF v_raffle.max_total_entries IS NOT NULL AND 
       v_raffle.total_entries + p_entry_count > v_raffle.max_total_entries THEN
        RETURN json_build_object('success', false, 'error', 'Raffle is full');
    END IF;
    
    -- Calculate total cost
    IF p_currency = 'coins' THEN
        v_total_cost := v_raffle.coin_entry_cost * p_entry_count;
        
        -- Check coin balance
        SELECT COALESCE(coin_balance, 0) INTO v_user_balance 
        FROM wallets WHERE user_id = v_user_id;
        
    ELSIF p_currency = 'rubies' THEN
        v_total_cost := v_raffle.ruby_entry_cost * p_entry_count;
        
        -- Check ruby balance
        SELECT COALESCE(balance, 0) INTO v_user_balance 
        FROM ruby_balances WHERE user_id = v_user_id;
    ELSE
        RETURN json_build_object('success', false, 'error', 'Invalid currency type');
    END IF;
    
    -- Check if user has sufficient balance
    IF v_user_balance < v_total_cost THEN
        RETURN json_build_object('success', false, 'error', 'Insufficient ' || p_currency || ' balance');
    END IF;
    
    -- Process payment and entries
    BEGIN
        -- Deduct from wallet/ruby balance
        IF p_currency = 'coins' THEN
            UPDATE wallets 
            SET coin_balance = coin_balance - v_total_cost 
            WHERE user_id = v_user_id;
            
            -- Create ledger entry
            INSERT INTO ledger_entries (
                user_id, type, source, amount, currency, 
                metadata, created_at
            ) VALUES (
                v_user_id, 'coin_debit', 'raffle_entry', v_total_cost, 'GBP',
                json_build_object(
                    'raffle_id', p_raffle_id,
                    'entry_count', p_entry_count,
                    'raffle_title', v_raffle.title
                ),
                NOW()
            ) RETURNING id INTO v_transaction_id;
            
        ELSE -- rubies
            UPDATE ruby_balances 
            SET balance = balance - v_total_cost,
                total_spent = total_spent + v_total_cost,
                updated_at = NOW()
            WHERE user_id = v_user_id;
            
            -- Create ruby transaction record
            INSERT INTO ruby_transactions (
                user_id, amount, transaction_type, description,
                reference_id, reference_type, created_at
            ) VALUES (
                v_user_id, -v_total_cost, 'spent', 
                'Raffle entry: ' || v_raffle.title,
                p_raffle_id, 'raffle_entry', NOW()
            ) RETURNING id INTO v_transaction_id;
        END IF;
        
        -- Create raffle entries
        FOR v_i IN 1..p_entry_count LOOP
            INSERT INTO raffle_entries (
                raffle_id, user_id, entry_method,
                coins_paid, rubies_paid, transaction_id,
                created_at
            ) VALUES (
                p_raffle_id, v_user_id, p_currency::entry_method,
                CASE WHEN p_currency = 'coins' THEN v_raffle.coin_entry_cost ELSE 0 END,
                CASE WHEN p_currency = 'rubies' THEN v_raffle.ruby_entry_cost ELSE 0 END,
                v_transaction_id, NOW()
            ) RETURNING id INTO v_entry_id;
        END LOOP;
        
        -- Return success
        v_result := json_build_object(
            'success', true,
            'entries_created', p_entry_count,
            'total_cost', v_total_cost,
            'currency', p_currency,
            'user_total_entries', v_user_entries + p_entry_count
        );
        
        RETURN v_result;
        
    EXCEPTION WHEN OTHERS THEN
        RETURN json_build_object('success', false, 'error', 'Transaction failed: ' || SQLERRM);
    END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to generate unique referral code
CREATE OR REPLACE FUNCTION generate_referral_code(
    p_raffle_id UUID DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_referral_code TEXT;
    v_link_id UUID;
    v_attempts INTEGER := 0;
    v_max_attempts INTEGER := 10;
BEGIN
    -- Check authentication
    IF v_user_id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Not authenticated');
    END IF;
    
    -- Generate unique referral code
    WHILE v_attempts < v_max_attempts LOOP
        v_referral_code := 'REF' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8));
        
        -- Check if code exists
        IF NOT EXISTS (SELECT 1 FROM referrals WHERE referral_code = v_referral_code) THEN
            EXIT;
        END IF;
        
        v_attempts := v_attempts + 1;
    END LOOP;
    
    IF v_attempts = v_max_attempts THEN
        RETURN json_build_object('success', false, 'error', 'Failed to generate unique referral code');
    END IF;
    
    -- Create or update referral link
    INSERT INTO referral_links (
        user_id, raffle_id, referral_code, 
        expires_at, max_uses, is_active, created_at
    ) VALUES (
        v_user_id, p_raffle_id, v_referral_code,
        NOW() + INTERVAL '30 days', 100, true, NOW()
    ) 
    ON CONFLICT (user_id, raffle_id) DO UPDATE SET
        referral_code = v_referral_code,
        expires_at = NOW() + INTERVAL '30 days',
        is_active = true
    RETURNING id INTO v_link_id;
    
    RETURN json_build_object(
        'success', true,
        'referral_code', v_referral_code,
        'link_id', v_link_id,
        'expires_at', NOW() + INTERVAL '30 days'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to track referral signup
CREATE OR REPLACE FUNCTION track_referral_signup(
    p_referral_code TEXT,
    p_signup_ip INET DEFAULT NULL,
    p_user_agent TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_referrer_id UUID;
    v_raffle_id UUID;
    v_task_id UUID;
    v_referral_id UUID;
BEGIN
    -- Check authentication
    IF v_user_id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Not authenticated');
    END IF;
    
    -- Get referral details
    SELECT referrer_id, raffle_id INTO v_referrer_id, v_raffle_id
    FROM referral_links 
    WHERE referral_code = p_referral_code 
    AND is_active = true 
    AND (expires_at IS NULL OR expires_at > NOW());
    
    IF v_referrer_id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Invalid or expired referral code');
    END IF;
    
    -- Prevent self-referral
    IF v_referrer_id = v_user_id THEN
        RETURN json_build_object('success', false, 'error', 'Cannot refer yourself');
    END IF;
    
    -- Check for existing referral
    IF EXISTS (SELECT 1 FROM referrals WHERE referrer_id = v_referrer_id AND referred_id = v_user_id) THEN
        RETURN json_build_object('success', false, 'error', 'Referral already exists');
    END IF;
    
    -- Create referral record
    INSERT INTO referrals (
        referrer_id, referred_id, referral_code,
        signup_ip, signup_user_agent, signup_at,
        raffle_id, created_at
    ) VALUES (
        v_referrer_id, v_user_id, p_referral_code,
        p_signup_ip, p_user_agent, NOW(),
        v_raffle_id, NOW()
    ) RETURNING id INTO v_referral_id;
    
    -- Update referral link usage
    UPDATE referral_links 
    SET current_uses = current_uses + 1
    WHERE referral_code = p_referral_code;
    
    RETURN json_build_object(
        'success', true,
        'referral_id', v_referral_id,
        'referrer_id', v_referrer_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to complete referral (when referred user completes profile)
CREATE OR REPLACE FUNCTION complete_referral_task(
    p_referral_id UUID
)
RETURNS JSON AS $$
DECLARE
    v_referral referrals%ROWTYPE;
    v_task raffle_tasks%ROWTYPE;
    v_progress raffle_task_progress%ROWTYPE;
    v_entries_awarded INTEGER := 0;
BEGIN
    -- Get referral details
    SELECT * INTO v_referral FROM referrals WHERE id = p_referral_id;
    
    IF v_referral.id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Referral not found');
    END IF;
    
    -- Mark referral as complete
    UPDATE referrals 
    SET profile_completed_at = NOW()
    WHERE id = p_referral_id;
    
    -- If this is for a raffle task, update progress
    IF v_referral.raffle_id IS NOT NULL THEN
        -- Find invite friends task for this raffle
        SELECT * INTO v_task 
        FROM raffle_tasks 
        WHERE raffle_id = v_referral.raffle_id 
        AND task_type = 'invite_friends'
        AND is_active = true
        LIMIT 1;
        
        IF v_task.id IS NOT NULL THEN
            -- Update or create task progress
            INSERT INTO raffle_task_progress (
                raffle_id, task_id, user_id, current_count, target_count,
                created_at, updated_at
            ) VALUES (
                v_referral.raffle_id, v_task.id, v_referral.referrer_id,
                1, v_task.target_count, NOW(), NOW()
            )
            ON CONFLICT (raffle_id, task_id, user_id) DO UPDATE SET
                current_count = raffle_task_progress.current_count + 1,
                updated_at = NOW();
            
            -- Get updated progress
            SELECT * INTO v_progress
            FROM raffle_task_progress
            WHERE raffle_id = v_referral.raffle_id 
            AND task_id = v_task.id 
            AND user_id = v_referral.referrer_id;
            
            -- Check if task is completed
            IF v_progress.current_count >= v_task.target_count AND 
               v_progress.completed_count < v_task.max_completions THEN
                
                -- Mark task as completed
                UPDATE raffle_task_progress 
                SET is_completed = true,
                    completed_at = NOW(),
                    completed_count = completed_count + 1,
                    entries_awarded = entries_awarded + v_task.entries_awarded,
                    current_count = 0 -- Reset for next completion
                WHERE id = v_progress.id;
                
                -- Create raffle entries for task completion
                FOR i IN 1..v_task.entries_awarded LOOP
                    INSERT INTO raffle_entries (
                        raffle_id, user_id, entry_method, task_id, referral_id, created_at
                    ) VALUES (
                        v_referral.raffle_id, v_referral.referrer_id, 'task', 
                        v_task.id, p_referral_id, NOW()
                    );
                END LOOP;
                
                v_entries_awarded := v_task.entries_awarded;
            END IF;
        END IF;
    END IF;
    
    RETURN json_build_object(
        'success', true,
        'referral_completed', true,
        'entries_awarded', v_entries_awarded
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to draw raffle winners
CREATE OR REPLACE FUNCTION draw_raffle_winners(
    p_raffle_id UUID,
    p_admin_id UUID DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    v_raffle raffles%ROWTYPE;
    v_total_entries INTEGER;
    v_winner_count INTEGER;
    v_winners UUID[];
    v_winner_id UUID;
    v_prize raffle_prizes%ROWTYPE;
    v_random_seed TEXT;
    v_i INTEGER;
BEGIN
    -- Check if admin (optional, could be automated)
    IF p_admin_id IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = p_admin_id 
            AND is_admin = true
        ) THEN
            RETURN json_build_object('success', false, 'error', 'Admin access required');
        END IF;
    END IF;
    
    -- Get raffle details
    SELECT * INTO v_raffle FROM raffles WHERE id = p_raffle_id;
    
    IF v_raffle.id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Raffle not found');
    END IF;
    
    -- Check if raffle is closed or ended
    IF v_raffle.status != 'closed' AND NOW() <= v_raffle.end_time THEN
        RETURN json_build_object('success', false, 'error', 'Raffle must be closed or ended');
    END IF;
    
    -- Check if minimum entries requirement is met
    SELECT COUNT(*) INTO v_total_entries FROM raffle_entries WHERE raffle_id = p_raffle_id;
    
    IF v_raffle.min_entries_required > 0 AND v_total_entries < v_raffle.min_entries_required THEN
        RETURN json_build_object(
            'success', false, 
            'error', 'Minimum entries not met', 
            'current_entries', v_total_entries,
            'required_entries', v_raffle.min_entries_required
        );
    END IF;
    
    -- Check if winners already drawn
    IF v_raffle.winners_drawn_at IS NOT NULL THEN
        RETURN json_build_object('success', false, 'error', 'Winners already drawn');
    END IF;
    
    -- Count total entries
    SELECT COUNT(*) INTO v_total_entries FROM raffle_entries WHERE raffle_id = p_raffle_id;
    
    IF v_total_entries = 0 THEN
        RETURN json_build_object('success', false, 'error', 'No entries found');
    END IF;
    
    -- Generate random seed for transparency
    v_random_seed := gen_random_uuid()::text;
    
    -- Select random winners
    v_winner_count := LEAST(v_raffle.winner_count, v_total_entries);
    
    WITH random_entries AS (
        SELECT DISTINCT user_id, 
               ROW_NUMBER() OVER (ORDER BY gen_random_uuid()) as rn
        FROM raffle_entries 
        WHERE raffle_id = p_raffle_id
    )
    SELECT ARRAY_AGG(user_id) INTO v_winners
    FROM random_entries 
    WHERE rn <= v_winner_count;
    
    -- Create winner records
    FOR v_i IN 1..array_length(v_winners, 1) LOOP
        v_winner_id := v_winners[v_i];
        
        -- Get prize for this position (if available)
        SELECT * INTO v_prize 
        FROM raffle_prizes 
        WHERE raffle_id = p_raffle_id 
        ORDER BY position 
        LIMIT 1 OFFSET (v_i - 1);
        
        INSERT INTO raffle_winners (
            raffle_id, user_id, prize_id, position,
            drawn_at, drawn_by, random_seed
        ) VALUES (
            p_raffle_id, v_winner_id, v_prize.id, v_i,
            NOW(), p_admin_id, v_random_seed
        );
    END LOOP;
    
    -- Update raffle status
    UPDATE raffles 
    SET winners_drawn_at = NOW(),
        status = 'closed'
    WHERE id = p_raffle_id;
    
    RETURN json_build_object(
        'success', true,
        'winners_count', array_length(v_winners, 1),
        'winners', v_winners,
        'random_seed', v_random_seed
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user raffle stats
CREATE OR REPLACE FUNCTION get_user_raffle_stats(p_user_id UUID DEFAULT NULL)
RETURNS JSON AS $$
DECLARE
    v_user_id UUID := COALESCE(p_user_id, auth.uid());
    v_stats JSON;
BEGIN
    SELECT json_build_object(
        'total_entries', COALESCE(SUM(1), 0),
        'total_raffles', COUNT(DISTINCT raffle_id),
        'total_wins', (
            SELECT COUNT(*) FROM raffle_winners 
            WHERE user_id = v_user_id
        ),
        'coins_spent', COALESCE(SUM(coins_paid), 0),
        'rubies_spent', COALESCE(SUM(rubies_paid), 0)
    ) INTO v_stats
    FROM raffle_entries
    WHERE user_id = v_user_id;
    
    RETURN v_stats;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if raffle can be completed
CREATE OR REPLACE FUNCTION check_raffle_completion_eligibility(p_raffle_id UUID)
RETURNS JSON AS $$
DECLARE
    v_raffle raffles%ROWTYPE;
    v_total_entries INTEGER;
    v_can_complete BOOLEAN := false;
    v_status TEXT := 'pending';
    v_message TEXT;
BEGIN
    -- Get raffle details
    SELECT * INTO v_raffle FROM raffles WHERE id = p_raffle_id;
    
    IF v_raffle.id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Raffle not found');
    END IF;
    
    -- Count total entries
    SELECT COUNT(*) INTO v_total_entries FROM raffle_entries WHERE raffle_id = p_raffle_id;
    
    -- Check if raffle has ended
    IF NOW() >= v_raffle.end_time THEN
        -- Check if minimum entries requirement is met
        IF v_raffle.min_entries_required > 0 AND v_total_entries < v_raffle.min_entries_required THEN
            v_can_complete := false;
            v_status := 'failed_minimum';
            v_message := 'Raffle ended but did not meet minimum entry requirement';
        ELSE
            v_can_complete := true;
            v_status := 'ready_for_completion';
            v_message := 'Raffle can be completed';
        END IF;
    ELSE
        -- Raffle still active
        IF v_raffle.min_entries_required > 0 AND v_total_entries < v_raffle.min_entries_required THEN
            v_status := 'awaiting_minimum';
            v_message := 'Waiting for minimum entries to be met';
        ELSE
            v_status := 'active';
            v_message := 'Raffle is active and meeting requirements';
        END IF;
    END IF;
    
    RETURN json_build_object(
        'success', true,
        'can_complete', v_can_complete,
        'status', v_status,
        'message', v_message,
        'current_entries', v_total_entries,
        'required_minimum', v_raffle.min_entries_required,
        'end_time', v_raffle.end_time,
        'has_ended', NOW() >= v_raffle.end_time
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to handle failed raffles (refund users)
CREATE OR REPLACE FUNCTION handle_failed_raffle(
    p_raffle_id UUID,
    p_admin_id UUID
)
RETURNS JSON AS $$
DECLARE
    v_raffle raffles%ROWTYPE;
    v_entry raffle_entries%ROWTYPE;
    v_refund_count INTEGER := 0;
    v_total_refunded_coins INTEGER := 0;
    v_total_refunded_rubies INTEGER := 0;
BEGIN
    -- Check admin access
    IF NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = p_admin_id 
        AND is_admin = true
    ) THEN
        RETURN json_build_object('success', false, 'error', 'Admin access required');
    END IF;
    
    -- Get raffle details
    SELECT * INTO v_raffle FROM raffles WHERE id = p_raffle_id;
    
    IF v_raffle.id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Raffle not found');
    END IF;
    
    -- Check if raffle can be cancelled/refunded
    IF v_raffle.status = 'closed' OR v_raffle.winners_drawn_at IS NOT NULL THEN
        RETURN json_build_object('success', false, 'error', 'Cannot refund completed raffle');
    END IF;
    
    -- Process refunds for all entries
    FOR v_entry IN 
        SELECT * FROM raffle_entries 
        WHERE raffle_id = p_raffle_id 
        AND entry_method IN ('coins', 'rubies')
    LOOP
        -- Refund coins
        IF v_entry.entry_method = 'coins' AND v_entry.coins_paid > 0 THEN
            UPDATE wallets 
            SET coin_balance = coin_balance + v_entry.coins_paid 
            WHERE user_id = v_entry.user_id;
            
            -- Create refund ledger entry
            INSERT INTO ledger_entries (
                user_id, type, source, amount, currency, 
                metadata, created_at
            ) VALUES (
                v_entry.user_id, 'coin_credit', 'raffle_refund', v_entry.coins_paid, 'GBP',
                json_build_object(
                    'raffle_id', p_raffle_id,
                    'raffle_title', v_raffle.title,
                    'reason', 'minimum_entries_not_met'
                ),
                NOW()
            );
            
            v_total_refunded_coins := v_total_refunded_coins + v_entry.coins_paid;
        END IF;
        
        -- Refund rubies
        IF v_entry.entry_method = 'rubies' AND v_entry.rubies_paid > 0 THEN
            UPDATE ruby_balances 
            SET balance = balance + v_entry.rubies_paid,
                total_spent = total_spent - v_entry.rubies_paid,
                updated_at = NOW()
            WHERE user_id = v_entry.user_id;
            
            -- Create ruby refund transaction
            INSERT INTO ruby_transactions (
                user_id, amount, transaction_type, description,
                reference_id, reference_type, created_at
            ) VALUES (
                v_entry.user_id, v_entry.rubies_paid, 'refund', 
                'Raffle refund: ' || v_raffle.title || ' (minimum not met)',
                p_raffle_id, 'raffle_refund', NOW()
            );
            
            v_total_refunded_rubies := v_total_refunded_rubies + v_entry.rubies_paid;
        END IF;
        
        v_refund_count := v_refund_count + 1;
    END LOOP;
    
    -- Update raffle status to cancelled
    UPDATE raffles 
    SET status = 'cancelled',
        updated_at = NOW()
    WHERE id = p_raffle_id;
    
    RETURN json_build_object(
        'success', true,
        'raffle_cancelled', true,
        'refunds_processed', v_refund_count,
        'total_coins_refunded', v_total_refunded_coins,
        'total_rubies_refunded', v_total_refunded_rubies
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;