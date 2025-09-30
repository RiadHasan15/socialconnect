import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Return static conversion rates for now
    const conversionRates = {
      ruby_to_coins: {
        rate: 10, // 10 rubies = 1 coin
        minimum_rubies: 100,
        maximum_rubies: 10000
      },
      coins_to_ruby: {
        rate: 0.1, // 1 coin = 0.1 rubies (not typically used)
        minimum_coins: 1,
        maximum_coins: 1000
      },
      promotional_rates: {
        bonus_multiplier: 1.0, // No bonus currently
        weekend_bonus: false,
        holiday_bonus: false
      },
      fees: {
        conversion_fee_percentage: 0, // No fees currently
        minimum_fee: 0
      }
    };

    return res.json(conversionRates);

  } catch (error) {
    console.error('Error getting conversion rates:', error);
    return res.status(500).json({ error: 'Failed to get conversion rates' });
  }
}