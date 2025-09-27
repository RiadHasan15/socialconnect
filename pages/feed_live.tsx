"use client";

import { useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import Link from "next/link";
import { Home, Users, Lock, Star, Crown, ChevronLeft, ChevronRight, Play, X, Loader2 } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "../components/ToggleGroup";
import { CreatorCarousel } from "../components/CreatorCarousel";
import { PostCard } from "../components/PostCard";
import { Button } from "../components/Button";
import { Avatar, AvatarFallback, AvatarImage } from "../components/Avatar";
import { Badge } from "../components/Badge";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, PaginationEllipsis } from "../components/Pagination";
import { useAuth } from "../helpers/useAuth";
import { getUserPlanBadge } from "../helpers/UserPlanUtils";
import { FeedDataService, SupabasePost, SupabaseProfile } from "../helpers/supabaseDataServices";
import { toast } from "sonner";
import styles from "./feed.module.css";

// Sample TipSnaps data (keeping this as mock for now until TipSnaps feature is implemented)
const tipSnaps = [
  {
    id: "ts1",
    title: "Elite Dancing Skills 💃",
    creatorId: 1,
    thumbnailUrl: "https://images.unsplash.com/photo-1594736797933-d0d9e08de2db?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4",
    duration: "0:15",
    views: 1234,
    likes: 89,
    tier: "elite" as const,
  },
  {
    id: "ts2",
    title: "Pro Art Tutorial 🎨",
    creatorId: 2,
    thumbnailUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4",
    duration: "0:20",
    views: 534,
    likes: 42,
    tier: "pro" as const,
  },
  {
    id: "ts3",
    title: "Travel Moments ✈️",
    creatorId: 3,
    thumbnailUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4",
    duration: "0:20",
    views: 534,
    likes: 42,
    tier: "free" as const,
  },
];

export default function FeedPage() {
  const auth = useAuth();
  const { user, isLoading: authLoading } = auth || {};
  
  // State management
  const [filter, setFilter] = useState<"all" | "free" | "pro" | "elite">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTipSnap, setSelectedTipSnap] = useState<any>(null);
  const [isCreatorCarouselExpanded, setIsCreatorCarouselExpanded] = useState(false);
  
  // Live data state
  const [posts, setPosts] = useState<SupabasePost[]>([]);
  const [creators, setCreators] = useState<SupabaseProfile[]>([]);
  const [isLoadingFeed, setIsLoadingFeed] = useState(true);
  const [isLoadingCreators, setIsLoadingCreators] = useState(true);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const [totalPosts, setTotalPosts] = useState(0);
  
  const postsPerPage = 6;

  // Load feed data
  useEffect(() => {
    loadFeedData();
  }, [filter, currentPage]);

  // Load creators carousel
  useEffect(() => {
    loadCreators();
  }, []);

  const loadFeedData = async () => {
    setIsLoadingFeed(true);
    try {
      const { posts: feedPosts, hasMore, total } = await FeedDataService.getUserFeed(
        user?.id,
        currentPage - 1,
        postsPerPage,
        filter
      );
      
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

  const handleTipSnapPlay = (tipSnap) => {
    setSelectedTipSnap(tipSnap);
  };

  const handleTipSnapClose = () => {
    setSelectedTipSnap(null);
  };

  const toggleCreatorCarousel = () => {
    setIsCreatorCarouselExpanded(!isCreatorCarouselExpanded);
  };

  // Transform Supabase posts to component format
  const transformPostForCard = (post: SupabasePost) => {
    const profile = post.profiles;
    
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
        contentType,
        postPrice: post.pay_per_post_price || undefined,
        timestamp: post.created_at,
        likes: post.likes_count,
        comments: post.comments_count,
        location: post.location,
      },
      creator: {
        id: profile?.id || "0",
        username: profile?.username || "",
        displayName: profile?.display_name || "",
        avatarUrl: profile?.avatar_url || "",
        plan: profile?.plan || "free",
        monthlySubscriptionPrice: profile?.monthly_subscription_price || 0,
      }
    };
  };

  const selectedTipSnapCreator = selectedTipSnap ? creators.find(c => c.id === selectedTipSnap.creatorId) : null;

  // Show loading state while auth is loading
  if (authLoading) {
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
    <>
      <Helmet>
        <title>Feed | Tip</title>
        <meta name="description" content="Discover amazing content from creators around the world." />
      </Helmet>
      
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerContent}>
            <div className={styles.headerLeft}>
              <Home size={24} />
              <h1 className={styles.title}>Feed</h1>
            </div>
            <div className={styles.headerActions}>
              <Link href="/post/new">
                <Button variant="primary" size="sm">
                  + Post
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className={styles.filtersSection}>
          <ToggleGroup type="single" value={filter} onValueChange={handleFilterChange} className={styles.filters}>
            <ToggleGroupItem value="all" className={styles.filterItem}>
              <Home size={16} />
              All
            </ToggleGroupItem>
            <ToggleGroupItem value="premium" className={styles.filterItem}>
              <Lock size={16} />
              Premium
            </ToggleGroupItem>
            <ToggleGroupItem value="pro" className={styles.filterItem}>
              <Star size={16} />
              PRO
            </ToggleGroupItem>
            <ToggleGroupItem value="elite" className={styles.filterItem}>
              <Crown size={16} />
              ELITE
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        {/* Creators Carousel */}
        <div className={styles.creatorsSection}>
          <div className={styles.creatorsSectionHeader}>
            <h2 className={styles.sectionTitle}>
              <Users size={20} />
              Trending Creators
            </h2>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleCreatorCarousel}
              className={styles.expandButton}
            >
              {isCreatorCarouselExpanded ? 'Show Less' : 'Show More'}
            </Button>
          </div>
          
          {isLoadingCreators ? (
            <div className={styles.creatorsLoading}>
              <Loader2 size={20} className="animate-spin" />
              <span>Loading creators...</span>
            </div>
          ) : (
            <CreatorCarousel 
              creators={creators.map(creator => ({
                id: parseInt(creator.id) || Math.random(), // Convert string to number for compatibility
                username: creator.username,
                displayName: creator.display_name,
                plan: creator.plan as "pro" | "elite",
                avatarUrl: creator.avatar_url || "",
              })).filter(creator => creator.plan === 'pro' || creator.plan === 'elite')}
            />
          )}
        </div>

        {/* TipSnaps Section */}
        <div className={styles.tipSnapsSection}>
          <h2 className={styles.sectionTitle}>
            <Play size={20} />
            TipSnaps
          </h2>
          <div className={styles.tipSnapsScroll}>
            {tipSnaps.map((tipSnap) => {
              const creator = creators.find(c => c.id === tipSnap.creatorId.toString());
              return (
                <div key={tipSnap.id} className={styles.tipSnapCard} onClick={() => handleTipSnapPlay(tipSnap)}>
                  <div className={styles.tipSnapThumbnail}>
                    <img src={tipSnap.thumbnailUrl} alt={tipSnap.title} />
                    <div className={styles.tipSnapOverlay}>
                      <Play size={24} />
                    </div>
                    <div className={styles.tipSnapInfo}>
                      <span className={styles.tipSnapDuration}>{tipSnap.duration}</span>
                      <Badge variant={tipSnap.tier === "elite" ? "default" : tipSnap.tier === "pro" ? "default" : "secondary"}>
                        {tipSnap.tier.toUpperCase()}
                      </Badge>
                    </div>
                  </div>
                  <div className={styles.tipSnapDetails}>
                    <h4 className={styles.tipSnapTitle}>{tipSnap.title}</h4>
                    <div className={styles.tipSnapCreator}>
                      <Avatar className={styles.tipSnapAvatar}>
                        <AvatarImage src={creator?.avatar_url} alt={creator?.display_name} />
                        <AvatarFallback>{creator?.display_name?.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className={styles.tipSnapCreatorName}>{creator?.display_name}</span>
                    </div>
                    <div className={styles.tipSnapStats}>
                      <span>{tipSnap.views.toLocaleString()} views</span>
                      <span>{tipSnap.likes} likes</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Posts Feed */}
        <div className={styles.feedSection}>
          <h2 className={styles.sectionTitle}>Recent Posts</h2>
          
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
            <div className={styles.postsGrid}>
              {posts.map((post) => {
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
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className={styles.paginationSection}>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      href="#" 
                      onClick={(e) => {
                        e.preventDefault();
                        if (currentPage > 1) {
                          setCurrentPage(currentPage - 1);
                        }
                      }}
                      className={currentPage === 1 ? styles.disabled : ""}
                    />
                  </PaginationItem>
                  
                  {/* Page numbers */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <PaginationItem key={pageNum}>
                        <PaginationLink
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setCurrentPage(pageNum);
                          }}
                          isActive={pageNum === currentPage}
                        >
                          {pageNum}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}
                  
                  <PaginationItem>
                    <PaginationNext 
                      href="#" 
                      onClick={(e) => {
                        e.preventDefault();
                        if (currentPage < totalPages) {
                          setCurrentPage(currentPage + 1);
                        }
                      }}
                      className={currentPage === totalPages ? styles.disabled : ""}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
              
              <div className={styles.paginationInfo}>
                <span>
                  Showing {((currentPage - 1) * postsPerPage) + 1} to {Math.min(currentPage * postsPerPage, totalPosts)} of {totalPosts} posts
                </span>
              </div>
            </div>
          )}
        </div>

        {/* TipSnap Modal */}
        {selectedTipSnap && (
          <div className={styles.tipSnapModal} onClick={handleTipSnapClose}>
            <div className={styles.tipSnapModalContent} onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="sm"
                className={styles.tipSnapModalClose}
                onClick={handleTipSnapClose}
              >
                <X size={20} />
              </Button>
              
              <div className={styles.tipSnapModalVideo}>
                <video
                  src={selectedTipSnap.videoUrl}
                  controls
                  autoPlay
                  className={styles.tipSnapVideo}
                />
              </div>
              
              <div className={styles.tipSnapModalInfo}>
                <h3>{selectedTipSnap.title}</h3>
                {selectedTipSnapCreator && (
                  <div className={styles.tipSnapModalCreator}>
                    <Avatar>
                      <AvatarImage src={selectedTipSnapCreator.avatar_url} alt={selectedTipSnapCreator.display_name} />
                      <AvatarFallback>{selectedTipSnapCreator.display_name?.charAt(0) || selectedTipSnapCreator.username?.charAt(0) || '?'}</AvatarFallback>
                    </Avatar>
                    <div>
                      <span className={styles.tipSnapModalCreatorName}>{selectedTipSnapCreator.display_name}</span>
                      <span className={styles.tipSnapModalCreatorUsername}>@{selectedTipSnapCreator.username}</span>
                      <Badge variant={getUserPlanBadge(selectedTipSnapCreator.plan).variant}>
                        {getUserPlanBadge(selectedTipSnapCreator.plan).label}
                      </Badge>
                    </div>
                  </div>
                )}
                <div className={styles.tipSnapModalStats}>
                  <span>{selectedTipSnap.views.toLocaleString()} views</span>
                  <span>{selectedTipSnap.likes} likes</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
