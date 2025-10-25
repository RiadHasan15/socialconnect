"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Instagram, Youtube, Twitter, Globe, MessageSquare, Heart, Coins, Crown, Users, Award, UserX, UserPlus, UserCheck } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { TipModal } from "./TipModal";
import { getUserPlanBadge } from "../helpers/UserPlanUtils";
import { SubscriptionSalesService, SubscriptionSale } from "../helpers/subscriptionSalesService";
import { ProfileDataService } from "../helpers/supabaseDataServices";
import { RealtimeService } from "../helpers/realtimeService";

import { useAuth } from "../helpers/useAuth";
import { useAuthAction } from "../hooks/useAuthAction";
import { useProfileViewTracker } from "../helpers/useProfileViewTracking";
import { useUserBlocking } from '../hooks/useUserBlocking';
import { BlockReportDialog } from './BlockReportDialog';
import supabase from '../utils/supabase/client';
import { toast } from "sonner";
import styles from "./ProfileHeader.module.css";

interface User {
  id: string; // Changed from number to string for consistency
  username: string;
  display_name: string;
  avatar_url: string;
  banner_url: string;
  plan: "free" | "pro" | "elite";
  bio?: string;
  location?: string;
  joined_date: string;
  interests: string[];
  social_links: {
    website?: string;
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    twitter?: string;
  };
  // Creator subscription fields
  is_creator?: boolean;
  monthly_subscription_price?: number;
  subscription_revenue?: number;
  subscriberCount?: number;
  profession?: string[];
  is_18_content_creator?: string;
  verificationStatus?: string;
  creator_mode_status?: string;
  is_admin?: boolean;
  // Follow/Following counts
  followerCount?: number;
  followingCount?: number;
  // Coin balance
  coin_balance?: number;
}

interface ProfileHeaderProps {
  user: User;
  currentUser: any;
  className?: string;
  lastSeen?: string;
  isOnline?: boolean;
  onProfilePictureClick?: () => void;
  currentAvatarUrl?: string;
}

export const ProfileHeader = ({ user, currentUser, className, lastSeen, isOnline, onProfilePictureClick, currentAvatarUrl }: ProfileHeaderProps) => {
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [activeSale, setActiveSale] = useState<SubscriptionSale | null>(null);
  const [saleCountdown, setSaleCountdown] = useState<string | null>(null);
  
  // Track profile views (only for other users' profiles)
  const { trackView } = useProfileViewTracker(user.id);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [isUnsubscribing, setIsUnsubscribing] = useState(false);
  const { blockUser, unblockUser, isBlocking, checkIsBlocked, getBlockedUsers } = useUserBlocking();
  const [isBlocked, setIsBlocked] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [followerCount, setFollowerCount] = useState(user.followerCount || 0);
  const [followingCount, setFollowingCount] = useState(user.followingCount || 0);
  const [creatorBalance, setCreatorBalance] = useState(user.subscription_revenue || 0);
  const [profileCoinBalance, setProfileCoinBalance] = useState(user.coin_balance || 0);
  
  const auth = useAuth();
  const subscribeToCreator = auth?.subscribeToCreator;
  const { requireAuth, LoginModal } = useAuthAction({
    action: "interact with creators",
    title: "Login to Interact",
    description: "You need to be logged in to tip, subscribe, or follow creators."
  });
  const unsubscribeFromCreator = auth?.unsubscribeFromCreator;
  const checkSubscription = auth?.checkSubscription;
  const planBadge = getUserPlanBadge(user.plan);
  
  // Both IDs should be strings now
  const isOwnProfile = currentUser?.id === user.id;
  const isCreator = user.is_creator || false;

  // Function to fetch creator balance
  const fetchCreatorBalance = async () => {
    if (!isOwnProfile || !isCreator) return;
    
    try {
      console.log('🔍 Fetching creator balance for user:', user.id);
      const { data, error } = await (supabase as any)
        .from('creator_balances')
        .select('available_amount, currency')
        .eq('creator_id', user.id)
        .single();
      
      console.log('📊 Creator balance query result:', { data, error });
      
      if (!error && data) {
        const balanceInPounds = ((data as any).available_amount / 100).toFixed(2);
        setCreatorBalance(parseFloat(balanceInPounds));
        console.log('🔄 Creator balance updated to:', balanceInPounds, 'GBP');
      } else if (error) {
        console.error('❌ Error fetching creator balance:', error);
      } else {
        console.log('⚠️ No creator balance found for user:', user.id);
      }
    } catch (error) {
      console.error('❌ Exception fetching creator balance:', error);
    }
  };

  // Function to fetch profile coin balance
  const fetchProfileCoinBalance = async () => {
    if (!isOwnProfile) return;
    
    try {
      const { data, error } = await (supabase as any)
        .from('profiles')
        .select('coin_balance')
        .eq('id', user.id)
        .single();
      
      if (!error && data) {
        setProfileCoinBalance((data as any).coin_balance || 0);
        console.log('🪙 Profile coin balance updated to:', (data as any).coin_balance);
      }
    } catch (error) {
      console.error('Error fetching profile coin balance:', error);
    }
  };

  // Combined refresh function
  const refreshAllBalances = () => {
    if (isOwnProfile) {
      fetchProfileCoinBalance();
      if (isCreator) {
        fetchCreatorBalance();
      }
    }
  };
  
  // Check subscription status
  const [isSubscribed, setIsSubscribed] = useState(false);
  
  useEffect(() => {
    const checkSub = async () => {
      if (currentUser && !isOwnProfile) {
        try {
          const { data, error } = await supabase
            .from('subscriptions')
            .select('status')
            .eq('subscriber_id', currentUser.id)
            .eq('creator_id', user.id)
            .eq('status', 'active')
            .single();
          
          setIsSubscribed(!error && !!data);
        } catch (error) {
          console.error('Error checking subscription:', error);
          setIsSubscribed(false);
        }
      }
    };
    checkSub();
  }, [currentUser, user.id, isOwnProfile]);
  const basePrice = user.monthly_subscription_price || 0;
  const discountedPrice = activeSale ? Math.max(0, basePrice * (1 - (activeSale.discount_percent / 100))) : null;

  // Fetch balances on component mount and set up refresh
  useEffect(() => {
    refreshAllBalances();
    
    // Set up interval to refresh balances every 5 seconds
    const interval = setInterval(refreshAllBalances, 5000);
    
    return () => clearInterval(interval);
  }, [isOwnProfile, isCreator, user.id]);

  // Check follow status on component mount
  useEffect(() => {
    const checkFollowStatus = async () => {
      if (currentUser && !isOwnProfile) {
        try {
          const following = await ProfileDataService.checkIfFollowing(
            currentUser.id.toString(),
            user.id.toString()
          );
          setIsFollowing(following);
        } catch (error) {
          console.error('Error checking follow status:', error);
        }
      }
    };

    checkFollowStatus();
  }, [currentUser, user.id, isOwnProfile]);

  // Check if user is blocked
  useEffect(() => {
    const checkBlockStatus = async () => {
      if (currentUser && !isOwnProfile) {
        try {
          const blocked = await checkIsBlocked(user.id);
          setIsBlocked(blocked);
        } catch (error) {
          console.error('Error checking block status:', error);
        }
      }
    };

    checkBlockStatus();
  }, [currentUser, user.id, isOwnProfile, checkIsBlocked]);

  // Load follower/following counts
  useEffect(() => {
    const loadCounts = async () => {
      try {
        const [followers, following] = await Promise.all([
          ProfileDataService.getFollowerCount(user.id.toString()),
          ProfileDataService.getFollowingCount(user.id.toString())
        ]);
        setFollowerCount(followers);
        setFollowingCount(following);
      } catch (error) {
        console.error('Error loading follow counts:', error);
      }
    };

    loadCounts();
  }, [user.id]);

  // Load active sale
  useEffect(() => {
    const loadSale = async () => {
      try {
        const sale = await SubscriptionSalesService.getActiveSale(user.id.toString());
        setActiveSale(sale);
      } catch {}
    };
    loadSale();
    const sub = RealtimeService.subscribeToCreatorSale(user.id.toString(), async () => {
      try {
        const sale = await SubscriptionSalesService.getActiveSale(user.id.toString());
        setActiveSale(sale);
      } catch {}
    });
    return () => {
      RealtimeService.unsubscribe(`subscription-sales:${user.id}`);
    };
  }, [user.id]);

  // Countdown updater
  useEffect(() => {
    if (!activeSale?.end_at) {
      setSaleCountdown(null);
      return;
    }
    const updateCountdown = () => {
      const end = new Date(activeSale.end_at).getTime();
      const now = Date.now();
      const diff = end - now;
      if (diff <= 0) {
        setSaleCountdown('Ended');
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      if (d > 0) setSaleCountdown(`${d}d ${h}h`);
      else if (h > 0) setSaleCountdown(`${h}h ${m}m`);
      else setSaleCountdown(`${m}m`);
    };
    updateCountdown();
    const id = setInterval(updateCountdown, 60000); // update each minute
    return () => clearInterval(id);
  }, [activeSale?.end_at]);

  // Subscribe to real-time follow updates for this profile
  useEffect(() => {
    if (!user?.id) return;

    const subscription = RealtimeService.subscribeToFollowUpdates(
      user.id.toString(),
      (update) => {
        console.log('Real-time follow update:', update);
        
        if (update.type === 'received') {
          // Someone followed/unfollowed this user
          if (update.event === 'INSERT') {
            setFollowerCount(prev => prev + 1);
            // Check if current user was the one who followed
            if (currentUser && update.data.new?.follower_id === currentUser.id.toString()) {
              setIsFollowing(true);
            }
          } else if (update.event === 'DELETE') {
            setFollowerCount(prev => Math.max(0, prev - 1));
            // Check if current user was the one who unfollowed
            if (currentUser && update.data.old?.follower_id === currentUser.id.toString()) {
              setIsFollowing(false);
            }
          }
        }
        
        if (update.type === 'made' && currentUser && user.id.toString() === currentUser.id.toString()) {
          // This user followed/unfollowed someone else (update following count on own profile)
          if (update.event === 'INSERT') {
            setFollowingCount(prev => prev + 1);
          } else if (update.event === 'DELETE') {
            setFollowingCount(prev => Math.max(0, prev - 1));
          }
        }
      }
    );

    return () => {
      RealtimeService.unsubscribe(`follows-received:${user.id}`);
      RealtimeService.unsubscribe(`follows-made:${user.id}`);
    };
  }, [user.id, currentUser]);

  // Track profile view when component mounts (only for other users' profiles)
  useEffect(() => {
    if (currentUser && !isOwnProfile) {
      // Track the profile view
      trackView();
    }
  }, [currentUser, isOwnProfile, trackView]);

  const handleTipClick = () => {
    requireAuth(() => setIsTipModalOpen(true));
  };

  const handleCloseTipModal = () => {
    setIsTipModalOpen(false);
  };

  const handleSubscribe = async () => {
    requireAuth(async () => {
      if (!user.monthly_subscription_price || !currentUser?.id) {
        toast.error('Unable to process subscription');
        return;
      }
    
    setIsSubscribing(true);
    try {
      const response = await fetch('/api/subscriptions/coin-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          user_id: currentUser.id, 
          creator_id: user.id 
        })
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        toast.success('Successfully subscribed!');
        // Refresh the page to update UI
        window.location.reload();
      } else {
        toast.error(data.error || 'Subscription failed');
      }
    } catch (error) {
      console.error('Error creating subscription:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubscribing(false);
    }
    });
  };

  const handleUnsubscribe = async () => {
    if (!unsubscribeFromCreator) return;
    setIsUnsubscribing(true);
    try {
      const result = await unsubscribeFromCreator(user.id);
      if (result.success) {
        console.log('Successfully unsubscribed from creator');
        // In a real app, you might want to show a success toast or refresh data
      } else {
        console.error('Failed to unsubscribe:', result.message);
        // In a real app, you might want to show an error toast
      }
    } catch (error) {
      console.error('Error unsubscribing:', error);
    } finally {
      setIsUnsubscribing(false);
    }
  };

  const handleBlockUser = async () => {
    if (!currentUser || isOwnProfile) return;
    
    try {
      if (isBlocked) {
        // Unblock user
        const success = await unblockUser(user.id);
        if (success) {
          setIsBlocked(false);
          toast.success('User unblocked successfully');
        } else {
          toast.error('Failed to unblock user');
        }
      } else {
        // Block user - show reason dialog
        const reason = window.prompt('Please provide a reason for blocking this user:');
        if (!reason) return; // User cancelled
        
        const success = await blockUser(user.id, reason, 'other');
        if (success) {
          setIsBlocked(true);
          toast.success('User blocked successfully');
        } else {
          toast.error('Failed to block user');
        }
      }
    } catch (error) {
      console.error('Error blocking/unblocking user:', error);
      toast.error('An error occurred');
    }
  };

  const handleMessage = async () => {
    if (!currentUser || isOwnProfile) return;
    
    try {
      // Navigate to messages page with the user's id for direct conversation
      window.location.href = `/messages?uid=${user.id}`;
    } catch (error) {
      console.error('Error opening message:', error);
      toast.error('Failed to open message');
    }
  };

  const handleFollow = async () => {
    requireAuth(async () => {
      if (!currentUser || isOwnProfile) return;

    setIsFollowLoading(true);
    try {
      if (isFollowing) {
        // Unfollow
        const result = await ProfileDataService.unfollowUser(
          currentUser.id.toString(),
          user.id.toString()
        );
        
        if (result.success) {
          setIsFollowing(false);
          setFollowerCount(prev => Math.max(0, prev - 1));
        } else {
          console.error('Failed to unfollow:', result.message);
        }
      } else {
        // Follow
        const result = await ProfileDataService.followUser(
          currentUser.id.toString(),
          user.id.toString()
        );
        
        if (result.success) {
          setIsFollowing(true);
          setFollowerCount(prev => prev + 1);
        } else {
          console.error('Failed to follow:', result.message);
        }
      }
    } catch (error) {
      console.error('Error in follow/unfollow:', error);
    } finally {
      setIsFollowLoading(false);
    }
    });
  };

  const socialLinks = [
    user?.social_links?.website && {
      icon: (
        <svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
        </svg>
      ),
      href: user?.social_links?.website,
      name: "Website",
      className: styles.socialIconWebsite,
    },
    user?.social_links?.instagram && {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 256 256" fill="currentColor">
          <path d="M128 23.064c34.177 0 38.225.13 51.722.745 12.48.57 19.258 2.655 23.769 4.408 5.974 2.322 10.238 5.096 14.717 9.575 4.48 4.479 7.253 8.743 9.575 14.717 1.753 4.511 3.838 11.289 4.408 23.768.615 13.498.745 17.546.745 51.723 0 34.178-.13 38.226-.745 51.723-.57 12.48-2.655 19.257-4.408 23.768-2.322 5.974-5.096 10.239-9.575 14.718-4.479 4.479-8.743 7.253-14.717 9.574-4.511 1.753-11.289 3.839-23.769 4.408-13.495.616-17.543.746-51.722.746-34.18 0-38.228-.13-51.723-.746-12.48-.57-19.257-2.655-23.768-4.408-5.974-2.321-10.239-5.095-14.718-9.574-4.479-4.48-7.253-8.744-9.574-14.718-1.753-4.51-3.839-11.288-4.408-23.768-.616-13.497-.746-17.545-.746-51.723 0-34.177.13-38.225.746-51.722.57-12.48 2.655-19.258 4.408-23.769 2.321-5.974 5.095-10.238 9.574-14.717 4.48-4.48 8.744-7.253 14.718-9.575 4.51-1.753 11.288-3.838 23.768-4.408 13.497-.615 17.545-.745 51.723-.745M128 0C93.237 0 88.878.147 75.226.77c-13.625.622-22.93 2.786-31.071 5.95-8.418 3.271-15.556 7.648-22.672 14.764C14.367 28.6 9.991 35.738 6.72 44.155 3.555 52.297 1.392 61.602.77 75.226.147 88.878 0 93.237 0 128c0 34.763.147 39.122.77 52.774.622 13.625 2.785 22.93 5.95 31.071 3.27 8.417 7.647 15.556 14.763 22.672 7.116 7.116 14.254 11.492 22.672 14.763 8.142 3.165 17.446 5.328 31.07 5.95 13.653.623 18.012.77 52.775.77s39.122-.147 52.774-.77c13.624-.622 22.929-2.785 31.07-5.95 8.418-3.27 15.556-7.647 22.672-14.763 7.116-7.116 11.493-14.254 14.764-22.672 3.164-8.142 5.328-17.446 5.95-31.07.623-13.653.77-18.012.77-52.775s-.147-39.122-.77-52.774c-.622-13.624-2.786-22.929-5.95-31.07-3.271-8.418-7.648-15.556-14.764-22.672C227.4 14.368 220.262 9.99 211.845 6.72c-8.142-3.164-17.447-5.328-31.071-5.95C167.122.147 162.763 0 128 0Zm0 62.27C91.698 62.27 62.27 91.7 62.27 128c0 36.302 29.428 65.73 65.73 65.73 36.301 0 65.73-29.428 65.73-65.73 0-36.301-29.429-65.73-65.73-65.73Zm0 108.397c-23.564 0-42.667-19.103-42.667-42.667S104.436 85.333 128 85.333s42.667 19.103 42.667 42.667-19.103 42.667-42.667 42.667Zm83.686-110.994c0 8.484-6.876 15.36-15.36 15.36-8.483 0-15.36-6.876-15.36-15.36 0-8.483 6.877-15.36 15.36-15.36 8.484 0 15.36 6.877 15.36 15.36Z"/>
        </svg>
      ),
      href: user?.social_links?.instagram,
      name: "Instagram",
      className: styles.socialIconInstagram,
    },
    user?.social_links?.tiktok && {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 256 290" fill="none">
          <path fill="#FF004F" d="M189.72 104.42c18.68 13.34 41.56 21.2 66.27 21.2V78.09c-4.68 0-9.34-.49-13.92-1.46v37.41c-24.71 0-47.59-7.85-66.27-21.2v96.99c0 48.52-39.36 87.86-87.9 87.86-18.11 0-34.95-5.47-48.93-14.86 15.96 16.31 38.22 26.43 62.85 26.43 48.55 0 87.9-39.33 87.9-87.86v-96.99h-.002Zm17.17-47.95c-9.55-10.42-15.81-23.89-17.17-38.78v-6.11h-13.19c3.32 18.93 14.64 35.1 30.36 44.9ZM69.67 225.61c-5.33-6.99-8.22-15.54-8.2-24.33 0-22.19 18-40.19 40.21-40.19 4.14 0 8.25.63 12.2 1.88v-48.59c-4.61-.63-9.26-.9-13.91-.8v37.82c-3.95-1.25-8.06-1.89-12.2-1.88-22.21 0-40.21 17.99-40.21 40.19 0 15.69 8.99 29.28 22.12 35.9Z"/>
          <path fill="#000" d="M175.8 92.85c18.68 13.34 41.56 21.2 66.27 21.2V76.63c-13.79-2.94-26-10.14-35.19-20.16-15.72-9.8-27.04-25.97-30.36-44.9H141.89v189.84c-.08 22.13-18.05 40.05-40.21 40.05-13.06 0-24.66-6.22-32.01-15.86-13.12-6.62-22.12-20.21-22.12-35.9 0-22.19 18-40.19 40.21-40.19 4.25 0 8.36.66 12.2 1.88v-37.82c-47.69.98-86.05 39.93-86.05 87.83 0 23.91 9.55 45.59 25.05 61.43 13.99 9.39 30.82 14.86 48.93 14.86 48.55 0 87.9-39.33 87.9-87.86V92.85h-.001Z"/>
          <path fill="#00F2EA" d="M242.07 76.63V66.51c-12.44.02-24.63-3.46-35.19-10.05 9.34 10.22 21.64 17.27 35.19 20.16Zm-65.54-65.06a67.79 67.79 0 0 1-.73-5.46V0h-47.83v189.85c-.08 22.13-18.05 40.05-40.21 40.05-6.51 0-12.65-1.54-18.09-4.29 7.35 9.64 18.95 15.86 32.01 15.86 22.16 0 40.13-17.92 40.21-40.05V11.57h34.64ZM99.97 113.58V102.81c-4-.55-8.03-.82-12.06-.82-48.55 0-87.9 39.33-87.9 87.85 0 30.42 15.47 57.23 38.97 73-15.5-15.84-25.05-37.52-25.05-61.43 0-47.9 38.35-86.85 86.05-87.83Z"/>
        </svg>
      ),
      href: user?.social_links?.tiktok,
      name: "TikTok",
      className: styles.socialIconTikTok,
    },
    user?.social_links?.youtube && {
      icon: (
        <svg viewBox="0 0 256 180" width="32" height="32" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
          <path d="M250.346 28.075A32.18 32.18 0 0 0 227.69 5.418C207.824 0 127.87 0 127.87 0S47.912.164 28.046 5.582A32.18 32.18 0 0 0 5.39 28.24c-6.009 35.298-8.34 89.084.165 122.97a32.18 32.18 0 0 0 22.656 22.657c19.866 5.418 99.822 5.418 99.822 5.418s79.955 0 99.82-5.418a32.18 32.18 0 0 0 22.657-22.657c6.338-35.348 8.291-89.1-.164-123.134Z" fill="#FF0000"/>
          <path fill="#FFF" d="m102.421 128.06 66.328-38.418-66.328-38.418z"/>
        </svg>
      ),
      href: user?.social_links?.youtube,
      name: "YouTube",
      className: styles.socialIconYouTube,
    },
    user?.social_links?.twitter && {
      icon: (
        <svg viewBox="0 0 256 209" width="32" height="32" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
          <path d="M256 25.45c-9.42 4.177-19.542 7-30.166 8.27 10.845-6.5 19.172-16.793 23.093-29.057a105.183 105.183 0 0 1-33.351 12.745C205.995 7.201 192.346.822 177.239.822c-29.006 0-52.523 23.516-52.523 52.52 0 4.117.465 8.125 1.36 11.97-43.65-2.191-82.35-23.1-108.255-54.876-4.52 7.757-7.11 16.78-7.11 26.404 0 18.222 9.273 34.297 23.365 43.716a52.312 52.312 0 0 1-23.79-6.57c-.003.22-.003.44-.003.661 0 25.447 18.104 46.675 42.13 51.5a52.592 52.592 0 0 1-23.718.9c6.683 20.866 26.08 36.05 49.062 36.475-17.975 14.086-40.622 22.483-65.228 22.483-4.24 0-8.42-.249-12.529-.734 23.243 14.902 50.85 23.597 80.51 23.597 96.607 0 149.434-80.031 149.434-149.435 0-2.278-.05-4.543-.152-6.795A106.748 106.748 0 0 0 256 25.45" fill="#1DA1F2"/>
        </svg>
      ),
      href: user?.social_links?.twitter,
      name: "Twitter",
      className: styles.socialIconTwitter,
    },
  ].filter(Boolean);

  return (
    <header className={`${styles.container} ${className}`}>
      <div className={styles.banner}>
        <img src={user.banner_url || '/placeholder-banner.jpg'} alt={`${user.display_name}'s banner`} className={styles.bannerImage} />
      </div>
      <div className={styles.headerContent}>
        <div className={styles.avatarContainer}>
          <Avatar 
            className={styles.avatar} 
            style={{ cursor: isOwnProfile && onProfilePictureClick ? 'pointer' : 'default' }}
            onClick={isOwnProfile && onProfilePictureClick ? onProfilePictureClick : undefined}
          >
            <AvatarImage src={currentAvatarUrl || user.avatar_url || '/placeholder-user.jpg'} alt={user.display_name} />
            <AvatarFallback>{user.display_name?.charAt(0) || user.username?.charAt(0) || '?'}</AvatarFallback>
          </Avatar>
          <div className={styles.badgeContainer}>
            {planBadge.label && (
              <Badge 
                variant={planBadge.variant} 
                className={`${styles.badge} ${user.plan === "elite" ? styles.eliteBadge : ""}`}
              >
                {planBadge.label}
              </Badge>
            )}
            {isCreator && (
              <Badge className={styles.creatorBadge}>
                <Crown size={12} />
                Creator
              </Badge>
            )}
            {/* Profession Badges */}
            {Array.isArray(user.profession) && user.profession.map((prof) => (
              <Badge key={prof} profession={
                prof === "Influencer" ? "influencer" :
                prof === "Brand" ? "brand" :
                prof === "Content Creator" ? "contentCreator" :
                prof === "Artist" ? "artist" :
                prof === "Musician" ? "musician" :
                "none"
              } className={styles.professionBadge}>
                {prof}
              </Badge>
            ))}
            {user.is_18_content_creator === "Yes" && (
              <Badge profession="adult" className={styles.professionBadge}>
                18+
              </Badge>
            )}
            {(user.verificationStatus === 'verified' || user.creator_mode_status === 'approved' || user.is_admin) && (
              <span className={styles.profileVerifiedBadge}>
                <svg width="14" height="14" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="10" fill="#21cbf3"/><path d="M6 10.5l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                Verified
              </span>
            )}
          </div>
        </div>

        <div className={styles.displayNameRow}>
          <span className={styles.displayName}>{user.display_name}</span>
        </div>

        <div className={styles.actions}>
          {isOwnProfile ? (
            <>
              <div className={styles.followStats}>
                <div className={styles.statItem}>
                  <Users size={16} />
                  <span>{followerCount} followers</span>
                </div>
                <div className={styles.statItem}>
                  <Heart size={16} />
                  <span>{followingCount} following</span>
                </div>
              </div>
              <div className={styles.coinBalance}>
                <Coins size={20} className={styles.coinIcon} />
                <span className={styles.balanceText}>
                  {profileCoinBalance} coins
                </span>
              </div>
              {isCreator && (
                <div className={styles.creatorStats}>
                  {user.subscriberCount && user.subscriberCount > 0 && (
                    <div className={styles.subscriberStats}>
                      <div className={styles.subscriberButton}>
                        <div className={styles.subscriberButtonTop}>
                          <Users size={16} />
                          <span>Subscribers</span>
                        </div>
                        <div className={styles.subscriberButtonBottom}>
                          <span className={styles.subscriberNumberInButton}>{user.subscriberCount}</span>
                          <span className={styles.subscriberPercentageInButton}>
                            ({((user.subscriberCount) / Math.max(1, (user.subscriberCount) + 10) * 100).toFixed(1)}%)
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className={styles.earningsDisplay}>
                    <span className={styles.earningsIcon}>£</span>
                    <span className={styles.earningsText}>{creatorBalance.toFixed(2)}</span>
                  </div>
                </div>
              )}
              <Link href="/settings">
                <Button variant="outline" className={styles.editProfileButton}>
                  <UserCheck size={16} />
                  Edit Profile
                </Button>
              </Link>
            </>
          ) : (
            <>
              <div className={styles.followStats}>
                <div className={styles.statItem}>
                  <Users size={16} />
                  <span>{followerCount} followers</span>
                </div>
                <div className={styles.statItem}>
                  <Heart size={16} />
                  <span>{followingCount} following</span>
                </div>
              </div>
              <Button 
                variant={isFollowing ? "outline" : "primary"}
                onClick={handleFollow}
                disabled={isFollowLoading}
                className={styles.followButton}
              >
                {isFollowLoading ? (
                  'Loading...'
                ) : isFollowing ? (
                  <>
                    <UserCheck size={16} />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus size={16} />
                    Follow
                  </>
                )}
              </Button>
              <Button onClick={handleMessage}>
                <MessageSquare size={16} /> Message
              </Button>
              {isCreator && (
                <Button 
                  className={styles.subscribeButtonBlack}
                  onClick={handleSubscribe}
                  disabled={isSubscribing}
                >
                  <Crown size={16} />
                  {isSubscribing ? 'Subscribing...' : 'Subscribe'}
                </Button>
              )}
              {isCreator && user.monthly_subscription_price && (
                isSubscribed ? (
                  <div className={styles.subscriptionInfo}>
                    <Badge variant="secondary" className={styles.subscribedBadge}>
                      Subscribed
                    </Badge>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handleUnsubscribe}
                      disabled={isUnsubscribing}
                    >
                      {isUnsubscribing ? 'Unsubscribing...' : 'Manage'}
                    </Button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {activeSale && (
                      <Badge variant="secondary">{Math.round(activeSale.discount_percent)}% OFF{saleCountdown ? ` · Ends in ${saleCountdown}` : ''}</Badge>
                    )}
                    <Button 
                      className={styles.subscribeButton}
                      onClick={handleSubscribe}
                      disabled={isSubscribing}
                    >
                      <Crown size={16} />
                      {isSubscribing ? 'Subscribing...' : (
                        activeSale && discountedPrice !== null ? (
                          <>
                            <span style={{ textDecoration: 'line-through', opacity: 0.7, marginRight: 6 }}>£{basePrice.toFixed(2)}</span>
                            £{discountedPrice.toFixed(2)}/mo
                          </>
                        ) : (
                          `Subscribe £${basePrice.toFixed(2)}/mo`
                        )
                      )}
                    </Button>
                  </div>
                )
              )}
              <Button className={styles.tipButton} onClick={handleTipClick}>
                <Coins size={16} /> Tip
              </Button>
              
              {isBlocked ? (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleBlockUser}
                  disabled={isBlocking}
                  className={styles.blockButton}
                >
                  <UserX size={16} />
                  {isBlocking ? 'Unblocking...' : 'Unblock'}
                </Button>
              ) : (
                <BlockReportDialog targetUserId={user.id} targetUsername={user.username}>
                  <Button 
                    variant="destructive" 
                    size="sm"
                    className={styles.blockButton}
                  >
                    <UserX size={16} />
                    Block/Report
                  </Button>
                </BlockReportDialog>
              )}
            </>
          )}
        </div>
      </div>

      <div className={styles.userInfo}>
        <h1 className={styles.displayName}>{user.display_name}</h1>
        <p className={styles.username}>@{user.username}</p>
        {!isOwnProfile && lastSeen && (
          <div className={styles.lastSeenContainer}>
            <span className={styles.lastSeen}>Last seen {lastSeen}</span>
          </div>
        )}
        {user.location && <p className={styles.location}>{user.location}</p>}
        <p className={styles.bio}>{user.bio}</p>
        
        {socialLinks.length > 0 && (
          <div className={styles.socials}>
            {socialLinks.map(link => link && (
              <a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer" className={link.className}>
                {link.icon}
              </a>
            ))}
          </div>
        )}
      </div>

      <TipModal
        isOpen={isTipModalOpen}
        onClose={handleCloseTipModal}
        creator={{
          id: user.id,
          username: user.username,
          display_name: user.display_name,
          avatar_url: user.avatar_url,
          plan: user.plan
        }}
        onTipSent={refreshAllBalances}
      />

      {/* Login Required Modal */}
      <LoginModal />
    </header>
  );
};
