"use client";

import { useState, useEffect } from "react";
import { useToggleLike } from '../app/hooks/useToggleLike';
import { useComments, Comment } from '../app/hooks/useComments';
import { CommentItem } from './CommentItem';
import { TipModal } from "./TipModal";
import { SubscriptionModal } from "./SubscriptionModal";
import Link from "next/link";
import { Heart, MessageCircle, Share2, Lock, Coins, Crown, Star, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { SocialMediaEmbed } from "./SocialMediaEmbed";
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
    mediaUrls?: string[];
    mediaTypes?: string[];
    contentType: "free" | "subscription" | "pay-per-post";
    postPrice?: number;
    location?: string;
    timestamp: string;
    likes: number;
    comments: number;
  };
  creator: {
    id: string;
    username: string;
    displayName: string;
    plan: UserPlan;
    avatarUrl: string;
    monthlySubscriptionPrice?: number;
  };
  className?: string;
  canDelete?: boolean;
  onDelete?: (postId: string) => void;
}

export const PostCard = ({ post, creator, className = "", canDelete = false, onDelete }: PostCardProps) => {
  const authResult = useAuth() as any; // Type assertion for now
  const { user, checkSubscription, spendCoins } = authResult || {};
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [hasPurchasedPost, setHasPurchasedPost] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [isCommenting, setIsCommenting] = useState(false);

  // Hooks
  const { liked, likeCount, isPending, handleToggle } = useToggleLike({
    postId: post.id,
    initialLiked: false,
    initialLikeCount: post.likes,
  });
  const { 
    comments, 
    loading: commentsLoading, 
    addComment, 
    deleteComment, 
    expandedReplies, 
    toggleReplies, 
    loadReplies 
  } = useComments(post.id);

  // Plan badge
  const planBadge = getUserPlanBadge(creator.plan);

  // Check subscription status for subscription content
  const subscriptionStatus = post.contentType === "subscription" 
    ? checkSubscription(creator.id)
    : { isSubscribed: false };

  // Determine if user can access the content
  const canAccess =
    post.contentType === "free" ||
    (post.contentType === "subscription" && subscriptionStatus.isSubscribed) ||
    (post.contentType === "pay-per-post" && hasPurchasedPost);

  const handleTipClick = () => setIsTipModalOpen(true);
  const handleCloseTipModal = () => setIsTipModalOpen(false);
  const handleSubscribeClick = () => setIsSubscriptionModalOpen(true);
  const handleCloseSubscriptionModal = () => setIsSubscriptionModalOpen(false);

  const handleDeletePost = async () => {
    if (!user || !canDelete) return;
    setIsDeleting(true);
    try {
      const result = await PostInteractionService.deletePost(post.id, user.id);
      if (result.success && onDelete) {
        onDelete(post.id);
      }
    } catch (error) {
      console.error('Error deleting post:', error);
      toast.error('Failed to delete post');
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePurchasePost = async () => {
    setIsPurchasing(true);
    setTimeout(() => {
      setHasPurchasedPost(true);
      setIsPurchasing(false);
      toast.success('Post unlocked!');
    }, 1000);
  };

  const handleSubscriptionSuccess = () => {
    setIsSubscriptionModalOpen(false);
    toast.success('Subscribed!');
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

  const renderMedia = () => {
    // Check if there are embeds in the media
    const hasEmbeds = post.mediaTypes?.includes('embed') || false;
    const embedIndex = post.mediaTypes?.findIndex(type => type === 'embed') || -1;
    const embedUrl = embedIndex >= 0 ? post.mediaUrls?.[embedIndex] : null;

    if (hasEmbeds && embedUrl) {
      // Render embed
      return (
        <div className={styles.embedContainer}>
          <SocialMediaEmbed 
            url={embedUrl}
            showPreview={true}
            className={styles.postEmbed}
          />
        </div>
      );
    } else if (post.mediaUrl) {
      // Render regular image/video
      return (
        <img src={post.mediaUrl} alt="Post content" className={styles.media} />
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
          {renderMedia()}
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
            onClick={handleToggle}
            disabled={isPending || !user}
          >
            <Heart size={20} fill={liked ? "currentColor" : "none"} />
            {likeCount > 0 && (
              <span className={styles.actionCount}>{likeCount}</span>
            )}
          </Button>
          <Button variant="ghost" size="icon-md" className={styles.actionButton}>
            <MessageCircle size={20} />
            {comments && comments.length > 0 && (
              <span className={styles.actionCount}>{comments.length}</span>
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

      {/* Modern Instagram/Facebook-style Comments UI */}
      <div className={styles.commentsSection}>
        <div className={styles.commentsList}>
          {commentsLoading ? (
            <div className={styles.loadingComments}>Loading comments...</div>
          ) : !comments || comments.length === 0 ? (
            <div className={styles.noComments}>No comments yet. Be the first!</div>
          ) : (
            comments.map((comment: Comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                onDelete={deleteComment}
                onReply={addComment}
                onToggleReplies={toggleReplies}
                onLoadReplies={loadReplies}
                currentUserId={user?.id}
                isExpanded={expandedReplies.has(comment.id)}
                level={0}
              />
            ))
          )}
        </div>
        
        <form 
          className={styles.commentForm} 
          onSubmit={async (e) => {
            e.preventDefault();
            if (!commentInput.trim()) return;
            setIsCommenting(true);
            await addComment(commentInput.trim());
            setCommentInput("");
            setIsCommenting(false);
          }}
        >
          <input
            type="text"
            className={styles.commentInput}
            placeholder="Add a comment..."
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            disabled={isCommenting || !user}
            maxLength={300}
            autoComplete="off"
          />
          <Button 
            type="submit" 
            size="sm" 
            disabled={isCommenting || !commentInput.trim() || !user} 
            className={styles.commentSubmit}
          >
            {isCommenting ? 'Posting...' : 'Post'}
          </Button>
        </form>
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
            monthlyPrice: creator.monthlySubscriptionPrice || 0,
          }}
          open={isSubscriptionModalOpen}
          onOpenChange={setIsSubscriptionModalOpen}
          onSubscriptionSuccess={handleSubscriptionSuccess}
        />
      )}
    </div>
  );
};
