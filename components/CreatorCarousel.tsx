"use client";

import { useState } from "react";
import { useRouter } from "next/router";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "./Carousel";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Heart, User } from "lucide-react";
import { getUserPlanBadge } from "../helpers/UserPlanUtils";
import styles from "./CreatorCarousel.module.css";

interface Creator {
  id: number;
  username: string;
  displayName: string;
  plan: "pro" | "elite";
  avatarUrl: string;
}

interface CreatorCarouselProps {
  creators: Creator[];
  className?: string;
}

export const CreatorCarousel = ({ creators, className = "" }: CreatorCarouselProps) => {
  const [hoveredCreator, setHoveredCreator] = useState<number | null>(null);
  const router = useRouter();

  const handleViewProfile = (username: string) => {
    router.push(`/profile/${username}`);
  };

  const handleTipCreator = (username: string) => {
    // Navigate to profile page with tip modal or direct to tip functionality
    router.push(`/profile/${username}?action=tip`);
  };

  return (
    <div className={`${styles.container} ${className}`}>
      <h2 className={styles.title}>Featured Creators</h2>
      <Carousel opts={{ align: "start" }} className={styles.carousel}>
        <CarouselContent>
          {creators.map((creator) => {
            const planBadge = getUserPlanBadge(creator.plan);
            
            return (
              <CarouselItem 
                key={creator.id} 
                className={styles.carouselItem}
                onMouseEnter={() => setHoveredCreator(creator.id)}
                onMouseLeave={() => setHoveredCreator(null)}
              >
                <div className={styles.creatorCard}>
                  <div className={styles.creatorImageWrapper}>
                    <Avatar className={styles.creatorAvatar}>
                      <AvatarImage src={creator.avatarUrl} alt={creator.displayName} />
                      <AvatarFallback>{creator.displayName?.charAt(0) || creator.username?.charAt(0) || '?'}</AvatarFallback>
                    </Avatar>
                    <Badge 
                      variant={planBadge.variant} 
                      className={`${styles.creatorBadge} ${creator.plan === "elite" ? styles.eliteBadge : ""}`}
                    >
                      {planBadge.label}
                    </Badge>
                  </div>
                  
                  <div className={styles.creatorInfo}>
                    <h3 className={styles.creatorName}>{creator.displayName}</h3>
                    <p className={styles.creatorUsername}>@{creator.username}</p>
                  </div>
                  
                  <div className={`${styles.creatorActions} ${hoveredCreator === creator.id ? styles.visible : ""}`}>
                    <Button 
                      size="sm" 
                      className={styles.tipButton}
                      onClick={() => handleTipCreator(creator.username)}
                    >
                      <Heart size={14} />
                      Tip Now
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className={styles.profileButton}
                      onClick={() => handleViewProfile(creator.username)}
                    >
                      <User size={14} />
                      View Profile
                    </Button>
                  </div>
                </div>
              </CarouselItem>
            );
          })}
        </CarouselContent>
        <CarouselPrevious className={styles.carouselButton} />
        <CarouselNext className={styles.carouselButton} />
      </Carousel>
    </div>
  );
};
