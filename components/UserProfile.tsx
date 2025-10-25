"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { ProfileHeader } from "./ProfileHeader";
// ...existing code...
import { PostCard } from "./PostCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./Tabs";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Skeleton } from "./Skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./Dialog";
import { Lock, Crown, Calendar, CreditCard, Play, X, Plus, Camera, ChevronLeft, ChevronRight, Home, Video } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { getUserPlanBadge, canAccessPremiumContent } from "../helpers/UserPlanUtils";
import type { Database } from '../supabase/database.types';
type Profile = Database['public']['Tables']['profiles']['Row'];
import { FeedDataService, SupabasePost } from "../helpers/supabaseDataServices";
import { SUPABASE_CONFIG } from "../utils/supabase/config";
import supabase from '../utils/supabase/client';
import { toast } from "sonner";
import Link from "next/link";
// Photo views are already implemented in the existing system
import TipHighlightsSection from "./TipHighlights/TipHighlightsSection";
import styles from "./UserProfile.module.css";

interface UserProfileProps {
  user: Profile;
}

// Mock posts data - in a real app this would come from an API
const mockPosts = [
  {
    id: "p1",
    caption: "Just finished this amazing artwork! What do you think? 🎨",
    mediaUrl: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "free" as const,
    location: "Art Studio",
    timestamp: "2025-01-23T10:00:00Z",
    likes: 124,
    comments: 18,
  },
  {
    id: "p2", 
    caption: "Behind the scenes of my latest photoshoot 📸✨",
    mediaUrl: "https://images.unsplash.com/photo-1493863641943-9b68992a8d07?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "subscription" as const,
    location: "Private Studio",
    timestamp: "2025-01-22T15:30:00Z",
    likes: 89,
    comments: 12,
  },
  {
    id: "p3",
    caption: "Exclusive content for my VIP subscribers! 💎",
    mediaUrl: "https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "pay-per-post" as const,
    postPrice: 50,
    timestamp: "2025-01-21T18:45:00Z",
    likes: 156,
    comments: 24,
  },
];

// Mock TipHighlights data - only for Pro and Elite users
const mockTipHighlights = [
  {
    id: "th1",
    title: "Best Moments 2024 ✨",
    category: "Best Moments",
    thumbnailUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4",
    duration: "2:15",
    views: 3420,
    likes: 267,
    tier: "elite" as const,
    isPinned: true,
  },
  {
    id: "th2",
    title: "Behind the Scenes 🎬",
    category: "Behind the Scenes",
    thumbnailUrl: "https://images.unsplash.com/photo-1485846234645-a62644f84728?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_2mb.mp4",
    duration: "1:45",
    views: 2156,
    likes: 189,
    tier: "pro" as const,
    isPinned: false,
  },
  {
    id: "th3",
    title: "Creative Process 🎨",
    category: "Process",
    thumbnailUrl: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4",
    duration: "3:22",
    views: 4890,
    likes: 356,
    tier: "elite" as const,
    isPinned: true,
  },
];

// Helper function to format last seen time (timezone-aware)
const formatLastSeen = (lastSeenDate: Date): string => {
  const now = new Date();
  const ms = now.getTime() - lastSeenDate.getTime();

  // Use Intl.RelativeTimeFormat for locale-aware relative strings
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const minutes = Math.round(ms / 60000);
  const hours = Math.round(ms / 3600000);
  const days = Math.round(ms / 86400000);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return rtf.format(-minutes, 'minute');
  if (hours < 24) return rtf.format(-hours, 'hour');
  if (days < 7) return rtf.format(-days, 'day');

  // For older dates, show localized absolute date with timezone
  const dtf = new Intl.DateTimeFormat(undefined, {
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
    timeZoneName: 'short'
  });
  return dtf.format(lastSeenDate);
};

export const UserProfile = ({ user }: UserProfileProps) => {
  const router = useRouter();
  const authContext = useAuth();
  const { user: currentUser, userProfile: currentUserProfile, checkSubscription, subscribeToCreator, unsubscribeFromCreator, fetchUserProfile, isAuthReady } = authContext || {};
  const [activeTab, setActiveTab] = useState("free");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [selectedHighlight, setSelectedHighlight] = useState<{
    videoUrl: string;
    thumbnailUrl: string;
    category: string;
    tier: string;
    title: string;
    views: number;
    likes: number;
    duration: string;
    isPinned: boolean;
  } | null>(null);
  const [selectedImage, setSelectedImage] = useState<{
    imageUrl: string;
    viewCount: number;
    uploadedAt: string;
    isFeatured: boolean;
  } | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [profilePhotos, setProfilePhotos] = useState<string[]>([]);
  const [photoViewCounts, setPhotoViewCounts] = useState<{[key: string]: number}>({});
  const [isUploading, setIsUploading] = useState(false);
  const [currentProfilePictureUrl, setCurrentProfilePictureUrl] = useState<string | null>(user.avatar_url || null);
  const [isSettingProfilePicture, setIsSettingProfilePicture] = useState(false);
  
  // Helper function to compare image URLs (handles trailing slashes and minor differences)
  const isSameImageUrl = (url1: string | null, url2: string | null): boolean => {
    if (!url1 || !url2) return false;
    const normalize = (url: string) => url.replace(/\/$/, '').toLowerCase();
    return normalize(url1) === normalize(url2);
  };

  // Sync currentProfilePictureUrl with user prop changes
  useEffect(() => {
    setCurrentProfilePictureUrl(user.avatar_url || null);
  }, [user.avatar_url]);
  
  // Carousel state for photo gallery
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  
  // Responsive photos per view - show more photos but allow scrolling when needed
  const photosPerView = windowWidth < 768 ? 4 : 8; // 4 on mobile, 8 on desktop

  // Helper: Track photo view using existing system
  const trackPhotoView = async (photoUrl: string, photoOwnerId: string) => {
    try {
      // Use the existing increment_photo_view_count function
      const { error } = await (supabase as any).rpc('increment_photo_view_count', {
        p_user_id: photoOwnerId,
        p_photo_url: photoUrl
      });
      
      if (error) {
        console.error('Error tracking photo view:', error);
      }
    } catch (error) {
      console.error('Error tracking photo view:', error);
    }
  };

  // Helper: Fetch view counts for profile photos
  const fetchPhotoViewCounts = async (userId: string, photoUrls: string[]) => {
    if (!userId || !photoUrls || photoUrls.length === 0) return {};
    
    try {
      // Try using the SQL function first for better performance
      const { data, error } = await (supabase.rpc as any)('get_photo_view_counts', {
        p_user_id: userId,
        p_photo_urls: photoUrls
      });
      
      if (error) {
        console.error('Error fetching photo view counts via RPC:', error);
        // Fallback to direct table query
        const response = await (supabase as any)
          .from('profile_photo_views')
          .select('photo_url, view_count')
          .eq('user_id', userId);
        
        if (response.data) {
          const viewMap: {[key: string]: number} = {};
          response.data.forEach((row: any) => {
            if (photoUrls.includes(row.photo_url)) {
              viewMap[row.photo_url] = row.view_count || 0;
            }
          });
          return viewMap;
        }
        return {};
      }
      
      // Convert array result to map
      const viewMap: {[key: string]: number} = {};
      if (data) {
        data.forEach((row: any) => {
          viewMap[row.photo_url] = row.view_count || 0;
        });
      }
      return viewMap;
    } catch (error) {
      console.error('Error in fetchPhotoViewCounts:', error);
      return {};
    }
  };

  // Helper: Increment view count for a photo
  const incrementPhotoViewCount = async (userId: string, photoUrl: string) => {
    if (!userId || !photoUrl) return;
    
    try {
      // Try using the SQL function first for better performance
      const { error } = await (supabase.rpc as any)('increment_photo_view_count', {
        p_user_id: userId,
        p_photo_url: photoUrl
      });
      
      if (error) {
        console.error('Error incrementing photo view count via RPC:', error);
        // Fallback to manual upsert
        const { data: existing } = await (supabase as any)
          .from('profile_photo_views')
          .select('id, view_count')
          .eq('user_id', userId)
          .eq('photo_url', photoUrl)
          .single();
          
        if (existing) {
          await (supabase as any)
            .from('profile_photo_views')
            .update({ 
              view_count: (existing.view_count || 0) + 1, 
              last_viewed_at: new Date().toISOString() 
            })
            .eq('id', existing.id);
        } else {
          await (supabase as any)
            .from('profile_photo_views')
            .insert({ 
              user_id: userId, 
              photo_url: photoUrl, 
              view_count: 1, 
              last_viewed_at: new Date().toISOString() 
            });
        }
      }
    } catch (error) {
      console.error('Error in incrementPhotoViewCount:', error);
    }
  };

  // Update window width on resize
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  // Load user's uploaded photos on component mount
  useEffect(() => {
    const loadUserPhotos = async () => {
      try {
        // Get user's uploaded photos from storage
        const { data: files, error } = await supabase.storage
          .from('posts')
          .list(`${user.id}/profile_photos`, {
            limit: 100,
            sortBy: { column: 'created_at', order: 'desc' }
          });

        if (error) {
          console.error('Error loading photos:', error);
          return;
        }

        if (files && files.length > 0) {
          // Filter out any system files (folders, etc)
          const imageFiles = files.filter(file => 
            file.name && 
            !file.name.includes('.emptyFolderPlaceholder') &&
            (file.name.endsWith('.jpg') || file.name.endsWith('.jpeg') || 
             file.name.endsWith('.png') || file.name.endsWith('.webp'))
          );

          const photoUrls = imageFiles.map(file => {
            const { data: { publicUrl } } = supabase.storage
              .from('posts')
              .getPublicUrl(`${user.id}/profile_photos/${file.name}`);
            return publicUrl;
          });
          setProfilePhotos(photoUrls);

          // Fetch view counts for these photos
          const viewCounts = await fetchPhotoViewCounts(user.id, photoUrls);
          setPhotoViewCounts(viewCounts);
        }
      } catch (error) {
        console.error('Error loading user photos:', error);
      }
    };

    if (user?.id) {
      loadUserPhotos();
    }
  }, [user?.id]);
  
  // Posts state
  const [userPosts, setUserPosts] = useState<SupabasePost[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  
  const isOwnProfile = currentUser?.id === user.id; // Compare as strings since user.id is still a string here
  const [subscriptionData, setSubscriptionData] = useState<{ isSubscribed: boolean; subscription: any } | null>(null);
  const planBadge = getUserPlanBadge(user.plan as any);

  // Fetch subscription data
  useEffect(() => {
    const fetchSubscriptionData = async () => {
      if (checkSubscription && user.id) {
        try {
          const result = await checkSubscription(user.id);
          setSubscriptionData(result);
        } catch (error) {
          console.error('Error fetching subscription data:', error);
        }
      }
    };
    fetchSubscriptionData();
  }, [checkSubscription, user.id]);

  // Fetch user posts
  const fetchUserPosts = async () => {
    setIsLoadingPosts(true);
    try {
      const result = await FeedDataService.getUserPosts(user.id, 'all', 0, 20);
      setUserPosts(result.posts);
      setHasMorePosts(result.hasMore);
    } catch (error) {
      console.error('Error fetching user posts:', error);
    } finally {
      setIsLoadingPosts(false);
    }
  };

  useEffect(() => {
    if (isAuthReady && user?.id) {
      fetchUserPosts();
    }
  }, [isAuthReady, user?.id]);

  // Refresh posts function
  const refreshPosts = () => {
    fetchUserPosts();
  };

  // Click handlers for profile actions
  const handleCreatePost = () => {
    if (typeof window !== 'undefined') {
      window.location.href = '/post/new';
    }
  };

  const handleAddPhoto = () => {
    // Block if free plan and reached limit
    if (user.plan === "free" && allowedImages.length >= 5) {
      toast.error('Photo limit reached for Free plan. Upgrade for unlimited photos.');
      return;
    }
    setShowUploadModal(true);
  };

  // Handle post deletion
  const handleDeletePost = async (postId: string) => {
    // Remove the post from the local state immediately for better UX
    setUserPosts(prevPosts => prevPosts.filter(post => post.id !== postId));
    
    // Also refresh the data to ensure consistency
    try {
      await fetchUserPosts();
    } catch (error) {
      console.error('Error refreshing posts after deletion:', error);
    }
  };

  // Handle post editing
  const handleEditPost = (postId: string) => {
    // Navigate to edit post page
    router.push(`/post/edit/${postId}`);
  };

  // Handle photo deletion
  const handleDeletePhoto = async (photoUrl: string, imageId: string) => {
    try {
      const confirmDelete = window.confirm('Are you sure you want to delete this photo?');
      if (!confirmDelete) return;

      // Extract filename from URL for uploaded photos
      const urlParts = photoUrl.split('/');
      const fileName = urlParts[urlParts.length - 1];
      const filePath = `${user.id}/profile_photos/${fileName}`;

      // Delete from Supabase Storage
      const { error } = await supabase.storage
        .from('posts')
        .remove([filePath]);

      if (error) {
        console.error('Delete error:', error);
        toast.error('Failed to delete photo. Please try again.');
        return;
      }

      // Remove from local state
      setProfilePhotos(prev => prev.filter(url => url !== photoUrl));
      toast.success('Photo deleted successfully! 🗑️');

    } catch (error) {
      console.error('Error deleting photo:', error);
      toast.error('Failed to delete photo. Please try again.');
    }
  };

  // Handle setting profile picture
  const handleSetProfilePicture = async (imageUrl: string) => {
    try {
      console.log('=== Setting Profile Picture ===');
      console.log('New URL:', imageUrl);
      console.log('Current URL:', currentProfilePictureUrl);
      console.log('User ID:', user.id);
      
      setIsSettingProfilePicture(true);
      
      // Update avatar_url in Supabase profiles table
      const { error } = await (supabase as any)
        .from('profiles')
        .update({ avatar_url: imageUrl })
        .eq('id', user.id);

      if (error) {
        console.error('Supabase error:', error);
        toast.error('Failed to set profile picture. Please try again.');
        return;
      }

      // Update local state immediately for instant UI feedback
      setCurrentProfilePictureUrl(imageUrl);
      
      // Also update the user object if it's mutable (this may help with parent components)
      if (user && typeof user === 'object') {
        user.avatar_url = imageUrl;
      }
      
      // If this is the current user's profile, refresh the auth user data
      if (isOwnProfile && fetchUserProfile && currentUser?.id) {
        try {
          await fetchUserProfile(currentUser.id);
          console.log('✅ Auth user profile refreshed');
        } catch (refreshError) {
          console.log('⚠️ Could not refresh auth profile:', refreshError);
          // Don't fail the whole operation if refresh fails
        }
      }
      
      console.log('✅ Profile picture updated successfully');
      toast.success('Profile picture updated successfully! 🎉');
      
      // Close the modal after successful update
      setSelectedImage(null);

    } catch (error) {
      console.error('Catch error:', error);
      toast.error('Failed to set profile picture. Please try again.');
    } finally {
      setIsSettingProfilePicture(false);
    }
  };
  const handlePhotoUpload = async (file: File) => {
    try {
      setIsUploading(true);
      // Validate tier limit before uploading
      if (user.plan === "free" && allowedImages.length >= 5) {
        toast.error('You have reached the 5 photo limit on the Free plan.');
        setIsUploading(false);
        return;
      }
      
      // Validate file type and size
      const maxSize = 5 * 1024 * 1024; // 5MB
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      
      if (!allowedTypes.includes(file.type)) {
        toast.error('Please select a valid image file (JPEG, PNG, or WebP)');
        return;
      }
      
      if (file.size > maxSize) {
        toast.error('File size must be less than 5MB');
        return;
      }

      // Show uploading toast
      const uploadingToast = toast.loading('Uploading photo...');

      // Generate unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/profile_photos/${Date.now()}.${fileExt}`;

      // Upload to Supabase Storage (posts bucket for now)
      const { data, error } = await supabase.storage
        .from('posts')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        console.error('Upload error:', error);
        toast.dismiss(uploadingToast);
        toast.error('Failed to upload photo. Please try again.');
        return;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('posts')
        .getPublicUrl(fileName);

      // Add to local state to show immediately
      setProfilePhotos(prev => [publicUrl, ...prev]);

      // Close upload modal
      setShowUploadModal(false);
      toast.dismiss(uploadingToast);
      toast.success('Photo uploaded successfully! 📸');

      // Open viewer for the new image
      const newImage = {
        imageUrl: publicUrl,
        viewCount: 0,
        uploadedAt: new Date().toISOString(),
        isFeatured: false
      };
      setSelectedImage(newImage);

      // Inline CTA to create a post
      toast.success('Photo uploaded. Create a post with it?', {
        action: {
          label: 'Create Post',
          onClick: () => router.push('/post/new')
        },
        duration: 6000
      });
      
    } catch (error) {
      console.error('Error uploading photo:', error);
      toast.error('Failed to upload photo. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  // Convert Profile to User format for compatibility
  const userForComponents = {
    ...user,
    id: user.id, // Keep as string for consistent comparison
    plan: user.plan as "free" | "pro" | "elite", // Type cast the plan
    social_links: user.social_links as { instagram?: string; tiktok?: string; youtube?: string; twitter?: string; }, // Type cast social_links
    interests: user.interests || [],
    bannerUrl: user.banner_url || "https://images.unsplash.com/photo-1557804506-669a67965ba0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    avatar_url: currentProfilePictureUrl || user.avatar_url, // Use current profile picture URL if available
    // Add verification fields
    verificationStatus: user.is_admin ? 'verified' : undefined,
    creator_mode_status: user.is_admin ? 'approved' : undefined,
    is_admin: user.is_admin || false,
    // Add coin balance
    coin_balance: user.coin_balance || 0,
  };

  // Filter posts by type
  const freePosts = userPosts.filter(post => !post.is_premium);
  const premiumPosts = userPosts.filter(post => post.is_premium);

  // Convert SupabasePost to PostCard format
  const convertPostFormat = (post: SupabasePost) => {
    // Determine content type based on premium status and pay-per-post price
    let contentType: "free" | "subscription" | "pay-per-post" = "free";
    if (post.is_premium) {
      if (post.pay_per_post_price && post.pay_per_post_price > 0) {
        contentType = "pay-per-post";
      } else {
        contentType = "subscription";
      }
    }
    
    // Normalize media URLs: convert storage keys into public URLs
    const normalizedUrls = Array.isArray(post.media_urls)
      ? post.media_urls.map((u: any) => {
          const url = typeof u === 'string' ? u : '';
          if (!url) return '';
          return url.startsWith('http') ? url : `${SUPABASE_CONFIG.url}/storage/v1/object/public/posts/${url}`;
        })
      : [];

    return {
      id: post.id,
      caption: post.caption || '',
      // Back-compat single value
      mediaUrl: normalizedUrls[0] || '',
      // Primary arrays used by PostCard
      mediaUrls: normalizedUrls,
      mediaTypes: Array.isArray(post.media_types) ? post.media_types : [],
      contentType,
      postPrice: post.pay_per_post_price || undefined,
      location: post.location || undefined,
      timestamp: post.created_at,
      likes: post.likes_count,
      comments: post.comments_count,
    } as any;
  };

  const canAccessPremium = isOwnProfile || subscriptionData?.isSubscribed || canAccessPremiumContent(currentUserProfile?.plan || "free", "pro");
  
  // TipHighlights gating: Pro, Elite, Creator (and admin). Robust plan detection.
  const [profilePlan, setProfilePlan] = useState<string>((user.plan || '').toLowerCase());

  useEffect(() => {
    let cancelled = false;
    const ensurePlan = async () => {
      const planLower = (user.plan || '').toLowerCase();
      if (planLower) {
        setProfilePlan(planLower);
        return;
      }
      try {
        const { data, error } = await (supabase as any)
          .from('profiles')
          .select('plan')
          .eq('id', user.id)
          .single();
        if (!cancelled && (data as any)?.plan) {
          setProfilePlan(String((data as any).plan).toLowerCase());
        }
      } catch {}
    };
    ensurePlan();
    return () => { cancelled = true; };
  }, [user.id, user.plan]);

  const showTipHighlights = ["pro", "elite", "creator", "admin"].includes(profilePlan);
  const sortedHighlights = mockTipHighlights.sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  // Profile Images - only use uploaded photos (no mock images)
  const uploadedPhotoObjects = profilePhotos.map((url, index) => ({
    id: `uploaded-${index}`,
    imageUrl: url,
    uploadedAt: new Date().toISOString(),
    views: photoViewCounts[url] || 0, // Use real view count from backend
    isFeatured: index === 0, // First uploaded photo is featured
    caption: 'Recently uploaded'
  }));
  
  const allImages = uploadedPhotoObjects; // Only real uploaded photos
  const imageLimit = user.plan === "free" ? 5 : allImages.length;
  const allowedImages = allImages.slice(0, imageLimit);
  const canAddMoreImages = user.plan !== "free" || allowedImages.length < 5;

  // Mock last seen - in real app this would come from API
  const mockLastSeen = new Date(Date.now() - Math.random() * 7200000); // Random time within last 2 hours
  const lastSeenText = formatLastSeen(mockLastSeen);
  const isOnline = Date.now() - mockLastSeen.getTime() < 300000; // Online if active within 5 minutes

  const handleSubscribe = async () => {
    if (!user.monthly_subscription_price || !currentUser?.id) return;
    setIsSubscribing(true);
    try {
      const response = await fetch('/api/subscriptions/coin-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUser.id, creator_id: user.id })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        toast.success('Subscription successful!');
        if (fetchUserProfile && currentUser?.id) await fetchUserProfile(currentUser.id);
        if (checkSubscription) {
          const result = await checkSubscription(user.id);
          setSubscriptionData(result);
        }
      } else {
        toast.error(data.error || 'Subscription failed.');
      }
    } catch (error) {
      console.error('Subscription failed:', error);
      toast.error('Subscription failed.');
    } finally {
      setIsSubscribing(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (!unsubscribeFromCreator) return;
    
    setIsSubscribing(true);
    try {
      await unsubscribeFromCreator(user.id);
      // In a real app, this would trigger a refetch of subscription status
    } catch (error) {
      console.error("Unsubscribe failed:", error);
    } finally {
      setIsSubscribing(false);
    }
  };

  const openHighlightModal = (highlight) => {
    setSelectedHighlight(highlight);
  };

  const closeHighlightModal = () => {
    setSelectedHighlight(null);
  };

  const openImageModal = (image) => {
    setSelectedImage({
      imageUrl: image.imageUrl,
      viewCount: image.views || image.viewCount || 0, // Handle both 'views' and 'viewCount' properties
      uploadedAt: image.uploadedAt,
      isFeatured: image.isFeatured
    });
  };

  const closeImageModal = () => {
    setSelectedImage(null);
  };

  const PostSkeleton = () => (
    <div className={styles.postSkeleton}>
      <div className={styles.postSkeletonHeader}>
        <Skeleton className={styles.postSkeletonAvatar} />
        <div className={styles.postSkeletonInfo}>
          <Skeleton style={{ width: '120px', height: '1rem' }} />
          <Skeleton style={{ width: '80px', height: '0.75rem', marginTop: '0.25rem' }} />
        </div>
      </div>
      <Skeleton style={{ height: '300px', margin: '1rem 0' }} />
      <Skeleton style={{ width: '200px', height: '1rem' }} />
    </div>
  );

  return (
    <div className={styles.container}>
      <ProfileHeader
        user={userForComponents as any}
        currentUser={currentUser}
        lastSeen={lastSeenText}
      />
      
      {/* Profile Images Section */}
      <div className={styles.profileImagesSection}>
        <div className={styles.sectionHeader}>
          <h3 className={styles.sectionTitle}>Photos</h3>
          <div className={styles.sectionActions}>
            <span className={styles.sectionSubtitle}>
              {user.plan === "free" 
                ? `${allowedImages.length}/5 photos` 
                : `${allowedImages.length} photos`}
            </span>
            {isOwnProfile && canAddMoreImages && (
              <button className={styles.addButton} onClick={handleAddPhoto}>
                <Plus size={16} />
                Add Photo
              </button>
            )}
            {isOwnProfile && (
              <button className={styles.createPostButton} onClick={handleCreatePost}>
                Create Post
              </button>
            )}
          </div>
        </div>
        
        <div className={styles.carouselWrapper}>
          {/* Previous button */}
          {allowedImages.length > photosPerView && carouselIndex > 0 && (
            <button 
              className={`${styles.carouselButton} ${styles.carouselButtonPrev}`}
              onClick={() => setCarouselIndex(prev => Math.max(prev - 1, 0))}
              aria-label="Previous photos"
            >
              <ChevronLeft size={20} />
            </button>
          )}

          <div className={styles.imagesContainer}>
            {allowedImages
              .slice(carouselIndex, carouselIndex + photosPerView)
              .map((image) => (
                <div 
                  key={image.id} 
                  className={styles.imageItem}
                  style={{ position: 'relative' }}
                  onClick={async () => {
                    openImageModal(image);
                    // Track photo view using the new system
                    await trackPhotoView(image.imageUrl, user.id);
                    // Refresh view counts
                    const viewCounts = await fetchPhotoViewCounts(user.id, profilePhotos);
                    setPhotoViewCounts(viewCounts);
                  }}
                >
                  <div className={styles.imageWrapper}>
                    <img 
                      src={image.imageUrl} 
                      alt="Profile photo"
                      className={styles.profileImage}
                    />
                    {isOwnProfile && (
                      <button
                        className={styles.deletePhotoButton}
                        style={{ position: 'absolute', top: 2, right: 0, zIndex: 2 }}
                        onClick={e => {
                          e.stopPropagation();
                          handleDeletePhoto(image.imageUrl, image.id);
                        }}
                        title="Delete photo"
                      >
                        <X size={16} />
                      </button>
                    )}
                    <div className={styles.imageOverlay}>
                      <span className={styles.viewCount}>{image.views}</span>
                    </div>
                  </div>
                </div>
              ))}

            {/* Add photo placeholder for free users - only show in first view */}
            {isOwnProfile && user.plan === "free" && allowedImages.length < 5 && carouselIndex === 0 && (
              <div 
                className={`${styles.addPhotoPlaceholder} ${isUploading ? styles.uploading : ''}`}
                onClick={isUploading ? undefined : handleAddPhoto}
                style={{ opacity: isUploading ? 0.6 : 1, cursor: isUploading ? 'not-allowed' : 'pointer' }}
              >
                {isUploading ? (
                  <>
                    <div className={styles.spinner}></div>
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Plus size={24} />
                    <span>Add Photo</span>
                  </>
                )}
              </div>
            )}

            {/* Upgrade prompt for free users at limit - only show in first view */}
            {isOwnProfile && user.plan === "free" && allowedImages.length >= 5 && carouselIndex === 0 && (
              <div className={styles.upgradePrompt}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
                </svg>
                <span>Upgrade for unlimited photos</span>
              </div>
            )}
          </div> {/* End imagesContainer */}
        </div> {/* End carouselWrapper */}
      </div> {/* End profileImagesSection */}


      {/* TipHighlights Section - Only for Pro/Elite/Creator users */}
      {showTipHighlights && (
        <div className={styles.tipHighlightsSection}>
          <TipHighlightsSection 
            userId={user.id} 
            isOwner={isOwnProfile} 
          />
        </div>
      )}

  {/* Profile Comments Section removed */}
      
      {/* Subscription Status Section */}
      {!isOwnProfile && user.monthly_subscription_price && (
        <div className={styles.subscriptionSection}>
          <div className={styles.subscriptionHeader}>
            <div className={styles.subscriptionInfo}>
              <Crown className={styles.crownIcon} />
              <div>
                <h3 className={styles.subscriptionTitle}>Premium Content Available</h3>
                <p className={styles.subscriptionPrice}>
                  ${user.monthly_subscription_price}/month for exclusive content
                </p>
              </div>
            </div>
            
            {subscriptionData?.isSubscribed ? (
              <div className={styles.subscribedStatus}>
                <Badge variant="secondary" className={styles.subscribedBadge}>
                  <Calendar size={14} />
                  Subscribed until {subscriptionData?.subscription?.expiryDate.toLocaleDateString()}
                </Badge>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleUnsubscribe}
                  disabled={isSubscribing}
                >
                  Manage Subscription
                </Button>
              </div>
            ) : (
              <Button 
                className={styles.subscribeButton}
                onClick={handleSubscribe}
                disabled={isSubscribing}
              >
                <CreditCard size={16} />
                Subscribe for ${user.monthly_subscription_price}/mo
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Posts Tabs */}
      <div className={styles.postsSection}>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className={styles.tabsList}>
            <TabsTrigger value="free">
              Free Posts ({freePosts.length})
            </TabsTrigger>
            <TabsTrigger value="premium" className={styles.premiumTab}>
              <Lock size={16} />
              Premium Posts ({premiumPosts.length})
              {!canAccessPremium && <Badge variant="outline" className={styles.lockedBadge}>Locked</Badge>}
            </TabsTrigger>
            <TabsTrigger value="about">About</TabsTrigger>
          </TabsList>

          <TabsContent value="free" className={styles.tabContent}>
            <div className={styles.postsGrid}>
              {isLoadingPosts ? (
                <div className={styles.emptyState}>
                  <p>Loading posts...</p>
                </div>
              ) : freePosts.length > 0 ? (
                freePosts.map(post => (
                  <PostCard 
                    key={post.id}
                    post={convertPostFormat(post)}
                    creator={{
                      id: user.id, // Keep as string
                      username: user.username,
                      displayName: user.display_name,
                      plan: user.plan as any,
                      avatarUrl: user.avatar_url || '',
                      monthlySubscriptionPrice: user.monthly_subscription_price || undefined
                    }}
                    canDelete={isOwnProfile}
                    onDelete={handleDeletePost}
                    canEdit={isOwnProfile}
                    onEdit={handleEditPost}
                    className="profileCard"
                  />
                ))
              ) : (
                <div className={styles.emptyState}>
                  <div className={styles.emptyStateIcon}>
                    <Home size={48} />
                  </div>
                  <h3>
                    {isOwnProfile ? "No posts yet" : "No free posts yet"}
                  </h3>
                  <p>
                    {isOwnProfile 
                      ? "Share your first post with the community!" 
                      : "This creator hasn't shared any free posts yet."
                    }
                  </p>
                  {isOwnProfile && (
                    <Link href="/post/new">
                      <Button variant="primary">Create Post</Button>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="premium" className={styles.tabContent}>
            {!canAccessPremium ? (
              <div className={styles.premiumLocked}>
                <Lock size={48} className={styles.lockIcon} />
                <h3>Premium Content Locked</h3>
                <p>Subscribe to {user.display_name} to access their premium posts and exclusive content.</p>
                {!isOwnProfile && user.monthly_subscription_price && (
                  <Button 
                    className={styles.unlockButton}
                    onClick={handleSubscribe}
                    disabled={isSubscribing}
                  >
                    {isSubscribing ? "Subscribing..." : `Subscribe for $${user.monthly_subscription_price}/month`}
                  </Button>
                )}
              </div>
            ) : (
              <div className={styles.postsGrid}>
                {isLoadingPosts ? (
                  <div className={styles.emptyState}>
                    <p>Loading posts...</p>
                  </div>
                ) : premiumPosts.length > 0 ? (
                  premiumPosts.map(post => (
                    <PostCard 
                      key={post.id}
                      post={convertPostFormat(post)}
                      creator={{
                        id: user.id,
                        username: user.username,
                        displayName: user.display_name,
                        plan: user.plan as any,
                        avatarUrl: user.avatar_url || '',
                        monthlySubscriptionPrice: user.monthly_subscription_price || undefined
                      }}
                      canDelete={isOwnProfile}
                      onDelete={handleDeletePost}
                      canEdit={isOwnProfile}
                      onEdit={handleEditPost}
                      className="profileCard"
                    />
                  ))
                ) : (
                  <div className={styles.emptyState}>
                    <div className={styles.emptyStateIcon}>
                      <Lock size={48} />
                    </div>
                    <h3>
                      {isOwnProfile ? "No premium posts yet" : "No premium posts yet"}
                    </h3>
                    <p>
                      {isOwnProfile 
                        ? "Create premium content for your subscribers!" 
                        : "This creator hasn't shared any premium posts yet."
                      }
                    </p>
                    {isOwnProfile && (
                      <Link href="/post/new">
                        <Button variant="primary">Create Premium Post</Button>
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="about" className={styles.tabContent}>
            <div className={styles.aboutSection}>
              <h3 className={styles.aboutTitle}>About {user.display_name}</h3>
              <p className={styles.aboutBio}>
                {user.bio || (isOwnProfile ? "Tell your story! Add a bio to let people know more about you." : "No bio available.")}
              </p>
              
              <div className={styles.aboutDetails}>
                <div className={styles.aboutItem}>
                  <h4>Location</h4>
                  <p>{user.location || 'Not specified'}</p>
                </div>
                
                <div className={styles.aboutItem}>
                  <h4>Joined</h4>
                  <p>{new Date(user.created_at).toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}</p>
                </div>
                
                <div className={styles.aboutItem}>
                  <h4>Plan</h4>
                  {planBadge && (
                    <Badge variant={planBadge.variant} className={styles.planBadge}>
                      {planBadge.label}
                    </Badge>
                  )}
                </div>
                
                {user.interests && user.interests.length > 0 && (
                  <div className={styles.aboutItem}>
                    <h4>Interests</h4>
                    <div className={styles.interests}>
                      {user.interests.map((interest, index) => (
                        <span key={index} className={styles.interestTag}>
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {user.social_links && (
                  <div className={styles.aboutItem}>
                    <h4>Social Links</h4>
                    <div className={styles.socialLinks}>
                      {(user.social_links as any)?.instagram && (
                        <a 
                          href={(user.social_links as any).instagram} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className={styles.socialLink}
                        >
                          Instagram
                        </a>
                      )}
                      {(user.social_links as any)?.twitter && (
                        <a 
                          href={(user.social_links as any).twitter} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className={styles.socialLink}
                        >
                          Twitter
                        </a>
                      )}
                      {(user.social_links as any)?.youtube && (
                        <a 
                          href={(user.social_links as any).youtube} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className={styles.socialLink}
                        >
                          YouTube
                        </a>
                      )}
                      {(user.social_links as any)?.tiktok && (
                        <a 
                          href={(user.social_links as any).tiktok} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className={styles.socialLink}
                        >
                          TikTok
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* TipHighlight Modal */}
      {selectedHighlight && (
        <div className={styles.tipHighlightModal} onClick={closeHighlightModal}>
          <div className={styles.tipHighlightModalContent} onClick={(e) => e.stopPropagation()}>
            <button 
              className={styles.tipHighlightModalClose}
              onClick={closeHighlightModal}
            >
              <X size={24} />
            </button>
            
            <div className={styles.tipHighlightModalVideo}>
              <video
                src={selectedHighlight.videoUrl}
                poster={selectedHighlight.thumbnailUrl}
                controls
                autoPlay
                className={styles.tipHighlightVideo}
              >
                Your browser does not support the video tag.
              </video>
            </div>
            
            <div className={styles.tipHighlightModalInfo}>
              <div className={styles.tipHighlightModalHeader}>
                <div className={styles.tipHighlightModalCreator}>
                  <img
                    src={currentProfilePictureUrl || user.avatar_url || ''}
                    alt={user.display_name}
                    className={styles.tipHighlightModalCreatorAvatar}
                  />
                  <div>
                    <h3 className={styles.tipHighlightModalCreatorName}>
                      {user.display_name}
                    </h3>
                    <p className={styles.tipHighlightModalCategory}>
                      {selectedHighlight.category}
                    </p>
                  </div>
                </div>
                <div className={`${styles.tipHighlightModalTierBadge} ${styles[selectedHighlight.tier]}`}>
                  {selectedHighlight.tier.toUpperCase()}
                </div>
              </div>
              
              <h2 className={styles.tipHighlightModalTitle}>{selectedHighlight.title}</h2>
              
              <div className={styles.tipHighlightModalStats}>
                <span>{((selectedHighlight.views ?? 0) || 0).toLocaleString()} views</span>
                <span>•</span>
                <span>{selectedHighlight.likes} likes</span>
                <span>•</span>
                <span>{selectedHighlight.duration}</span>
                {selectedHighlight.isPinned && (
                  <>
                    <span>•</span>
                    <span>📌 Pinned</span>
                  </>
                )}
              </div>
              
              <div className={styles.tipHighlightModalActions}>
                <Button variant="outline" size="sm">
                  👍 Like
                </Button>
                <Button variant="outline" size="sm">
                  💬 Comment
                </Button>
                <Button variant="primary" size="sm">
                  💰 Tip
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile Image Modal */}
      {selectedImage && (
        <div className={styles.imageModal} onClick={closeImageModal}>
          <div className={styles.imageModalContent} onClick={(e) => e.stopPropagation()}>
            <button 
              className={styles.imageModalClose}
              onClick={closeImageModal}
            >
              <X size={24} />
            </button>
            
            <div className={styles.imageModalPhoto}>
              <img
                src={selectedImage.imageUrl}
                alt="Profile photo"
                className={styles.modalImage}
              />
            </div>
            
            <div className={styles.imageModalInfo}>
              <div className={styles.imageModalHeader}>
                <div className={styles.imageModalCreator}>
                  <img
                    src={currentProfilePictureUrl || user.avatar_url || ''}
                    alt={user.display_name}
                    className={styles.imageModalCreatorAvatar}
                  />
                  <div className={styles.imageModalCreatorInfo}>
                    <h3 className={styles.imageModalCreatorName}>
                      {user.display_name}
                    </h3>
                    <p className={styles.imageModalDate}>
                      {new Date(selectedImage.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className={styles.imageModalBadges}>
                  {selectedImage.isFeatured && (
                    <div className={styles.imageModalFeaturedBadge}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
                      </svg>
                      Featured
                    </div>
                  )}
                  {/* Set as Profile Picture button in modal */}
                  {isOwnProfile && (
                    <button
                      className={styles.setProfileButton}
                      onClick={async () => {
                        if (isSameImageUrl(currentProfilePictureUrl, selectedImage.imageUrl)) {
                          toast.info('This photo is already your profile picture');
                          return;
                        }
                        await handleSetProfilePicture(selectedImage.imageUrl);
                      }}
                      disabled={isSettingProfilePicture || isSameImageUrl(currentProfilePictureUrl, selectedImage.imageUrl)}
                      style={{
                        opacity: isSameImageUrl(currentProfilePictureUrl, selectedImage.imageUrl) ? 0.6 : 1,
                        cursor: isSameImageUrl(currentProfilePictureUrl, selectedImage.imageUrl) ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <Crown size={14} /> 
                      {isSameImageUrl(currentProfilePictureUrl, selectedImage.imageUrl) ? 'Current Profile Picture' : 'Set as Profile Picture'}
                    </button>
                  )}
                </div>
              </div>
              
              <div className={styles.imageModalStats}>
                <span>{((selectedImage.viewCount ?? 0) || 0).toLocaleString()} views</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Photo Upload Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className={styles.uploadModal}>
          <DialogHeader>
            <DialogTitle className={styles.uploadModalTitle}>
              <Camera size={24} />
              Add Photo to Profile
            </DialogTitle>
            <DialogDescription className={styles.uploadModalDescription}>
              Upload a new photo to showcase your content and connect with your audience
            </DialogDescription>
          </DialogHeader>
          
          <div className={styles.uploadContainer}>
            <div 
              className={`${styles.dropZone} ${isUploading ? styles.uploading : ''}`}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file && file.type.startsWith('image/')) {
                  handlePhotoUpload(file);
                }
              }}
              onDragOver={(e) => e.preventDefault()}
              onDragEnter={(e) => e.preventDefault()}
            >
              <input
                type="file"
                accept="image/*"
                disabled={isUploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    handlePhotoUpload(file);
                  }
                }}
                className={styles.fileInput}
                id="photo-upload"
              />
              
              <label htmlFor="photo-upload" className={styles.dropZoneContent}>
                {isUploading ? (
                  <>
                    <div className={styles.uploadSpinner}></div>
                    <span className={styles.uploadingText}>Uploading your photo...</span>
                    <span className={styles.uploadingSubtext}>Please wait while we process your image</span>
                  </>
                ) : (
                  <>
                    <div className={styles.uploadIcon}>
                      <Camera size={48} />
                    </div>
                    <span className={styles.uploadText}>
                      Drag & drop your photo here
                    </span>
                    <span className={styles.uploadSubtext}>
                      or click to browse files
                    </span>
                    <div className={styles.supportedFormats}>
                      <span>Supports: JPG, PNG, GIF up to 10MB</span>
                    </div>
                  </>
                )}
              </label>
            </div>
            
            <div className={styles.uploadTips}>
              <div className={styles.tipItem}>
                <span className={styles.tipIcon}>📸</span>
                <span>High-quality images get more engagement</span>
              </div>
              <div className={styles.tipItem}>
                <span className={styles.tipIcon}>✨</span>
                <span>Your first photo becomes your featured image</span>
              </div>
              <div className={styles.tipItem}>
                <span className={styles.tipIcon}>🎯</span>
                <span>Photos help build your personal brand</span>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default UserProfile;
