import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { referral_code, user_id } = req.body;

  if (!referral_code || !user_id) {
    return res.status(400).json({ error: 'Referral code and user ID are required' });
  }

  try {
    // Get the referral record
    const { data: referral, error: referralError } = await supabase
      .from('referrals')
      .select(`
        *,
        referrer:profiles!referrals_referrer_id_fkey(username, display_name, avatar_url),
        campaign:referral_campaigns(name, description, bonus_rubies)
      `)
      .eq('referral_code', referral_code)
      .eq('is_active', true)
      .single();

    if (referralError || !referral) {
      return res.status(404).json({ error: 'Invalid or inactive referral code' });
    }

    // Check if user has already used this referral code
    const { data: existingUsage, error: usageError } = await supabase
      .from('referral_usage')
      .select('id')
      .eq('referral_id', referral.id)
      .eq('user_id', user_id)
      .single();

    if (existingUsage) {
      return res.status(400).json({ error: 'Referral code already used by this user' });
    }

    // Check if referral has reached max uses
    if (referral.max_uses && referral.uses >= referral.max_uses) {
      return res.status(400).json({ error: 'Referral code has reached maximum uses' });
    }

    // Check if referral has expired
    if (referral.expires_at && new Date() > new Date(referral.expires_at)) {
      return res.status(400).json({ error: 'Referral code has expired' });
    }

    // Record the referral usage
    const { data: usageRecord, error: usageRecordError } = await supabase
      .from('referral_usage')
      .insert({
        referral_id: referral.id,
        user_id: user_id,
        used_at: new Date().toISOString()
      })
      .select()
      .single();

    if (usageRecordError) {
      console.error('Error recording referral usage:', usageRecordError);
      return res.status(500).json({ error: 'Failed to record referral usage' });
    }

    // Update referral usage count
    const { error: updateError } = await supabase
      .from('referrals')
      .update({ 
        uses: referral.uses + 1,
        updated_at: new Date().toISOString()
      })
      .eq('id', referral.id);

    if (updateError) {
      console.error('Error updating referral usage count:', updateError);
    }

    // Award rubies to the new user
    const bonusRubies = referral.campaign?.bonus_rubies || referral.reward_rubies || 100;
    
    // Add rubies to user's balance
    const { error: rubyError } = await supabase
      .from('ruby_balances')
      .upsert({
        user_id: user_id,
        balance: bonusRubies,
        total_earned: bonusRubies,
        total_spent: 0,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });

    if (rubyError) {
      console.error('Error awarding rubies:', rubyError);
    } else {
      // Record ruby transaction
      await supabase
        .from('ruby_transactions')
        .insert({
          user_id: user_id,
          amount: bonusRubies,
          transaction_type: 'referral_bonus',
          description: `Welcome bonus from referral code ${referral_code}`,
          reference_type: 'referral',
          reference_id: referral.id
        });
    }

    // Award rubies to the referrer
    const referrerBonus = 200; // Fixed bonus for referrer
    
    const { error: referrerRubyError } = await supabase
      .from('ruby_balances')
      .upsert({
        user_id: referral.referrer_id,
        balance: referrerBonus,
        total_earned: referrerBonus,
        total_spent: 0,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });

    if (referrerRubyError) {
      console.error('Error awarding referrer rubies:', referrerRubyError);
    } else {
      // Record referrer ruby transaction
      await supabase
        .from('ruby_transactions')
        .insert({
          user_id: referral.referrer_id,
          amount: referrerBonus,
          transaction_type: 'referral_reward',
          description: `Referral reward for ${referral_code}`,
          reference_type: 'referral',
          reference_id: referral.id
        });
    }

    return res.json({
      success: true,
      message: 'Referral processed successfully',
      bonus_rubies: bonusRubies,
      referrer_bonus: referrerBonus
    });

  } catch (error) {
    console.error('Error processing referral:', error);
    return res.status(500).json({ error: 'Failed to process referral' });
  }
}
