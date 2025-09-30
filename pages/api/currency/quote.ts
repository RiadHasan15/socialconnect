import { NextApiRequest, NextApiResponse } from 'next';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { rubies } = req.query;

  if (!rubies || isNaN(Number(rubies))) {
    return res.status(400).json({ error: 'Valid rubies parameter is required' });
  }

  const rubiesToConvert = Number(rubies);

  try {
    const supabase = createRouteHandlerClient({ cookies });
    
    // Get current user (optional for quotes)
    const { data: { user } } = await supabase.auth.getUser();

    // Get active exchange settings
    const { data: settings, error: settingsError } = await (supabase as any)
      .from('exchange_settings')
      .select('*')
      .eq('is_active', true)
      .single();

    if (settingsError || !settings) {
      return res.status(500).json({ error: 'Exchange settings not available' });
    }

    // Calculate gold estimate
    let goldEstimate = 0;
    if (settings.mode === 'percent') {
      goldEstimate = Math.floor(rubiesToConvert * settings.percent_rate);
    } else {
      goldEstimate = Math.floor((rubiesToConvert / settings.base_rubies) * settings.gold_per_base);
    }

    const effectiveRateGoldPer1000 = settings.mode === 'percent' 
      ? Math.floor(1000 * settings.percent_rate)
      : Math.floor((1000 / settings.base_rubies) * settings.gold_per_base);

    // Get daily cap remaining if user is authenticated
    let remainingDailyCap = settings.max_rubies_per_day;
    if (user) {
      const today = new Date().toISOString().split('T')[0];
      const { data: dailyData } = await (supabase as any)
        .from('user_conversion_daily')
        .select('rubies_converted')
        .eq('user_id', user.id)
        .eq('date', today)
        .single();

      const todayConverted = dailyData?.rubies_converted || 0;
      remainingDailyCap = settings.max_rubies_per_day - todayConverted;
    }

    res.status(200).json({
      mode: settings.mode,
      rubies_to_convert: rubiesToConvert,
      gold_estimate: goldEstimate,
      effective_rate_gold_per_1000: effectiveRateGoldPer1000,
      min_rubies: settings.min_rubies_per_conversion,
      max_rubies_today: settings.max_rubies_per_day,
      remaining_daily_cap: remainingDailyCap,
      settings_snapshot: {
        mode: settings.mode,
        base_rubies: settings.base_rubies,
        gold_per_base: settings.gold_per_base,
        percent_rate: settings.percent_rate
      }
    });

  } catch (error) {
    console.error('Currency quote error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}