import type { NextApiRequest, NextApiResponse } from 'next';
import { requireAdmin, AuthenticatedUser } from '../../../../helpers/apiAuth';
import { supabaseServer } from '../../../../helpers/supabaseServer';

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!supabaseServer) {
    return res.status(500).json({ error: 'Server not configured' });
  }

  const {
    creator_id,
    status, // 'verified' | 'rejected'
    verification_level = 'basic',
    notes = ''
  } = req.body as {
    creator_id: string;
    status: 'verified' | 'rejected';
    verification_level?: 'basic' | 'enhanced';
    notes?: string;
  };

  if (!creator_id || !status) {
    return res.status(400).json({ error: 'creator_id and status are required' });
  }

  try {
    // Get current verification status
    const { data: currentVerification, error: fetchError } = await supabaseServer
      .from('creator_verification')
      .select('*')
      .eq('creator_id', creator_id)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      throw fetchError;
    }

    // Determine if creator can receive payouts
    const canReceivePayouts = status === 'verified';

    // Update verification status
    const { data: updatedVerification, error: updateError } = await supabaseServer
      .from('creator_verification')
      .upsert({
        creator_id,
        verification_status: status,
        verification_level: status === 'verified' ? verification_level : 'none',
        can_receive_payouts: canReceivePayouts,
        verification_notes: notes,
        verified_by: user.id,
        verified_at: status === 'verified' ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (updateError) throw updateError;

    // If verified, approve all submitted documents
    if (status === 'verified') {
      const { error: docsError } = await supabaseServer
        .from('kyc_documents')
        .update({
          status: 'approved',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('creator_id', creator_id)
        .eq('status', 'pending');

      if (docsError) throw docsError;
    }

    // If rejected, update documents status
    if (status === 'rejected') {
      const { error: docsError } = await supabaseServer
        .from('kyc_documents')
        .update({
          status: 'rejected',
          rejection_reason: notes,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('creator_id', creator_id)
        .eq('status', 'pending');

      if (docsError) throw docsError;
    }

    // Send notification to creator
    const { error: notificationError } = await supabaseServer
      .from('notifications')
      .insert({
        user_id: creator_id,
        type: status === 'verified' ? 'verification_approved' : 'verification_rejected',
        title: status === 'verified' ? '✅ Verification Approved' : '❌ Verification Rejected',
        message: status === 'verified' 
          ? 'Your creator verification has been approved. You can now receive payouts.'
          : `Your creator verification was rejected. Reason: ${notes}`,
        metadata: {
          verification_status: status,
          verification_level,
          admin_notes: notes,
        },
      });

    if (notificationError) {
      console.error('Failed to send notification:', notificationError);
    }

    return res.status(200).json({
      success: true,
      verification: updatedVerification,
      message: `Creator ${status} successfully`,
    });

  } catch (error) {
    console.error('Error updating creator verification:', error);
    return res.status(500).json({ 
      error: 'Failed to update creator verification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});
