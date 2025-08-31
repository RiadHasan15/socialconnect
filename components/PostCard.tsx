"use client";

import { useState } from "react";
import { TipModal } from "./TipModal";
import { SubscriptionModal } from "./SubscriptionModal";
import Link from "next/link";
import { Heart, MessageCircle, Share2, Lock, Coins, Crown, Star } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { getUserPlanBadge, UserPlan } from "../helpers/UserPlanUtils";
import { useAuth } from "../helpers/useAuth";
import { toast } from "sonner";
import styles from "./PostCard.module.css";

interface PostCardProps {
  post: {
    id: string;
    caption: string;
    mediaUrl: string;
    contentType: "free" | "subscription" | "pay-per-post";
    postPrice?: number; // For pay-per-post content
    location?: string;
    timestamp: string;
    likes: number;
    comments: number;
  };
  creator: {
    id: number;
    username: string;
    displayName: string;
    plan: UserPlan;
    avatarUrl: string;
    monthlySubscriptionPrice?: number; // For subscription content
  };
  className?: string;
}

export const PostCard = ({ post, creator, className = "" }: PostCardProps) => {
  const { user, checkSubscription, spendCoins } = useAuth();
  const [liked, setLiked] = useState(false);
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [hasPurchasedPost, setHasPurchasedPost] = useState(false);

  // Check subscription status for subscription content
  const subscriptionStatus = post.contentType === "subscription" 
    ? checkSubscription(creator.id)
    : { isSubscribed: false };

  // Determine if user can access the content
  const canAccess = post.contentType === "free" || 
    (post.contentType === "subscription" && subscriptionStatus.isSubscribed) ||
    (post.contentType === "pay-per-post" && hasPurchasedPost);

  const planBadge = getUserPlanBadge(creator.plan);
  
  const handleLike = () => {
    setLiked(!liked);
  };

  const handleTipClick = () => {
    setIsTipModalOpen(true);
  };

  const handleCloseTipModal = () => {
    setIsTipModalOpen(false);
  };

  const handleSubscribeClick = () => {
    setIsSubscriptionModalOpen(true);
  };

  const handleCloseSubscriptionModal = () => {
    setIsSubscriptionModalOpen(false);
  };

  const handleSubscriptionSuccess = () => {
    toast.success("Successfully subscribed! Content is now unlocked.");
    setIsSubscriptionModalOpen(false);
  };

  const handlePurchasePost = async () => {
    if (!post.postPrice || !user) return;

    setIsPurchasing(true);
    try {
      const result = await spendCoins(
        post.postPrice,
        `Purchased post from @${creator.username}`
      );

      if (result.success) {
        setHasPurchasedPost(true);
        toast.success("Post unlocked successfully!");
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Post purchase failed', error);
      toast.error('Failed to purchase post. Please try again.');
    } finally {
      setIsPurchasing(false);
    }
  };

  const renderPaywallOverlay = () => {
    if (post.contentType === "subscription" && !subscriptionStatus.isSubscribed) {
      return (
        <div className={styles.paywall}>
          <div className={styles.paywallContent}>
            <Crown size={32} className={styles.lockIcon} />
            <p className={styles.paywallText}>
              Subscribe to @{creator.username}
            </p>
            <p className={styles.paywallSubtext}>
              Get access to exclusive content and support your favorite creator
            </p>
            {creator.monthlySubscriptionPrice && (
              <p className={styles.pricingText}>
                ${creator.monthlySubscriptionPrice.toFixed(2)}/month
              </p>
            )}
            <Button 
              className={styles.subscribeButton}
              onClick={handleSubscribeClick}
            >
              <Crown size={16} /> Subscribe Now
            </Button>
          </div>
        </div>
      );
    }

    if (post.contentType === "pay-per-post" && !hasPurchasedPost) {
      return (
        <div className={styles.paywall}>
          <div className={styles.paywallContent}>
            <Star size={32} className={styles.lockIcon} />
            <p className={styles.paywallText}>
              Premium Content
            </p>
            <p className={styles.paywallSubtext}>
              Unlock this exclusive post
            </p>
            {post.postPrice && (
              <p className={styles.pricingText}>
                {post.postPrice} coins
              </p>
            )}
            <Button 
              className={styles.purchaseButton}
              onClick={handlePurchasePost}
              disabled={isPurchasing || (user && user.coinBalance < (post.postPrice || 0))}
            >
              {isPurchasing ? (
                <>Purchasing...</>
              ) : (
                <>
                  <Coins size={16} /> 
                  Unlock for {post.postPrice} coins
                </>
              )}
            </Button>
            {user && user.coinBalance < (post.postPrice || 0) && (
              <p className={styles.insufficientFunds}>
                Insufficient coins. <Link href="/shop" className={styles.shopLink}>Buy more</Link>
              </p>
            )}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className={`${styles.card} ${className}`}>
      <div className={styles.header}>
        <Link href={`/profile/${creator.username}`} className={styles.creatorLink}>
          <Avatar className={styles.avatar}>
            <AvatarImage src={creator.avatarUrl} alt={creator.displayName} />
            <AvatarFallback>{creator.displayName?.charAt(0) || creator.username?.charAt(0) || '?'}</AvatarFallback>
          </Avatar>
          
          <div className={styles.creatorInfo}>
            <div className={styles.nameContainer}>
              <h3 className={styles.displayName}>{creator.displayName}</h3>
              {planBadge.label && (
                <Badge 
                  variant={planBadge.variant} 
                  className={`${styles.badge} ${creator.plan === "elite" ? styles.eliteBadge : ""}`}
                >
                  {planBadge.label}
                </Badge>
              )}
              {post.contentType === "subscription" && (
                <Badge variant="secondary" className={styles.contentTypeBadge}>
                  <Crown size={12} /> Subscriber Only
                </Badge>
              )}
              {post.contentType === "pay-per-post" && (
                <Badge variant="outline" className={styles.contentTypeBadge}>
                  <Star size={12} /> Premium
                </Badge>
              )}
            </div>
            <div className={styles.metaInfo}>
              {post.location && <span className={styles.location}>{post.location}</span>}
            </div>
          </div>
        </Link>
      </div>
      
      <div className={styles.content}>
        <div className={styles.mediaContainer}>
          <img src={post.mediaUrl} alt="Post content" className={styles.media} />
          {!canAccess && renderPaywallOverlay()}
        </div>
        
        <div className={styles.caption}>
          <p>
            <span className={styles.username}>@{creator.username}</span> {post.caption}
          </p>
        </div>
      </div>
      
      <div className={styles.actions}>
        <div className={styles.socialActions}>
          <Button 
            variant="ghost" 
            size="icon-md" 
            className={`${styles.actionButton} ${liked ? styles.liked : ""}`}
            onClick={handleLike}
          >
            <Heart size={20} fill={liked ? "currentColor" : "none"} />
            {(liked ? post.likes + 1 : post.likes) > 0 && (
              <span className={styles.actionCount}>{liked ? post.likes + 1 : post.likes}</span>
            )}
          </Button>
          <Button variant="ghost" size="icon-md" className={styles.actionButton}>
            <MessageCircle size={20} />
            {post.comments > 0 && (
              <span className={styles.actionCount}>{post.comments}</span>
            )}
          </Button>
          <Button variant="ghost" size="icon-md" className={styles.actionButton}>
            <Share2 size={20} />
          </Button>
        </div>
        <div className={styles.spacer}></div>
        {post.contentType === "subscription" && !subscriptionStatus.isSubscribed && (
          <Button size="sm" className={styles.subscribeButtonSmall} onClick={handleSubscribeClick}>
            <Crown size={16} /> Subscribe
          </Button>
        )}
        <Button size="sm" className={styles.tipButton} onClick={handleTipClick}>
          <Coins size={16} /> Tip Coins
        </Button>
      </div>
      
      <TipModal
        isOpen={isTipModalOpen}
        onClose={handleCloseTipModal}
        creator={{
          id: creator.id,
          username: creator.username,
          display_name: creator.displayName,
          avatar_url: creator.avatarUrl,
          plan: creator.plan
        }}
      />

      {creator.monthlySubscriptionPrice > 0 && (
        <SubscriptionModal
          creator={{
            id: creator.id,
            username: creator.username,
            avatarUrl: creator.avatarUrl,
            monthlyPrice: creator.monthlySubscriptionPrice,
          }}
          open={isSubscriptionModalOpen}
          onOpenChange={setIsSubscriptionModalOpen}
          onSubscriptionSuccess={handleSubscriptionSuccess}
        />
      )}
    </div>
  );
};