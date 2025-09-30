import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Get user from auth header
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.split(' ')[1];
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  try {
    const { referral_code, referred_user_id } = req.body;

    if (!referral_code) {
      return res.status(400).json({ error: 'Referral code is required' });
    }

    // Find the referral
    const { data: referral, error: findError } = await supabase
      .from('referrals')
      .select('*')
      .eq('referral_code', referral_code)
      .eq('status', 'pending')
      .single();

    if (findError || !referral) {
      return res.status(404).json({ error: 'Referral not found or already completed' });
    }

    // Update the referral to completed
    const { data: updatedReferral, error: updateError } = await supabase
      .from('referrals')
      .update({
        referred_id: referred_user_id || user.id,
        status: 'completed',
        completed_at: new Date().toISOString(),
        reward_processed: false
      })
      .eq('id', referral.id)
      .select()
      .single();

    if (updateError) {
      return res.status(500).json({ error: updateError.message });
    }

    // Award rubies to the referrer
    const rubyReward = referral.ruby_reward_amount || 300;
    
    // Get or create ruby balance for referrer
    let { data: balance, error: balanceError } = await supabase
      .from('ruby_balances')
      .select('*')
      .eq('user_id', referral.referrer_id)
      .single();

    if (balanceError || !balance) {
      // Create new balance if it doesn't exist
      const { data: newBalance, error: createError } = await supabase
        .from('ruby_balances')
        .insert({
          user_id: referral.referrer_id,
          balance: rubyReward,
          total_earned: rubyReward,
          referral_bonus: rubyReward
        })
        .select()
        .single();

      if (createError) {
        console.error('Error creating ruby balance:', createError);
      } else {
        balance = newBalance;
      }
    } else {
      // Update existing balance
      const { data: updatedBalance, error: updateBalanceError } = await supabase
        .from('ruby_balances')
        .update({
          balance: balance.balance + rubyReward,
          total_earned: balance.total_earned + rubyReward,
          referral_bonus: (balance.referral_bonus || 0) + rubyReward,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', referral.referrer_id)
        .select()
        .single();

      if (updateBalanceError) {
        console.error('Error updating ruby balance:', updateBalanceError);
      } else {
        balance = updatedBalance;
      }
    }

    // Mark reward as processed
    await supabase
      .from('referrals')
      .update({
        reward_processed: true,
        reward_processed_at: new Date().toISOString()
      })
      .eq('id', referral.id);

    return res.json({
      message: 'Referral completed successfully',
      referral: updatedReferral,
      ruby_reward: rubyReward,
      new_balance: balance
    });

  } catch (error) {
    console.error('Error completing referral:', error);
    return res.status(500).json({ error: 'Failed to complete referral' });
  }
}