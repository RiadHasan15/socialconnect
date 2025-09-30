import { NextApiRequest, NextApiResponse } from 'next';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Simple rate limiting could be added here using Redis or similar

  const { slug } = req.query;
  const { proof } = req.body;

  if (!slug || typeof slug !== 'string') {
    return res.status(400).json({ error: 'Quest slug is required' });
  }

  try {
    const supabase = createRouteHandlerClient({ cookies });
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Get quest details
    const { data: quest, error: questError } = await (supabase as any)
      .from('quests')
      .select('*')
      .eq('slug', slug)
      .eq('active', true)
      .single();

    if (questError || !quest) {
      return res.status(404).json({ error: 'Quest not found or inactive' });
    }

    const now = new Date();

    // Check time window
    if (quest.starts_at && new Date(quest.starts_at) > now) {
      return res.status(400).json({ error: 'Quest has not started yet' });
    }

    if (quest.ends_at && new Date(quest.ends_at) < now) {
      return res.status(400).json({ error: 'Quest has ended' });
    }

    // Get user's progress for this quest
    const { data: progress, error: progressError } = await (supabase as any)
      .from('user_quest_progress')
      .select('*')
      .eq('user_id', user.id)
      .eq('quest_id', quest.id)
      .single();

    // Check max claims
    if (progress && progress.claims_count >= quest.max_claims_per_user) {
      return res.status(400).json({ error: 'Maximum claims reached for this quest' });
    }

    // Check cooldown
    if (progress && quest.cooldown_seconds > 0 && progress.last_action_at) {
      const lastAction = new Date(progress.last_action_at);
      const cooldownEndTime = new Date(lastAction.getTime() + quest.cooldown_seconds * 1000);
      
      if (cooldownEndTime > now) {
        const timeRemaining = Math.ceil((cooldownEndTime.getTime() - now.getTime()) / 1000);
        return res.status(400).json({ 
          error: 'Quest is on cooldown',
          cooldown_remaining_seconds: timeRemaining
        });
      }
    }

    // Verify quest completion based on verification type
    let verified = false;
    switch (quest.verification_type) {
      case 'server':
        verified = await verifyServerQuest(slug, user.id, proof);
        break;
      case 'manual':
        verified = true; // Manual quests are auto-approved when claimed
        break;
      case 'webhook':
        verified = await verifyWebhookQuest(slug, user.id, proof);
        break;
    }

    if (!verified) {
      return res.status(400).json({ error: 'Quest verification failed' });
    }

    // Begin transaction to update progress and grant rewards
    const { data: transactionResult, error: transactionError } = await (supabase as any)
      .rpc('complete_quest_transaction', {
        p_user_id: user.id,
        p_quest_id: quest.id,
        p_ruby_reward: quest.ruby_reward,
        p_quest_slug: quest.slug
      });

    if (transactionError) {
      console.error('Quest completion transaction failed:', transactionError);
      return res.status(500).json({ error: 'Failed to complete quest' });
    }

    // Update user's ruby balance in profiles table
    const { data: profileData, error: profileError } = await (supabase as any)
      .from('profiles')
      .select('ruby_balance, coin_balance')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('Error fetching profile:', profileError);
      return res.status(500).json({ error: 'Failed to update balance' });
    }

    const currentRubies = profileData?.ruby_balance || 0;
    const newRubyBalance = currentRubies + quest.ruby_reward;

    const { error: updateError } = await (supabase as any)
      .from('profiles')
      .update({ ruby_balance: newRubyBalance })
      .eq('id', user.id);

    if (updateError) {
      console.error('Error updating ruby balance:', updateError);
      return res.status(500).json({ error: 'Failed to update balance' });
    }

    // Get updated balance to return
    const balance = {
      user_id: user.id,
      rubies: newRubyBalance,
      gold: profileData?.coin_balance || 0,
      updated_at: new Date().toISOString()
    };

    res.status(200).json({
      success: true,
      rubies_earned: quest.ruby_reward,
      new_balances: balance,
      quest: quest,
      transaction_id: transactionResult?.transaction_id,
      message: `Congratulations! You earned ${quest.ruby_reward} Rubies for completing "${quest.title}"!`
    });

  } catch (error) {
    console.error('Quest completion error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Verify server-side quest completion
 */
async function verifyServerQuest(slug: string, userId: string, proof: any): Promise<boolean> {
  switch (slug) {
    case 'daily_login':
      // Check if user has logged in today (simplified - would check activity logs)
      return true;
    
    case 'first_post':
      // Check if user has created at least one post
      return await checkUserHasPosts(userId);
    
    case 'profile_complete':
      // Check if user has completed profile (avatar, bio, social links)
      return await checkProfileComplete(userId);
    
    case 'weekly_active':
      // Check if user has been active for 7 consecutive days
      return await checkWeeklyActivity(userId);
    
    default:
      return true; // Default to verified for unknown quests
  }
}

/**
 * Verify webhook-based quest completion
 */
async function verifyWebhookQuest(slug: string, userId: string, proof: any): Promise<boolean> {
  // In a real implementation, this would verify signed webhook payloads
  // For now, we'll just validate the proof structure
  return proof && proof.verified === true;
}

/**
 * Check if user has any posts
 */
async function checkUserHasPosts(userId: string): Promise<boolean> {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const { count, error } = await (supabase as any)
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);

    return !error && count > 0;
  } catch {
    return false;
  }
}

/**
 * Check if user profile is complete
 */
async function checkProfileComplete(userId: string): Promise<boolean> {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const { data: profile, error } = await (supabase as any)
      .from('profiles')
      .select('avatar_url, bio, social_links')
      .eq('id', userId)
      .single();

    if (error) return false;

    return !!(profile.avatar_url && profile.bio && 
             profile.social_links && Object.keys(profile.social_links).length > 0);
  } catch {
    return false;
  }
}

/**
 * Check weekly activity (simplified implementation)
 */
async function checkWeeklyActivity(userId: string): Promise<boolean> {
  // This would need proper activity tracking
  // For now, just return true as a placeholder
  return true;
}