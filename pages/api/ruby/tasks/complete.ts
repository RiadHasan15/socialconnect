import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Get user from auth header
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.split(' ')[1];
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  try {
    const { task_id, ruby_reward } = req.body;

    if (!task_id) {
      return res.status(400).json({ error: 'Task ID is required' });
    }

    const reward = ruby_reward || 50;

    // Get or create ruby balance
    let { data: balance, error: balanceError } = await supabase
      .from('ruby_balances')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (balanceError || !balance) {
      // Create new balance if it doesn't exist
      const { data: newBalance, error: createError } = await supabase
        .from('ruby_balances')
        .insert({
          user_id: user.id,
          balance: reward,
          total_earned: reward
        })
        .select()
        .single();

      if (createError) {
        return res.status(500).json({ error: createError.message });
      }
      
      balance = newBalance;
    } else {
      // Update existing balance
      const { data: updatedBalance, error: updateError } = await supabase
        .from('ruby_balances')
        .update({
          balance: balance.balance + reward,
          total_earned: balance.total_earned + reward,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .select()
        .single();

      if (updateError) {
        return res.status(500).json({ error: updateError.message });
      }

      balance = updatedBalance;
    }

    return res.json({
      message: 'Task completed successfully',
      task_id,
      ruby_reward: reward,
      new_balance: balance.balance,
      total_earned: balance.total_earned,
      completed_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error completing task:', error);
    return res.status(500).json({ error: 'Failed to complete task' });
  }
}