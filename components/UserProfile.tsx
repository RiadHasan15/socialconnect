"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { ProfileHeader } from "./ProfileHeader";
import { PostCard } from "./PostCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./Tabs";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Skeleton } from "./Skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./Dialog";
import { Lock, Crown, Calendar, CreditCard, Play, X, Plus, Camera } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { getUserPlanBadge, canAccessPremiumContent } from "../helpers/UserPlanUtils";
import { Profile } from "../supabase/client";
import { FeedDataService, SupabasePost } from "../helpers/supabaseDataServices";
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

// Mock Profile Images data - tier-based limits
const mockProfileImages = [
  {
    id: "pi1",
    imageUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    uploadedAt: "2025-01-20T10:00:00Z",
    views: 234,
    isFeatured: true,
  },
  {
    id: "pi2",
    imageUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    uploadedAt: "2025-01-19T15:30:00Z",
    views: 189,
    isFeatured: false,
  },
  {
    id: "pi3",
    imageUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    uploadedAt: "2025-01-18T12:15:00Z",
    views: 156,
    isFeatured: false,
  },
  {
    id: "pi4",
    imageUrl: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    uploadedAt: "2025-01-17T09:45:00Z",
    views: 145,
    isFeatured: false,
  },
  {
    id: "pi5",
    imageUrl: "https://images.unsplash.com/photo-1566753323558-f4e0952af115?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    uploadedAt: "2025-01-16T14:20:00Z",
    views: 123,
    isFeatured: false,
  },
  // Additional images for Pro/Elite users
  {
    id: "pi6",
    imageUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    uploadedAt: "2025-01-15T11:30:00Z",
    views: 98,
    isFeatured: false,
  },
];

// Helper function to format last seen time
const formatLastSeen = (lastSeenDate: Date): string => {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - lastSeenDate.getTime()) / 1000);
  
  if (diffInSeconds < 60) return "just now";
  if (diffInSeconds < 300) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 172800) return "yesterday";
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
};

export const UserProfile = ({ user }: UserProfileProps) => {
  const router = useRouter();
  const { user: currentUser, checkSubscription, subscribeToCreator, unsubscribeFromCreator } = useAuth();
  const [activeTab, setActiveTab] = useState("free");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [selectedHighlight, setSelectedHighlight] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  
  // Posts state
  const [userPosts, setUserPosts] = useState<SupabasePost[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  
  const isOwnProfile = currentUser?.id === user.id;
  const { isSubscribed, subscription } = checkSubscription(user.id);
  const planBadge = getUserPlanBadge(user.plan as any);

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
    fetchUserPosts();
  }, [user.id]);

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
    setShowUploadModal(true);
  };

  // Convert Profile to User format for compatibility
  const userForComponents = {
    ...user,
    interests: user.interests || [],
    bannerUrl: user.banner_url || "https://images.unsplash.com/photo-1557804506-669a67965ba0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
  };

  // Filter posts by type
  const freePosts = userPosts.filter(post => !post.is_premium);
  const premiumPosts = userPosts.filter(post => post.is_premium);

  // Convert SupabasePost to PostCard format
  const convertPostFormat = (post: SupabasePost) => ({
    id: post.id,
    caption: post.caption || '',
    mediaUrl: post.media_urls[0] || '', // Use first media URL
    contentType: (post.is_premium ? "subscription" : "free") as "free" | "subscription" | "pay-per-post",
    location: post.location || undefined,
    timestamp: post.created_at,
    likes: post.likes_count,
    comments: post.comments_count,
  });

  const canAccessPremium = isOwnProfile || isSubscribed || canAccessPremiumContent(currentUser?.plan || "free", "pro");
  
  // TipHighlights are only available for Pro and Elite users
  const showTipHighlights = user.plan === "pro" || user.plan === "elite";
  const sortedHighlights = mockTipHighlights.sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  // Profile Images - tier-based limits
  const imageLimit = user.plan === "free" ? 5 : mockProfileImages.length;
  const allowedImages = mockProfileImages.slice(0, imageLimit);
  const canAddMoreImages = user.plan !== "free" || allowedImages.length < 5;

  // Mock last seen - in real app this would come from API
  const mockLastSeen = new Date(Date.now() - Math.random() * 7200000); // Random time within last 2 hours
  const lastSeenText = formatLastSeen(mockLastSeen);
  const isOnline = Date.now() - mockLastSeen.getTime() < 300000; // Online if active within 5 minutes

  const handleSubscribe = async () => {
    if (!user.monthly_subscription_price) return;
    
    setIsSubscribing(true);
    try {
      await subscribeToCreator(user.id, user.username, user.monthlySubscriptionPrice);
      // In a real app, this would trigger a refetch of subscription status
    } catch (error) {
      console.error("Subscription failed:", error);
    } finally {
      setIsSubscribing(false);
    }
  };

  const handleUnsubscribe = async () => {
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
    setSelectedImage(image);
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
        user={userForComponents} 
        currentUser={currentUser}
        lastSeen={lastSeenText}
        isOnline={isOnline}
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
        
        <div className={styles.imagesContainer}>
          {allowedImages.map((image) => (
            <div 
              key={image.id} 
              className={styles.imageItem}
              onClick={() => openImageModal(image)}
            >
              <div className={styles.imageWrapper}>
                <img 
                  src={image.imageUrl} 
                  alt="Profile photo"
                  className={styles.profileImage}
                />
                {image.isFeatured && (
                  <div className={styles.featuredBadge}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
                    </svg>
                  </div>
                )}
                <div className={styles.imageOverlay}>
                  <span className={styles.viewCount}>{image.views}</span>
                </div>
              </div>
            </div>
          ))}
          
          {/* Add photo placeholder for free users */}
          {isOwnProfile && user.plan === "free" && allowedImages.length < 5 && (
            <div className={styles.addPhotoPlaceholder} onClick={handleAddPhoto}>
              <Plus size={24} />
              <span>Add Photo</span>
            </div>
          )}
          
          {/* Upgrade prompt for free users at limit */}
          {isOwnProfile && user.plan === "free" && allowedImages.length >= 5 && (
            <div className={styles.upgradePrompt}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
              </svg>
              <span>Upgrade for unlimited photos</span>
            </div>
          )}
        </div>
      </div>
      
      {/* TipHighlights Section - Pro/Elite Only */}
      {showTipHighlights && (
        <div className={styles.tipHighlightsSection}>
          <h3 className={styles.tipHighlightsTitle}>Highlights</h3>
          <div className={styles.tipHighlightsScrollContainer}>
            {sortedHighlights.map((highlight) => (
              <div 
                key={highlight.id} 
                className={styles.tipHighlightStory}
                onClick={() => openHighlightModal(highlight)}
              >
                <div className={`${styles.tipHighlightStoryRing} ${styles[highlight.tier]}`}>
                  <div className={styles.tipHighlightStoryContent}>
                    <img 
                      src={highlight.thumbnailUrl}
                      alt={highlight.title}
                      className={styles.tipHighlightStoryImage}
                    />
                    <div className={styles.tipHighlightStoryOverlay}>
                      <Play size={20} className={styles.tipHighlightStoryPlayIcon} />
                    </div>
                    {highlight.isPinned && (
                      <div className={styles.pinnedBadge}>📌</div>
                    )}
                  </div>
                </div>
                <span className={styles.tipHighlightStoryTitle}>
                  {highlight.category}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Subscription Status Section */}
      {!isOwnProfile && user.monthlySubscriptionPrice && (
        <div className={styles.subscriptionSection}>
          <div className={styles.subscriptionHeader}>
            <div className={styles.subscriptionInfo}>
              <Crown className={styles.crownIcon} />
              <div>
                <h3 className={styles.subscriptionTitle}>Premium Content Available</h3>
                <p className={styles.subscriptionPrice}>
                  ${user.monthlySubscriptionPrice}/month for exclusive content
                </p>
              </div>
            </div>
            
            {isSubscribed ? (
              <div className={styles.subscribedStatus}>
                <Badge variant="secondary" className={styles.subscribedBadge}>
                  <Calendar size={14} />
                  Subscribed until {subscription?.expiryDate.toLocaleDateString()}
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
                Subscribe for ${user.monthlySubscriptionPrice}/mo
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
                      id: parseInt(user.id) || 0,
                      username: user.username,
                      displayName: user.display_name,
                      plan: user.plan as any,
                      avatarUrl: user.avatar_url || '',
                      monthlySubscriptionPrice: user.monthly_subscription_price || undefined
                    }}
                  />
                ))
              ) : (
                <div className={styles.emptyState}>
                  <p>No free posts yet</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="premium" className={styles.tabContent}>
            {!canAccessPremium ? (
              <div className={styles.premiumLocked}>
                <Lock size={48} className={styles.lockIcon} />
                <h3>Premium Content Locked</h3>
                <p>Subscribe to access {user.displayName}'s premium content</p>
                {user.monthlySubscriptionPrice && (
                  <Button 
                    className={styles.unlockButton}
                    onClick={handleSubscribe}
                    disabled={isSubscribing}
                  >
                    Unlock for ${user.monthlySubscriptionPrice}/month
                  </Button>
                )}
              </div>
            ) : (
              <div className={styles.postsGrid}>
                {premiumPosts.length > 0 ? (
                  premiumPosts.map(post => (
                    <PostCard 
                      key={post.id}
                      post={convertPostFormat(post)}
                      creator={{
                        id: parseInt(user.id) || 0,
                        username: user.username,
                        displayName: user.display_name,
                        plan: user.plan as any,
                        avatarUrl: user.avatar_url || '',
                        monthlySubscriptionPrice: user.monthly_subscription_price || undefined
                      }}
                    />
                  ))
                ) : (
                  <div className={styles.emptyState}>
                    <p>No premium posts yet</p>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="about" className={styles.tabContent}>
            <div className={styles.aboutSection}>
              <div className={styles.aboutGrid}>
                <div className={styles.aboutItem}>
                  <h4>Location</h4>
                  <p>{user.location || "Not specified"}</p>
                </div>
                <div className={styles.aboutItem}>
                  <h4>Joined</h4>
                  <p>{new Date(user.joinedDate).toLocaleDateString()}</p>
                </div>
                {user.pronouns && (
                  <div className={styles.aboutItem}>
                    <h4>Pronouns</h4>
                    <p>{user.pronouns}</p>
                  </div>
                )}
                {user.interests && user.interests.length > 0 && (
                  <div className={styles.aboutItem}>
                    <h4>Interests</h4>
                    <div className={styles.interests}>
                      {user.interests.map(interest => (
                        <Badge key={interest} variant="outline">
                          {interest}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {user.lastSeen && (
                  <div className={styles.aboutItem}>
                    <h4>Last Seen</h4>
                    <p>{new Date(user.lastSeen).toLocaleDateString()}</p>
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
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className={styles.tipHighlightModalCreatorAvatar}
                  />
                  <div>
                    <h3 className={styles.tipHighlightModalCreatorName}>
                      {user.displayName}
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
                <span>{selectedHighlight.views.toLocaleString()} views</span>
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
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className={styles.imageModalCreatorAvatar}
                  />
                  <div className={styles.imageModalCreatorInfo}>
                    <h3 className={styles.imageModalCreatorName}>
                      {user.displayName}
                    </h3>
                    <p className={styles.imageModalDate}>
                      {new Date(selectedImage.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {selectedImage.isFeatured && (
                  <div className={styles.imageModalFeaturedBadge}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
                    </svg>
                    Featured
                  </div>
                )}
              </div>
              
              <div className={styles.imageModalStats}>
                <span>{selectedImage.views.toLocaleString()} views</span>
              </div>
              
              {isOwnProfile && (
                <div className={styles.imageModalActions}>
                  <Button variant="outline" size="sm">
                    ✏️ Edit
                  </Button>
                  <Button variant="outline" size="sm">
                    🗑️ Delete
                  </Button>
                  <Button variant="primary" size="sm">
                    📝 Create Post
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Photo Upload Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Photo to Profile</DialogTitle>
            <DialogDescription>
              Upload a new photo to your profile gallery
            </DialogDescription>
          </DialogHeader>
          <div style={{ padding: '20px 0' }}>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  // For now, just redirect to post creation with image focus
                  if (typeof window !== 'undefined') {
                    window.location.href = '/post/new?focus=image';
                  }
                }
              }}
              style={{
                width: '100%',
                padding: '20px',
                border: '2px dashed #ccc',
                borderRadius: '8px',
                textAlign: 'center',
                cursor: 'pointer'
              }}
            />
            <p style={{ textAlign: 'center', marginTop: '10px', color: '#666' }}>
              Click to select an image file
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};