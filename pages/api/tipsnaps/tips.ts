import type { NextApiRequest, NextApiResponse } from 'next';
import { withApiMiddleware, middlewareConfigs } from '../_middleware';
import { ApiResponseHandler, calculatePagination } from '../utils';
import { endpointSchemas } from '../schemas';

interface TipSnapTip {
  id: string;
  tipsnap_id: string;
  sender_id: string;
  recipient_id: string;
  amount: number;
  message?: string;
  created_at: string;
  sender?: {
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}

// GET /api/tipsnaps/tips - Get tips for a TipSnap
async function getTipSnapTips(req: NextApiRequest, res: NextApiResponse, context: any) {
  const { tipsnapId, page, limit } = req.query;
  const { supabase } = context;

  if (!tipsnapId) {
    return ApiResponseHandler.error(res, 'Missing tipsnapId', 400);
  }

  try {
    const pagination = calculatePagination(
      Number(page) || 1,
      Number(limit) || 20,
      0 // We'll get the total count
    );

    // Get total count
    const { count } = await supabase
      .from('tipsnaps_tips')
      .select('*', { count: 'exact', head: true })
      .eq('tipsnap_id', tipsnapId);

    // Get tips with sender info
    const { data: tips, error } = await supabase
      .from('tipsnaps_tips')
      .select(`
        *,
        sender:profiles!tipsnaps_tips_sender_id_fkey(username, display_name, avatar_url)
      `)
      .eq('tipsnap_id', tipsnapId)
      .order('created_at', { ascending: false })
      .range(pagination.offset, pagination.offset + pagination.limit - 1);

    if (error) {
      console.error('Error fetching TipSnap tips:', error);
      return ApiResponseHandler.serverError(res, 'Failed to fetch tips');
    }

    const finalPagination = calculatePagination(
      pagination.page,
      pagination.limit,
      count || 0
    );

    return ApiResponseHandler.paginated(res, tips || [], finalPagination);
  } catch (error) {
    console.error('Error in getTipSnapTips:', error);
    return ApiResponseHandler.serverError(res, 'Internal server error');
  }
}

// POST /api/tipsnaps/tips - Send a tip to a TipSnap creator
async function sendTipSnapTip(req: NextApiRequest, res: NextApiResponse, context: any) {
  const { tipsnapId, amount, message } = req.body;
  const { supabase, userId } = context;

  try {
    // Validate required fields
    if (!tipsnapId || !amount) {
      return ApiResponseHandler.error(res, 'Missing required fields: tipsnapId and amount', 400);
    }

    if (amount <= 0 || amount > 1000) {
      return ApiResponseHandler.error(res, 'Tip amount must be between £1 and £1000', 400);
    }

    // Get TipSnap and verify it exists
    const { data: tipsnap, error: tipsnapError } = await supabase
      .from('tipsnaps')
      .select('id, user_id, title')
      .eq('id', tipsnapId)
      .single();

    if (tipsnapError || !tipsnap) {
      return ApiResponseHandler.notFound(res, 'TipSnap not found');
    }

    // Don't allow tipping yourself
    if (tipsnap.user_id === userId) {
      return ApiResponseHandler.error(res, 'You cannot tip your own TipSnap', 400);
    }

    // Check user's coin balance
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('coin_balance')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      return ApiResponseHandler.error(res, 'User profile not found', 404);
    }

    if (profile.coin_balance < amount) {
      return ApiResponseHandler.error(res, 'Insufficient coin balance', 400);
    }

    // Start transaction
    const { data: tip, error: tipError } = await supabase
      .from('tipsnaps_tips')
      .insert({
        tipsnap_id: tipsnapId,
        sender_id: userId,
        recipient_id: tipsnap.user_id,
        amount,
        message: message?.trim() || null
      })
      .select(`
        *,
        sender:profiles!tipsnaps_tips_sender_id_fkey(username, display_name, avatar_url)
      `)
      .single();

    if (tipError) {
      console.error('Error creating tip:', tipError);
      return ApiResponseHandler.serverError(res, 'Failed to send tip');
    }

    // Update sender's coin balance
    const { error: senderUpdateError } = await supabase
      .from('profiles')
      .update({ coin_balance: profile.coin_balance - amount })
      .eq('id', userId);

    if (senderUpdateError) {
      console.error('Error updating sender balance:', senderUpdateError);
      return ApiResponseHandler.serverError(res, 'Failed to update coin balance');
    }

    // Update recipient's coin balance
    const { data: recipientProfile, error: recipientError } = await supabase
      .from('profiles')
      .select('coin_balance')
      .eq('id', tipsnap.user_id)
      .single();

    if (recipientError || !recipientProfile) {
      console.error('Error fetching recipient profile:', recipientError);
      return ApiResponseHandler.serverError(res, 'Failed to update recipient balance');
    }

    const { error: recipientUpdateError } = await supabase
      .from('profiles')
      .update({ coin_balance: recipientProfile.coin_balance + amount })
      .eq('id', tipsnap.user_id);

    if (recipientUpdateError) {
      console.error('Error updating recipient balance:', recipientUpdateError);
      return ApiResponseHandler.serverError(res, 'Failed to update recipient balance');
    }

    // Update TipSnap tips count
    await supabase.rpc('increment_tipsnap_tips', { tipsnap_id: tipsnapId });

    // Create transaction record
    const { error: transactionError } = await supabase
      .from('transactions')
      .insert({
        sender_id: userId,
        recipient_id: tipsnap.user_id,
        amount,
        type: 'tip',
        metadata: {
          tipsnap_id: tipsnapId,
          tipsnap_title: tipsnap.title,
          message: message?.trim()
        }
      });

    if (transactionError) {
      console.error('Error creating transaction record:', transactionError);
      // Don't fail the request for this, just log it
    }

    // Create notification for recipient
    const { error: notificationError } = await supabase
      .from('notifications')
      .insert({
        user_id: tipsnap.user_id,
        type: 'tip',
        content: `You received a £${amount} tip on your TipSnap "${tipsnap.title}"`,
        metadata: {
          tipsnap_id: tipsnapId,
          tip_id: tip.id,
          sender_id: userId,
          amount
        }
      });

    if (notificationError) {
      console.error('Error creating notification:', notificationError);
      // Don't fail the request for this, just log it
    }

    return ApiResponseHandler.created(res, tip, 'Tip sent successfully');
  } catch (error) {
    console.error('Error in sendTipSnapTip:', error);
    return ApiResponseHandler.serverError(res, 'Internal server error');
  }
}

// GET /api/tipsnaps/tips/user - Get user's tip history
async function getUserTipHistory(req: NextApiRequest, res: NextApiResponse, context: any) {
  const { userId: targetUserId, type, page, limit } = req.query;
  const { supabase, userId } = context;

  try {
    const pagination = calculatePagination(
      Number(page) || 1,
      Number(limit) || 20,
      0
    );

    // Determine which tips to fetch
    let query;
    if (type === 'sent') {
      query = supabase
        .from('tipsnaps_tips')
        .select(`
          *,
          tipsnap:tipsnaps(id, title, thumbnail_url),
          recipient:profiles!tipsnaps_tips_recipient_id_fkey(username, display_name, avatar_url)
        `)
        .eq('sender_id', userId);
    } else if (type === 'received') {
      query = supabase
        .from('tipsnaps_tips')
        .select(`
          *,
          tipsnap:tipsnaps(id, title, thumbnail_url),
          sender:profiles!tipsnaps_tips_sender_id_fkey(username, display_name, avatar_url)
        `)
        .eq('recipient_id', userId);
    } else {
      // Get both sent and received
      query = supabase
        .from('tipsnaps_tips')
        .select(`
          *,
          tipsnap:tipsnaps(id, title, thumbnail_url),
          sender:profiles!tipsnaps_tips_sender_id_fkey(username, display_name, avatar_url),
          recipient:profiles!tipsnaps_tips_recipient_id_fkey(username, display_name, avatar_url)
        `)
        .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`);
    }

    // Get total count
    const { count } = await query.select('*', { count: 'exact', head: true });

    // Apply pagination
    const { data: tips, error } = await query
      .order('created_at', { ascending: false })
      .range(pagination.offset, pagination.offset + pagination.limit - 1);

    if (error) {
      console.error('Error fetching tip history:', error);
      return ApiResponseHandler.serverError(res, 'Failed to fetch tip history');
    }

    const finalPagination = calculatePagination(
      pagination.page,
      pagination.limit,
      count || 0
    );

    return ApiResponseHandler.paginated(res, tips || [], finalPagination);
  } catch (error) {
    console.error('Error in getUserTipHistory:', error);
    return ApiResponseHandler.serverError(res, 'Internal server error');
  }
}

// Main handler with middleware
const handler = withApiMiddleware(
  async (req: NextApiRequest, res: NextApiResponse, context: any) => {
    switch (req.method) {
      case 'GET':
        // Check if it's a user tip history request
        if (req.query.userId || req.query.type) {
          return getUserTipHistory(req, res, context);
        }
        // Otherwise get tips for a specific TipSnap
        return getTipSnapTips(req, res, context);
      case 'POST':
        return sendTipSnapTip(req, res, context);
      default:
        return ApiResponseHandler.error(res, 'Method not allowed', 405);
    }
  },
  {
    ...middlewareConfigs.financial, // Use financial rate limiting
    validateInput: endpointSchemas.createTip.body.optional(), // Only validate on POST
    allowedMethods: ['GET', 'POST']
  }
);

export default handler;
