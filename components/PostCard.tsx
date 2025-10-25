"use client";

import { useState, useEffect } from "react";
import { useToggleLike } from '../app/hooks/useToggleLike';
import { useComments, Comment } from '../app/hooks/useComments';
import { CommentItem } from './CommentItem';
import { TipModal } from "./TipModal";
import { SubscriptionModal } from "./SubscriptionModal";
import TipToUnlockModal from "./TipToUnlockModal";
import ReportContentModal from "./ReportContentModal";
import { RefundRequestModal } from "./RefundRequestModal";
import Link from "next/link";
import { Heart, MessageCircle, Share2, Lock, Coins, Crown, Star, X, Edit, Flag, RotateCcw, Clock } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { SocialMediaEmbed } from "./SocialMediaEmbed";
import { getUserPlanBadge, UserPlan } from "../helpers/UserPlanUtils";
import { useAuth } from "../helpers/useAuth";
import { useAuthAction } from "../hooks/useAuthAction";
import { PaywalledPost } from './WithPaywall';
import { PostInteractionService } from "../helpers/supabaseDataServices";
import { toast } from "sonner";
import styles from "./PostCard.module.css";

interface PostCardProps {
  post: {
    id: string;
    caption: string;
    mediaUrl?: string;
    mediaUrls?: string[];
    mediaTypes?: string[];
    contentType: "free" | "subscription" | "pay-per-post";
    postPrice?: number;
    location?: string;
    timestamp: string;
    likes: number;
    comments: number;
    // Scheduling and offer fields
    is_scheduled?: boolean;
    scheduled_at?: string;
    expires_at?: string;
    offer_type?: 'none' | 'early_bird' | 'flash_sale' | 'limited_time';
    discount_percentage?: number;
    original_price?: number;
    is_offer_active?: boolean;
    offer_starts_at?: string;
    offer_ends_at?: string;
  };
  creator: {
    id: string;
    username: string;
    displayName: string;
    plan: UserPlan;
    avatarUrl: string;
    monthlySubscriptionPrice?: number;
    creator_mode_status?: string;
    is_admin?: boolean;
    verificationStatus?: string;
    subscriber_count?: number;
  };
  className?: string;
  canDelete?: boolean;
  onDelete?: (postId: string) => void;
  canEdit?: boolean;
  onEdit?: (postId: string) => void;
}

export const PostCard = ({ post, creator, className = "", canDelete = false, onDelete, canEdit = false, onEdit }: PostCardProps) => {
  const authResult = useAuth() as any; // Type assertion for now
  const { user, userProfile, checkSubscription, spendCoins } = authResult || {};
  const { requireAuth, LoginModal } = useAuthAction({
    action: "interact with posts",
    title: "Login to Interact",
    description: "You need to be logged in to like, comment, or tip on posts."
  });
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [isTipToUnlockModalOpen, setIsTipToUnlockModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [hasPurchasedPost, setHasPurchasedPost] = useState(false);
  const [isCheckingPurchase, setIsCheckingPurchase] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [isCommenting, setIsCommenting] = useState(false);
  const [showReportButton, setShowReportButton] = useState(false);

  // Hooks
  const { liked, likeCount, isPending, handleToggle } = useToggleLike({
    postId: post.id,
    initialLiked: false,
    initialLikeCount: post.likes,
  });

  // Check if user has already purchased this post (only for non-subscribers)
  useEffect(() => {
    const checkPurchaseStatus = async () => {
      if (!user || post.contentType !== "pay-per-post") return;
      
      // Don't check if we already know the user has purchased
      if (hasPurchasedPost) return;
      
      // Check subscription status first
      const subStatus = checkSubscription(creator.id);
      if (subStatus.isSubscribed) {
        // If subscribed, they have access without purchasing
        setHasPurchasedPost(true);
        return;
      }
      
      setIsCheckingPurchase(true);
      try {
        const result = await PostInteractionService.hasPurchasedPost(post.id, user.id);
        console.log('Purchase status check result:', result);
        if (result.hasPurchased) {
          setHasPurchasedPost(true);
        }
      } catch (error) {
        console.error('Error checking purchase status:', error);
      } finally {
        setIsCheckingPurchase(false);
      }
    };

    checkPurchaseStatus();
  }, [user?.id, post.id, post.contentType, creator.id, hasPurchasedPost]); // Added hasPurchasedPost to deps but with guard

  // Manage report button visibility
  useEffect(() => {
    console.log('Report button debug:', {
      user: user ? { id: user.id, email: user.email } : null,
      creator: creator ? { id: creator.id, username: creator.username } : null,
      shouldShow: user && user.id && creator && creator.id && user.id !== creator.id
    });
    
    if (user && user.id && creator && creator.id) {
      setShowReportButton(user.id !== creator.id);
    } else {
      setShowReportButton(false);
    }
  }, [user, creator]);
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

  // Check subscription status for premium content
  const subscriptionStatus = (post.contentType === "subscription" || post.contentType === "pay-per-post")
    ? checkSubscription(creator.id)
    : { isSubscribed: false };

  // Determine if user can access the content
  const canAccess =
    post.contentType === "free" ||
    (post.contentType === "subscription" && subscriptionStatus.isSubscribed) ||
    (post.contentType === "pay-per-post" && (hasPurchasedPost || subscriptionStatus.isSubscribed));

  // Debug logging for access state
  console.log('PostCard access debug:', {
    postId: post.id,
    contentType: post.contentType,
    hasPurchasedPost,
    subscriptionStatus: subscriptionStatus.isSubscribed,
    canAccess,
    user: user?.id
  });

  const handleTipClick = () => {
    requireAuth(() => setIsTipModalOpen(true));
  };
  const handleCloseTipModal = () => setIsTipModalOpen(false);
  
  const handleLikeClick = () => {
    requireAuth(() => handleToggle());
  };
  const handleSubscribeClick = async () => {
    if (!user) {
      toast.error('Please log in to subscribe');
      return;
    }
    try {
      const response = await fetch('/api/subscriptions/coin-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, creator_id: creator.id })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        toast.success('Subscription successful!');
        if (checkSubscription) {
          await checkSubscription(creator.id);
        }
      } else {
        toast.error(data.error || 'Subscription failed.');
      }
    } catch (error) {
      console.error('Subscription failed:', error);
      toast.error('Subscription failed.');
    }
  };
  const handleCloseSubscriptionModal = () => setIsSubscriptionModalOpen(false);

  const handleDeletePost = async () => {
    if (!user || !canDelete || isDeleting) return;
    
    setIsDeleting(true);
    try {
      const result = await PostInteractionService.deletePost(post.id, user.id);
      if (result.success) {
        if (onDelete) {
          onDelete(post.id);
        }
        toast.success('Post deleted successfully');
      } else {
        toast.error(result.message || 'Failed to delete post');
      }
    } catch (error) {
      console.error('Error deleting post:', error);
      toast.error('Failed to delete post');
    } finally {
      // Add a small delay to ensure UI updates are visible
      setTimeout(() => {
        setIsDeleting(false);
      }, 100);
    }
  };

  const handlePurchasePost = () => {
    if (!user) {
      toast.error("Authentication required", {
        description: "Please log in to purchase this post.",
        duration: 3000,
      });
      return;
    }

    setIsTipToUnlockModalOpen(true);
  };

  const handleTipToUnlockConfirm = async (tipAmount: number) => {
    setIsPurchasing(true);
    
    try {
      console.log('Starting post purchase...', { postId: post.id, userId: user.id, tipAmount });
      const result = await PostInteractionService.purchasePremiumPost(post.id, user.id);
      console.log('Purchase result:', result);
      
      if (result.success) {
        console.log('Purchase successful, setting hasPurchasedPost to true');
        setHasPurchasedPost(true);
        toast.success('Post unlocked successfully! 🎉', {
          description: result.newBalance ? `Your new balance: ${result.newBalance.toLocaleString()} coins` : undefined,
          duration: 4000,
        });
      } else {
        console.log('Purchase failed:', result.message);
        toast.error('Purchase failed', {
          description: result.message,
          duration: 5000,
        });
      }
    } catch (error) {
      console.error('Error purchasing post:', error);
      toast.error('Purchase failed', {
        description: 'An unexpected error occurred. Please try again.',
        duration: 5000,
      });
    } finally {
      setIsPurchasing(false);
    }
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
            {(creator.monthlySubscriptionPrice || 0) > 0 && (
              <p className={styles.pricingText}>
                ${creator.monthlySubscriptionPrice?.toFixed(2)}/month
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

    if (post.contentType === "pay-per-post" && !hasPurchasedPost && !subscriptionStatus.isSubscribed) {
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
            {(post.postPrice || 0) > 0 && (
              <p className={styles.pricingText}>
                £{post.postPrice?.toFixed(2)}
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
                  Unlock for {Math.round((post.postPrice || 0) / 0.0095)} coins
                </>
              )}
            </Button>
            {user && user.coinBalance < (post.postPrice || 0) && (
              <p className={styles.insufficientFunds}>
                Insufficient coins. <Link href="/shop" className={styles.shopLink}>Buy more</Link>
              </p>
            )}
            {/* Show subscription option as alternative */}
            <div className={styles.subscriptionAlternative}>
              <p className={styles.alternativeText}>Or subscribe to @{creator.username} for unlimited access</p>
              <Button 
                variant="outline"
                size="sm"
                onClick={handleSubscribeClick}
                className={styles.subscribeAlternativeButton}
              >
                <Crown size={14} /> Subscribe
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  const renderMedia = () => {
    // Get the first media URL from either mediaUrls array or mediaUrl single value
    const firstMediaUrl = post.mediaUrls?.[0] || post.mediaUrl;
    
    // Debug logging for media URLs
    console.log('PostCard renderMedia:', {
      postId: post.id,
      mediaUrl: post.mediaUrl,
      mediaUrls: post.mediaUrls,
      firstMediaUrl,
      isBlobUrl: firstMediaUrl?.startsWith('blob:')
    });
    
    // Check if there are embeds in the media
    const hasEmbeds = post.mediaTypes?.includes('embed') || false;
    const embedIndex = post.mediaTypes?.findIndex(type => type === 'embed') || -1;
    const embedUrl = embedIndex >= 0 ? post.mediaUrls?.[embedIndex] : null;

    // Skip blob URLs as they cause errors
    if (firstMediaUrl && firstMediaUrl.startsWith('blob:')) {
      console.log('Skipping blob URL:', firstMediaUrl);
      return null;
    }

    // Check if the main mediaUrl is a social media URL that should be embedded
    const isSocialMediaUrl = (url: string) => {
      if (!url) return false;
      const socialMediaPatterns = [
        /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d+)/,
        /(?:https?:\/\/)?(?:vm\.)?tiktok\.com\/[\w.-]+/,
        /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/t\/[\w.-]+/,
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=[\w-]+(?:\&.*)?/,
        /(?:https?:\/\/)?(?:www\.)?youtu\.be\/[\w-]+(?:\?.*)?/,
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/[\w-]+(?:\?.*)?/,
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/[\w-]+(?:\?.*)?/,
        /(?:https?:\/\/)?(?:www\.)?instagram\.com\/p\/[\w.-]+(?:\?.*)?/,
        /(?:https?:\/\/)?(?:www\.)?instagram\.com\/reel\/[\w.-]+(?:\?.*)?/,
        /(?:https?:\/\/)?(?:www\.)?instagram\.com\/tv\/[\w.-]+(?:\?.*)?/,
        /(?:https?:\/\/)?(?:www\.)?facebook\.com\/[\w.-]+\/posts\/[\w.-]+/,
        /(?:https?:\/\/)?(?:www\.)?facebook\.com\/[\w.-]+\/videos\/[\w.-]+/,
        /(?:https?:\/\/)?(?:www\.)?fb\.watch\/[\w.-]+/
      ];
      return socialMediaPatterns.some(pattern => pattern.test(url));
    };

    const shouldRenderAsEmbed = hasEmbeds && embedUrl || (firstMediaUrl && isSocialMediaUrl(firstMediaUrl));
    const urlToEmbed = embedUrl || (firstMediaUrl && isSocialMediaUrl(firstMediaUrl) ? firstMediaUrl : null);

    // Debug logging for Instagram embed detection
    if (firstMediaUrl && firstMediaUrl.includes('instagram.com')) {
      console.log('Instagram URL detected:', {
        url: firstMediaUrl,
        isSocialMediaUrl: isSocialMediaUrl(firstMediaUrl),
        shouldRenderAsEmbed,
        urlToEmbed
      });
    }

    if (shouldRenderAsEmbed && urlToEmbed) {
      // Render embed
      console.log('Rendering embed for URL:', urlToEmbed);
      return (
        <div className={styles.embedContainer}>
          <SocialMediaEmbed 
            url={urlToEmbed}
            showPreview={true}
            className={styles.postEmbed}
          />
        </div>
      );
    } else if (firstMediaUrl && !isSocialMediaUrl(firstMediaUrl)) {
      // Render image with letterbox-free layout: blurred backdrop + contained image
      console.log('Rendering regular media:', firstMediaUrl);
      return (
        <div className={styles.mediaFrame}>
          <div 
            className={styles.mediaBackdrop}
            style={{ backgroundImage: `url(${firstMediaUrl})` }}
          />
          <img src={firstMediaUrl} alt="Post content" className={styles.mediaForeground} />
        </div>
      );
    }

    console.log('No media to render');
    return null;
  };

  // Helper functions for offer badges
  const getOfferBadgeColor = (type: string) => {
    switch (type) {
      case 'early_bird': return 'bg-green-100 text-green-800';
      case 'flash_sale': return 'bg-red-100 text-red-800';
      case 'limited_time': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getOfferIcon = (type: string) => {
    switch (type) {
      case 'early_bird': return '🐦';
      case 'flash_sale': return '⚡';
      case 'limited_time': return '⏰';
      default: return '💰';
    }
  };

  const isOfferActive = post.is_offer_active && post.offer_type && post.offer_type !== 'none';
  const isScheduled = post.is_scheduled && post.scheduled_at;
  const isExpired = post.expires_at && new Date(post.expires_at) < new Date();

  return (
    <div className={`${styles.card} ${className}`}>
      <div className={styles.header}>
        {/* Offer and scheduling badges */}
        <div className={styles.badgesContainer}>
          {isOfferActive && (
            <Badge className={`${styles.offerBadge} ${getOfferBadgeColor(post.offer_type!)}`}>
              {getOfferIcon(post.offer_type!)} {post.discount_percentage}% OFF
            </Badge>
          )}
          {isScheduled && (
            <Badge variant="outline" className={styles.scheduledBadge}>
              <Clock size={12} />
              Scheduled
            </Badge>
          )}
          {isExpired && (
            <Badge variant="secondary" className={styles.expiredBadge}>
              <X size={12} />
              Expired
            </Badge>
          )}
        </div>
        
        <div className={styles.actionButtons}>
          {canEdit && (
            <Button
              variant="ghost"
              size="icon-sm"
              className={styles.editButton}
              onClick={() => onEdit?.(post.id)}
              title="Edit post"
            >
              <Edit size={16} />
            </Button>
          )}
          {canDelete && (
            <Button
              variant="ghost"
              size="icon-sm"
              className={styles.deleteButton}
              onClick={handleDeletePost}
              disabled={isDeleting}
              title={isDeleting ? "Deleting..." : "Delete post"}
            >
              {isDeleting ? (
                <div className={styles.spinner}></div>
              ) : (
                <X size={16} />
              )}
            </Button>
          )}
        </div>
        <Link href={`/profile/${creator.username}`} className={styles.creatorLink}>
          <Avatar className={styles.avatar}>
            <AvatarImage src={creator.avatarUrl} alt={creator.displayName} />
            <AvatarFallback>{creator.displayName?.charAt(0) || creator.username?.charAt(0) || '?'}</AvatarFallback>
          </Avatar>
          <div className={styles.creatorInfo}>
            <div className={styles.nameContainer}>
              <div className={styles.displayNameRow}>
                <h3 className={styles.displayName}>{creator.displayName}</h3>
                {(creator.verificationStatus === 'verified' || creator.creator_mode_status === 'approved' || creator.is_admin) && (
                  <span className={styles.verifiedBadge}>
                    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="10" cy="10" r="10" fill="#21cbf3"/>
                      <path d="M6 10.5l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                )}
              </div>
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
                <Badge 
                  variant={subscriptionStatus.isSubscribed ? "secondary" : "outline"} 
                  className={styles.contentTypeBadge}
                >
                  {subscriptionStatus.isSubscribed ? (
                    <>
                      <Crown size={12} /> Subscriber Access
                    </>
                  ) : (
                    <>
                      <Star size={12} /> £{post.postPrice?.toFixed(2)}
                    </>
                  )}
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
        <div className={`${styles.mediaContainer} ${post.contentType !== "free" ? styles.premiumPost : ''} ${!canAccess ? styles.blurred : ''}`}>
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
            onClick={handleLikeClick}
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
          {user && (
            <Button 
              variant="ghost" 
              size="icon-md" 
              className={styles.actionButton}
              onClick={() => setIsReportModalOpen(true)}
              title="Report content"
            >
              <Flag size={20} />
            </Button>
          )}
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
        {user && user.id !== creator.id && post.contentType === "pay-per-post" && hasPurchasedPost && (
          <Button 
            size="sm" 
            variant="outline" 
            className={styles.refundButton}
            onClick={() => setIsRefundModalOpen(true)}
            title="Request refund for this post"
          >
            <RotateCcw size={16} /> Refund
          </Button>
        )}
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
                onReport={user ? () => setIsReportModalOpen(true) : undefined}
              />
            ))
          )}
        </div>
        
        {/* Premium post comment restrictions */}
        {post.contentType === "pay-per-post" && !canAccess ? (
          <div className={styles.premiumCommentRestriction}>
            <div className={styles.restrictionIcon}>
              <Lock size={16} />
            </div>
            <div className={styles.restrictionText}>
              <p>Unlock this post to comment</p>
              <span>Purchase access to join the conversation</span>
            </div>
          </div>
        ) : (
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
        )}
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
        onTipSent={() => {
          // Refresh user profile to update coin balance
          if (authResult?.fetchUserProfile) {
            authResult.fetchUserProfile();
          }
        }}
      />

      {(creator.monthlySubscriptionPrice || 0) > 0 && (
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

      {/* Tip to Unlock Modal */}
      {post.contentType === "pay-per-post" && (
        <TipToUnlockModal
          isOpen={isTipToUnlockModalOpen}
          onClose={() => setIsTipToUnlockModalOpen(false)}
          onConfirm={handleTipToUnlockConfirm}
          post={{
            id: post.id,
            caption: post.caption,
            media_urls: post.mediaUrls || [],
            media_types: post.mediaTypes || [],
            pay_per_post_price: post.postPrice || 0,
            user_profile: {
              username: creator.username,
              display_name: creator.displayName,
              avatar_url: creator.avatarUrl,
            }
          }}
          userBalance={userProfile?.coin_balance || 0}
        />
      )}

      {/* Content Report Modal */}
      <ReportContentModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSubmit={async (reportData) => {
          try {
            // TODO: Implement report submission logic
            console.log('Report submitted:', reportData);
            toast.success('Report submitted successfully');
            setIsReportModalOpen(false);
          } catch (error) {
            console.error('Failed to submit report:', error);
            toast.error('Failed to submit report');
          }
        }}
        targetType="post"
        targetId={post.id}
        targetTitle={post.caption || 'Untitled Post'}
      />

      {/* Refund Request Modal */}
      <RefundRequestModal
        isOpen={isRefundModalOpen}
        onClose={() => setIsRefundModalOpen(false)}
        postId={post.id}
        postTitle={post.caption || 'Untitled Post'}
        amountPaid={post.postPrice || 0}
      />

      {/* Login Required Modal */}
      <LoginModal />
    </div>
  );
};
