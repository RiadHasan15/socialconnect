import { NextApiRequest, NextApiResponse } from 'next';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { rubies_to_convert } = req.body;

  if (!rubies_to_convert || typeof rubies_to_convert !== 'number' || rubies_to_convert <= 0) {
    return res.status(400).json({ error: 'Valid rubies_to_convert amount is required' });
  }

  try {
    const supabase = createRouteHandlerClient({ cookies });
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Get active exchange settings
    const { data: settings, error: settingsError } = await (supabase as any)
      .from('exchange_settings')
      .select('*')
      .eq('is_active', true)
      .single();

    if (settingsError || !settings) {
      return res.status(500).json({ error: 'Exchange settings not available' });
    }

    // Check minimum conversion amount
    if (rubies_to_convert < settings.min_rubies_per_conversion) {
      return res.status(400).json({ 
        error: `Minimum conversion amount is ${settings.min_rubies_per_conversion} rubies`,
        min_rubies: settings.min_rubies_per_conversion
      });
    }

    // Get user's current balance
    const { data: balance, error: balanceError } = await (supabase as any)
      .from('currencies_balance')
      .select('*')
      .eq('user_id', user.id)
      .single();

    const currentRubies = balance?.rubies || 0;

    // Check if user has enough rubies
    if (currentRubies < rubies_to_convert) {
      return res.status(400).json({ 
        error: 'Insufficient rubies',
        current_rubies: currentRubies,
        requested: rubies_to_convert
      });
    }

    // Check daily conversion limit
    const today = new Date().toISOString().split('T')[0];
    const { data: dailyData, error: dailyError } = await (supabase as any)
      .from('user_conversion_daily')
      .select('rubies_converted')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();

    const todayConverted = dailyData?.rubies_converted || 0;
    const remainingDaily = settings.max_rubies_per_day - todayConverted;

    if (rubies_to_convert > remainingDaily) {
      return res.status(400).json({ 
        error: 'Daily conversion limit exceeded',
        remaining_today: remainingDaily,
        requested: rubies_to_convert
      });
    }

    // Calculate gold amount
    let goldAmount = 0;
    if (settings.mode === 'percent') {
      goldAmount = Math.floor(rubies_to_convert * settings.percent_rate);
    } else {
      goldAmount = Math.floor((rubies_to_convert / settings.base_rubies) * settings.gold_per_base);
    }

    if (goldAmount <= 0) {
      return res.status(400).json({ 
        error: 'Conversion would result in 0 gold. Try a larger amount.',
        gold_estimate: goldAmount
      });
    }

    // Execute conversion using database transaction
    const { data: conversionResult, error: conversionError } = await (supabase as any)
      .rpc('execute_ruby_conversion', {
        p_user_id: user.id,
        p_rubies_to_convert: rubies_to_convert,
        p_gold_amount: goldAmount,
        p_settings_snapshot: settings,
        p_conversion_date: today
      });

    if (conversionError) {
      console.error('Conversion failed:', conversionError);
      return res.status(500).json({ error: 'Conversion failed' });
    }

    // Get updated balances
    const { data: newBalance, error: newBalanceError } = await (supabase as any)
      .from('currencies_balance')
      .select('*')
      .eq('user_id', user.id)
      .single();

    const effectiveRate = settings.mode === 'percent' 
      ? Math.floor(1000 * settings.percent_rate)
      : Math.floor((1000 / settings.base_rubies) * settings.gold_per_base);

    res.status(200).json({
      success: true,
      rubies_spent: rubies_to_convert,
      gold_received: goldAmount,
      new_balances: newBalance || {
        user_id: user.id,
        rubies: currentRubies - rubies_to_convert,
        gold: (balance?.gold || 0) + goldAmount,
        updated_at: new Date().toISOString()
      },
      effective_rate_gold_per_1000: effectiveRate,
      transaction_ids: conversionResult?.transaction_ids || []
    });

  } catch (error) {
    console.error('Currency conversion error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}