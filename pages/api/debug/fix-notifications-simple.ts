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

    console.log('🔍 Debug: Starting simple notification fix...');

    // Check if notifications table exists and is accessible
    const { data: tableCheck, error: tableError } = await supabaseServer
      .from('notifications')
      .select('id')
      .limit(1);

    if (tableError) {
      console.error('❌ Table access error:', tableError);
      return res.status(500).json({ 
        error: 'Cannot access notifications table', 
        details: tableError.message 
      });
    }

    console.log('✅ Notifications table accessible');

    // Find tip notifications with dollar signs
    const { data: notifications, error: fetchError } = await supabaseServer
      .from('notifications')
      .select('id, content, user_id, created_at')
      .eq('type', 'tip')
      .like('content', '%$%');

    if (fetchError) {
      console.error('❌ Fetch error:', fetchError);
      return res.status(500).json({ 
        error: 'Failed to fetch notifications', 
        details: fetchError.message 
      });
    }

    console.log('📋 Found notifications:', notifications?.length || 0);

    if (!notifications || notifications.length === 0) {
      return res.status(200).json({ 
        message: 'No tip notifications with dollar signs found',
        updated: 0,
        total_found: 0
      });
    }

    // Update each notification
    let updatedCount = 0;
    const updateResults: Array<{id: any, success: boolean, error?: any, original?: any, updated?: any}> = [];

    for (const notification of notifications) {
      try {
        // Extract amount from content (e.g., "innocentcity tipped you $25" -> "25")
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
                currency: 'GBP',
                original_amount: coinAmount,
                gbp_amount: parseFloat(gbpAmount),
                updated_at: new Date().toISOString()
              }
            })
            .eq('id', notification.id);

          if (updateError) {
            console.error('❌ Update error for notification', notification.id, ':', updateError);
            updateResults.push({
              id: notification.id,
              success: false,
              error: updateError.message
            });
          } else {
            updatedCount++;
            updateResults.push({
              id: notification.id,
              success: true,
              original: notification.content,
              updated: newContent
            });
          }
        }
      } catch (error) {
        console.error('❌ Error processing notification', notification.id, ':', error);
        updateResults.push({
          id: notification.id,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    console.log('✅ Update complete. Updated:', updatedCount, 'of', notifications.length);

    return res.status(200).json({
      success: true,
      message: `Updated ${updatedCount} notifications to use GBP currency`,
      updated: updatedCount,
      total_found: notifications.length,
      details: updateResults
    });

  } catch (error) {
    console.error('❌ Unexpected error in fix-notifications-simple:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}
