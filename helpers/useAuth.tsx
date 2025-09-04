"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { UserPlan } from "./UserPlanUtils";
import { supabase } from '../supabase/client';
import { SubscriptionDataService, TransactionService } from './supabaseDataServices';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch user profile data from Supabase
  const fetchUserProfile = async (userId) => {
    try {
      console.log('🔍 useAuth: Fetching profile for user:', userId);
      const { data: profile, error } = await (supabase as any)
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      // Type assertion to help TypeScript understand the structure
      const typedProfile = profile as {
        id: string;
        username: string;
        display_name: string;
        email: string;
        bio: string | null;
        avatar_url: string | null;
        location: string | null;
        is_creator: boolean;
        plan: string;
        monthly_subscription_price: number | null;
        subscription_revenue: number;
        coin_balance: number;
        creator_mode_status: string;
        social_links: any;
        created_at: string;
        updated_at: string;
      } | null;
      
      if (error) {
        console.error('❌ useAuth: Error fetching user profile:', error);
        return null;
      }
      
      if (!typedProfile) {
        console.log('❌ useAuth: No profile found for user');
        return null;
      }
      
      console.log('✅ useAuth: Profile fetched successfully:', typedProfile.username);
      return typedProfile;
    } catch (err) {
      console.error('❌ useAuth: Error in fetchUserProfile:', err);
      return null;
    }
  };

  // Supabase session management
  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔄 useAuth: Auth state change:', event, session?.user?.email);
      if (session?.user) {
        setUser(session.user);
        // Fetch full user profile
        console.log('👤 useAuth: Fetching profile for authenticated user...');
        const profile = await fetchUserProfile(session.user.id);
        setUserProfile(profile);
      } else {
        console.log('❌ useAuth: No session - clearing user state');
        setUser(null);
        setUserProfile(null);
      }
      setIsLoading(false);
    });
    
    // Initial check
    console.log('🔍 useAuth: Initial auth check...');
    supabase.auth.getUser().then(async ({ data, error }) => {
      if (data?.user) {
        console.log('👤 useAuth: Initial user found:', data.user.email);
        setUser(data.user);
        const profile = await fetchUserProfile(data.user.id);
        setUserProfile(profile);
      } else {
        console.log('❌ useAuth: No initial user found');
      }
      setIsLoading(false);
    });
    
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Ensure profile exists for authenticated user
  useEffect(() => {
    const createProfileIfNeeded = async () => {
      if (user) {
        const { data: profileData, error: profileFetchError } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', user.id)
          .single();
        const rowNotFound = profileFetchError && (profileFetchError.code === 'PGRST116' || profileFetchError.message?.toLowerCase().includes('row not found'));
        const rlsBlocked = profileFetchError && (profileFetchError.code === '406');
        if (!profileData && (!profileFetchError || rowNotFound)) {
          // Try to get extra fields from localStorage
          let extra: any = {};
          try {
            const pending = localStorage.getItem('pendingProfile');
            if (pending) {
              extra = JSON.parse(pending);
              localStorage.removeItem('pendingProfile');
            }
          } catch {}
          const { error: profileError } = await (supabase as any).from('profiles').insert([
            {
              id: user.id,
              email: user.email,
              username: user.email?.split('@')[0] || 'user',
              display_name: extra.display_name || user.email?.split('@')[0] || 'User',
              profession: extra.profession || [],
              is_18_content_creator: typeof extra.is_18_content_creator === 'boolean' ? extra.is_18_content_creator : null,
              plan: 'free', // Always set to free on signup
              avatar_url: user.user_metadata?.avatar_url || null,
              bio: extra.bio || null,
              location: extra.location || null,
              social_links: extra.social_links || {},
              is_creator: false,
              monthly_subscription_price: null,
              subscription_revenue: 0,
              coin_balance: 0, // Start with 0 coins
              is_admin: false,
              creator_mode_status: 'off',
              created_at: new Date().toISOString()
            },
          ]);
          // Ignore duplicate key error (409)
        } else if (rlsBlocked) {
          // Do not try to insert, just skip
          return;
        }
      }
    };
    createProfileIfNeeded();
  }, [user]);

  // Supabase sign up
  const signUp = async (email, password) => {
    setIsLoading(true);
    setError(null);
    const { data, error } = await supabase.auth.signUp({ email, password });
    setIsLoading(false);
    if (error) setError(error.message);
    return { data, error };
  };

  // Supabase login
  const login = async (email, password) => {
    setIsLoading(true);
    setError(null);
    console.log('About to call supabase.auth.signInWithPassword', { email, password }); // Debug log
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    console.log('Supabase login result:', { data, error }); // Debug log
    setIsLoading(false);
    if (error) setError(error.message);
    return { data, error };
  };

  // Google authentication
  const signInWithGoogle = async () => {
    setIsLoading(true);
    setError(null);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`
      }
    });
    setIsLoading(false);
    if (error) setError(error.message);
    return { data, error };
  };

  // Supabase logout
  const logout = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Immediately clear user state for instant UI feedback
      setUser(null);
      
      // Sign out from Supabase
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        console.error('Logout error:', error);
        setError(error.message);
      }
      
      setIsLoading(false);
      
      // Force redirect to homepage
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
      setError('Failed to logout');
      setIsLoading(false);
      // Still redirect even if there's an error
      window.location.href = '/';
    }
  };

  // Real checkSubscription using Supabase
  const checkSubscription = async (creatorId) => {
    if (!user) return { isSubscribed: false, subscription: null };
    return await SubscriptionDataService.checkSubscription(user.id, creatorId);
  };

  // Real coin spending using Supabase
  const spendCoins = async (amount: number, description: string, recipientId?: string): Promise<{ success: boolean; message: string; newBalance?: number }> => {
    if (!user) {
      return { success: false, message: "User not authenticated" };
    }
    
    const result = await TransactionService.spendCoins(user.id, amount, description, recipientId);
    
    // Update local user profile if successful
    if (result.success && result.newBalance !== undefined) {
      setUserProfile(prev => prev ? { ...prev, coin_balance: result.newBalance } : prev);
    }
    
    return result;
  };

  // Real coin adding using Supabase
  const addCoins = async (amount: number, description: string): Promise<{ success: boolean; message: string; newBalance?: number }> => {
    if (!user) {
      return { success: false, message: "User not authenticated" };
    }
    
    const result = await TransactionService.addCoins(user.id, amount, description);
    
    // Update local user profile if successful
    if (result.success && result.newBalance !== undefined) {
      setUserProfile(prev => prev ? { ...prev, coin_balance: result.newBalance } : prev);
    }
    
    return result;
  };

  // Real subscription using Supabase
  const subscribeToCreator = async (creatorId: string, creatorUsername: string, monthlyPrice: number): Promise<{ success: boolean; message: string }> => {
    if (!user) {
      return { success: false, message: "User not authenticated" };
    }
    
    return await SubscriptionDataService.subscribeToCreator(user.id, creatorId, monthlyPrice);
  };

  // Real unsubscription using Supabase
  const unsubscribeFromCreator = async (creatorId: string): Promise<{ success: boolean; message: string }> => {
    if (!user) {
      return { success: false, message: "User not authenticated" };
    }
    
    return await SubscriptionDataService.unsubscribeFromCreator(user.id, creatorId);
  };

  // Real creator pricing update using Supabase
  const updateCreatorPricing = async (monthlyPrice: number): Promise<{ success: boolean; message: string }> => {
    if (!user) {
      return { success: false, message: "User not authenticated" };
    }
    
    try {
      const { error } = await (supabase as any)
        .from('profiles')
        .update({ monthly_subscription_price: monthlyPrice })
        .eq('id', user.id);

      if (error) {
        console.error('Error updating creator pricing:', error);
        return { success: false, message: error.message };
      }

      // Update local user profile
      setUserProfile(prev => prev ? { ...prev, monthly_subscription_price: monthlyPrice } : prev);

      return { success: true, message: `Subscription price updated to $${monthlyPrice}` };
    } catch (error) {
      console.error('Error in updateCreatorPricing:', error);
      return { success: false, message: 'Failed to update pricing' };
    }
  };

  // Real creator verification upload function
  const submitCreatorVerification = async (verificationData) => {
    try {
      setIsLoading(true);
      const { data, error } = await (supabase as any)
        .from('creator_verifications')
        .insert([{
          user_id: user?.id,
          status: 'pending',
          submitted_at: new Date().toISOString(),
          verification_documents: verificationData.documents || [],
          business_info: verificationData.businessInfo || {},
          personal_info: verificationData.personalInfo || {}
        }]);

      if (error) throw error;

      // Update user's creator mode status to pending
      await (supabase as any)
        .from('profiles')
        .update({ creator_mode_status: 'pending' })
        .eq('id', user?.id);

      setIsLoading(false);
      return { success: true, message: 'Verification request submitted successfully!' };
    } catch (error) {
      setIsLoading(false);
      console.error('Error submitting verification:', error);
      return { success: false, message: error.message || 'Failed to submit verification' };
    }
  };

  // Get verification status
  const getVerificationStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('creator_verifications')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      console.error('Error fetching verification status:', error);
      return null;
    }
  };

  // Admin function to approve/deny verification
  const reviewCreatorVerification = async (verificationId, status, reviewNotes = '') => {
    try {
      if (!userProfile?.is_admin) {
        throw new Error('Admin access required');
      }

      setIsLoading(true);
      
      // Update verification record
      const { data: verification, error: verificationError } = await (supabase as any)
        .from('creator_verifications')
        .update({
          status,
          reviewed_at: new Date().toISOString(),
          reviewer_id: user?.id,
          review_notes: reviewNotes
        })
        .eq('id', verificationId)
        .select('user_id')
        .single();

      if (verificationError) throw verificationError;

      // Update user's creator mode status
      const creatorStatus = status === 'approved' ? 'approved' : 'off';
      await (supabase as any)
        .from('profiles')
        .update({ 
          creator_mode_status: creatorStatus,
          is_creator: status === 'approved'
        })
        .eq('id', verification.user_id);

      setIsLoading(false);
      return { success: true, message: `Verification ${status} successfully!` };
    } catch (error) {
      setIsLoading(false);
      console.error('Error reviewing verification:', error);
      return { success: false, message: error.message || 'Failed to review verification' };
    }
  };

  // Update user's social links
  const updateSocialLinks = async (socialLinks) => {
    try {
      if (!user) {
        throw new Error('User not authenticated');
      }

      setIsLoading(true);
      
      // Update social links in the database with explicit updated_at
      const { error } = await (supabase as any)
        .from('profiles')
        .update({ 
          social_links: socialLinks,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (error) {
        throw error;
      }

      // Update local state
      setUserProfile(prev => prev ? { ...prev, social_links: socialLinks } : prev);
      
      setIsLoading(false);
      return { success: true, message: 'Social links updated successfully!' };
    } catch (error) {
      setIsLoading(false);
      console.error('Error updating social links:', error);
      return { success: false, message: error.message || 'Failed to update social links' };
    }
  };

  // Update basic profile information
  const updateProfile = async (profileData: {
    displayName: string;
    username: string;
    bio?: string;
    location?: string;
  }) => {
    try {
      if (!user) {
        throw new Error('User not authenticated');
      }

      setIsLoading(true);
      
      // Check if username is already taken by another user
      if (profileData.username !== userProfile?.username) {
        const { data: existingUser, error: checkError } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', profileData.username)
          .neq('id', user.id)
          .single();

        if (existingUser) {
          throw new Error('Username is already taken by another user');
        }
      }
      
      // Update profile in the database with explicit updated_at
      const { error } = await (supabase as any)
        .from('profiles')
        .update({ 
          display_name: profileData.displayName,
          username: profileData.username,
          bio: profileData.bio || null,
          location: profileData.location || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (error) {
        throw error;
      }

      // Update local state
      setUserProfile(prev => prev ? { 
        ...prev, 
        display_name: profileData.displayName,
        username: profileData.username,
        bio: profileData.bio || null,
        location: profileData.location || null
      } : prev);
      
      setIsLoading(false);
      return { success: true, message: 'Profile updated successfully!' };
    } catch (error) {
      setIsLoading(false);
      console.error('Error updating profile:', error);
      return { success: false, message: error.message || 'Failed to update profile' };
    }
  };

  // Check if username is available
  const checkUsernameAvailability = async (username: string): Promise<{ available: boolean; message: string }> => {
    try {
      if (!user) {
        return { available: false, message: 'User not authenticated' };
      }

      // Don't check if it's the same username
      if (username === userProfile?.username) {
        return { available: true, message: 'Username is available' };
      }

      const { data: existingUser, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username)
        .neq('id', user.id)
        .single();

      if (error && error.code === 'PGRST116') {
        // No user found with this username
        return { available: true, message: 'Username is available' };
      }

      if (existingUser) {
        return { available: false, message: 'Username is already taken' };
      }

      return { available: true, message: 'Username is available' };
    } catch (error) {
      console.error('Error checking username availability:', error);
      return { available: false, message: 'Error checking username availability' };
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      userProfile,
      isLoading, 
      error, 
      signUp, 
      login, 
      signInWithGoogle,
      logout, 
      checkSubscription,
      subscribeToCreator,
      unsubscribeFromCreator,
      spendCoins,
      addCoins,
      updateCreatorPricing,
      submitCreatorVerification,
      getVerificationStatus,
      reviewCreatorVerification,
      updateSocialLinks,
      updateProfile,
      checkUsernameAvailability,
      fetchUserProfile,
      isAuthenticated: !!user
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

// TypeScript interfaces
export interface CoinTransaction {
  id: string;
  type: "spend" | "add" | "subscription" | "subscription_revenue";
  amount: number;
  description: string;
  timestamp: Date;
  creatorId?: number;
}

interface UserSubscription {
  creatorId: number;
  creatorUsername: string;
  subscriptionDate: Date;
  expiryDate: Date;
  monthlyPrice: number;
}

interface AuthUser {
  id: number;
  username: string;
  displayName: string;
  avatarUrl: string;
  plan: UserPlan;
  coinBalance: number;
  transactions: CoinTransaction[];
  isAdmin: boolean;
  bio?: string;
  location?: string;
  socialLinks?: {
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    twitter?: string;
  };
  isCreator: boolean;
  monthlySubscriptionPrice?: number;
  subscriptionRevenue?: number;
  activeSubscriptions: UserSubscription[];
  creatorModeStatus?: 'off' | 'pending' | 'approved';
}

// Helper functions
const getInitialCoinBalance = (plan: UserPlan): number => {
  switch (plan) {
    case "free":
      return 0;
    case "pro":
      return 100;
    case "elite":
      return 500;
    default:
      return 0;
  }
};

// Admin access control helper
export const useAdminCheck = () => {
  const { user, userProfile } = useAuth();
  
  // Hardcoded admin emails as temporary workaround until database updated_at issue is resolved
  const ADMIN_EMAILS = ['innocentcity@gmail.com'];
  const isHardcodedAdmin = user?.email && ADMIN_EMAILS.includes(user.email);
  
  const isAdmin = userProfile?.is_admin || isHardcodedAdmin || false;
  
  const requireAdmin = () => {
    if (!isAdmin) {
      throw new Error("Admin access required");
    }
  };
  
  return {
    isAdmin,
    requireAdmin,
  };
};

// Real function to request creator mode (submits verification)
export const requestCreatorModeApproval = async (userId, username) => {
  try {
    const { error } = await (supabase as any)
      .from('creator_verifications')
      .insert([{
        user_id: userId,
        status: 'pending',
        submitted_at: new Date().toISOString(),
        verification_documents: [],
        business_info: {},
        personal_info: { username }
      }]);

    if (error) {
      console.error('Error requesting creator mode:', error);
      return { success: false, message: error.message };
    }

    // Update user's creator mode status to pending
    await (supabase as any)
      .from('profiles')
      .update({ creator_mode_status: 'pending' })
      .eq('id', userId);

    return { success: true, message: "Request sent to admin for approval." };
  } catch (error) {
    console.error('Error in requestCreatorModeApproval:', error);
    return { success: false, message: "Failed to submit request" };
  }
};

// Real function for admin approval (updates verification status)
export const approveCreatorMode = async (userId) => {
  try {
    // Update all pending verifications for this user to approved
    const { error: verificationError } = await (supabase as any)
      .from('creator_verifications')
      .update({
        status: 'approved',
        reviewed_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .eq('status', 'pending');

    if (verificationError) {
      console.error('Error approving verification:', verificationError);
      return { success: false, message: verificationError.message };
    }

    // Update user's creator status
    const { error: profileError } = await (supabase as any)
      .from('profiles')
      .update({ 
        creator_mode_status: 'approved',
        is_creator: true
      })
      .eq('id', userId);

    if (profileError) {
      console.error('Error updating profile:', profileError);
      return { success: false, message: profileError.message };
    }

    return { success: true, message: "Creator mode approved successfully." };
  } catch (error) {
    console.error('Error in approveCreatorMode:', error);
    return { success: false, message: "Failed to approve creator mode" };
  }
};
