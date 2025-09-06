/**
 * Debug User Profile Utility
 * Temporary utility to help debug user profile issues
 */

import { supabase } from '../supabase/client';

export async function debugUserProfile(userId: string) {
  try {
    console.log('🔍 Debugging user profile for ID:', userId);
    
    // Check if profile exists
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('❌ Error fetching profile:', error);
      return { success: false, error: error.message };
    }

    if (!profile) {
      console.log('❌ No profile found for user ID:', userId);
      return { success: false, error: 'No profile found' };
    }

    console.log('✅ Profile found:', {
      id: profile.id,
      username: profile.username,
      display_name: profile.display_name,
      plan: profile.plan,
      is_creator: profile.is_creator,
      creator_mode_status: profile.creator_mode_status,
      is_admin: profile.is_admin,
      created_at: profile.created_at,
      updated_at: profile.updated_at
    });

    return { success: true, profile };
  } catch (error) {
    console.error('❌ Exception in debugUserProfile:', error);
    return { success: false, error: error.message };
  }
}

export async function createTestProfile(userId: string, email: string) {
  try {
    console.log('🔧 Creating test profile for user:', userId, email);
    
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        email: email,
        username: `user_${userId.slice(0, 8)}`,
        display_name: 'Test User',
        plan: 'pro', // Set to pro for testing
        is_creator: true, // Set to true for testing
        creator_mode_status: 'approved',
        is_admin: false,
        coin_balance: 1000,
        subscription_revenue: 0,
        monthly_subscription_price: 9.99
      })
      .select()
      .single();

    if (error) {
      console.error('❌ Error creating profile:', error);
      return { success: false, error: error.message };
    }

    console.log('✅ Test profile created:', data);
    return { success: true, profile: data };
  } catch (error) {
    console.error('❌ Exception in createTestProfile:', error);
    return { success: false, error: error.message };
  }
}
