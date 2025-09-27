"use client";

import { useState } from "react";
import { Helmet } from "react-helmet";
import Link from "next/link";
import { Home, Users, Lock, Star, Crown, ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "../components/ToggleGroup";
import { CreatorCarousel } from "../components/CreatorCarousel";
import { PostCard } from "../components/PostCard";
import { Button } from "../components/Button";
import { Avatar, AvatarFallback, AvatarImage } from "../components/Avatar";
import { Badge } from "../components/Badge";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, PaginationEllipsis } from "../components/Pagination";
import { useAuth } from "../helpers/useAuth";
import { getUserPlanBadge } from "../helpers/UserPlanUtils";
import { toast } from "sonner";
import styles from "./feed.module.css";

// Sample data
const creators = [
  {
    id: 1,
    username: "creatorqueen",
    displayName: "Creator Queen",
    plan: "elite" as const,
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1760&q=80",
  },
  {
    id: 2,
    username: "artisticmind",
    displayName: "Artistic Mind",
    plan: "pro" as const,
    avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1760&q=80",
  },
  {
    id: 3,
    username: "travelguru",
    displayName: "Travel Guru",
    plan: "elite" as const,
    avatarUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1760&q=80",
  }
];

// Sample TipSnaps data
const tipSnaps = [
  {
    id: "ts1",
    title: "Elite Dancing Skills 💃",
    creatorId: 1,
    thumbnailUrl: "https://images.unsplash.com/photo-1594736797933-d0d9e08de2db?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4",
    duration: "0:15",
    views: 1250,
    likes: 89,
    tier: "elite" as const,
  },
  {
    id: "ts2", 
    title: "Pro Art Tutorial ✨",
    creatorId: 2,
    thumbnailUrl: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_2mb.mp4",
    duration: "0:30",
    views: 856,
    likes: 67,
    tier: "pro" as const,
  },
  {
    id: "ts3",
    title: "Elite Travel Vlog 🌴",
    creatorId: 3,
    thumbnailUrl: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4",
    duration: "0:45",
    views: 2100,
    likes: 156,
    tier: "elite" as const,
  },
  {
    id: "ts4",
    title: "Free Workout Tips 💪",
    creatorId: 2,
    thumbnailUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80",
    videoUrl: "https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4",
    duration: "0:20",
    views: 534,
    likes: 42,
    tier: "free" as const,
  },
];

const posts = [
  {
    id: "p1",
    caption: "Behind the scenes of my latest photoshoot in downtown LA! 📸✨ #photography #behindthescenes",
    mediaUrl: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1764&q=80",
    contentType: "subscription" as const,
    location: "Los Angeles, CA",
    timestamp: "2023-06-23T12:00:00Z",
    likes: 245,
    comments: 32,
    creatorId: 1,
  },
  {
    id: "p2",
    caption: "Just finished this new artwork! What do you think? 🎨 #art #digitalart",
    mediaUrl: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1745&q=80",
    contentType: "free" as const,
    location: "New York, NY",
    timestamp: "2023-06-22T15:30:00Z",
    likes: 189,
    comments: 27,
    creatorId: 2,
  },
  {
    id: "p3",
    caption: "Exclusive travel tips for my ELITE subscribers! This hidden beach in Bali is absolutely magical 🏝️ #travel #bali #exclusive",
    mediaUrl: "https://images.unsplash.com/photo-1520454974749-611b7248ffdb?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1887&q=80",
    contentType: "subscription" as const,
    location: "Bali, Indonesia",
    timestamp: "2023-06-21T09:15:00Z",
    likes: 312,
    comments: 45,
    creatorId: 3,
  },
  {
    id: "p4",
    caption: "New fashion collection preview! Elite members get exclusive access 👗✨ #fashion #elite",
    mediaUrl: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "subscription" as const,
    location: "Paris, France",
    timestamp: "2023-06-20T14:20:00Z",
    likes: 428,
    comments: 67,
    creatorId: 1,
  },
  {
    id: "p5",
    caption: "Free digital art tutorial! Learn basic color theory with me 🎨 #tutorial #free",
    mediaUrl: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "free" as const,
    location: "San Francisco, CA",
    timestamp: "2023-06-19T10:45:00Z",
    likes: 156,
    comments: 23,
    creatorId: 2,
  },
  {
    id: "p6",
    caption: "Elite travel guide: Hidden gems in Tokyo! 🗾 Book your trip with my exclusive tips",
    mediaUrl: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "subscription" as const,
    location: "Tokyo, Japan",
    timestamp: "2023-06-18T07:30:00Z",
    likes: 892,
    comments: 134,
    creatorId: 3,
  },
  {
    id: "p7",
    caption: "Elite nightlife photography session in Miami! 🌴🌙 #photography #miami #elite",
    mediaUrl: "https://images.unsplash.com/photo-1520637776862-4d197d17c938?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "subscription" as const,
    location: "Miami, FL",
    timestamp: "2023-06-17T22:15:00Z",
    likes: 567,
    comments: 89,
    creatorId: 1,
  },
  {
    id: "p8",
    caption: "Pro art techniques: Mixed media masterclass 🖼️ #art #pro #techniques",
    mediaUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "subscription" as const,
    location: "London, UK",
    timestamp: "2023-06-16T16:00:00Z",
    likes: 234,
    comments: 41,
    creatorId: 2,
  },
  {
    id: "p9",
    caption: "Travel vlog: Elite mountain climbing adventure! 🏔️ #adventure #elite #climbing",
    mediaUrl: "https://images.unsplash.com/photo-1464822759844-d150baec3013?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "subscription" as const,
    location: "Swiss Alps",
    timestamp: "2023-06-15T08:00:00Z",
    likes: 723,
    comments: 98,
    creatorId: 3,
  },
  {
    id: "p10",
    caption: "Free lifestyle tips: Morning routine for creativity! ☀️ #lifestyle #free #morning",
    mediaUrl: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "free" as const,
    location: "Los Angeles, CA",
    timestamp: "2023-06-14T06:30:00Z",
    likes: 145,
    comments: 19,
    creatorId: 1,
  },
  {
    id: "p11",
    caption: "Pro illustration workflow: From sketch to digital! ✏️➡️💻 #illustration #pro #workflow",
    mediaUrl: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "subscription" as const,
    location: "Berlin, Germany",
    timestamp: "2023-06-13T13:45:00Z",
    likes: 312,
    comments: 56,
    creatorId: 2,
  },
  {
    id: "p12",
    caption: "Elite culinary experience in Italy! 🍝 Exclusive restaurant recommendations",
    mediaUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80",
    contentType: "subscription" as const,
    location: "Rome, Italy",
    timestamp: "2023-06-12T19:20:00Z",
    likes: 456,
    comments: 78,
    creatorId: 3,
  }
];

// Sample suggested creators data
const suggestedCreators = [
  {
    id: 4,
    username: "sherniece.g",
    displayName: "Sherniece G",
    plan: "elite" as const,
    avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
    followedBy: ["remzjugg", "8 mutual friends"],
    bio: "Fashion & Lifestyle Creator ✨",
    followers: 85600,
  },
  {
    id: 5,
    username: "dxlondon_",
    displayName: "DX London",
    plan: "pro" as const,
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
    followedBy: ["remzjugg", "5 mutual friends"],
    bio: "London Street Photography 📸",
    followers: 42300,
  },
  {
    id: 6,
    username: "arthxnaa",
    displayName: "Arth Xnaa",
    plan: "elite" as const,
    avatarUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
    followedBy: [],
    bio: "Digital Artist & NFT Creator 🎨",
    followers: 67800,
    suggested: "Suggested for you",
  },
  {
    id: 7,
    username: "jhunchox3",
    displayName: "Jhun Chox",
    plan: "pro" as const,
    avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
    followedBy: ["miyahdeen", "6 mutual friends"],
    bio: "Fitness & Wellness Coach 💪",
    followers: 34500,
  },
  {
    id: 8,
    username: "barbiechantz",
    displayName: "Barbie Chantz",
    plan: "elite" as const,
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
    followedBy: ["exotic_n_tatted", "12 mutual friends"],
    bio: "Beauty & Makeup Artist 💄",
    followers: 98200,
  },
  {
    id: 9,
    username: "musicmaven_",
    displayName: "Music Maven",
    plan: "pro" as const,
    avatarUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
    followedBy: ["soundlover", "3 mutual friends"],
    bio: "Music Producer & DJ 🎵",
    followers: 56700,
  },
  {
    id: 10,
    username: "foodie_explorer",
    displayName: "Foodie Explorer",
    plan: "elite" as const,
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
    followedBy: ["tastybites", "7 mutual friends"],
    bio: "Food Blogger & Chef 🍽️",
    followers: 73400,
  },
  {
    id: 11,
    username: "techguru2024",
    displayName: "Tech Guru",
    plan: "pro" as const,
    avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
    followedBy: [],
    bio: "Tech Reviews & Tutorials 💻",
    followers: 91200,
    suggested: "Popular in your area",
  },
  {
    id: 12,
    username: "yogazen_",
    displayName: "Yoga Zen",
    plan: "elite" as const,
    avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
    followedBy: ["mindfullife", "4 mutual friends"],
    bio: "Yoga Instructor & Wellness Coach 🧘‍♀️",
    followers: 48900,
  },
  {
    id: 13,
    username: "gamerpro_x",
    displayName: "Gamer Pro X",
    plan: "pro" as const,
    avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
    followedBy: ["gamingfan", "9 mutual friends"],
    bio: "Gaming Streamer & Reviews 🎮",
    followers: 62800,
  },
];

export default function FeedPage() {
  const auth = useAuth();
  const { user } = auth || {};
  const [filter, setFilter] = useState("all");
  const [selectedTipSnap, setSelectedTipSnap] = useState<any>(null);
  const [followingUsers, setFollowingUsers] = useState(new Set());
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const postsPerPage = 6; // Number of posts per page
  
  // Sort TipSnaps by tier priority (Elite -> Pro -> Free)
  const sortedTipSnaps = [...tipSnaps].sort((a, b) => {
    const tierOrder = { elite: 3, pro: 2, free: 1 };
    return tierOrder[b.tier] - tierOrder[a.tier];
  });
  
  const openTipSnapModal = (tipSnap) => {
    setSelectedTipSnap(tipSnap);
  };
  
  const closeTipSnapModal = () => {
    setSelectedTipSnap(null);
  };
  
  const selectedTipSnapCreator = selectedTipSnap ? creators.find(c => c.id === selectedTipSnap.creatorId) : null;
  
  // Filter posts based on selected filter
  const filteredPosts = posts.filter(post => {
    if (filter === "all") return true;
    if (filter === "premium" && post.contentType !== "free") return true;
    if (filter === "pro" && post.creatorId === 2) return true; // Artistic Mind is PRO
    if (filter === "elite" && (post.creatorId === 1 || post.creatorId === 3)) return true; // Creator Queen and Travel Guru are ELITE
    return false;
  });

  // Calculate pagination
  const totalPosts = filteredPosts.length;
  const totalPages = Math.ceil(totalPosts / postsPerPage);
  const startIndex = (currentPage - 1) * postsPerPage;
  const endIndex = startIndex + postsPerPage;
  const paginatedPosts = filteredPosts.slice(startIndex, endIndex);

  // Reset to page 1 when filter changes
  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    setCurrentPage(1);
  };

  // Pagination handlers
  const goToPage = (page) => {
    setCurrentPage(page);
    // Scroll to top of feed
    document.querySelector(`.${styles.feed}`)?.scrollIntoView({ behavior: 'smooth' });
  };

  const goToPrevious = () => {
    if (currentPage > 1) {
      goToPage(currentPage - 1);
    }
  };

  const goToNext = () => {
    if (currentPage < totalPages) {
      goToPage(currentPage + 1);
    }
  };

  const handleFollowUser = (userId) => {
    const newFollowingUsers = new Set(followingUsers);
    if (followingUsers.has(userId)) {
      newFollowingUsers.delete(userId);
      toast.success("Unfollowed successfully!");
    } else {
      newFollowingUsers.add(userId);
      toast.success("Following successfully!");
    }
    setFollowingUsers(newFollowingUsers);
  };

  const SuggestedCreatorsSidebar = () => (
    <div className={styles.suggestedSidebar}>
      <div className={styles.suggestedHeader}>
        <h3 className={styles.suggestedTitle}>Suggested for you</h3>
        <Link href="/explore" className={styles.seeAllButton}>See All</Link>
      </div>
      
      <div className={styles.suggestedList}>
        {suggestedCreators.map((creator) => (
          <div key={creator.id} className={styles.suggestedCreator}>
            <Avatar className={styles.suggestedAvatar}>
              <AvatarImage src={creator.avatarUrl} alt={creator.displayName} />
              <AvatarFallback>{creator.displayName?.charAt(0) || creator.username?.charAt(0) || '?'}</AvatarFallback>
            </Avatar>
            
            <div className={styles.suggestedCreatorInfo}>
              <div className={styles.suggestedCreatorHeader}>
                <h4 className={styles.suggestedCreatorName}>{creator.username}</h4>
                <Badge 
                  variant={creator.plan === "elite" ? "default" : creator.plan === "pro" ? "secondary" : "outline"}
                  className={styles.suggestedCreatorBadge}
                >
                  {creator.plan.toUpperCase()}
                </Badge>
              </div>
              
              <p className={styles.suggestedCreatorFollowedBy}>
                {creator.followedBy.length > 0 
                  ? `Followed by ${creator.followedBy.join(" and ")}`
                  : creator.suggested || "Suggested for you"
                }
              </p>
              
              <p className={styles.suggestedCreatorBio}>{creator.bio}</p>
            </div>
            
            <Button
              variant={followingUsers.has(creator.id) ? "outline" : "primary"}
              size="sm"
              className={styles.suggestedFollowButton}
              onClick={() => handleFollowUser(creator.id)}
            >
              {followingUsers.has(creator.id) ? "Following" : "Follow"}
            </Button>
          </div>
        ))}
      </div>
      
      <div className={styles.suggestedFooter}>
        <p className={styles.copyright}>© 2025 TIP PLATFORM</p>
      </div>
    </div>
  );

  return (
    <>
      <Helmet>
        <title>Feed | Tip</title>
        <meta name="description" content="Your personalized content feed from creators you follow." />
      </Helmet>
      <div className={styles.container}>
        <div className={styles.mainContent}>
          <div className={styles.feedContent}>
            <header className={styles.header}>
              <Home size={32} className={styles.headerIcon} />
              <h1 className={styles.title}>Your Feed</h1>
              <p className={styles.subtitle}>Stay updated with content from creators you follow.</p>
            </header>

            {/* TipSnaps Section */}
            <section className={styles.tipSnapsSection}>
          <div className={styles.tipSnapsScrollContainer}>
            {sortedTipSnaps.map((tipSnap, index) => {
              const creator = creators.find(c => c.id === tipSnap.creatorId);
              return (
                <div 
                  key={tipSnap.id} 
                  className={styles.tipSnapStory}
                  onClick={() => openTipSnapModal(tipSnap)}
                >
                  <div className={`${styles.tipSnapStoryRing} ${styles[tipSnap.tier]}`}>
                    <div className={styles.tipSnapStoryContent}>
                      <img 
                        src={tipSnap.thumbnailUrl}
                        alt={tipSnap.title}
                        className={styles.tipSnapStoryImage}
                      />
                      <div className={styles.tipSnapStoryOverlay}>
                        <Play size={20} className={styles.tipSnapStoryPlayIcon} />
                      </div>
                    </div>
                  </div>
                  <span className={styles.tipSnapStoryUsername}>
                    {creator?.username}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className={styles.featuredCreators}>
          <CreatorCarousel creators={creators} />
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
                <Users size={16} /> All
              </Button>
              <Button 
                variant={filter === "premium" ? "primary" : "outline"}
                onClick={() => handleFilterChange("premium")}
                size="sm"
              >
                <Lock size={16} /> Premium Only
              </Button>
              <Button 
                variant={filter === "pro" ? "primary" : "outline"}
                onClick={() => handleFilterChange("pro")}
                size="sm"
              >
                <Star size={16} /> PRO Creators
              </Button>
              <Button 
                variant={filter === "elite" ? "primary" : "outline"}
                onClick={() => handleFilterChange("elite")}
                size="sm"
              >
                <Crown size={16} /> ELITE Creators
              </Button>
            </div>
          </div>
          
          <div className={styles.feed}>
            {filteredPosts.length > 0 ? (
              <>
                {paginatedPosts.map(post => {
                  const creator = creators.find(c => c.id === post.creatorId)!;
                  return (
                    <PostCard 
                      key={post.id} 
                      post={post} 
                      creator={{
                        ...creator,
                        id: String(creator.id),
                        monthlySubscriptionPrice: creator.plan === "pro" ? 9.99 : creator.plan === "elite" ? 19.99 : undefined
                      }}
                    />
                  );
                })}
                
                {/* Pagination Component */}
                {totalPages > 1 && (
                  <div className={styles.paginationWrapper}>
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious 
                            onClick={goToPrevious}
                            style={{ 
                              opacity: currentPage === 1 ? 0.5 : 1,
                              cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
                            }}
                          />
                        </PaginationItem>
                        
                        {/* Page numbers */}
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                          if (totalPages <= 7) {
                            // Show all pages if 7 or fewer
                            return (
                              <PaginationItem key={page}>
                                <PaginationLink
                                  onClick={() => goToPage(page)}
                                  isActive={currentPage === page}
                                  style={{ cursor: 'pointer' }}
                                >
                                  {page}
                                </PaginationLink>
                              </PaginationItem>
                            );
                          } else {
                            // Show ellipsis for many pages
                            if (page === 1 || page === totalPages || 
                                (page >= currentPage - 1 && page <= currentPage + 1)) {
                              return (
                                <PaginationItem key={page}>
                                  <PaginationLink
                                    onClick={() => goToPage(page)}
                                    isActive={currentPage === page}
                                    style={{ cursor: 'pointer' }}
                                  >
                                    {page}
                                  </PaginationLink>
                                </PaginationItem>
                              );
                            } else if (page === 2 && currentPage > 4) {
                              return <PaginationItem key={page}><PaginationEllipsis /></PaginationItem>;
                            } else if (page === totalPages - 1 && currentPage < totalPages - 3) {
                              return <PaginationItem key={page}><PaginationEllipsis /></PaginationItem>;
                            }
                            return null;
                          }
                        })}
                        
                        <PaginationItem>
                          <PaginationNext 
                            onClick={goToNext}
                            style={{ 
                              opacity: currentPage === totalPages ? 0.5 : 1,
                              cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
                            }}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                    
                    {/* Pagination Info */}
                    <div className={styles.paginationInfo}>
                      Showing {startIndex + 1}-{Math.min(endIndex, totalPosts)} of {totalPosts} posts
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className={styles.emptyState}>
                <div className={styles.emptyStateContent}>
                  <Home size={48} className={styles.emptyIcon} />
                  <h3 className={styles.emptyTitle}>No posts match your filter</h3>
                  <p className={styles.emptyDescription}>Try adjusting your filters or follow more creators to see content here.</p>
                </div>
              </div>
            )}
          </div>
        </section>
          </div>
          
          {/* Suggested Creators Sidebar */}
          <aside className={styles.sidebar}>
            <SuggestedCreatorsSidebar />
          </aside>
        </div>

        {/* TipSnap Modal */}
        {selectedTipSnap && (
          <div className={styles.tipSnapModal} onClick={closeTipSnapModal}>
            <div className={styles.tipSnapModalContent} onClick={(e) => e.stopPropagation()}>
              <button 
                className={styles.tipSnapModalClose}
                onClick={closeTipSnapModal}
              >
                <X size={24} />
              </button>
              
              <div className={styles.tipSnapModalVideo}>
                <video
                  src={selectedTipSnap.videoUrl}
                  poster={selectedTipSnap.thumbnailUrl}
                  controls
                  autoPlay
                  className={styles.tipSnapVideo}
                >
                  Your browser does not support the video tag.
                </video>
              </div>
              
              <div className={styles.tipSnapModalInfo}>
                <div className={styles.tipSnapModalHeader}>
                  <div className={styles.tipSnapModalCreator}>
                    <img 
                      src={selectedTipSnapCreator?.avatarUrl}
                      alt={selectedTipSnapCreator?.displayName}
                      className={styles.tipSnapModalCreatorAvatar}
                    />
                    <div>
                      <h3 className={styles.tipSnapModalCreatorName}>
                        {selectedTipSnapCreator?.displayName}
                      </h3>
                      <p className={styles.tipSnapModalUsername}>
                        @{selectedTipSnapCreator?.username}
                      </p>
                    </div>
                  </div>
                  <div className={`${styles.tipSnapModalTierBadge} ${styles[selectedTipSnap.tier]}`}>
                    {selectedTipSnap.tier.toUpperCase()}
                  </div>
                </div>
                
                <h2 className={styles.tipSnapModalTitle}>{selectedTipSnap.title}</h2>
                
                <div className={styles.tipSnapModalStats}>
                  <span>{selectedTipSnap.views.toLocaleString()} views</span>
                  <span>•</span>
                  <span>{selectedTipSnap.likes} likes</span>
                  <span>•</span>
                  <span>{selectedTipSnap.duration}</span>
                </div>
                
                <div className={styles.tipSnapModalActions}>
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
    </>
  );
} 