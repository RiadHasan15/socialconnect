import supabase from '../utils/supabase/client';

// Use dynamic typing until tables are created
const dynamicSupabase = supabase as any;

export interface UserAvatarTemplate {
  id: string;
  name: string;
  description?: string;
  image_url: string;
  thumbnail_url?: string;
  category: string;
  price_coins: number;
  price_rubies: number;
  access_level: 'all' | 'pro' | 'elite' | 'creator';
  is_premium: boolean;
  is_featured: boolean;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  download_count: number;
  purchase_count: number;
  hasAccess: boolean;
  isPurchased: boolean;
}

export interface AvatarCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  sort_order: number;
}

export class UserAvatarService {
  // Get available avatars for user (client-side via Supabase session to satisfy RLS)
  static async getUserAvatars(category?: string, featured?: boolean): Promise<UserAvatarTemplate[]> {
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

      // Fetch active avatars
      let avatarsQuery = dynamicSupabase
        .from('avatar_templates')
        .select('*')
        .eq('is_active', true)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });

      if (category && category !== 'all') {
        avatarsQuery = avatarsQuery.eq('category', category);
      }
      if (featured) {
        avatarsQuery = avatarsQuery.eq('is_featured', true);
      }

      const { data: avatars, error: avatarsError } = await avatarsQuery;
      if (avatarsError) {
        console.error('[UserAvatarService] Avatar fetch error:', avatarsError);
        // Fail-soft: return empty list so UI can render and we can debug policies/data
        return [];
      }

      // Fetch user's purchases (RLS allows selecting own rows when authenticated)
      let purchasedIds = new Set<string>();
      if (userId) {
        const { data: purchases, error: purchasesError } = await dynamicSupabase
          .from('user_avatar_purchases')
          .select('avatar_template_id')
          .eq('user_id', userId);
        if (purchasesError) {
          // Non-fatal: treat as no purchases if RLS blocks for some reason
          console.warn('[UserAvatarService] Purchases fetch warning:', purchasesError.message);
        } else if (purchases) {
          purchasedIds = new Set(purchases.map(p => (p as any).avatar_template_id));
        }
      }

      const hasAccess = (avatar: any): boolean => {
        // Free avatars (price_coins = 0 AND price_rubies = 0)
        if (avatar.price_coins === 0 && avatar.price_rubies === 0) return true;
        
        // Already purchased
        if (purchasedIds.has(avatar.id)) return true;
        
        // Access level checks - Pro/Elite users get premium content for free based on access_level
        switch ((avatar.access_level as string) || 'all') {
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

      return (avatars || []).map(a => ({
        id: a.id,
        name: a.name,
        description: a.description,
        image_url: a.image_url,
        thumbnail_url: a.thumbnail_url,
        category: a.category,
        price_coins: a.price_coins || 0,
        price_rubies: a.price_rubies || 0,
        access_level: a.access_level || 'all',
        is_premium: a.is_premium || false,
        is_featured: a.is_featured || false,
        rarity: a.rarity || 'common',
        download_count: a.download_count || 0,
        purchase_count: a.purchase_count || 0,
        hasAccess: hasAccess(a),
        isPurchased: purchasedIds.has(a.id)
      }));
    } catch (error) {
      console.error('[UserAvatarService] Error loading avatars:', error);
      return [];
    }
  }

  // Get categories for avatars
  static async getAvatarCategories(): Promise<AvatarCategory[]> {
    try {
      const { data: categories, error } = await dynamicSupabase
        .from('avatar_categories')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) {
        console.error('[UserAvatarService] Categories fetch error:', error);
        return [];
      }

      return categories || [];
    } catch (error) {
      console.error('[UserAvatarService] Error loading categories:', error);
      return [];
    }
  }

  // Track avatar download
  static async trackDownload(avatarId: string): Promise<void> {
    try {
      const { error } = await dynamicSupabase.rpc('increment_avatar_download', {
        avatar_id: avatarId
      });

      if (error) {
        console.error('[UserAvatarService] Download tracking error:', error);
      }
    } catch (error) {
      console.error('[UserAvatarService] Error tracking download:', error);
    }
  }

  // Download avatar utility
  static downloadAvatar(imageUrl: string, filename: string): void {
    try {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = filename;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('[UserAvatarService] Download error:', error);
    }
  }

  // Apply avatar to profile (if we have this feature)
  static async applyAvatarToProfile(imageUrl: string): Promise<void> {
    try {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;

      if (!userId) {
        throw new Error('User not authenticated');
      }

      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: imageUrl })
        .eq('id', userId);

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error('[UserAvatarService] Error applying avatar:', error);
      throw error;
    }
  }

  // Purchase avatar
  static async purchaseAvatar(avatarId: string, paymentMethod: 'coins' | 'rubies'): Promise<void> {
    try {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;

      if (!userId) {
        throw new Error('User not authenticated');
      }

      // Get avatar details
      const { data: avatar, error: avatarError } = await dynamicSupabase
        .from('avatar_templates')
        .select('*')
        .eq('id', avatarId)
        .single();

      if (avatarError || !avatar) {
        throw new Error('Avatar not found');
      }

      const cost = paymentMethod === 'coins' ? avatar.price_coins : avatar.price_rubies;

      if (cost <= 0) {
        throw new Error('Avatar is free, no purchase required');
      }

      // Check if user has enough currency
      const { data: profile, error: profileError } = await dynamicSupabase
        .from('profiles')
        .select('coin_balance, ruby_balance')
        .eq('id', userId)
        .single();

      if (profileError || !profile) {
        throw new Error('User profile not found');
      }

      const currentBalance = paymentMethod === 'coins' ? profile.coin_balance : profile.ruby_balance;

      if (currentBalance < cost) {
        throw new Error(`Insufficient ${paymentMethod}`);
      }

      // Create purchase record and deduct currency in a transaction
      const { error: transactionError } = await dynamicSupabase.rpc('purchase_avatar', {
        p_user_id: userId,
        p_avatar_id: avatarId,
        p_payment_method: paymentMethod,
        p_cost: cost
      });

      if (transactionError) {
        throw transactionError;
      }
    } catch (error) {
      console.error('[UserAvatarService] Purchase error:', error);
      throw error;
    }
  }
}