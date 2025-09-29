import { NextApiRequest, NextApiResponse } from 'next';
import { withAuth } from '../../../helpers/apiAuth';
import supabase from '../../../utils/supabase/client';

async function handler(req: NextApiRequest, res: NextApiResponse, { user }: any) {
  if (req.method === 'GET') {
    try {
      const { category, featured } = req.query;

      let query = supabase
        .from('banner_templates')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (category && category !== 'all') {
        const categoryValue = Array.isArray(category) ? category[0] : category;
        query = query.eq('category', categoryValue);
      }

      if (featured === 'true') {
        query = query.eq('is_featured', true);
      }

      const { data: banners, error } = await query;

      if (error) {
        console.error('Error fetching banners:', error);
        return res.status(500).json({ error: 'Failed to fetch banners' });
      }

      // Get user's purchases
      const { data: purchases, error: purchasesError } = await supabase
        .from('user_banner_purchases')
        .select('banner_id')
        .eq('user_id', user.id);

      if (purchasesError) {
        console.error('Error fetching user purchases:', purchasesError);
        return res.status(500).json({ error: 'Failed to fetch user purchases' });
      }

      const purchasedBannerIds = new Set(purchases?.map(p => (p as any).banner_id) || []);

      // Add access information to each banner
      const bannersWithAccess = banners?.map(banner => {
        const hasAccess = (banner as any).is_free || 
                         purchasedBannerIds.has((banner as any).id) ||
                         checkAccessLevel(user, (banner as any).access_level);

        return {
          ...(banner as any),
          hasAccess,
          isPurchased: purchasedBannerIds.has((banner as any).id)
        };
      });

      return res.status(200).json({ banners: bannersWithAccess });
    } catch (error) {
      console.error('Unexpected error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

function checkAccessLevel(user: any, accessLevel: string): boolean {
  switch (accessLevel) {
    case 'all':
      return true;
    case 'pro':
      return ['pro', 'elite', 'creator'].includes(user.plan?.toLowerCase());
    case 'elite':
      return ['elite', 'creator'].includes(user.plan?.toLowerCase());
    case 'creator':
      return user.plan?.toLowerCase() === 'creator' || user.is_creator;
    default:
      return false;
  }
}

export default withAuth(handler);
