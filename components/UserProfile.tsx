"use client";

import { useState } from "react";
import { ProfileHeader } from "./ProfileHeader";
import { PostCard } from "./PostCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./Tabs";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Skeleton } from "./Skeleton";
import { Lock, Crown, Calendar, CreditCard, Play, X } from "lucide-react";
import { useAuth } from "../helpers/useAuth";
import { getUserPlanBadge, canAccessPremiumContent } from "../helpers/UserPlanUtils";
import { Profile } from "../helpers/profileApi";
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

export const UserProfile = ({ user }: UserProfileProps) => {
  const { user: currentUser, checkSubscription, subscribeToCreator, unsubscribeFromCreator } = useAuth();
  const [activeTab, setActiveTab] = useState("free");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [selectedHighlight, setSelectedHighlight] = useState(null);
  
  const isOwnProfile = currentUser?.id === user.id;
  const { isSubscribed, subscription } = checkSubscription(user.id);
  const planBadge = getUserPlanBadge(user.plan);

  // Convert Profile to User format for compatibility
  const userForComponents = {
    ...user,
    interests: user.interests || [],
    bannerUrl: user.bannerUrl || "https://images.unsplash.com/photo-1557804506-669a67965ba0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
  };

  const freePosts = mockPosts.filter(post => post.contentType === "free");
  const premiumPosts = mockPosts.filter(post => post.contentType !== "free");

  const canAccessPremium = isOwnProfile || isSubscribed || canAccessPremiumContent(currentUser?.plan || "free", "pro");
  
  // TipHighlights are only available for Pro and Elite users
  const showTipHighlights = user.plan === "pro" || user.plan === "elite";
  const sortedHighlights = mockTipHighlights.sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  const handleSubscribe = async () => {
    if (!user.monthlySubscriptionPrice) return;
    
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
      <ProfileHeader user={userForComponents} currentUser={currentUser} />
      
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
              {freePosts.length > 0 ? (
                freePosts.map(post => (
                  <PostCard 
                    key={post.id}
                    post={post}
                    creator={{
                      ...userForComponents,
                      monthlySubscriptionPrice: user.monthlySubscriptionPrice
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
                      post={post}
                      creator={{
                        ...userForComponents,
                        monthlySubscriptionPrice: user.monthlySubscriptionPrice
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
    </div>
  );
};