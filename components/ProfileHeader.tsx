"use client";

import { useState } from "react";
import Link from "next/link";
import { Instagram, Youtube, Twitter, Globe, MessageSquare, Heart, Coins, Crown, Users, DollarSign, Award } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { TipModal } from "./TipModal";
import { getUserPlanBadge } from "../helpers/UserPlanUtils";

import { useAuth } from "../helpers/useAuth";
import styles from "./ProfileHeader.module.css";

interface User {
  id: number;
  username: string;
  displayName: string;
  avatarUrl: string;
  bannerUrl: string;
  plan: "free" | "pro" | "elite";
  bio?: string;
  location?: string;
  joinedDate: string;
  interests: string[];
  socialLinks: {
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    twitter?: string;
  };
  // Creator subscription fields
  isCreator?: boolean;
  monthlySubscriptionPrice?: number;
  subscriptionRevenue?: number;
  subscriberCount?: number;
  profession?: string[];
  is18ContentCreator?: string;
  verificationStatus?: string;
}

interface ProfileHeaderProps {
  user: User;
  currentUser: ReturnType<typeof useAuth>['user'];
  className?: string;
}

export const ProfileHeader = ({ user, currentUser, className }: ProfileHeaderProps) => {
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [isUnsubscribing, setIsUnsubscribing] = useState(false);
  
  const { subscribeToCreator, unsubscribeFromCreator, checkSubscription } = useAuth();
  const planBadge = getUserPlanBadge(user.plan);
  const isOwnProfile = currentUser?.id === user.id;
  const isCreator = user.isCreator || false;
  
  // Check subscription status
  const subscriptionStatus = checkSubscription(user.id);
  const isSubscribed = subscriptionStatus.isSubscribed;

  const handleTipClick = () => {
    setIsTipModalOpen(true);
  };

  const handleCloseTipModal = () => {
    setIsTipModalOpen(false);
  };

  const handleSubscribe = async () => {
    if (!user.monthlySubscriptionPrice) return;
    
    setIsSubscribing(true);
    try {
      const result = await subscribeToCreator(user.id, user.username, user.monthlySubscriptionPrice);
      if (result.success) {
        console.log('Successfully subscribed to creator');
        // In a real app, you might want to show a success toast or refresh data
      } else {
        console.error('Failed to subscribe:', result.message);
        // In a real app, you might want to show an error toast
      }
    } catch (error) {
      console.error('Error subscribing:', error);
    } finally {
      setIsSubscribing(false);
    }
  };

  const handleUnsubscribe = async () => {
    setIsUnsubscribing(true);
    try {
      const result = await unsubscribeFromCreator(user.id);
      if (result.success) {
        console.log('Successfully unsubscribed from creator');
        // In a real app, you might want to show a success toast or refresh data
      } else {
        console.error('Failed to unsubscribe:', result.message);
        // In a real app, you might want to show an error toast
      }
    } catch (error) {
      console.error('Error unsubscribing:', error);
    } finally {
      setIsUnsubscribing(false);
    }
  };

  const socialLinks = [
    { icon: <Instagram size={20} />, href: user.socialLinks.instagram, name: "Instagram" },
    { icon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>, href: user.socialLinks.tiktok, name: "TikTok" },
    { icon: <Youtube size={20} />, href: user.socialLinks.youtube, name: "YouTube" },
    { icon: <Twitter size={20} />, href: user.socialLinks.twitter, name: "Twitter" },
  ].filter(link => link.href);

  return (
    <header className={`${styles.container} ${className}`}>
      <div className={styles.banner}>
        <img src={user.bannerUrl} alt={`${user.displayName}'s banner`} className={styles.bannerImage} />
      </div>
      <div className={styles.headerContent}>
        <div className={styles.avatarContainer}>
          <Avatar className={styles.avatar}>
            <AvatarImage src={user.avatarUrl} alt={user.displayName} />
            <AvatarFallback>{user.displayName.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className={styles.badgeContainer}>
            {planBadge.label && (
              <Badge 
                variant={planBadge.variant} 
                className={`${styles.badge} ${user.plan === "elite" ? styles.eliteBadge : ""}`}
              >
                {planBadge.label}
              </Badge>
            )}
            {isCreator && (
              <Badge className={styles.creatorBadge}>
                <Crown size={12} />
                Creator
              </Badge>
            )}
            {/* Profession Badges */}
            {Array.isArray(user.profession) && user.profession.map((prof) => (
              <Badge key={prof} profession={
                prof === "Influencer" ? "influencer" :
                prof === "Brand" ? "brand" :
                prof === "Content Creator" ? "contentCreator" :
                prof === "Artist" ? "artist" :
                prof === "Musician" ? "musician" :
                "none"
              } className={styles.professionBadge}>
                {prof}
              </Badge>
            ))}
            {user.is18ContentCreator === "Yes" && (
              <Badge profession="adult" className={styles.professionBadge}>
                18+
              </Badge>
            )}
          </div>
        </div>

        <div className={styles.displayNameRow}>
          <span className={styles.displayName}>{user.displayName}</span>
          {user.verificationStatus === 'verified' && (
            <span className={styles.profileVerifiedBadge}>
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="10" fill="#21cbf3"/><path d="M6 10.5l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              Verified
            </span>
          )}
        </div>

        <div className={styles.actions}>
          {isOwnProfile ? (
            <>
              <div className={styles.coinBalance}>
                <Coins size={20} className={styles.coinIcon} />
                <span className={styles.balanceText}>
                  {currentUser?.coinBalance || 0} coins
                </span>
              </div>
              {isCreator && (
                <div className={styles.creatorStats}>
                  <div className={styles.statItem}>
                    <Users size={16} />
                    <span>{user.subscriberCount || 0}</span>
                  </div>
                  <div className={styles.statItem}>
                    <DollarSign size={16} />
                    <span>${(user.subscriptionRevenue || 0).toFixed(2)}</span>
                  </div>
                </div>
              )}
              <Link href="/settings">
                <Button variant="outline">Edit Profile</Button>
              </Link>
            </>
          ) : (
            <>
              <Button variant="outline">Follow</Button>
              <Button>
                <MessageSquare size={16} /> Message
              </Button>
              {isCreator && user.monthlySubscriptionPrice && (
                isSubscribed ? (
                  <div className={styles.subscriptionInfo}>
                    <Badge variant="secondary" className={styles.subscribedBadge}>
                      Subscribed
                    </Badge>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handleUnsubscribe}
                      disabled={isUnsubscribing}
                    >
                      {isUnsubscribing ? 'Unsubscribing...' : 'Manage'}
                    </Button>
                  </div>
                ) : (
                  <Button 
                    className={styles.subscribeButton}
                    onClick={handleSubscribe}
                    disabled={isSubscribing}
                  >
                    <Crown size={16} />
                    {isSubscribing ? 'Subscribing...' : `Subscribe $${user.monthlySubscriptionPrice.toFixed(2)}/mo`}
                  </Button>
                )
              )}
              <Button className={styles.tipButton} onClick={handleTipClick}>
                <Coins size={16} /> Tip
              </Button>
            </>
          )}
        </div>
      </div>

      <div className={styles.userInfo}>
        <h1 className={styles.displayName}>{user.displayName}</h1>
        <p className={styles.username}>@{user.username}</p>
        {user.location && <p className={styles.location}>{user.location}</p>}
        <p className={styles.bio}>{user.bio}</p>
        
        {isCreator && user.monthlySubscriptionPrice && !isOwnProfile && (
          <div className={styles.subscriptionDetails}>
            <div className={styles.subscriptionPrice}>
              <Crown size={16} className={styles.crownIcon} />
              <span>Premium content available for ${user.monthlySubscriptionPrice.toFixed(2)}/month</span>
            </div>
            {user.subscriberCount && (
              <div className={styles.subscriberCount}>
                <Users size={14} />
                <span>{user.subscriberCount} subscriber{user.subscriberCount !== 1 ? 's' : ''}</span>
              </div>
            )}
          </div>
        )}
        
        {socialLinks.length > 0 && (
          <div className={styles.socials}>
            {socialLinks.map(link => (
              <a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer" className={styles.socialLink}>
                {link.icon}
              </a>
            ))}
          </div>
        )}
      </div>

      <TipModal
        isOpen={isTipModalOpen}
        onClose={handleCloseTipModal}
        creator={{
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
          plan: user.plan
        }}
      />
    </header>
  );
};