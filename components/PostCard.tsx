"use client";

import { useState, useEffect } from "react";
import { TipModal } from "./TipModal";
import { SubscriptionModal } from "./SubscriptionModal";
import Link from "next/link";
import { Heart, MessageCircle, Share2, Lock, Coins, Crown, Star, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { getUserPlanBadge, UserPlan } from "../helpers/UserPlanUtils";
import { useAuth } from "../helpers/useAuth";
import { PostInteractionService } from "../helpers/supabaseDataServices";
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
    id: string; // Changed from number to string
    username: string;
    displayName: string;
    plan: UserPlan;
    avatarUrl: string;
    monthlySubscriptionPrice?: number; // For subscription content
  };
  className?: string;
  canDelete?: boolean; // Whether the current user can delete this post
  onDelete?: (postId: string) => void; // Callback when post is deleted
}

export const PostCard = ({ post, creator, className = "", canDelete = false, onDelete }: PostCardProps) => {
  const { user, checkSubscription, spendCoins } = useAuth();
  const [liked, setLiked] = useState(false);
  const [currentLikesCount, setCurrentLikesCount] = useState(post.likes);
  const [isLiking, setIsLiking] = useState(false);
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [hasPurchasedPost, setHasPurchasedPost] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Check subscription status for subscription content
  const subscriptionStatus = post.contentType === "subscription" 
    ? checkSubscription(creator.id)
    : { isSubscribed: false };

  // Determine if user can access the content
  const canAccess = post.contentType === "free" || 
    (post.contentType === "subscription" && subscriptionStatus.isSubscribed) ||
    (post.contentType === "pay-per-post" && hasPurchasedPost);

  const planBadge = getUserPlanBadge(creator.plan);

  // Check if user has liked this post on component mount
  useEffect(() => {
    const checkLikeStatus = async () => {
      if (!user?.id) return;
      
      try {
        const isLiked = await PostInteractionService.checkIfLiked(post.id, user.id);
        setLiked(isLiked);
      } catch (error) {
        console.error('Error checking like status:', error);
      }
    };

    checkLikeStatus();
  }, [post.id, user?.id]);
  
  const handleLike = async () => {
    if (!user?.id || isLiking) return;

    setIsLiking(true);
    try {
      if (liked) {
        // Unlike the post
        const result = await PostInteractionService.unlikePost(post.id, user.id);
        if (result.success) {
          setLiked(false);
          setCurrentLikesCount(prev => Math.max(0, prev - 1));
          toast.success("Post unliked");
        } else {
          toast.error(result.message);
        }
      } else {
        // Like the post
        const result = await PostInteractionService.likePost(post.id, user.id);
        if (result.success) {
          setLiked(true);
          setCurrentLikesCount(prev => prev + 1);
          toast.success("Post liked!");
        } else {
          toast.error(result.message);
        }
      }
    } catch (error) {
      console.error('Error handling like:', error);
      toast.error('Failed to update like status');
    } finally {
      setIsLiking(false);
    }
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

  const handleDeletePost = async () => {
    if (!user || !canDelete) return;
    
    // Show confirmation dialog
    if (!window.confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return;
    }

    setIsDeleting(true);
    try {
      const result = await PostInteractionService.deletePost(post.id, user.id);
      
      if (result.success) {
        toast.success('Post deleted successfully');
        // Call the onDelete callback to remove the post from the UI
        if (onDelete) {
          onDelete(post.id);
        }
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error deleting post:', error);
      toast.error('Failed to delete post');
    } finally {
      setIsDeleting(false);
    }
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
        {canDelete && (
          <Button
            variant="ghost"
            size="icon-sm"
            className={styles.deleteButton}
            onClick={handleDeletePost}
            disabled={isDeleting}
            title="Delete post"
          >
            <X size={16} />
          </Button>
        )}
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
            disabled={isLiking || !user}
          >
            <Heart size={20} fill={liked ? "currentColor" : "none"} />
            {currentLikesCount > 0 && (
              <span className={styles.actionCount}>{currentLikesCount}</span>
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