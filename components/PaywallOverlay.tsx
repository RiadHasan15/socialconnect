"use client";

import React, { useState } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { Badge } from './Badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './Dialog';
import { PaywallService, ContentPaywall } from '../helpers/paywallService';
import { 
  Lock, 
  Crown, 
  Coins, 
  Heart,
  Eye,
  Users,
  Zap,
  ArrowRight,
  Star
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../helpers/useAuth';
import { useRouter } from 'next/router';
import styles from './PaywallOverlay.module.css';

interface PaywallOverlayProps {
  children: React.ReactNode;
  contentType: string;
  contentId: string;
  paywall: ContentPaywall;
  hasAccess: boolean;
  requiresSubscription: boolean;
  requiresTip: boolean;
  minimumTipAmount: number;
  className?: string;
  blurContent?: boolean;
  showPreview?: boolean;
}

export const PaywallOverlay: React.FC<PaywallOverlayProps> = ({
  children,
  contentType,
  contentId,
  paywall,
  hasAccess,
  requiresSubscription,
  requiresTip,
  minimumTipAmount,
  className = '',
  blurContent = true,
  showPreview = true
}) => {
  const { user, userProfile } = useAuth();
  const router = useRouter();
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [tipAmount, setTipAmount] = useState(minimumTipAmount);
  const [showUnlockDialog, setShowUnlockDialog] = useState(false);

  // If user has access, show content normally
  if (hasAccess) {
    return <>{children}</>;
  }

  const handleSubscribe = () => {
    if (!user) {
      toast.error('Please log in to subscribe');
      router.push('/login');
      return;
    }
    
    // Navigate to creator's profile to subscribe
    router.push(`/profile/${paywall.creator_id}`);
  };

  const handleTipUnlock = async () => {
    if (!user) {
      toast.error('Please log in to unlock content');
      router.push('/login');
      return;
    }

    if (tipAmount < minimumTipAmount) {
      toast.error(`Minimum tip amount is ${minimumTipAmount} coins`);
      return;
    }

    if ((userProfile?.coins || 0) < tipAmount) {
      toast.error('Insufficient coins. Please purchase more coins.');
      router.push('/shop');
      return;
    }

    setIsUnlocking(true);

    try {
      await PaywallService.trackUnlockAttempt(paywall.id);
      
      const result = await PaywallService.grantTipAccess(
        contentType,
        contentId,
        tipAmount
      );

      if (result.success) {
        toast.success(result.message);
        setShowUnlockDialog(false);
        // Refresh page to show unlocked content
        window.location.reload();
      } else {
        toast.error(result.message);
      }
    } catch (error: any) {
      console.error('Error unlocking content:', error);
      toast.error(error.message || 'Failed to unlock content');
    } finally {
      setIsUnlocking(false);
    }
  };

  const getAccessTypeText = () => {
    if (requiresSubscription && requiresTip) {
      return 'Subscribe or tip to unlock';
    } else if (requiresSubscription) {
      return 'Subscription required';
    } else if (requiresTip) {
      return 'Tip to unlock';
    }
    return 'Premium content';
  };

  const getContentTypeText = () => {
    switch (contentType) {
      case 'post': return 'post';
      case 'photo': return 'photo';
      case 'tiphighlight': return 'highlight';
      case 'profile_section': return 'profile section';
      default: return 'content';
    }
  };

  return (
    <div className={`${styles.paywallContainer} ${className}`}>
      {/* Content with optional blur */}
      <div className={`${styles.content} ${blurContent && showPreview ? styles.blurred : ''}`}>
        {showPreview ? children : null}
      </div>

      {/* Paywall overlay */}
      <div className={styles.overlay}>
        <div className={styles.paywallCard}>
          <div className={styles.paywallHeader}>
            <div className={styles.lockIcon}>
              <Lock size={32} />
            </div>
            <div className={styles.paywallTitle}>
              <h3>{paywall.title || `Premium ${getContentTypeText()}`}</h3>
              <p>{paywall.description || getAccessTypeText()}</p>
            </div>
            <Badge className={styles.premiumBadge}>
              <Crown size={12} />
              Premium
            </Badge>
          </div>

          <div className={styles.paywallOptions}>
            {/* Subscription option */}
            {requiresSubscription && (
              <div className={styles.unlockOption}>
                <div className={styles.optionHeader}>
                  <Users size={20} />
                  <span>Subscribe for unlimited access</span>
                  <Badge variant="secondary">Recommended</Badge>
                </div>
                <p className={styles.optionDescription}>
                  Get access to all premium content from this creator
                </p>
                <Button 
                  className={styles.subscribeButton}
                  onClick={handleSubscribe}
                >
                  <Crown size={16} />
                  Subscribe
                  <ArrowRight size={16} />
                </Button>
              </div>
            )}

            {/* Tip unlock option */}
            {requiresTip && (
              <div className={styles.unlockOption}>
                <div className={styles.optionHeader}>
                  <Coins size={20} />
                  <span>One-time unlock</span>
                  {minimumTipAmount > 0 && (
                    <Badge variant="outline">{minimumTipAmount}+ coins</Badge>
                  )}
                </div>
                <p className={styles.optionDescription}>
                  Tip to unlock this specific {getContentTypeText()}
                </p>
                
                <Dialog open={showUnlockDialog} onOpenChange={setShowUnlockDialog}>
                  <DialogTrigger asChild>
                    <Button 
                      variant="outline"
                      className={styles.tipButton}
                    >
                      <Heart size={16} />
                      Tip to Unlock
                    </Button>
                  </DialogTrigger>
                  <DialogContent className={styles.unlockDialog}>
                    <DialogHeader>
                      <DialogTitle>Unlock with Tip</DialogTitle>
                    </DialogHeader>
                    
                    <div className={styles.tipForm}>
                      <div className={styles.tipAmountSection}>
                        <label>Tip Amount (coins)</label>
                        <Input
                          type="number"
                          min={minimumTipAmount}
                          value={tipAmount}
                          onChange={(e) => setTipAmount(parseInt(e.target.value) || minimumTipAmount)}
                          className={styles.tipInput}
                        />
                        <div className={styles.tipInfo}>
                          <span>Minimum: {minimumTipAmount} coins</span>
                          <span>Your balance: {userProfile?.coins || 0} coins</span>
                        </div>
                      </div>

                      <div className={styles.tipSuggestions}>
                        <span>Quick amounts:</span>
                        <div className={styles.suggestionButtons}>
                          {[minimumTipAmount, minimumTipAmount * 2, minimumTipAmount * 5].map((amount) => (
                            <Button
                              key={amount}
                              size="sm"
                              variant="outline"
                              onClick={() => setTipAmount(amount)}
                              className={tipAmount === amount ? styles.selectedSuggestion : ''}
                            >
                              {amount}
                            </Button>
                          ))}
                        </div>
                      </div>

                      <div className={styles.dialogActions}>
                        <Button 
                          variant="outline" 
                          onClick={() => setShowUnlockDialog(false)}
                        >
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleTipUnlock}
                          disabled={isUnlocking || tipAmount < minimumTipAmount}
                          className={styles.confirmTipButton}
                        >
                          {isUnlocking ? 'Unlocking...' : `Tip ${tipAmount} coins`}
                          <Zap size={16} />
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className={styles.paywallStats}>
            <div className={styles.stat}>
              <Eye size={14} />
              <span>Premium content</span>
            </div>
            <div className={styles.stat}>
              <Star size={14} />
              <span>Support creator</span>
            </div>
          </div>
        </div>
      </div>

      {/* Login prompt for non-authenticated users */}
      {!user && (
        <div className={styles.loginPrompt}>
          <Button 
            onClick={() => router.push('/login')}
            className={styles.loginButton}
          >
            Log in to unlock
          </Button>
        </div>
      )}
    </div>
  );
};

export default PaywallOverlay;
