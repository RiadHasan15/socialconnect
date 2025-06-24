"use client";

import { useState } from "react";
import { Helmet } from "react-helmet";
import { Compass, Globe, Lock, Star, Users, MapPin, Heart, MessageCircle, Share2, Coins } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "../components/Avatar";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Skeleton } from "../components/Skeleton";
import { TipModal } from "../components/TipModal";
import { SubscriptionModal } from "../components/SubscriptionModal";
import { useAuth } from "../helpers/useAuth";
import { getUserPlanBadge, UserPlan } from "../helpers/UserPlanUtils";
import styles from "./explore.module.css";

// Enhanced dummy data for creators and their featured content
const dummyCreators = [
  { 
    id: 1, 
    username: "creatorqueen", 
    displayName: "Creator Queen", 
    plan: "elite" as UserPlan, 
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150", 
    location: "Los Angeles, CA",
    featuredPost: {
      caption: "Behind the scenes of my latest shoot! ✨",
      mediaUrl: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=300",
      contentType: "subscription" as const,
      likes: 1200,
      comments: 85
    },
    monthlySubscriptionPrice: 19.99
  },
  { 
    id: 2, 
    username: "digitalnomad", 
    displayName: "Digital Nomad", 
    plan: "pro" as UserPlan, 
    avatarUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150", 
    location: "Bali, Indonesia",
    featuredPost: {
      caption: "Exploring the beautiful landscapes of Bali.",
      mediaUrl: "https://images.unsplash.com/photo-1520454974749-611b7248ffdb?w=300",
      contentType: "free" as const,
      likes: 850,
      comments: 42
    },
    monthlySubscriptionPrice: 9.99
  },
  { 
    id: 3, 
    username: "fitguru", 
    displayName: "Fit Guru", 
    plan: "pro" as UserPlan, 
    avatarUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=150", 
    location: "Miami, FL",
    featuredPost: {
      caption: "My new workout routine is here! PRO members get early access.",
      mediaUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300",
      contentType: "subscription" as const,
      likes: 2300,
      comments: 150
    },
    monthlySubscriptionPrice: 9.99
  },
  { 
    id: 4, 
    username: "artbyalex", 
    displayName: "Alex Ray", 
    plan: "elite" as UserPlan, 
    avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150", 
    location: "Paris, France",
    featuredPost: {
      caption: "Final touches on my new masterpiece. ELITE members get the full timelapse.",
      mediaUrl: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=300",
      contentType: "pay-per-post" as const,
      postPrice: 75,
      likes: 5600,
      comments: 320
    },
    monthlySubscriptionPrice: 19.99
  },
  { 
    id: 5, 
    username: "codewizard", 
    displayName: "Code Wizard", 
    plan: "pro" as UserPlan, 
    avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150", 
    location: "Berlin, Germany",
    featuredPost: {
      caption: "Just launched a new open-source project. Check it out on my profile!",
      mediaUrl: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=300",
      contentType: "free" as const,
      likes: 980,
      comments: 112
    },
    monthlySubscriptionPrice: 9.99
  },
  { 
    id: 6, 
    username: "foodiegal", 
    displayName: "Foodie Gal", 
    plan: "free" as UserPlan, 
    avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150", 
    location: "New York, NY",
    featuredPost: {
      caption: "Just baked the most delicious cake! Recipe in the comments.",
      mediaUrl: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=300",
      contentType: "free" as const,
      likes: 450,
      comments: 98
    }
  }
];

const ExplorePage = () => {
  const { user } = useAuth();
  const [filter, setFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCreator, setSelectedCreator] = useState<typeof dummyCreators[0] | null>(null);
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);

  // Filter creators based on selected filter
  const filteredCreators = dummyCreators.filter(creator => {
    if (filter === "all") return true;
    if (filter === "premium" && creator.featuredPost.contentType !== "free") return true;
    if (filter === "pro" && creator.plan === "pro") return true;
    if (filter === "elite" && creator.plan === "elite") return true;
    return false;
  });

  const handleTipClick = (creator: typeof dummyCreators[0]) => {
    setSelectedCreator(creator);
    setIsTipModalOpen(true);
  };

  const handleSubscribeClick = (creator: typeof dummyCreators[0]) => {
    setSelectedCreator(creator);
    setIsSubscriptionModalOpen(true);
  };

  const CreatorCard = ({ creator }: { creator: typeof dummyCreators[0] }) => {
    const planBadge = getUserPlanBadge(creator.plan);
    
    return (
      <div className={styles.creatorCard}>
        <div className={styles.creatorHeader}>
          <Avatar className={styles.creatorAvatar}>
            <AvatarImage src={creator.avatarUrl} alt={creator.displayName} />
            <AvatarFallback>{creator.displayName.charAt(0)}</AvatarFallback>
          </Avatar>
          
          <div className={styles.creatorInfo}>
            <div className={styles.creatorNameContainer}>
              <h3 className={styles.creatorName}>{creator.displayName}</h3>
              {planBadge.label && (
                <Badge 
                  variant={planBadge.variant} 
                  className={`${styles.planBadge} ${creator.plan === "elite" ? styles.eliteBadge : ""}`}
                >
                  {planBadge.label}
                </Badge>
              )}
            </div>
            {creator.location && (
              <div className={styles.creatorLocation}>
                <MapPin size={12} />
                <span>{creator.location}</span>
              </div>
            )}
          </div>
        </div>

        {creator.featuredPost && (
          <div className={styles.featuredContent}>
            <div className={styles.contentOverlay}>
              <p className={styles.contentCaption}>
                @{creator.username} {creator.featuredPost.caption}
              </p>
            </div>
            <img 
              src={creator.featuredPost.mediaUrl} 
              alt="Featured content" 
              className={styles.featuredImage}
            />
            
            <div className={styles.contentActions}>
              <div className={styles.stats}>
                <span className={styles.stat}>
                  <Heart size={14} /> {creator.featuredPost.likes}
                </span>
                <span className={styles.stat}>
                  <MessageCircle size={14} /> {creator.featuredPost.comments}
                </span>
                <span className={styles.stat}>
                  <Share2 size={14} />
                </span>
              </div>
              
              <div className={styles.actionButtons}>
                {creator.featuredPost.contentType === "subscription" && creator.monthlySubscriptionPrice && (
                  <Button 
                    size="sm" 
                    className={styles.subscribeBtn}
                    onClick={() => handleSubscribeClick(creator)}
                  >
                    Subscribe
                  </Button>
                )}
                
                {creator.featuredPost.contentType === "pay-per-post" && (
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className={styles.tipBtn}
                    onClick={() => handleTipClick(creator)}
                  >
                    <Coins size={14} /> Tip Creator
                  </Button>
                )}
                
                {creator.featuredPost.contentType === "free" && (
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className={styles.tipBtn}
                    onClick={() => handleTipClick(creator)}
                  >
                    <Coins size={14} /> Tip Creator
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <Helmet>
        <title>Discover | Tip</title>
        <meta name="description" content="Discover new creators and content on Tip." />
      </Helmet>
      <div className={styles.container}>
        <header className={styles.header}>
          <Compass size={32} className={styles.headerIcon} />
          <h1 className={styles.title}>Discover</h1>
          <p className={styles.subtitle}>Find new creators and content tailored for you.</p>
        </header>

        <div className={styles.filters}>
          <Button 
            variant={filter === "all" ? "primary" : "outline"}
            onClick={() => setFilter("all")}
          >
            <Globe size={16} /> All
          </Button>
          <Button 
            variant={filter === "nearby" ? "primary" : "outline"}
            onClick={() => setFilter("nearby")}
          >
            <Users size={16} /> Nearby
          </Button>
          <Button 
            variant={filter === "premium" ? "primary" : "outline"}
            onClick={() => setFilter("premium")}
          >
            <Lock size={16} /> Premium Only
          </Button>
          <Button 
            variant={filter === "pro" ? "primary" : "outline"}
            onClick={() => setFilter("pro")}
          >
            <Star size={16} /> PRO Creators
          </Button>
          <Button 
            variant={filter === "elite" ? "primary" : "outline"}
            onClick={() => setFilter("elite")}
          >
            <Star size={16} /> ELITE Creators
          </Button>
        </div>

        <div className={styles.creatorsGrid}>
          {isLoading && (
            Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className={styles.skeletonCard}>
                <div className={styles.skeletonHeader}>
                  <Skeleton className={styles.skeletonAvatar} />
                  <div className={styles.skeletonUserInfo}>
                    <Skeleton style={{ width: '100px', height: '1rem' }} />
                    <Skeleton style={{ width: '70px', height: '0.8rem' }} />
                  </div>
                </div>
                <Skeleton className={styles.skeletonMedia} />
                <div className={styles.skeletonCaption}>
                  <Skeleton style={{ width: '90%', height: '0.9rem' }} />
                  <Skeleton style={{ width: '70%', height: '0.9rem' }} />
                </div>
              </div>
            ))
          )}

          {!isLoading && filteredCreators.map((creator) => (
            <CreatorCard key={creator.id} creator={creator} />
          ))}
        </div>

        {selectedCreator && (
          <>
            <TipModal
              isOpen={isTipModalOpen}
              onClose={() => setIsTipModalOpen(false)}
              creator={{
                id: selectedCreator.id,
                username: selectedCreator.username,
                displayName: selectedCreator.displayName,
                avatarUrl: selectedCreator.avatarUrl,
                plan: selectedCreator.plan
              }}
            />
            
            <SubscriptionModal
              creator={{
                id: selectedCreator.id,
                username: selectedCreator.username,
                avatarUrl: selectedCreator.avatarUrl,
                monthlyPrice: selectedCreator.monthlySubscriptionPrice || 0
              }}
              open={isSubscriptionModalOpen}
              onOpenChange={(open) => setIsSubscriptionModalOpen(open)}
              onSubscriptionSuccess={() => {
                setIsSubscriptionModalOpen(false);
              }}
            />
          </>
        )}
      </div>
    </>
  );
};

export default ExplorePage;