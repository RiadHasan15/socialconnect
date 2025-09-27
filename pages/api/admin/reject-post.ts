import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../helpers/_publicConfigs';
import { AdminMessageService } from '../../../helpers/adminMessageService';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { postId, userId, rejectionReason, adminNotes } = req.body;

    // Validate required fields
    if (!postId || !userId || !rejectionReason) {
      return res.status(400).json({ 
        error: 'postId, userId, and rejectionReason are required' 
      });
    }

    // Check if user is admin (you can implement your own admin check here)
    const isAdmin = true; // TODO: Implement proper admin authentication

    if (!isAdmin) {
      return res.status(403).json({ error: 'Unauthorized: Admin access required' });
    }

    // Update post status to rejected
    const { error: postError } = await supabase
      .from('posts')
      .update({ 
        status: 'rejected',
        rejection_reason: rejectionReason,
        admin_notes: adminNotes,
        updated_at: new Date().toISOString()
      })
      .eq('id', postId)
      .eq('user_id', userId);

    if (postError) {
      console.error('Error updating post status:', postError);
      return res.status(500).json({ error: 'Failed to update post status' });
    }

    // Send admin notification
    const success = await AdminMessageService.sendPostRejectionNotification(
      userId,
      postId,
      rejectionReason,
      adminNotes
    );

    if (success) {
      res.status(200).json({ 
        success: true, 
        message: 'Post rejected and notification sent successfully' 
      });
    } else {
      res.status(500).json({ error: 'Failed to send rejection notification' });
    }
  } catch (error) {
    console.error('Error rejecting post:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
