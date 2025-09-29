import supabase from '../utils/supabase/client';

// Type-safe wrapper for supabase operations
const supabaseClient = supabase as any;

export interface BannerTemplate {
  id: string;
  name: string;
  description?: string;
  image_url: string;
  thumbnail_url?: string;
  category: string;
  is_free: boolean;
  price_coins: number;
  access_level: 'all' | 'pro' | 'elite' | 'creator';
  created_by?: string;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  download_count: number;
  purchase_count: number;
  created_at: string;
  updated_at: string;
}

export interface BannerCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface UserBannerPurchase {
  id: string;
  user_id: string;
  banner_id: string;
  price_paid: number;
  purchased_at: string;
  banner?: BannerTemplate;
  user?: {
    username: string;
    avatar_url?: string;
  };
}

export class AdminBannerService {
  // Get all banner templates (admin view)
  static async getAllBannerTemplates(includeInactive = false): Promise<BannerTemplate[]> {
    let query = supabase
      .from('banner_templates')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching banner templates:', error);
      throw error;
    }

    return (data || []).map((item: any) => ({
      ...item,
      description: item.description === null ? undefined : item.description,
    }));
  }

  // Get banner templates by category
  static async getBannerTemplatesByCategory(category: string): Promise<BannerTemplate[]> {
    const { data, error } = await supabase
      .from('banner_templates')
      .select('*')
      .eq('category', category)
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching banner templates by category:', error);
      throw error;
    }

    return (data || []).map((item: any) => ({
      ...item,
      description: item.description === null ? undefined : item.description,
    }));
  }

  // Get single banner template
  static async getBannerTemplate(id: string): Promise<BannerTemplate | null> {
    const { data, error } = await supabase
      .from('banner_templates')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching banner template:', error);
      return null;
    }
    if (!data) return null;
    return {
      ...data,
      description: data.description === null ? undefined : data.description,
      thumbnail_url: data.thumbnail_url === null ? undefined : data.thumbnail_url,
      price_coins: data.price_coins === null ? 0 : data.price_coins,
      access_level: data.access_level as 'all' | 'pro' | 'elite' | 'creator',
      created_by: data.created_by === null ? undefined : data.created_by,
      sort_order: data.sort_order === null ? 0 : data.sort_order,
      download_count: data.download_count === null ? 0 : data.download_count,
      purchase_count: data.purchase_count === null ? 0 : data.purchase_count,
      created_at: data.created_at === null ? '' : data.created_at,
      updated_at: data.updated_at === null ? '' : data.updated_at,
    };
  }

  // Create new banner template
  static async createBannerTemplate(template: Partial<BannerTemplate>): Promise<BannerTemplate> {
    const { data: user } = await supabase.auth.getUser();
    
    const { data, error } = await supabaseClient
      .from('banner_templates')
      .insert({
        ...template,
        created_by: user.user?.id
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating banner template:', error);
      throw error;
    }

    if (!data) return data;
    return {
      ...data,
      description: data.description === null ? undefined : data.description,
    };
  }

  // Update banner template
  static async updateBannerTemplate(id: string, updates: Partial<BannerTemplate>): Promise<BannerTemplate> {
    const { data, error } = await supabaseClient
      .from('banner_templates')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating banner template:', error);
      throw error;
    }

    return data;
  }

  // Delete banner template
  static async deleteBannerTemplate(id: string): Promise<void> {
    const { error } = await supabase
      .from('banner_templates')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting banner template:', error);
      throw error;
    }
  }

  // Upload banner image
  static async uploadBannerImage(file: File, filename?: string): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = filename || `banner-${Date.now()}.${fileExt}`;
    const filePath = `banners/${fileName}`;

    const { data, error } = await supabase.storage
      .from('posts') // Using existing bucket
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      console.error('Error uploading banner image:', error);
      throw error;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('posts')
      .getPublicUrl(filePath);

    return publicUrl;
  }

  // Generate thumbnail from banner
  static async generateThumbnail(imageUrl: string): Promise<string> {
    // For now, use the same image as thumbnail
    // In a real implementation, you'd resize the image
    return imageUrl;
  }

  // Get all banner categories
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

    return (data || []).map((item: any) => ({
      ...item,
      description: item.description === null ? undefined : item.description,
    }));
  }

  // Create banner category
  static async createBannerCategory(category: Partial<BannerCategory>): Promise<BannerCategory> {
    const { data, error } = await supabaseClient
      .from('banner_categories')
      .insert(category)
      .select()
      .single();

    if (error) {
      console.error('Error creating banner category:', error);
      throw error;
    }

    return data;
  }

  // Update banner category
  static async updateBannerCategory(id: string, updates: Partial<BannerCategory>): Promise<BannerCategory> {
    const { data, error } = await supabaseClient
      .from('banner_categories')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating banner category:', error);
      throw error;
    }

    return data;
  }

  // Get banner purchases/analytics
  static async getBannerPurchases(bannerId?: string, limit = 50): Promise<UserBannerPurchase[]> {
    let query = supabase
      .from('user_banner_purchases')
      .select(`
        *,
        banner:banner_templates(name, image_url),
        user:profiles(username, avatar_url)
      `)
      .order('purchased_at', { ascending: false })
      .limit(limit);

    if (bannerId) {
      query = query.eq('banner_id', bannerId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching banner purchases:', error);
      throw error;
    }

    return (data || []).map((item: any) => ({
      ...item,
      purchased_at: item.purchased_at === null ? '' : item.purchased_at,
    }));
  }

  // Get banner analytics
  static async getBannerAnalytics() {
    const { data, error } = await supabaseClient
      .from('banner_templates')
      .select('id, name, download_count, purchase_count, is_free, price_coins')
      .eq('is_active', true)
      .order('purchase_count', { ascending: false });

    if (error) {
      console.error('Error fetching banner analytics:', error);
      throw error;
    }

    const bannerData = data as any[] || [];
    const totalDownloads = bannerData.reduce((sum: number, banner: any) => sum + banner.download_count, 0) || 0;
    const totalPurchases = bannerData.reduce((sum: number, banner: any) => sum + banner.purchase_count, 0) || 0;
    const totalRevenue = bannerData.reduce((sum: number, banner: any) => sum + (banner.purchase_count * banner.price_coins), 0) || 0;

    return {
      banners: bannerData,
      totalDownloads,
      totalPurchases,
      totalRevenue,
      totalBanners: bannerData.length || 0
    };
  }

  // Bulk update banner sort order
  static async updateBannerSortOrder(bannerIds: string[]): Promise<void> {
    const updates = bannerIds.map((id, index) => ({
      id,
      sort_order: index
    }));

    for (const update of updates) {
      await supabaseClient
        .from('banner_templates')
        .update({ sort_order: update.sort_order })
        .eq('id', update.id);
    }
  }

  // Duplicate banner template
  static async duplicateBannerTemplate(id: string, newName: string): Promise<BannerTemplate> {
    const original = await this.getBannerTemplate(id);
    if (!original) {
      throw new Error('Banner template not found');
    }

    const { data: user } = await supabase.auth.getUser();

    const duplicate = {
      ...original,
      name: newName,
      created_by: user.user?.id,
      sort_order: 0
    };

    // Remove fields that shouldn't be duplicated
    delete (duplicate as any).id;
    delete (duplicate as any).created_at;
    delete (duplicate as any).updated_at;
    delete (duplicate as any).download_count;
    delete (duplicate as any).purchase_count;

    return this.createBannerTemplate(duplicate);
  }
}

export default AdminBannerService;
