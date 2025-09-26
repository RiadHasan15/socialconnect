import { supabaseServer } from './supabaseServer';

export interface PrivacySettings {
  id: string;
  userId: string;
  profileVisibility: 'public' | 'friends' | 'private';
  showEmail: boolean;
  showPhone: boolean;
  showLocation: boolean;
  showBirthday: boolean;
  allowMessages: 'everyone' | 'friends' | 'none';
  allowFriendRequests: boolean;
  showOnlineStatus: boolean;
  showLastSeen: boolean;
  allowTagging: boolean;
  allowComments: 'everyone' | 'friends' | 'none';
  allowShares: 'everyone' | 'friends' | 'none';
  showInSearch: boolean;
  allowDataCollection: boolean;
  allowAnalytics: boolean;
  allowMarketing: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ContentPrivacySettings {
  id: string;
  userId: string;
  defaultPostVisibility: 'public' | 'friends' | 'private';
  allowComments: boolean;
  allowShares: boolean;
  allowReactions: boolean;
  showInFeed: boolean;
  allowTagging: boolean;
  createdAt: string;
  updatedAt: string;
}

export class PrivacySettingsService {
  // Get user's privacy settings
  static async getPrivacySettings(userId: string): Promise<PrivacySettings | null> {
    if (!supabaseServer) return null;

    const { data, error } = await supabaseServer
      .from('privacy_settings')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      // Return default settings if none exist
      return this.getDefaultPrivacySettings(userId);
    }

    return {
      id: data.id,
      userId: data.user_id,
      profileVisibility: data.profile_visibility,
      showEmail: data.show_email,
      showPhone: data.show_phone,
      showLocation: data.show_location,
      showBirthday: data.show_birthday,
      allowMessages: data.allow_messages,
      allowFriendRequests: data.allow_friend_requests,
      showOnlineStatus: data.show_online_status,
      showLastSeen: data.show_last_seen,
      allowTagging: data.allow_tagging,
      allowComments: data.allow_comments,
      allowShares: data.allow_shares,
      showInSearch: data.show_in_search,
      allowDataCollection: data.allow_data_collection,
      allowAnalytics: data.allow_analytics,
      allowMarketing: data.allow_marketing,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  // Update user's privacy settings
  static async updatePrivacySettings(
    userId: string,
    settings: Partial<Omit<PrivacySettings, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<PrivacySettings> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const updateData = {
      ...settings,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabaseServer
      .from('privacy_settings')
      .upsert({
        user_id: userId,
        profile_visibility: updateData.profileVisibility,
        show_email: updateData.showEmail,
        show_phone: updateData.showPhone,
        show_location: updateData.showLocation,
        show_birthday: updateData.showBirthday,
        allow_messages: updateData.allowMessages,
        allow_friend_requests: updateData.allowFriendRequests,
        show_online_status: updateData.showOnlineStatus,
        show_last_seen: updateData.showLastSeen,
        allow_tagging: updateData.allowTagging,
        allow_comments: updateData.allowComments,
        allow_shares: updateData.allowShares,
        show_in_search: updateData.showInSearch,
        allow_data_collection: updateData.allowDataCollection,
        allow_analytics: updateData.allowAnalytics,
        allow_marketing: updateData.allowMarketing,
        updated_at: updateData.updated_at
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      userId: data.user_id,
      profileVisibility: data.profile_visibility,
      showEmail: data.show_email,
      showPhone: data.show_phone,
      showLocation: data.show_location,
      showBirthday: data.show_birthday,
      allowMessages: data.allow_messages,
      allowFriendRequests: data.allow_friend_requests,
      showOnlineStatus: data.show_online_status,
      showLastSeen: data.show_last_seen,
      allowTagging: data.allow_tagging,
      allowComments: data.allow_comments,
      allowShares: data.allow_shares,
      showInSearch: data.show_in_search,
      allowDataCollection: data.allow_data_collection,
      allowAnalytics: data.allow_analytics,
      allowMarketing: data.allow_marketing,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  // Get default privacy settings
  private static getDefaultPrivacySettings(userId: string): PrivacySettings {
    return {
      id: crypto.randomUUID(),
      userId,
      profileVisibility: 'public',
      showEmail: false,
      showPhone: false,
      showLocation: false,
      showBirthday: false,
      allowMessages: 'friends',
      allowFriendRequests: true,
      showOnlineStatus: true,
      showLastSeen: true,
      allowTagging: true,
      allowComments: 'everyone',
      allowShares: 'everyone',
      showInSearch: true,
      allowDataCollection: true,
      allowAnalytics: true,
      allowMarketing: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  // Check if user can view another user's profile
  static async canViewProfile(viewerId: string, targetId: string): Promise<boolean> {
    if (viewerId === targetId) return true;

    const settings = await this.getPrivacySettings(targetId);
    if (!settings) return true; // Default to public if no settings

    switch (settings.profileVisibility) {
      case 'public':
        return true;
      case 'friends':
        return await this.areFriends(viewerId, targetId);
      case 'private':
        return false;
      default:
        return true;
    }
  }

  // Check if user can send messages to another user
  static async canSendMessage(senderId: string, recipientId: string): Promise<boolean> {
    if (senderId === recipientId) return false;

    const settings = await this.getPrivacySettings(recipientId);
    if (!settings) return true; // Default to allowing messages

    switch (settings.allowMessages) {
      case 'everyone':
        return true;
      case 'friends':
        return await this.areFriends(senderId, recipientId);
      case 'none':
        return false;
      default:
        return true;
    }
  }

  // Check if user can comment on another user's content
  static async canComment(commenterId: string, contentOwnerId: string): Promise<boolean> {
    if (commenterId === contentOwnerId) return true;

    const settings = await this.getPrivacySettings(contentOwnerId);
    if (!settings) return true; // Default to allowing comments

    switch (settings.allowComments) {
      case 'everyone':
        return true;
      case 'friends':
        return await this.areFriends(commenterId, contentOwnerId);
      case 'none':
        return false;
      default:
        return true;
    }
  }

  // Check if user can share another user's content
  static async canShare(sharerId: string, contentOwnerId: string): Promise<boolean> {
    if (sharerId === contentOwnerId) return true;

    const settings = await this.getPrivacySettings(contentOwnerId);
    if (!settings) return true; // Default to allowing shares

    switch (settings.allowShares) {
      case 'everyone':
        return true;
      case 'friends':
        return await this.areFriends(sharerId, contentOwnerId);
      case 'none':
        return false;
      default:
        return true;
    }
  }

  // Check if two users are friends
  private static async areFriends(userId1: string, userId2: string): Promise<boolean> {
    if (!supabaseServer) return false;

    const { data, error } = await supabaseServer
      .from('follows')
      .select('id')
      .eq('follower_id', userId1)
      .eq('following_id', userId2)
      .eq('status', 'accepted')
      .single();

    return !error && !!data;
  }

  // Get content privacy settings
  static async getContentPrivacySettings(userId: string): Promise<ContentPrivacySettings | null> {
    if (!supabaseServer) return null;

    const { data, error } = await supabaseServer
      .from('content_privacy_settings')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      return this.getDefaultContentPrivacySettings(userId);
    }

    return {
      id: data.id,
      userId: data.user_id,
      defaultPostVisibility: data.default_post_visibility,
      allowComments: data.allow_comments,
      allowShares: data.allow_shares,
      allowReactions: data.allow_reactions,
      showInFeed: data.show_in_feed,
      allowTagging: data.allow_tagging,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  // Update content privacy settings
  static async updateContentPrivacySettings(
    userId: string,
    settings: Partial<Omit<ContentPrivacySettings, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<ContentPrivacySettings> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const updateData = {
      ...settings,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabaseServer
      .from('content_privacy_settings')
      .upsert({
        user_id: userId,
        default_post_visibility: updateData.defaultPostVisibility,
        allow_comments: updateData.allowComments,
        allow_shares: updateData.allowShares,
        allow_reactions: updateData.allowReactions,
        show_in_feed: updateData.showInFeed,
        allow_tagging: updateData.allowTagging,
        updated_at: updateData.updated_at
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      userId: data.user_id,
      defaultPostVisibility: data.default_post_visibility,
      allowComments: data.allow_comments,
      allowShares: data.allow_shares,
      allowReactions: data.allow_reactions,
      showInFeed: data.show_in_feed,
      allowTagging: data.allow_tagging,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  // Get default content privacy settings
  private static getDefaultContentPrivacySettings(userId: string): ContentPrivacySettings {
    return {
      id: crypto.randomUUID(),
      userId,
      defaultPostVisibility: 'public',
      allowComments: true,
      allowShares: true,
      allowReactions: true,
      showInFeed: true,
      allowTagging: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  // Apply privacy settings to user data
  static async applyPrivacySettings(
    userId: string,
    targetUserId: string,
    userData: any
  ): Promise<any> {
    const settings = await this.getPrivacySettings(targetUserId);
    if (!settings) return userData;

    const filteredData = { ...userData };

    // Hide email if not allowed
    if (!settings.showEmail) {
      delete filteredData.email;
    }

    // Hide phone if not allowed
    if (!settings.showPhone) {
      delete filteredData.phone;
    }

    // Hide location if not allowed
    if (!settings.showLocation) {
      delete filteredData.location;
    }

    // Hide birthday if not allowed
    if (!settings.showBirthday) {
      delete filteredData.birthday;
    }

    // Hide online status if not allowed
    if (!settings.showOnlineStatus) {
      delete filteredData.online_status;
    }

    // Hide last seen if not allowed
    if (!settings.showLastSeen) {
      delete filteredData.last_seen;
    }

    return filteredData;
  }

  // Get privacy settings summary
  static async getPrivacySummary(userId: string): Promise<{
    profileVisibility: string;
    messageSettings: string;
    commentSettings: string;
    shareSettings: string;
    dataCollection: boolean;
    analytics: boolean;
    marketing: boolean;
  }> {
    const settings = await this.getPrivacySettings(userId);
    if (!settings) {
      return {
        profileVisibility: 'public',
        messageSettings: 'friends',
        commentSettings: 'everyone',
        shareSettings: 'everyone',
        dataCollection: true,
        analytics: true,
        marketing: false
      };
    }

    return {
      profileVisibility: settings.profileVisibility,
      messageSettings: settings.allowMessages,
      commentSettings: settings.allowComments,
      shareSettings: settings.allowShares,
      dataCollection: settings.allowDataCollection,
      analytics: settings.allowAnalytics,
      marketing: settings.allowMarketing
    };
  }

  // Reset privacy settings to defaults
  static async resetPrivacySettings(userId: string): Promise<PrivacySettings> {
    const defaultSettings = this.getDefaultPrivacySettings(userId);
    return await this.updatePrivacySettings(userId, defaultSettings);
  }

  // Get privacy compliance report
  static async getPrivacyComplianceReport(): Promise<{
    totalUsers: number;
    publicProfiles: number;
    privateProfiles: number;
    dataCollectionOptedIn: number;
    analyticsOptedIn: number;
    marketingOptedIn: number;
  }> {
    if (!supabaseServer) {
      return {
        totalUsers: 0,
        publicProfiles: 0,
        privateProfiles: 0,
        dataCollectionOptedIn: 0,
        analyticsOptedIn: 0,
        marketingOptedIn: 0
      };
    }

    try {
      const { data, error } = await supabaseServer
        .from('privacy_settings')
        .select('profile_visibility, allow_data_collection, allow_analytics, allow_marketing');

      if (error || !data) {
        return {
          totalUsers: 0,
          publicProfiles: 0,
          privateProfiles: 0,
          dataCollectionOptedIn: 0,
          analyticsOptedIn: 0,
          marketingOptedIn: 0
        };
      }

      return {
        totalUsers: data.length,
        publicProfiles: data.filter(d => d.profile_visibility === 'public').length,
        privateProfiles: data.filter(d => d.profile_visibility === 'private').length,
        dataCollectionOptedIn: data.filter(d => d.allow_data_collection).length,
        analyticsOptedIn: data.filter(d => d.allow_analytics).length,
        marketingOptedIn: data.filter(d => d.allow_marketing).length
      };
    } catch (error) {
      console.error('Error getting privacy compliance report:', error);
      return {
        totalUsers: 0,
        publicProfiles: 0,
        privateProfiles: 0,
        dataCollectionOptedIn: 0,
        analyticsOptedIn: 0,
        marketingOptedIn: 0
      };
    }
  }
}
