"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserPlan } from "./UserPlanUtils";
import { supabase } from './_publicConfigs';

// This is a dummy auth hook. In a real app, this would come from a context provider
// that manages the user's session.

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Supabase session management
  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser(session.user);
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });
    // Initial check
    supabase.auth.getUser().then(({ data, error }) => {
      if (data?.user) setUser(data.user);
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

  return (
    <AuthContext.Provider value={{ user, isLoading, error, signUp, login, logout, checkSubscription }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export interface CoinTransaction {
  id: string;
  type: "spend" | "add" | "subscription" | "subscription_revenue";
  amount: number;
  description: string;
  timestamp: Date;
  creatorId?: number; // For subscription-related transactions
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
  // Creator subscription fields
  isCreator: boolean;
  monthlySubscriptionPrice?: number; // Only set if isCreator is true
  subscriptionRevenue?: number; // Total revenue from subscriptions (for creators)
  // User subscription tracking
  activeSubscriptions: UserSubscription[];
  creatorModeStatus?: 'off' | 'pending' | 'approved';
}

// Helper function to get initial coin balance based on plan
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

const dummyUser: AuthUser = {
  id: 100,
  username: "johndoe",
  displayName: "John Doe",
  avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1760&q=80",
  plan: "pro", // Change to 'free', 'pro', or 'elite' to test different states
  coinBalance: getInitialCoinBalance("pro"),
  isAdmin: true, // Change to false to test non-admin state
  isCreator: true, // This user is also a creator
  monthlySubscriptionPrice: 9.99, // Monthly subscription price for this creator
  subscriptionRevenue: 299.70, // Total revenue from subscriptions
  activeSubscriptions: [
    {
      creatorId: 101,
      creatorUsername: "janedoe",
      subscriptionDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
      expiryDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
      monthlyPrice: 7.99,
    },
    {
      creatorId: 102,
      creatorUsername: "artcreator",
      subscriptionDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
      expiryDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days from now
      monthlyPrice: 12.99,
    },
  ],
  transactions: [
    {
      id: "1",
      type: "add",
      amount: 100,
      description: "Initial Pro plan bonus",
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
    },
    {
      id: "2",
      type: "subscription",
      amount: 7.99,
      description: "Monthly subscription to @janedoe",
      timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
      creatorId: 101,
    },
    {
      id: "3",
      type: "subscription_revenue",
      amount: 29.97,
      description: "Subscription revenue from 3 subscribers",
      timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    },
  ],
  bio: "Just a regular user exploring the app.",
  location: "San Francisco, CA",
  socialLinks: {
    twitter: "https://twitter.com/johndoe"
  },
  creatorModeStatus: 'off',
};

// Simulate spending coins
const spendCoins = (amount: number, description: string): Promise<{ success: boolean; message: string; newBalance?: number }> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (amount <= 0) {
        resolve({ success: false, message: "Amount must be greater than 0" });
        return;
      }

      if (dummyUser.coinBalance < amount) {
        resolve({ success: false, message: "Insufficient coin balance" });
        return;
      }

      // Update balance and add transaction
      dummyUser.coinBalance -= amount;
      const transaction: CoinTransaction = {
        id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: "spend",
        amount,
        description,
        timestamp: new Date(),
      };
      dummyUser.transactions.unshift(transaction); // Add to beginning for chronological order

      console.log(`Spent ${amount} coins: ${description}. New balance: ${dummyUser.coinBalance}`);
      resolve({ 
        success: true, 
        message: `Successfully spent ${amount} coins`, 
        newBalance: dummyUser.coinBalance 
      });
    }, 500); // Simulate API delay
  });
};

// Simulate adding coins
const addCoins = (amount: number, description: string): Promise<{ success: boolean; message: string; newBalance?: number }> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (amount <= 0) {
        resolve({ success: false, message: "Amount must be greater than 0" });
        return;
      }

      // Update balance and add transaction
      dummyUser.coinBalance += amount;
      const transaction: CoinTransaction = {
        id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: "add",
        amount,
        description,
        timestamp: new Date(),
      };
      dummyUser.transactions.unshift(transaction); // Add to beginning for chronological order

      console.log(`Added ${amount} coins: ${description}. New balance: ${dummyUser.coinBalance}`);
      resolve({ 
        success: true, 
        message: `Successfully added ${amount} coins`, 
        newBalance: dummyUser.coinBalance 
      });
    }, 500); // Simulate API delay
  });
};

// Simulate subscribing to a creator
const subscribeToCreator = (creatorId: number, creatorUsername: string, monthlyPrice: number): Promise<{ success: boolean; message: string }> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Check if already subscribed
      const existingSubscription = dummyUser.activeSubscriptions.find(sub => sub.creatorId === creatorId);
      if (existingSubscription) {
        resolve({ success: false, message: "Already subscribed to this creator" });
        return;
      }

      // Check if user has enough coins (assuming subscription costs coins)
      if (dummyUser.coinBalance < monthlyPrice) {
        resolve({ success: false, message: "Insufficient coin balance for subscription" });
        return;
      }

      // Deduct coins and add subscription
      dummyUser.coinBalance -= monthlyPrice;
      
      const subscription: UserSubscription = {
        creatorId,
        creatorUsername,
        subscriptionDate: new Date(),
        expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        monthlyPrice,
      };
      
      dummyUser.activeSubscriptions.push(subscription);

      // Add transaction record
      const transaction: CoinTransaction = {
        id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: "subscription",
        amount: monthlyPrice,
        description: `Monthly subscription to @${creatorUsername}`,
        timestamp: new Date(),
        creatorId,
      };
      dummyUser.transactions.unshift(transaction);

      console.log(`Subscribed to @${creatorUsername} for $${monthlyPrice}`);
      resolve({ success: true, message: `Successfully subscribed to @${creatorUsername}` });
    }, 500);
  });
};

// Simulate unsubscribing from a creator
const unsubscribeFromCreator = (creatorId: number): Promise<{ success: boolean; message: string }> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const subscriptionIndex = dummyUser.activeSubscriptions.findIndex(sub => sub.creatorId === creatorId);
      
      if (subscriptionIndex === -1) {
        resolve({ success: false, message: "Not subscribed to this creator" });
        return;
      }

      const subscription = dummyUser.activeSubscriptions[subscriptionIndex];
      dummyUser.activeSubscriptions.splice(subscriptionIndex, 1);

      console.log(`Unsubscribed from @${subscription.creatorUsername}`);
      resolve({ success: true, message: `Successfully unsubscribed from @${subscription.creatorUsername}` });
    }, 500);
  });
};

// Check if user is subscribed to a creator
const checkSubscription = (creatorId: number): { isSubscribed: boolean; subscription?: UserSubscription } => {
  const subscription = dummyUser.activeSubscriptions.find(sub => sub.creatorId === creatorId);
  const isActive = subscription && new Date() < subscription.expiryDate;
  
  return {
    isSubscribed: !!isActive,
    subscription: isActive ? subscription : undefined,
  };
};

// Update creator subscription pricing
const updateCreatorPricing = (monthlyPrice: number): Promise<{ success: boolean; message: string }> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (!dummyUser.isCreator) {
        resolve({ success: false, message: "User is not a creator" });
        return;
      }

      if (monthlyPrice < 0) {
        resolve({ success: false, message: "Price must be non-negative" });
        return;
      }

      dummyUser.monthlySubscriptionPrice = monthlyPrice;
      console.log(`Updated subscription price to $${monthlyPrice}`);
      resolve({ success: true, message: `Subscription price updated to $${monthlyPrice}` });
    }, 500);
  });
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
      dummyUser.creatorModeStatus = 'pending';
      console.log(`Creator mode request sent to admin for user ${username} (ID: ${userId})`);
      resolve({ success: true, message: "Request sent to admin for approval." });
    }, 800);
  });
};

// Mock function to simulate admin approval
export const approveCreatorMode = (userId) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      dummyUser.creatorModeStatus = 'approved';
      resolve({ success: true, message: "Creator mode approved by admin." });
    }, 800);
  });
};