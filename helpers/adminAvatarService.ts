import supabase from '../utils/supabase/client';

// Use dynamic typing until tables are created
const dynamicSupabase = supabase as any;

export interface AvatarTemplate {
  id: string;
  name: string;
  description: string;
  image_url: string;
  thumbnail_url: string;
  category: string;
  tags: string;
  price_coins: number;
  price_rubies: number;
  is_premium: boolean;
  is_featured: boolean;
  is_active: boolean;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  download_count: number;
  purchase_count: number;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface AvatarCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export class AdminAvatarService {
  static async getAvatarTemplates(): Promise<AvatarTemplate[]> {
    try {
      const { data, error } = await dynamicSupabase
        .from('avatar_templates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching avatar templates:', error);
      throw error;
    }
  }

  // Alias for getAvatarTemplates to maintain compatibility
  static async getAvatars(): Promise<AvatarTemplate[]> {
    return this.getAvatarTemplates();
  }

  // Alias for getAvatarCategories to maintain compatibility
  static async getCategories(): Promise<AvatarCategory[]> {
    return this.getAvatarCategories();
  }

  static async getAvatarCategories(): Promise<AvatarCategory[]> {
    try {
      const { data, error } = await dynamicSupabase
        .from('avatar_categories')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching avatar categories:', error);
      throw error;
    }
  }

  static async createAvatarTemplate(avatarData: Partial<AvatarTemplate>): Promise<AvatarTemplate> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error('Not authenticated');

      const insertData = {
        ...avatarData,
        created_by: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await dynamicSupabase
        .from('avatar_templates')
        .insert([insertData])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating avatar template:', error);
      throw error;
    }
  }

  static async updateAvatarTemplate(id: string, updates: Partial<AvatarTemplate>): Promise<AvatarTemplate> {
    try {
      const updateData = {
        ...updates,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await dynamicSupabase
        .from('avatar_templates')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating avatar template:', error);
      throw error;
    }
  }

  static async deleteAvatarTemplate(id: string): Promise<void> {
    try {
      const { error } = await dynamicSupabase
        .from('avatar_templates')
        .delete()
        .eq('id', id);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting avatar template:', error);
      throw error;
    }
  }

  static async duplicateAvatarTemplate(id: string, newName: string): Promise<AvatarTemplate> {
    try {
      const { data: original, error: fetchError } = await dynamicSupabase
        .from('avatar_templates')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchError) throw fetchError;

      const { id: originalId, created_at, updated_at, ...templateData } = original;
      
      return await this.createAvatarTemplate({
        ...templateData,
        name: newName,
        is_featured: false
      });
    } catch (error) {
      console.error('Error duplicating avatar template:', error);
      throw error;
    }
  }

  static async uploadAvatarImage(file: File): Promise<string> {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `avatar-${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await dynamicSupabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = dynamicSupabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      return data.publicUrl;
    } catch (error) {
      console.error('Error uploading avatar image:', error);
      throw error;
    }
  }

  static async createAvatarCategory(categoryData: Partial<AvatarCategory>): Promise<AvatarCategory> {
    try {
      const insertData = {
        ...categoryData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await dynamicSupabase
        .from('avatar_categories')
        .insert([insertData])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating avatar category:', error);
      throw error;
    }
  }

  static async updateAvatarCategory(id: string, updates: Partial<AvatarCategory>): Promise<AvatarCategory> {
    try {
      const updateData = {
        ...updates,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await dynamicSupabase
        .from('avatar_categories')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating avatar category:', error);
      throw error;
    }
  }

  static async deleteAvatarCategory(id: string): Promise<void> {
    try {
      const { error } = await dynamicSupabase
        .from('avatar_categories')
        .delete()
        .eq('id', id);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting avatar category:', error);
      throw error;
    }
  }

  static async getAvatarAnalytics(): Promise<any> {
    try {
      // Get basic stats
      const { data: avatars, error: avatarsError } = await dynamicSupabase
        .from('avatar_templates')
        .select('id, name, download_count, purchase_count, price_coins, price_rubies');

      if (avatarsError) throw avatarsError;

      const totalAvatars = avatars?.length || 0;
      const totalDownloads = avatars?.reduce((sum, avatar) => sum + (avatar.download_count || 0), 0) || 0;
      const totalPurchases = avatars?.reduce((sum, avatar) => sum + (avatar.purchase_count || 0), 0) || 0;
      const totalRevenue = avatars?.reduce((sum, avatar) => 
        sum + ((avatar.purchase_count || 0) * (avatar.price_coins || 0)), 0) || 0;

      return {
        totalAvatars,
        totalDownloads,
        totalPurchases,
        totalRevenue,
        avatars: avatars || []
      };
    } catch (error) {
      console.error('Error fetching avatar analytics:', error);
      throw error;
    }
  }

  static async incrementDownloadCount(id: string): Promise<void> {
    try {
      const { error } = await dynamicSupabase
        .rpc('increment_avatar_downloads', { avatar_id: id });

      if (error) throw error;
    } catch (error) {
      console.error('Error incrementing download count:', error);
      throw error;
    }
  }

  static async incrementPurchaseCount(id: string): Promise<void> {
    try {
      const { error } = await dynamicSupabase
        .rpc('increment_avatar_purchases', { avatar_id: id });

      if (error) throw error;
    } catch (error) {
      console.error('Error incrementing purchase count:', error);
      throw error;
    }
  }

  // Additional methods for AdminAvatarManagement compatibility
  static async getAnalytics() {
    return this.getAvatarAnalytics();
  }

  static async createAvatar(avatarData: Partial<AvatarTemplate>): Promise<AvatarTemplate> {
    return this.createAvatarTemplate(avatarData);
  }

  static async updateAvatar(id: string, updates: Partial<AvatarTemplate>): Promise<AvatarTemplate> {
    return this.updateAvatarTemplate(id, updates);
  }

  static async deleteAvatar(id: string): Promise<void> {
    return this.deleteAvatarTemplate(id);
  }
}

export default AdminAvatarService;