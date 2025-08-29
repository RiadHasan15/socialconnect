"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserPlan } from "./UserPlanUtils";
import { supabase } from './_publicConfigs';
import { SubscriptionDataService } from './supabaseDataServices';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch user profile data from Supabase
  const fetchUserProfile = async (userId) => {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (error) {
        console.error('Error fetching user profile:', error);
        return null;
      }
      
      return profile;
    } catch (err) {
      console.error('Error in fetchUserProfile:', err);
      return null;
    }
  };

  // Supabase session management
  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setUser(session.user);
        // Fetch full user profile
        const profile = await fetchUserProfile(session.user.id);
        setUserProfile(profile);
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setIsLoading(false);
    });
    
    // Initial check
    supabase.auth.getUser().then(async ({ data, error }) => {
      if (data?.user) {
        setUser(data.user);
        const profile = await fetchUserProfile(data.user.id);
        setUserProfile(profile);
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
          const { error: profileError } = await supabase.from('profiles').insert([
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
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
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
    setIsLoading(true);
    setError(null);
    await supabase.auth.signOut();
    setUser(null);
    setIsLoading(false);
  };

  // Mock checkSubscription always returns not subscribed
  const checkSubscription = (creatorId) => {
    return { isSubscribed: false, subscription: null };
  };

  // Mock functions for coins and subscriptions
  const spendCoins = (amount: number, description: string): Promise<{ success: boolean; message: string; newBalance?: number }> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        if (amount <= 0) {
          resolve({ success: false, message: "Amount must be greater than 0" });
          return;
        }
        // For now, always succeed in mock mode
        console.log(`Spending ${amount} coins: ${description}`);
        resolve({ success: true, message: "Coins spent successfully", newBalance: 100 });
      }, 500);
    });
  };

  const addCoins = (amount: number, description: string): Promise<{ success: boolean; message: string; newBalance?: number }> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        if (amount <= 0) {
          resolve({ success: false, message: "Amount must be greater than 0" });
          return;
        }
        console.log(`Adding ${amount} coins: ${description}`);
        resolve({ success: true, message: "Coins added successfully", newBalance: 200 });
      }, 500);
    });
  };

  const subscribeToCreator = (creatorId: number, creatorUsername: string, monthlyPrice: number): Promise<{ success: boolean; message: string }> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log(`Subscribed to creator ${creatorUsername} (ID: ${creatorId}) for $${monthlyPrice}/month`);
        resolve({ success: true, message: `Successfully subscribed to ${creatorUsername}!` });
      }, 1000);
    });
  };

  const unsubscribeFromCreator = (creatorId: number): Promise<{ success: boolean; message: string }> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log(`Unsubscribed from creator ${creatorId}`);
        resolve({ success: true, message: "Successfully unsubscribed!" });
      }, 800);
    });
  };

  const updateCreatorPricing = (monthlyPrice: number): Promise<{ success: boolean; message: string }> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log(`Updated subscription price to $${monthlyPrice}`);
        resolve({ success: true, message: `Subscription price updated to $${monthlyPrice}` });
      }, 500);
    });
  };

  // Real creator verification upload function
  const submitCreatorVerification = async (verificationData) => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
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
      await supabase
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
      const { data: verification, error: verificationError } = await supabase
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
      await supabase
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
  const { user } = useAuth();
  const isAdmin = user?.isAdmin || false;
  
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

// Mock function to simulate sending a creator mode approval request to admin
export const requestCreatorModeApproval = (userId, username) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(`Creator mode request sent to admin for user ${username} (ID: ${userId})`);
      resolve({ success: true, message: "Request sent to admin for approval." });
    }, 800);
  });
};

// Mock function to simulate admin approval
export const approveCreatorMode = (userId) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log(`Creator mode approved for user ID: ${userId}`);
      resolve({ success: true, message: "Creator mode approved by admin." });
    }, 800);
  });
};
