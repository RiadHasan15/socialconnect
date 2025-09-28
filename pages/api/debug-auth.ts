import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    res.status(200).json({
      message: 'Test console output on production site:',
      instructions: [
        '1. Visit https://www.tipzoapp.com/feed',
        '2. Open browser console (F12 → Console)',
        '3. Look for these console messages:',
        '   - "🔍 useAuth: Initial auth check..."',
        '   - "👤 useAuth: Initial user found: [email]" OR "❌ useAuth: No initial user found"',
        '   - "🔄 useAuth: Auth state change: [status] [email]"',
        '4. Share all console output that starts with "useAuth:" or "🔍" or "🔄" or "👤" or "❌"',
        '5. Also check if you see any JavaScript errors (red text)',
        '',
        'This will help identify why authentication state is not syncing properly!'
      ]
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
}