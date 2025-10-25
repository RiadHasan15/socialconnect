"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { Compass, Globe, Lock, Star, Users, MapPin, Coins } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "../components/Avatar";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Skeleton } from "../components/Skeleton";
import { TipModal } from "../components/TipModal";
import { SubscriptionModal } from "../components/SubscriptionModal";
import { LocationDropdown } from "../components/LocationDropdown";
import { AuthGuard } from "../components/AuthGuard";
import { useAuth } from "../helpers/useAuth";
import { getUserPlanBadge, UserPlan } from "../helpers/UserPlanUtils";
import { FeedDataService } from "../helpers/supabaseDataServices";
import { LocationService, LocationData } from "../helpers/locationService";
import styles from "./explore.module.css";

// Mock data removed - now using real Supabase data

const ExplorePage = () => {
  const router = useRouter();
  const auth = useAuth();
  const { user } = auth || {};
  const [filter, setFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCreator, setSelectedCreator] = useState<any | null>(null);
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [creators, setCreators] = useState<any[]>([]);
  const [locationData, setLocationData] = useState<LocationData>({
    selectedCountry: null,
    selectedCity: null,
    userCount: 0
  });

  // Load initial location preference and creators
  useEffect(() => {
    const storedLocation = LocationService.getStoredLocationPreference();
    setLocationData(storedLocation);
    loadCreators(storedLocation.selectedCountry, storedLocation.selectedCity, filter);
  }, []);

  // Reload creators when filter changes
  useEffect(() => {
    loadCreators(locationData.selectedCountry, locationData.selectedCity, filter);
  }, [filter]);

  const loadCreators = async (countryCode: string | null, cityName: string | null, currentFilter: string) => {
    setIsLoading(true);
    try {
      let creatorsData;
      
      if (countryCode || cityName) {
        // Use real Supabase data for location-based search
        creatorsData = await FeedDataService.searchCreatorsByLocation(
          countryCode || undefined,
          cityName || undefined,
          currentFilter === 'all' ? undefined : currentFilter,
          100,  // Increased limit to show more users
          0
        );
      } else {
        // Use real Supabase data for worldwide view
        creatorsData = await FeedDataService.getAllCreators(
          currentFilter === 'all' ? undefined : currentFilter,
          100,  // Increased limit to show more users
          0
        );
      }
      
      // Get featured posts for each creator
      const creatorsWithFeaturedPosts = await Promise.all(
        creatorsData.creators.map(async (creator) => {
          const featuredPost = await FeedDataService.getFeaturedPostForCreator(creator.id);
          
          // Determine content type based on post data
          let contentType: "free" | "subscription" | "pay-per-post" = "free";
          if (featuredPost) {
            if (featuredPost.is_premium) {
              if (featuredPost.pay_per_post_price && featuredPost.pay_per_post_price > 0) {
                contentType = "pay-per-post";
              } else {
                contentType = "subscription";
              }
            }
          }
          
          return {
            id: creator.id,
            username: creator.username,
            displayName: creator.display_name,
            plan: creator.plan,
            avatarUrl: creator.avatar_url,
            location: creator.location || 'Location not set',
            featuredPost: featuredPost ? {
              caption: featuredPost.caption || "Check out my latest content!",
              mediaUrl: featuredPost.media_urls?.[0] || creator.avatar_url,
              contentType,
              postPrice: featuredPost.pay_per_post_price,
              likes: featuredPost.likes_count || 0,
              comments: featuredPost.comments_count || 0
            } : {
              caption: "Check out my latest content!",
              mediaUrl: creator.avatar_url,
              contentType: creator.plan === 'free' ? 'free' : 'subscription',
              likes: 0,
              comments: 0
            },
            monthlySubscriptionPrice: creator.monthly_subscription_price || 9.99
          };
        })
      );
      
      setCreators(creatorsWithFeaturedPosts);
    } catch (error) {
      console.error('Error loading creators:', error);
      // Fallback to empty array on error
      setCreators([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLocationChange = (countryCode: string | null, cityName: string | null) => {
    const newLocationData: LocationData = {
      selectedCountry: countryCode,
      selectedCity: cityName,
      userCount: LocationService.getUserCountForLocation(countryCode || undefined, cityName || undefined)
    };
    setLocationData(newLocationData);
    loadCreators(countryCode, cityName, filter);
  };

  const handleTipClick = (creator: any) => {
    setSelectedCreator(creator);
    setIsTipModalOpen(true);
  };

  const handleSubscribeClick = (creator: any) => {
    setSelectedCreator(creator);
    setIsSubscriptionModalOpen(true);
  };

  const handleCreatorClick = (creator: any) => {
    router.push(`/profile/${creator.username}`);
  };

  const CreatorCard = ({ creator }: { creator: any }) => {
    const planBadge = getUserPlanBadge(creator.plan);
    
    return (
      <div className={styles.creatorCard} onClick={() => handleCreatorClick(creator)}>
        <div className={styles.creatorHeader}>
          <Avatar className={styles.creatorAvatar}>
            <AvatarImage src={creator.avatarUrl} alt={creator.displayName} />
            <AvatarFallback>{creator.displayName?.charAt(0) || creator.username?.charAt(0) || '?'}</AvatarFallback>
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
            <img 
              src={creator.featuredPost.mediaUrl} 
              alt="Featured content" 
              className={styles.featuredImage}
            />
            
            <div className={styles.contentActions}>
              <div className={styles.actionButtons}>
                {creator.featuredPost.contentType === "subscription" && creator.monthlySubscriptionPrice && (
                  <Button 
                    size="sm" 
                    className={styles.subscribeBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSubscribeClick(creator);
                    }}
                  >
                    Subscribe
                  </Button>
                )}
                
                {creator.featuredPost.contentType === "pay-per-post" && (
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className={styles.tipBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTipClick(creator);
                    }}
                  >
                    <Coins size={14} /> £{creator.featuredPost.postPrice || 0}
                  </Button>
                )}
                
                {creator.featuredPost.contentType === "free" && (
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className={styles.tipBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTipClick(creator);
                    }}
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
    <AuthGuard>
      <Head>
        <title>Explore - Tip</title>
        <meta name="description" content="Discover new creators and content on Tip." />
      </Head>
      <div className={styles.container}>
        <header className={styles.header}>
          <Compass size={32} className={styles.headerIcon} />
          <h1 className={styles.title}>Discover</h1>
          <p className={styles.subtitle}>Find new creators and content tailored for you.</p>
        </header>

        <div className={styles.filtersRow}>
          <div className={styles.locationDropdownWrapper}>
            <LocationDropdown
              onLocationChange={handleLocationChange}
              selectedLocation={locationData}
            />
          </div>
          <div className={styles.filterButtons}>
            <Button 
              variant={filter === "all" ? "primary" : "outline"}
              onClick={() => setFilter("all")}
            >
              <Globe size={16} /> All Users
            </Button>
            <Button 
              variant={filter === "premium" ? "primary" : "outline"}
              onClick={() => setFilter("premium")}
            >
              <Lock size={16} /> Premium Creators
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

          {!isLoading && creators.length === 0 && (
            <div className={styles.noResults}>
              <MapPin size={48} className={styles.noResultsIcon} />
              <h3>No creators found</h3>
              <p>
                {locationData.selectedCity 
                  ? `No creators found in ${LocationService.formatLocation(locationData.selectedCountry || undefined, locationData.selectedCity || undefined)}`
                  : locationData.selectedCountry
                  ? `No creators found in ${LocationService.formatLocation(locationData.selectedCountry || undefined)}`
                  : 'No creators found matching your filters. Try adjusting your search criteria or check back later for new creators!'
                }
              </p>
              {(locationData.selectedCountry || locationData.selectedCity) && (
                <Button 
                  variant="outline" 
                  onClick={() => handleLocationChange(null, null)}
                  className={styles.showAllButton}
                >
                  <Globe size={16} /> Show All Creators
                </Button>
              )}
            </div>
          )}

          {!isLoading && creators.map((creator) => (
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
                display_name: selectedCreator.displayName,
                avatar_url: selectedCreator.avatarUrl,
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
    </AuthGuard>
  );
};

export default ExplorePage;