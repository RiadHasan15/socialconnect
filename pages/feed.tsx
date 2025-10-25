"use client";

import { useState, useEffect } from "react";
import Head from "next/head";
import Link from "next/link";
import { Home, Users, Lock, Star, Crown, Loader2 } from "lucide-react";
import { CreatorCarousel } from "../components/CreatorCarousel";
import { FeaturedRaffles } from "../components/FeaturedRaffles";
import { PostCard } from "../components/PostCard";
import { Button } from "../components/Button";
import { AuthGuard } from "../components/AuthGuard";
import { useAuth } from "../helpers/useAuth";
import { FeedDataService, SupabasePost, SupabaseProfile } from "../helpers/supabaseDataServices";
import { RealtimeService } from "../helpers/realtimeService";
import { MessagingService } from "../helpers/messagingService";
import { toast } from "sonner";
import styles from "./feed.module.css";

export default function FeedPage() {
  const auth = useAuth();
  const { user, isLoading: authLoading } = auth || {};
  
  // State management
  const [filter, setFilter] = useState<"all" | "free" | "pro" | "elite">("all");
  const [currentPage, setCurrentPage] = useState(1);
  
  // Live data state
  const [posts, setPosts] = useState<SupabasePost[]>([]);
  const [creators, setCreators] = useState<SupabaseProfile[]>([]);
  const [isLoadingFeed, setIsLoadingFeed] = useState(true);
  const [isLoadingCreators, setIsLoadingCreators] = useState(true);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const [totalPosts, setTotalPosts] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  
  const postsPerPage = 6;

  // Load feed data only when auth is ready and user is available
  useEffect(() => {
    if (!authLoading && user) {
      loadFeedData();
    }
    // If not ready, do nothing (spinner will show)
  }, [authLoading, user, filter, currentPage]);

  // Load creators carousel
  useEffect(() => {
    loadCreators();
  }, []);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user?.id) return;

    // Subscribe to notifications
    const notificationSub = RealtimeService.subscribeToNotifications(
      user.id,
      (notification) => {
        // Update unread count
        loadUnreadNotificationsCount();
        // Surface TipSnap engagement toasts
        const type = notification.type || notification?.data?.type;
        const tipsnapId = notification?.metadata?.tipsnap_id || notification?.data?.tipsnap_id;
        if (type === 'like' && tipsnapId) {
          toast.success('❤️ Your TipSnap got a new like');
        }
        if (type === 'comment' && tipsnapId) {
          toast.message('💬 New comment on your TipSnap');
        }
        if (type === 'tip' && tipsnapId) {
          toast.success('💰 New tip on your TipSnap');
        }
      }
    );

    // Subscribe to feed updates
    const feedSub = RealtimeService.subscribeToFeedUpdates((newPost) => {
      // Refresh feed when new posts are added
      if (filter === 'all' && currentPage === 1) {
        loadFeedData();
      }
    });

    // Subscribe to tips
    const tipSub = RealtimeService.subscribeToTips(user.id, (tip) => {
      // Tip notifications are handled in the RealtimeService
      loadUnreadNotificationsCount();
    });

    // Load initial unread count
    loadUnreadNotificationsCount();

    // Cleanup subscriptions on unmount
    return () => {
      RealtimeService.unsubscribe(`notifications:${user.id}`);
      RealtimeService.unsubscribe('feed-updates');
      RealtimeService.unsubscribe(`tips:${user.id}`);
    };
  }, [user?.id, filter, currentPage]);

  const loadUnreadNotificationsCount = async () => {
    if (!user?.id) return;
    try {
      const count = await MessagingService.getUnreadCount(user.id);
      setUnreadNotifications(count);
    } catch (error) {
      console.error('Error loading unread notifications:', error);
    }
  };

  const loadFeedData = async () => {
    setIsLoadingFeed(true);
    try {
      console.log('Loading feed data with params:', {
        userId: user?.id,
        page: currentPage - 1,
        limit: postsPerPage,
        filter
      });
      
      // Test posts access first
      const testResult = await FeedDataService.testPostsAccess();
      console.log('Posts access test:', testResult);
      
      const { posts: feedPosts, hasMore, total } = await FeedDataService.getUserFeed(
        user?.id,
        currentPage - 1,
        postsPerPage,
        filter
      );
      
      console.log('Feed data loaded:', {
        postsCount: feedPosts.length,
        hasMore,
        total,
        posts: feedPosts
      });
      
      setPosts(feedPosts);
      setHasMorePosts(hasMore);
      setTotalPosts(total);
    } catch (error) {
      console.error('Error loading feed:', error);
      toast.error('Failed to load feed');
    } finally {
      setIsLoadingFeed(false);
    }
  };

  const loadCreators = async () => {
    setIsLoadingCreators(true);
    try {
      const trendingCreators = await FeedDataService.getTrendingCreators(10);
      setCreators(trendingCreators);
    } catch (error) {
      console.error('Error loading creators:', error);
      toast.error('Failed to load creators');
    } finally {
      setIsLoadingCreators(false);
    }
  };

  // Calculate pagination
  const totalPages = Math.ceil(totalPosts / postsPerPage);

  // Reset to page 1 when filter changes
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [filter]);

  const handleFilterChange = (newFilter: string) => {
    setFilter(newFilter as typeof filter);
    setCurrentPage(1);
  };

  // Transform Supabase posts to component format
  const transformPostForCard = (post: SupabasePost) => {
    const profile = post.profiles;
    
    // Debug media URLs
    console.log('Transforming post:', {
      id: post.id,
      media_urls: post.media_urls,
      media_types: post.media_types,
      hasProfile: !!profile
    });
    
    // Determine content type based on premium status and pay-per-post price
    let contentType: "free" | "subscription" | "pay-per-post" = "free";
    if (post.is_premium) {
      if (post.pay_per_post_price && post.pay_per_post_price > 0) {
        contentType = "pay-per-post";
      } else {
        contentType = "subscription";
      }
    }
    
    return {
      post: {
        id: post.id,
        caption: post.caption || "",
        mediaUrl: post.media_urls?.[0] || "",
        mediaUrls: post.media_urls || [],
        mediaTypes: post.media_types || [],
        contentType,
        postPrice: post.pay_per_post_price || undefined,
        timestamp: post.created_at,
        likes: post.likes_count || 0,
        comments: post.comments_count,
        location: post.location,
      },
      creator: {
        id: profile?.id || post.user_id || "0",
        username: profile?.username || "Unknown User",
        displayName: profile?.display_name || "Unknown User",
        avatarUrl: profile?.avatar_url || "",
        plan: profile?.plan || "free",
        monthlySubscriptionPrice: profile?.monthly_subscription_price || 0,
      }
    };
  };

  // Show loading state if auth is loading or user is not ready
  if (authLoading || !user) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingState}>
          <Loader2 size={32} className="animate-spin" />
          <p>Loading feed...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthGuard>
      <Head>
        <title>Feed - Tip</title>
        <meta name="description" content="Discover amazing content from creators around the world." />
      </Head>
      
      <div className={styles.container}>
        <section className={styles.featuredCreators}>
          {isLoadingCreators ? (
            <div className={styles.creatorsLoading}>
              <Loader2 size={20} className="animate-spin" />
              <span>Loading creators...</span>
            </div>
          ) : (
            <CreatorCarousel 
              creators={creators.map(creator => ({
                id: parseInt(creator.id) || Math.random(),
                username: creator.username,
                displayName: creator.display_name,
                plan: creator.plan as "pro" | "elite",
                avatarUrl: creator.avatar_url || "",
              })).filter(creator => creator.plan === 'pro' || creator.plan === 'elite')}
            />
          )}
        </section>
        
        <section className={styles.featuredRaffles}>
          <FeaturedRaffles />
        </section>
        
        <section className={styles.feedSection}>
          <div className={styles.feedHeader}>
            <h2 className={styles.feedTitle}>Latest Posts</h2>
            <div className={styles.filters}>
              <Button 
                variant={filter === "all" ? "primary" : "outline"}
                onClick={() => handleFilterChange("all")}
                size="sm"
              >
                <Home size={16} /> All
              </Button>
              <Button 
                variant={filter === "free" ? "primary" : "outline"}
                onClick={() => handleFilterChange("free")}
                size="sm"
              >
                <Home size={16} /> Free
              </Button>
              <Button 
                variant={filter === "pro" ? "primary" : "outline"}
                onClick={() => handleFilterChange("pro")}
                size="sm"
              >
                <Star size={16} /> PRO
              </Button>
              <Button 
                variant={filter === "elite" ? "primary" : "outline"}
                onClick={() => handleFilterChange("elite")}
                size="sm"
              >
                <Crown size={16} /> ELITE
              </Button>
            </div>
          </div>

          {isLoadingFeed ? (
            <div className={styles.postsLoading}>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className={styles.postSkeleton}>
                  <div className={styles.skeletonHeader}>
                    <div className={styles.skeletonAvatar}></div>
                    <div className={styles.skeletonInfo}>
                      <div className={styles.skeletonLine}></div>
                      <div className={styles.skeletonLine}></div>
                    </div>
                  </div>
                  <div className={styles.skeletonMedia}></div>
                  <div className={styles.skeletonContent}>
                    <div className={styles.skeletonLine}></div>
                    <div className={styles.skeletonLine}></div>
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyStateIcon}>
                <Home size={48} />
              </div>
              <h3>No posts found</h3>
              <p>
                {filter === "all" 
                  ? "Be the first to share something amazing!" 
                  : `No ${filter} posts available right now.`
                }
              </p>
              <Link href="/post/new">
                <Button variant="primary">Create Post</Button>
              </Link>
            </div>
          ) : (
            (() => {
              const filteredPosts = (posts || []).filter(p => {
                const plan = (p as any)?.profiles?.plan;
                if (filter === 'pro') return plan === 'pro';
                if (filter === 'elite') return plan === 'elite';
                if (filter === 'free') return plan === 'free';
                return true;
              });

              if (filteredPosts.length === 0) {
                return (
                  <div className={styles.emptyState}>
                    <div className={styles.emptyStateIcon}>
                      <Home size={48} />
                    </div>
                    <h3>No posts found</h3>
                    <p>
                      {filter === "all" 
                        ? "Be the first to share something amazing!" 
                        : `No ${filter} posts available right now.`}
                    </p>
                    <Link href="/post/new">
                      <Button variant="primary">Create Post</Button>
                    </Link>
                  </div>
                );
              }

              return (
                <div className={styles.feed}>
                  {filteredPosts.map((post) => {
                    const transformed = transformPostForCard(post);
                    return (
                      <PostCard
                        key={post.id}
                        post={transformed.post}
                        creator={transformed.creator}
                        className={styles.postCard}
                      />
                    );
                  })}
                </div>
              );
            })()
          )}
        </section>
      </div>
    </AuthGuard>
  );
}
