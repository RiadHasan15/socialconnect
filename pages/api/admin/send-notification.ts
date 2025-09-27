import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../helpers/_publicConfigs';
import { AdminMessageService } from '../../../helpers/adminMessageService';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { userId, content, adminData } = req.body;

    // Validate required fields
    if (!userId || !content) {
      return res.status(400).json({ error: 'userId and content are required' });
    }

    // Check if user is admin (you can implement your own admin check here)
    // For now, we'll assume the request is from an authenticated admin
    const isAdmin = true; // TODO: Implement proper admin authentication

    if (!isAdmin) {
      return res.status(403).json({ error: 'Unauthorized: Admin access required' });
    }

    // Send admin notification
    const success = await AdminMessageService.sendAdminNotification(
      userId,
      content,
      adminData || { notification_type: 'general' }
    );

    if (success) {
      res.status(200).json({ success: true, message: 'Admin notification sent successfully' });
    } else {
      res.status(500).json({ error: 'Failed to send admin notification' });
    }
  } catch (error) {
    console.error('Error sending admin notification:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
