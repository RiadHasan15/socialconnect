import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseServer } from '../../../helpers/supabaseServer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    if (!supabaseServer) {
      return res.status(500).json({ error: 'Supabase server not configured' });
    }

    // Find all tip notifications that have dollar signs
    const { data: notifications, error: fetchError } = await supabaseServer
      .from('notifications')
      .select('id, content, metadata')
      .eq('type', 'tip')
      .like('content', '%$%');

    if (fetchError) {
      console.error('Error fetching notifications:', fetchError);
      return res.status(500).json({ error: 'Failed to fetch notifications' });
    }

    if (!notifications || notifications.length === 0) {
      return res.status(200).json({ 
        message: 'No tip notifications with dollar signs found',
        updated: 0
      });
    }

    // Update each notification to use GBP
    let updatedCount = 0;
    for (const notification of notifications) {
      // Extract the amount from the content (e.g., "innocentcity tipped you $25" -> "25")
      const dollarMatch = notification.content.match(/\$(\d+)/);
      if (dollarMatch) {
        const coinAmount = parseInt(dollarMatch[1]);
        const gbpAmount = (coinAmount * 0.0095).toFixed(2);
        
        // Replace $X with £X.XX
        const newContent = notification.content.replace(/\$\d+/, `£${gbpAmount}`);
        
        const { error: updateError } = await supabaseServer
          .from('notifications')
          .update({ 
            content: newContent,
            metadata: {
              ...notification.metadata,
              currency: 'GBP',
              original_amount: coinAmount,
              gbp_amount: parseFloat(gbpAmount)
            }
          })
          .eq('id', notification.id);

        if (updateError) {
          console.error('Error updating notification:', updateError);
        } else {
          updatedCount++;
        }
      }
    }

    return res.status(200).json({
      message: `Updated ${updatedCount} notifications to use GBP currency`,
      updated: updatedCount,
      total_found: notifications.length
    });

  } catch (error) {
    console.error('Error in fix-notification-currency:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
