import supabase from '../utils/supabase/client';

export interface UserBannerTemplate {
  id: string;
  name: string;
  description?: string;
  image_url: string;
  thumbnail_url?: string;
  category: string;
  is_free: boolean;
  price_coins: number;
  access_level: 'all' | 'pro' | 'elite' | 'creator';
  is_featured: boolean;
  download_count: number;
  purchase_count: number;
  hasAccess: boolean;
  isPurchased: boolean;
}

export interface BannerCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  sort_order: number;
}

export class UserBannerService {
  // Get available banners for user (client-side via Supabase session to satisfy RLS)
  static async getUserBanners(category?: string, featured?: boolean): Promise<UserBannerTemplate[]> {
    try {
      // Current user and plan (for access-level checks)
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id || null;

      let userPlan: string | undefined;
      if (userId) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('plan, is_creator')
          .eq('id', userId)
          .single();
        userPlan = ((profile as any)?.plan as string | undefined)?.toLowerCase();
      }

      // Fetch active banners
      let bannersQuery = supabase
        .from('banner_templates')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (category && category !== 'all') {
        bannersQuery = bannersQuery.eq('category', category);
      }
      if (featured) {
        bannersQuery = bannersQuery.eq('is_featured', true);
      }

      const { data: banners, error: bannersError } = await bannersQuery;
      if (bannersError) {
        console.error('[UserBannerService] Banner fetch error:', bannersError);
        // Fail-soft: return empty list so UI can render and we can debug policies/data
        return [];
      }

      // Fetch user's purchases (RLS allows selecting own rows when authenticated)
      let purchasedIds = new Set<string>();
      if (userId) {
        const { data: purchases, error: purchasesError } = await supabase
          .from('user_banner_purchases')
          .select('banner_id')
          .eq('user_id', userId);
        if (purchasesError) {
          // Non-fatal: treat as no purchases if RLS blocks for some reason
          console.warn('[UserBannerService] Purchases fetch warning:', purchasesError.message);
        } else if (purchases) {
          purchasedIds = new Set(purchases.map(p => (p as any).banner_id));
        }
      }

      const hasAccess = (banner: any): boolean => {
        if (banner.is_free) return true;
        if (purchasedIds.has(banner.id)) return true;
        switch ((banner.access_level as string) || 'all') {
          case 'all':
            return true;
          case 'pro':
            return ['pro', 'elite', 'creator'].includes(userPlan || '');
          case 'elite':
            return ['elite', 'creator'].includes(userPlan || '');
          case 'creator':
            return (userPlan || '') === 'creator';
          default:
            return false;
        }
      };

      return (banners || []).map(b => ({
        ...(b as any),
        hasAccess: hasAccess(b),
        isPurchased: purchasedIds.has((b as any).id),
      })) as unknown as UserBannerTemplate[];
    } catch (error) {
      console.error('Error fetching user banners:', error);
      throw error;
    }
  }

  // Purchase a banner
  static async purchaseBanner(bannerId: string): Promise<{ success: boolean; message: string; newBalance?: number }> {
    try {
      const response = await fetch('/api/banners/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ bannerId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to purchase banner');
      }

      return data;
    } catch (error) {
      console.error('Error purchasing banner:', error);
      throw error;
    }
  }

  // Track banner download
  static async trackDownload(bannerId: string): Promise<void> {
    try {
      await (supabase as any).rpc('track_banner_download', { banner_id: bannerId } as any);
    } catch (error) {
      console.error('Error tracking banner download:', error);
      // Don't throw error for tracking, as it's not critical
    }
  }

  // Get banner categories
  static async getBannerCategories(): Promise<BannerCategory[]> {
    const { data, error } = await supabase
      .from('banner_categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      console.error('Error fetching banner categories:', error);
      throw error;
    }

    return (data || []).map((c) => ({
      ...c,
      description: c.description ?? undefined,
      icon: c.icon ?? undefined,
      sort_order: c.sort_order ?? 0,
      created_at: c.created_at ?? undefined
    }));
  }

  // Apply banner to user profile
  static async applyBannerToProfile(bannerUrl: string): Promise<void> {
    const { data: user } = await supabase.auth.getUser();
    
    if (!user.user) {
      throw new Error('User not authenticated');
    }

    const { error } = await (supabase as any)
      .from('profiles')
      .update({ banner_url: bannerUrl } as any)
      .eq('id', user.user.id);

    if (error) {
      console.error('Error applying banner to profile:', error);
      throw error;
    }
  }

  // Check if user has access to a banner
  static async checkBannerAccess(bannerId: string): Promise<boolean> {
    const { data: user } = await supabase.auth.getUser();
    
    if (!user.user) {
      return false;
    }

    const { data, error } = await (supabase as any)
      .rpc('get_user_banner_access', {
        user_id: user.user.id,
        banner_id: bannerId
      } as any);    if (error) {
      console.error('Error checking banner access:', error);
      return false;
    }

    return data || false;
  }

  // Get user's purchased banners
  static async getUserPurchasedBanners(): Promise<UserBannerTemplate[]> {
    const { data: user } = await supabase.auth.getUser();
    
    if (!user.user) {
      return [];
    }

    const { data, error } = await supabase
      .from('user_banner_purchases')
      .select(`
        banner_id,
        banner:banner_templates(*)
      `)
      .eq('user_id', user.user.id);

    if (error) {
      console.error('Error fetching user purchased banners:', error);
      throw error;
    }

    return data?.map(purchase => ({
      ...(purchase as any).banner,
      hasAccess: true,
      isPurchased: true
    } as unknown as UserBannerTemplate)) || [];
  }

  // Download banner (for templates)
  static downloadBanner(imageUrl: string, filename: string): void {
    try {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = filename;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error downloading banner:', error);
      throw new Error('Failed to download banner');
    }
  }
}

export default UserBannerService;
