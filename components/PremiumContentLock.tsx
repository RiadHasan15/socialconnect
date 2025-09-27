"use client";

import React, { useState } from 'react';
import { Lock, Crown, Sparkles, Heart, Eye, EyeOff } from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { SubscriptionModal } from './SubscriptionModal';
import { useAuth } from '../helpers/useAuth';
import styles from './PremiumContentLock.module.css';

interface CreatorInfo {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  monthlyPrice: number;
  plan: 'free' | 'pro' | 'elite';
}

interface PremiumContentLockProps {
  creator: CreatorInfo;
  contentType?: 'post' | 'image' | 'video' | 'content';
  children?: React.ReactNode;
  isBlurred?: boolean;
  showPreview?: boolean;
  className?: string;
}

export const PremiumContentLock = ({
  creator,
  contentType = 'content',
  children,
  isBlurred = true,
  showPreview = true,
  className
}: PremiumContentLockProps) => {
  const auth = useAuth();
  const user = auth?.user;
  const checkSubscription = auth?.checkSubscription;
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  // Check subscription status
  React.useEffect(() => {
    if (user && creator) {
      checkSubscriptionStatus();
    }
  }, [user, creator]);

  const checkSubscriptionStatus = async () => {
    if (!user || !checkSubscription) return;
    const result = await checkSubscription(creator.id);
    setIsSubscribed(result.isSubscribed);
  };

  const handleSubscriptionSuccess = () => {
    setIsSubscribed(true);
    setShowSubscriptionModal(false);
  };

  const handleUnlockClick = () => {
    if (!user) {
      // Redirect to login
      window.location.href = '/login';
      return;
    }
    setShowSubscriptionModal(true);
  };

  // If user is subscribed, show the content without any locks
  if (isSubscribed) {
    return <>{children}</>;
  }

  const getContentTypeIcon = () => {
    switch (contentType) {
      case 'post':
        return <Heart size={24} />;
      case 'image':
        return <Eye size={24} />;
      case 'video':
        return <Sparkles size={24} />;
      default:
        return <Crown size={24} />;
    }
  };

  const getContentTypeText = () => {
    switch (contentType) {
      case 'post':
        return 'Exclusive Post';
      case 'image':
        return 'Premium Image';
      case 'video':
        return 'Premium Video';
      default:
        return 'Premium Content';
    }
  };

  const getPlanBadge = () => {
    switch (creator.plan) {
      case 'elite':
        return <Badge variant="default" className={styles.eliteBadge}>Elite Creator</Badge>;
      case 'pro':
        return <Badge variant="secondary" className={styles.proBadge}>Pro Creator</Badge>;
      default:
        return null;
    }
  };

  return (
    <>
      <div className={`${styles.premiumLock} ${className || ''}`}>
        {/* Preview Content (Blurred) */}
        {showPreview && children && (
          <div className={`${styles.previewContent} ${isBlurred ? styles.blurred : ''}`}>
            {children}
          </div>
        )}

        {/* Lock Overlay */}
        <div className={styles.lockOverlay}>
          <div className={styles.lockContent}>
            {/* Lock Icon */}
            <div className={styles.lockIcon}>
              <Lock size={32} />
            </div>

            {/* Content Info */}
            <div className={styles.contentInfo}>
              <div className={styles.contentHeader}>
                {getContentTypeIcon()}
                <h3 className={styles.contentTitle}>{getContentTypeText()}</h3>
              </div>
              <p className={styles.contentDescription}>
                This {contentType} is exclusive to {creator.displayName}'s subscribers.
              </p>
            </div>

            {/* Creator Info */}
            <div className={styles.creatorInfo}>
              <div className={styles.creatorMeta}>
                <span className={styles.creatorName}>@{creator.username}</span>
                {getPlanBadge()}
              </div>
              <div className={styles.subscriptionPrice}>
                <span className={styles.priceLabel}>Monthly subscription:</span>
                <span className={styles.priceAmount}>${creator.monthlyPrice}/month</span>
              </div>
            </div>

            {/* Benefits List */}
            <div className={styles.benefits}>
              <div className={styles.benefitItem}>
                <Crown size={16} />
                <span>Exclusive premium content</span>
              </div>
              <div className={styles.benefitItem}>
                <Heart size={16} />
                <span>Support your favorite creator</span>
              </div>
              <div className={styles.benefitItem}>
                <Sparkles size={16} />
                <span>Early access to new posts</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className={styles.actions}>
              <Button 
                onClick={handleUnlockClick}
                className={styles.subscribeButton}
                size="lg"
              >
                <Lock size={16} />
                Subscribe to Unlock
              </Button>
              
              {!user && (
                <p className={styles.loginPrompt}>
                  Already subscribed? <a href="/login">Sign in</a>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Hidden Eye Icon for Visual Feedback */}
        <div className={styles.hiddenIndicator}>
          <EyeOff size={16} />
          <span>Premium Content</span>
        </div>
      </div>

      {/* Subscription Modal */}
      <SubscriptionModal
        creator={{
          id: creator.id,
          username: creator.username,
          avatarUrl: creator.avatarUrl,
          monthlyPrice: creator.monthlyPrice
        }}
        open={showSubscriptionModal}
        onOpenChange={setShowSubscriptionModal}
        onSubscriptionSuccess={handleSubscriptionSuccess}
      />
    </>
  );
};
