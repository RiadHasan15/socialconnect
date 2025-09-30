import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { AutomatedQuestService } from '../../helpers/automatedQuestService';

// Initialize Supabase client with service role key
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get unprocessed quest triggers
    const { data: triggers, error } = await supabase
      .from('quest_triggers')
      .select('*')
      .is('processed_at', null)
      .order('created_at', { ascending: true })
      .limit(100);

    if (error) {
      console.error('Error fetching quest triggers:', error);
      return res.status(500).json({ error: 'Failed to fetch quest triggers' });
    }

    let processed = 0;
    
    for (const trigger of triggers || []) {
      try {
        switch (trigger.trigger_type) {
          case 'profile_update':
            await AutomatedQuestService.processProfileCompletionQuest(trigger.user_id);
            break;
          default:
            console.log(`Unknown trigger type: ${trigger.trigger_type}`);
        }

        // Mark trigger as processed
        await supabase
          .from('quest_triggers')
          .update({ processed_at: new Date().toISOString() })
          .eq('id', trigger.id);

        processed++;
      } catch (error) {
        console.error(`Error processing trigger ${trigger.id}:`, error);
        // Continue processing other triggers even if one fails
      }
    }

    return res.status(200).json({ 
      message: `Processed ${processed} quest triggers`,
      processed 
    });
  } catch (error) {
    console.error('Error in process-quest-triggers:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}