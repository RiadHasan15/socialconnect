"use client";

import { useState } from "react";
import { Helmet } from "react-helmet";
import { Home, Users, Lock, Star, Crown, ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "../components/ToggleGroup";
import { CreatorCarousel } from "../components/CreatorCarousel";
import { PostCard } from "../components/PostCard";
import { Button } from "../components/Button";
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
  }
];

export default function FeedPage() {
  const [filter, setFilter] = useState("all");
  const [selectedTipSnap, setSelectedTipSnap] = useState(null);
  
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

  return (
    <>
      <Helmet>
        <title>Feed | Tip</title>
        <meta name="description" content="Your personalized content feed from creators you follow." />
      </Helmet>
      <div className={styles.container}>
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
                onClick={() => setFilter("all")}
                size="sm"
              >
                <Users size={16} /> All
              </Button>
              <Button 
                variant={filter === "premium" ? "primary" : "outline"}
                onClick={() => setFilter("premium")}
                size="sm"
              >
                <Lock size={16} /> Premium Only
              </Button>
              <Button 
                variant={filter === "pro" ? "primary" : "outline"}
                onClick={() => setFilter("pro")}
                size="sm"
              >
                <Star size={16} /> PRO Creators
              </Button>
              <Button 
                variant={filter === "elite" ? "primary" : "outline"}
                onClick={() => setFilter("elite")}
                size="sm"
              >
                <Crown size={16} /> ELITE Creators
              </Button>
            </div>
          </div>
          
          <div className={styles.feed}>
            {filteredPosts.length > 0 ? (
              filteredPosts.map(post => {
                const creator = creators.find(c => c.id === post.creatorId)!;
                return (
                  <PostCard 
                    key={post.id} 
                    post={post} 
                    creator={{
                      ...creator,
                      monthlySubscriptionPrice: creator.plan === "pro" ? 9.99 : creator.plan === "elite" ? 19.99 : undefined
                    }}
                  />
                );
              })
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