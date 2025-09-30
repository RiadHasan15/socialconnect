import supabase from '../utils/supabase/client';
import { UserPlan } from './UserPlanUtils';

export interface Profile {
  id: string;
  username: string;
  full_name: string;
  bio: string;
  avatar_url: string;
  banner_url: string;
  is_creator: boolean;
  is_verified: boolean;
  is_premium: boolean;
  created_at: string;
  updated_at: string;
  follower_count: number;
  following_count: number;
  post_count: number;
  subscriber_count: number;
  total_earned: number;
  subscription_price: number;
  location: string;
  user_plan: UserPlan;
  badges: string[];
  profession?: string[];
  coin_balance: number;
  social_links: {
    website?: string;
    instagram?: string;
    tiktok?: string;
    twitter?: string;
    youtube?: string;
  };
  transactions?: any[];
  activeSubscriptions?: any[];
  subscriptionRevenue?: number;
}

/**
 * Get a user profile by username
 */
export async function getProfile(username: string): Promise<Profile | null> {
  try {
    if (!username) {
      console.error('getProfile: Username is required');
      return null;
    }

    console.log('Fetching profile for username:', username);

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('username', username)
      .single();

    // Type assertion to help TypeScript understand the structure
    const typedData = data as {
      id: string;
      username: string;
      display_name: string;
      bio: string | null;
      avatar_url: string | null;
      banner_url: string | null;
      is_creator: boolean;
      is_admin: boolean;
      creator_mode_status: string;
      plan: string;
      created_at: string;
      updated_at: string;
      subscription_revenue: number;
      monthly_subscription_price: number | null;
      location: string | null;
      coin_balance: number;
      social_links: any;
      profession: string[] | null;
    } | null;

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }

    if (!typedData) {
      console.log('No profile found for username:', username);
      return null;
    }

    // Transform Supabase data to our Profile interface
    const profile: Profile = {
      id: typedData.id,
      username: typedData.username || '',
      full_name: typedData.display_name || '',
      bio: typedData.bio || '',
      avatar_url: typedData.avatar_url || '',
      banner_url: typedData.banner_url || '',
      is_creator: typedData.is_creator || false,
      is_verified: typedData.creator_mode_status === 'approved' || typedData.is_admin || false,
      is_premium: typedData.plan !== 'free',
      created_at: typedData.created_at,
      updated_at: typedData.updated_at,
      follower_count: 0, // Will need to calculate from follows table
      following_count: 0, // Will need to calculate from follows table
      post_count: 0, // Will need to calculate from posts table
      subscriber_count: 0, // Will need to calculate from subscriptions table
      total_earned: typedData.subscription_revenue || 0,
      subscription_price: typedData.monthly_subscription_price || 0,
      location: typedData.location || '',
      user_plan: (typedData.plan || 'free') as UserPlan,
      badges: [], // Not in current schema
      profession: typedData.profession || [],
      coin_balance: typedData.coin_balance || 0,
      social_links: (typedData.social_links as any) || {},
    };

    console.log('Profile found:', profile.username);
    return profile;

  } catch (error) {
    console.error('Exception in getProfile:', error);
    return null;
  }
}

/**
 * Get a user profile by user ID
 */
export async function getProfileById(userId: string): Promise<Profile | null> {
  try {
    if (!userId) {
      console.error('getProfileById: User ID is required');
      return null;
    }

    console.log('Fetching profile for user ID:', userId);

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    // Type assertion to help TypeScript understand the structure
    const typedData = data as {
      id: string;
      username: string;
      display_name: string;
      bio: string | null;
      avatar_url: string | null;
      banner_url: string | null;
      is_creator: boolean;
      is_admin: boolean;
      creator_mode_status: string;
      plan: string;
      created_at: string;
      updated_at: string;
      subscription_revenue: number;
      monthly_subscription_price: number | null;
      location: string | null;
      coin_balance: number;
      social_links: any;
      profession: string[] | null;
    } | null;

    if (error) {
      console.error('Error fetching profile by ID:', error);
      return null;
    }

    if (!typedData) {
      console.log('No profile found for user ID:', userId);
      return null;
    }

    // Transform Supabase data to our Profile interface
    const profile: Profile = {
      id: typedData.id,
      username: typedData.username || '',
      full_name: typedData.display_name || '',
      bio: typedData.bio || '',
      avatar_url: typedData.avatar_url || '',
      banner_url: typedData.banner_url || '',
      is_creator: typedData.is_creator || false,
      is_verified: typedData.creator_mode_status === 'approved' || typedData.is_admin || false,
      is_premium: typedData.plan !== 'free',
      created_at: typedData.created_at,
      updated_at: typedData.updated_at,
      follower_count: 0, // Will need to calculate from follows table
      following_count: 0, // Will need to calculate from follows table
      post_count: 0, // Will need to calculate from posts table
      subscriber_count: 0, // Will need to calculate from subscriptions table
      total_earned: typedData.subscription_revenue || 0,
      subscription_price: typedData.monthly_subscription_price || 0,
      location: typedData.location || '',
      user_plan: (typedData.plan || 'free') as UserPlan,
      badges: [], // Not in current schema
      profession: typedData.profession || [],
      coin_balance: typedData.coin_balance || 0,
      social_links: (typedData.social_links as any) || {},
    };

    console.log('Profile found by ID:', profile.username);
    return profile;

  } catch (error) {
    console.error('Exception in getProfileById:', error);
    return null;
  }
}

/**
 * Update user profile
 */
export async function updateProfile(userId: string, updates: Partial<Profile>): Promise<boolean> {
  try {
    if (!userId) {
      console.error('updateProfile: User ID is required');
      return false;
    }

    console.log('Updating profile for user ID:', userId, updates);

    // Transform our Profile interface back to Supabase format
    const supabaseUpdates: any = {};
    
    if (updates.full_name !== undefined) supabaseUpdates.display_name = updates.full_name;
    if (updates.bio !== undefined) supabaseUpdates.bio = updates.bio;
    if (updates.avatar_url !== undefined) supabaseUpdates.avatar_url = updates.avatar_url;
    if (updates.banner_url !== undefined) supabaseUpdates.banner_url = updates.banner_url;
    if (updates.is_creator !== undefined) supabaseUpdates.is_creator = updates.is_creator;
    if (updates.subscription_price !== undefined) supabaseUpdates.monthly_subscription_price = updates.subscription_price;
    if (updates.location !== undefined) supabaseUpdates.location = updates.location;
    if (updates.user_plan !== undefined) supabaseUpdates.plan = updates.user_plan;
    if (updates.social_links !== undefined) supabaseUpdates.social_links = updates.social_links;

    // Always update the updated_at timestamp
    supabaseUpdates.updated_at = new Date().toISOString();

    const { error } = await (supabase as any)
      .from('profiles')
      .update(supabaseUpdates)
      .eq('id', userId);

    if (error) {
      console.error('Error updating profile:', error);
      return false;
    }

    console.log('Profile updated successfully');
    return true;

  } catch (error) {
    console.error('Exception in updateProfile:', error);
    return false;
  }
}

/**
 * Create a new profile for OAuth users
 */
export async function createProfile(userData: {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
  email?: string;
  profession?: string[];
}): Promise<Profile | null> {
  try {
    console.log('Creating new profile for user:', userData.username);

    const profileData = {
      id: userData.id,
      email: userData.email || '',
      username: userData.username,
      display_name: userData.full_name,
      bio: '',
      avatar_url: userData.avatar_url || '',
      banner_url: '',
      profession: userData.profession || [],
      is_18_content_creator: false,
      plan: 'free',
      is_creator: false,
      is_admin: false,
      monthly_subscription_price: 0,
      subscription_revenue: 0,
      coin_balance: 0,
      creator_mode_status: 'inactive',
      social_links: {},
      interests: [],
      joined_date: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await (supabase as any)
      .from('profiles')
      .insert([profileData])
      .select()
      .single();

    if (error) {
      console.error('Error creating profile:', error);
      return null;
    }

    console.log('Profile created successfully:', data.username);
    
    // Return the created profile in our interface format
    return {
      id: data.id,
      username: data.username,
      full_name: data.display_name,
      bio: data.bio || '',
      avatar_url: data.avatar_url || '',
      banner_url: data.banner_url || '',
      is_creator: data.is_creator || false,
      is_verified: false, // Not in current schema
      is_premium: data.plan !== 'free',
      created_at: data.created_at,
      updated_at: data.updated_at,
      follower_count: 0, // Will need to calculate from follows table
      following_count: 0, // Will need to calculate from follows table
      post_count: 0, // Will need to calculate from posts table
      subscriber_count: 0, // Will need to calculate from subscriptions table
      total_earned: data.subscription_revenue || 0,
      subscription_price: data.monthly_subscription_price || 0,
      location: data.location || '',
      user_plan: (data.plan || 'free') as UserPlan,
      badges: [], // Not in current schema
      social_links: (data.social_links as any) || {},
      coin_balance: data.coin_balance || 0,
    };

  } catch (error) {
    console.error('Exception in createProfile:', error);
    return null;
  }
}
