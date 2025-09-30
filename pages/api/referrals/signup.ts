import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { AutomatedQuestService } from '../../../helpers/automatedQuestService';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  try {
    switch (method) {
      case 'POST':
        return await handleSignup(req, res);
      default:
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Referral signup API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /api/referrals/signup - Process referral signup
async function handleSignup(req: NextApiRequest, res: NextApiResponse) {
  const { referral_code, referred_user_id } = req.body;

  if (!referral_code || !referred_user_id) {
    return res.status(400).json({ 
      error: 'referral_code and referred_user_id are required' 
    });
  }

  try {
    // Call stored procedure to process referral signup
    const { data, error } = await supabase.rpc('process_referral_signup', {
      p_referral_code: referral_code,
      p_referred_user_id: referred_user_id
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    // Process quest for the referrer (person who invited the friend)
    if (data && data.referrer_user_id) {
      try {
        await AutomatedQuestService.processInviteFriendQuest(data.referrer_user_id);
      } catch (questError) {
        console.log('Quest processing error for referral (non-blocking):', questError);
        // Don't fail the request if quest processing fails
      }
    }

    return res.json(data);
  } catch (error) {
    console.error('Error processing referral signup:', error);
    return res.status(500).json({ error: 'Failed to process referral signup' });
  }
}