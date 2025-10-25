// CoinTransaction type for transaction history and related features
export interface CoinTransaction {
  id: string;
  type: "spend" | "add" | "subscription" | "subscription_revenue";
  amount: number;
  description?: string;
  created_at: string;
  timestamp?: string; // for compatibility with components expecting 'timestamp'
  user_id?: string;
  recipient_id?: string;
  // Add any other fields as needed
}
"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { UserPlan } from "./UserPlanUtils";
import supabase from '../utils/supabase/client';
import { SubscriptionDataService, TransactionService } from './supabaseDataServices';
import { User } from '@supabase/supabase-js';

export interface AuthContextType {
  user: any;
  userProfile: any;
  isLoading: boolean;
  isLoggingOut: boolean;
  error: string | null;
  isAuthReady: boolean;
  signIn: (email: string, password: string) => Promise<any>;
  signUp: (email: string, password: string) => Promise<any>;
  signOut: () => Promise<void>;
  signInWithGoogle: () => Promise<any>;
  updateCreatorPricing: (monthlyPrice: number) => Promise<{ success: boolean; message: string }>;
  updateSocialLinks: (socialLinks: any) => Promise<any>;
  updateProfile: (profileData: any) => Promise<any>;
  checkUsernameAvailability: (username: string) => Promise<{ available: boolean; message: string }>;
  addCoins: (amount: number, description: string) => Promise<{ success: boolean; message: string; newBalance?: number }>;
  spendCoins: (amount: number, description: string, recipientId?: string) => Promise<{ success: boolean; message: string; newBalance?: number }>;
  checkSubscription: (creatorId: string) => Promise<{ isSubscribed: boolean; subscription: any }>;
  subscribeToCreator: (creatorId: string, creatorUsername: string, monthlyPrice: number) => Promise<{ success: boolean; message: string }>;
  unsubscribeFromCreator: (creatorId: string) => Promise<{ success: boolean; message: string }>;
  fetchUserProfile: (userId: string) => Promise<any>;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);

  // Handle hydration
  useEffect(() => {
    setMounted(true);
  }, []);

  // Real-time coin balance subscription
  useEffect(() => {
    if (!user?.id) return;

    const subscription = supabase
      .channel('profile_changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          console.log('[REALTIME] Profile updated:', payload);
          if (payload.new && 'coin_balance' in payload.new) {
            setUserProfile(prev => prev ? { 
              ...prev, 
              coin_balance: payload.new.coin_balance 
            } : prev);
          }
        }
      )
      .on(
        'broadcast',
        { event: 'coin_balance_updated' },
        (payload) => {
          console.log('[REALTIME] Coin balance broadcast:', payload);
          if (payload.payload.user_id === user.id) {
            setUserProfile(prev => prev ? {
              ...prev,
              coin_balance: payload.payload.new_balance
            } : prev);
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.id]);

  // Auth state listener - this sets isAuthReady and handles session changes
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        // Get initial session
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (isMounted) {
          if (session?.user) {
            setUser(session.user);
            // Fetch user profile asynchronously (don't block auth ready state)
            fetchUserProfile(session.user.id).then(profile => {
              if (isMounted) setUserProfile(profile);
            });
          } else {
            setUser(null);
            setUserProfile(null);
          }
          setIsAuthReady(true);
          setIsLoading(false);
        }
      } catch (error) {
        console.error('[AUTH INIT] Error:', error);
        if (isMounted) {
          setIsAuthReady(true);
          setIsLoading(false);
        }
      }
    };

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[AUTH STATE CHANGE]', event, session?.user?.id);
      
      if (isMounted) {
        if (session?.user) {
          setUser(session.user);
          // Fetch user profile asynchronously
          fetchUserProfile(session.user.id).then(profile => {
            if (isMounted) setUserProfile(profile);
          });
        } else {
          setUser(null);
          setUserProfile(null);
        }
        setIsAuthReady(true);
        setIsLoading(false);
      }
    });

    initializeAuth();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Cross-tab session synchronization
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Listen for storage changes (when session changes in another tab)
    const handleStorageChange = async (e: StorageEvent) => {
      if (e.key?.startsWith('sb-kycpcmsfvawtvmtjseat-auth-token')) {
        console.log('[AUTH] Session changed in another tab, refreshing...');
        // Session changed in another tab, refresh our session
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUser(session.user);
          const profile = await fetchUserProfile(session.user.id);
          setUserProfile(profile);
        } else {
          setUser(null);
          setUserProfile(null);
        }
      }
    };

    // Listen for tab visibility changes (when user switches back to this tab)
    const handleVisibilityChange = async () => {
      if (!document.hidden) {
        console.log('[AUTH] Tab became visible, refreshing session...');
        // Tab became visible, refresh session to ensure it's still valid
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && !user) {
          // Session exists but we don't have it - sync it
          setUser(session.user);
          const profile = await fetchUserProfile(session.user.id);
          setUserProfile(profile);
        } else if (!session?.user && user) {
          // No session but we think we're logged in - clear it
          setUser(null);
          setUserProfile(null);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user]); // Re-run when user changes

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
  }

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
          await (supabase as any).from('profiles').insert([
            {
              id: user.id,
              email: user.email,
              username: user.email?.split('@')[0] || 'user' + Math.random().toString(36).substring(2),
              display_name: extra.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
              bio: '',
              location: '',
              avatar_url: user.user_metadata?.avatar_url || null,
              banner_url: null,
              profession: extra.profession || [],
              is_18_content_creator: extra.is_18_content_creator || false,
              plan: 'free',
              is_creator: false,
              is_admin: false,
              monthly_subscription_price: null,
              subscription_revenue: 0,
              coin_balance: 0,
              creator_mode_status: 'off',
              social_links: {},
              interests: [],
              joined_date: new Date().toISOString(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          ]);

          // Also create wallet for the user
          try {
            await (supabase as any).from('wallets').insert([
              {
                user_id: user.id,
                coin_balance: 0,
                hold_balance: 0,
                updated_at: new Date().toISOString()
              }
            ]);
            console.log('✅ Wallet created for new user:', user.id);
          } catch (walletError) {
            console.warn('⚠️ Failed to create wallet for user (may already exist):', walletError);
            // Don't fail the registration if wallet creation fails
          }
        }
      }
    };
    createProfileIfNeeded();
  }, [user]);

  // Supabase sign up
  const signUp = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    const { data, error } = await supabase.auth.signUp({ email, password });
    setIsLoading(false);
    if (error) setError(error.message);
    return { data, error };
  };

  // Supabase login
  const login = async (email, password) => {
  // Supabase sign up
  const signUp = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    const { data, error } = await supabase.auth.signUp({ email, password });
    setIsLoading(false);
    if (error) setError(error.message);
    return { data, error };
  };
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
    
    // Ensure we use the current origin for redirect (works for both dev and production)
    const currentOrigin = window.location.origin;
    const redirectUrl = `${currentOrigin}/auth/callback`;
    
    console.log('🔄 Starting Google OAuth with redirect to:', redirectUrl);
    console.log('🌍 Current origin:', currentOrigin);
    console.log('🔗 Current location:', window.location.href);
    console.log('🔍 Environment check:', {
      SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NODE_ENV: process.env.NODE_ENV
    });
    
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
        skipBrowserRedirect: false
      }
    });
    
    console.log('🔗 Redirect URL being used:', redirectUrl);
    console.log('🔗 Expected redirect:', `${currentOrigin}/auth/callback`);
    
    console.log('📡 Google OAuth result:', { data, error });
    
    setIsLoading(false);
    if (error) {
      console.error('❌ Google OAuth error:', error);
      setError(error.message);
    }
    return { data, error };
  };

  // Supabase logout
  const logout = async () => {
    try {
      setIsLoggingOut(true);
      setError(null);
      
      // Immediately clear user state for instant UI feedback
      setUser(null);
      
      // Sign out from Supabase
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        console.error('Logout error:', error);
        setError(error.message);
      }
      
      setIsLoggingOut(false);
      
      // Force redirect to homepage
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
      setError('Failed to logout');
      setIsLoggingOut(false);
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
    
    console.log('🚀 useAuth.spendCoins called with:', {
      userId: user.id,
      amount,
      description,
      recipientId,
      isSelfTip: recipientId === user.id
    });
    
    const result = await TransactionService.spendCoins(user.id, amount, description, recipientId);
    
    // Update local user profile if successful
    if (result.success && result.newBalance !== undefined) {
      setUserProfile(prev => prev ? { ...prev, coin_balance: result.newBalance } : prev);
      
      // Also refresh profile from database to ensure consistency
      setTimeout(async () => {
        try {
          const { data: refreshedProfile } = await supabase
            .from('profiles')
            .select('coin_balance')
            .eq('id', user.id)
            .single();
          
          if (refreshedProfile) {
            setUserProfile(prev => prev ? { ...prev, coin_balance: (refreshedProfile as any).coin_balance } : prev);
          }
        } catch (error) {
          console.error('Error refreshing user profile:', error);
        }
      }, 1000); // Refresh after 1 second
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
      const { data, error } = await (supabase as any)
        .from('creator_verifications')
        .select('*')
        .eq('user_id', (user as any)?.id)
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

  // Helper function to retry operations with exponential backoff
  const retryOperation = async (operation: () => Promise<any>, maxRetries = 3, baseDelay = 1000) => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        console.log(`Attempt ${attempt} failed:`, error.message);
        
        if (attempt === maxRetries) {
          throw error;
        }
        
        // Exponential backoff: 1s, 2s, 4s
        const delay = baseDelay * Math.pow(2, attempt - 1);
        console.log(`Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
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
      
      // First, verify authentication status
      const { data: { user: currentUser }, error: authError } = await supabase.auth.getUser();
      if (authError || !currentUser) {
        console.error('Authentication check failed:', authError);
        setIsLoading(false);
        return { 
          success: false, 
          message: 'Authentication expired. Please log in again.' 
        };
      }

      if (currentUser.id !== user.id) {
        console.error('User ID mismatch:', { expected: user.id, actual: currentUser.id });
        setIsLoading(false);
        return { 
          success: false, 
          message: 'Authentication error. Please refresh the page and try again.' 
        };
      }
      
      // Check if username is already taken by another user
      if (profileData.username !== userProfile?.username) {
        const { data: existingUser, error: checkError } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', profileData.username)
          .neq('id', user.id)
          .single();

        if (existingUser) {
          setIsLoading(false);
          return { success: false, message: 'Username is already taken by another user' };
        }
      }
      
      const updateData = { 
        display_name: profileData.displayName,
        username: profileData.username,
        bio: profileData.bio || null,
        location: profileData.location || null,
        updated_at: new Date().toISOString()
      };
      
      console.log('Attempting profile update for user:', user.id, 'with data:', updateData);
      
      // Try the update with retry mechanism
      const { data: updateResult, error: updateError } = await retryOperation(async () => {
        const result = await (supabase as any)
          .from('profiles')
          .update(updateData as any)
          .eq('id', user.id)
          .select();
        
        if (result.error) {
          throw result.error;
        }
        
        return result;
      });
      
      if (updateError) {
        console.error('Profile update failed:', updateError);
        
        // Provide specific error messages based on error type
        let errorMessage = 'Failed to update profile';
        
        if (updateError.code === '42501') {
          errorMessage = 'Permission denied. You may not have permission to update your profile.';
        } else if (updateError.code === 'PGRST301') {
          errorMessage = 'Profile not found. Please refresh the page and try again.';
        } else if (updateError.message?.includes('timeout')) {
          errorMessage = 'Update timed out. Please check your internet connection and try again.';
        } else if (updateError.message?.includes('network')) {
          errorMessage = 'Network error. Please check your internet connection and try again.';
        } else {
          errorMessage = `Update failed: ${updateError.message}`;
        }
        
        setIsLoading(false);
        return { success: false, message: errorMessage };
      }

      if (!updateResult || updateResult.length === 0) {
        console.error('No data returned from profile update');
        setIsLoading(false);
        return { 
          success: false, 
          message: 'Profile update completed but no data was returned. Please refresh the page.' 
        };
      }

      console.log('Profile update successful:', updateResult);

      // Update local state with the returned data
      setUserProfile(prev => prev ? { 
        ...prev, 
        display_name: profileData.displayName,
        username: profileData.username,
        bio: profileData.bio || null,
        location: profileData.location || null,
        updated_at: new Date().toISOString()
      } : prev);
      
      setIsLoading(false);
      return { success: true, message: 'Profile updated successfully!' };
    } catch (error) {
      console.error('Profile update exception:', error);
      setIsLoading(false);
      
      // Provide user-friendly error messages
      let errorMessage = 'Failed to update profile';
      if (error.message?.includes('timeout')) {
        errorMessage = 'Update timed out. Please try again.';
      } else if (error.message?.includes('network')) {
        errorMessage = 'Network error. Please check your connection and try again.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return { success: false, message: errorMessage };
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

  // Method to refresh user profile data
  const refreshUserProfile = async (): Promise<void> => {
    if (!user?.id) return;
    
    try {
      const profile = await fetchUserProfile(user.id);
      if (profile) {
        setUserProfile(profile);
      }
    } catch (error) {
      console.error('Error refreshing user profile:', error);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      userProfile,
      isLoading,
      isLoggingOut,
      error,
      isAuthReady,
      signIn: login,
      signUp,
      signOut: logout,
      signInWithGoogle,
      updateCreatorPricing,
      updateSocialLinks,
      updateProfile,
      checkUsernameAvailability,
      addCoins,
      spendCoins,
      checkSubscription,
      subscribeToCreator,
      unsubscribeFromCreator,
      fetchUserProfile,
      refreshUserProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

// (removed incomplete CoinTransaction interface and stray comment)

// Real function to request creator mode (submits verification)
export const requestCreatorModeApproval = async (userId, username) => {
  try {
    // Use the database function to handle the verification request
    // This bypasses RLS issues by using a SECURITY DEFINER function
    const { data, error } = await (supabase as any)
      .rpc('request_creator_verification', {
        p_user_id: userId,
        p_username: username
      });

    if (error) {
      console.error('Error requesting creator mode:', error);
      return { success: false, message: error.message };
    }

    // The function returns a JSON object with success status and message
    if (data && data.success) {
      return { success: true, message: data.message };
    } else {
      return { success: false, message: data?.message || "Failed to submit request" };
    }
  } catch (error) {
    console.error('Error in requestCreatorModeApproval:', error);
    return { success: false, message: "Failed to submit request" };
  };
}

// Function to get user's verification status
export const getVerificationStatus = async (userId) => {
  try {
    const { data, error } = await (supabase as any)
      .rpc('get_user_verification_status', {
        p_user_id: userId
      });

    if (error) {
      console.error('Error getting verification status:', error);
      return { success: false, message: error.message };
    }

    return { success: true, data: data };
  } catch (error) {
    console.error('Error in getVerificationStatus:', error);
    return { success: false, message: "Failed to get verification status" };
  };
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

// Admin access control helper
export const useAdminCheck = () => {
  const auth = useAuth();
  const user = auth?.user;
  const userProfile = auth?.userProfile;
  
  // Hardcoded admin emails as temporary workaround until database updated_at issue is resolved
  const ADMIN_EMAILS = [
    'innocentcity@gmail.com',
    'admin@socialconnect.com',
    'admin@tip.com',
    'powerbysocialconnect@gmail.com',
    'socialconnect@gmail.com',
    'tip@gmail.com',
    'admin@powerbysocialconnect.com'
  ];
  
  // Check multiple conditions for admin access
  const isEmailAdmin = user?.email && ADMIN_EMAILS.includes(user.email);
  const isPatternAdmin = user?.email && (
    user.email.includes('socialconnect') || 
    user.email.includes('innocentcity') || 
    user.email.includes('powerbysocialconnect') ||
    user.email.includes('admin')
  );
  const isDatabaseAdmin = userProfile?.is_admin === true;
  
  // Grant admin if any condition is met
  const isAdmin = isDatabaseAdmin || isEmailAdmin || isPatternAdmin || false;
  
  const requireAdmin = () => {
    if (!isAdmin) {
      throw new Error("Admin access required");
    }
  };
  
  return {
    isAdmin,
    requireAdmin,
    debugInfo: {
      email: user?.email,
      isDatabaseAdmin,
      isEmailAdmin,
      isPatternAdmin,
      finalResult: isAdmin
    }
  };
};
