"use client";

import { useRouter } from "next/router";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Badge } from "./Badge";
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
  const router = useRouter();

  const handleViewProfile = (username: string) => {
    router.push(`/profile/${username}`);
  };

  return (
    <div className={`${styles.container} ${className}`}>
      <h2 className={styles.title}>Featured Creators</h2>
      <div className={styles.creatorList}>
        {creators.map((creator) => {
          const planBadge = getUserPlanBadge(creator.plan);
          
          return (
            <div 
              key={creator.id} 
              className={styles.creatorItem}
              onClick={() => handleViewProfile(creator.username)}
            >
              <div className={styles.avatarWrapper}>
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
              <div className={styles.creatorName}>{creator.displayName}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
