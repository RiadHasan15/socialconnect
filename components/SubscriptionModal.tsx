import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from './Dialog';
import { Button } from './Button';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { useAuth } from '../helpers/useAuth';
import { toast } from 'sonner';
import { CreditCard, Coins, Loader2 } from 'lucide-react';
import styles from './SubscriptionModal.module.css';

interface CreatorInfo {
  id: string;
  username: string;
  avatarUrl: string;
  monthlyPrice: number;
}

interface SubscriptionModalProps {
  creator: CreatorInfo;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubscriptionSuccess?: () => void;
}

export const SubscriptionModal = ({
  creator,
  open,
  onOpenChange,
  onSubscriptionSuccess,
}: SubscriptionModalProps) => {
  const auth = useAuth();
  const user = auth?.user;
  const userProfile = auth?.userProfile;
  const subscribeToCreator = auth?.subscribeToCreator;
  const spendCoins = auth?.spendCoins;
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'coins' | 'card'>('coins');

  const handleSubscribe = async () => {
    if (!spendCoins || !subscribeToCreator) return;
    setIsSubscribing(true);
    try {
      if (paymentMethod === 'coins') {
        if (!user || !userProfile || (userProfile.coin_balance < creator.monthlyPrice)) {
          toast.error('Insufficient coin balance.');
          setIsSubscribing(false);
          return;
        }
        
        // First spend the coins
        const spendResult = await spendCoins(
          creator.monthlyPrice, 
          `Subscription to ${creator.username}`,
          String(creator.id)
        );
        
        if (!spendResult.success) {
          toast.error(spendResult.message);
          setIsSubscribing(false);
          return;
        }
        
        // Then create the subscription
        const result = await subscribeToCreator(creator.id, creator.username, creator.monthlyPrice);
        if (result.success) {
          toast.success(result.message);
          
          // Send subscription notification to creator
          try {
            const { NotificationService } = await import('../helpers/notificationService');
            await NotificationService.createNotification(
              String(creator.id),
              'subscription',
              'New Subscription',
              `You have a new subscriber: ${userProfile?.username || user.email?.split('@')[0] || 'Someone'}`,
              { subscriptionId: `subscription-${Date.now()}-${user.id}-${creator.id}` }
            );
          } catch (notificationError) {
            console.warn('Failed to send subscription notification:', notificationError);
          }
          
          onOpenChange(false);
          if (onSubscriptionSuccess) {
            onSubscriptionSuccess();
          }
        } else {
          toast.error(result.message);
        }
      } else {
        // Placeholder for Stripe integration
        toast.info('Card payment is not yet implemented. Please use coins.');
      }
    } catch (error) {
      console.error('Subscription failed', error);
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubscribing(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={styles.dialogContent}>
        <DialogHeader>
          <div className={styles.creatorInfo}>
            <Avatar className={styles.avatar}>
              <AvatarImage src={creator.avatarUrl} alt={creator.username} />
              <AvatarFallback>{getInitials(creator.username)}</AvatarFallback>
            </Avatar>
            <DialogTitle>Subscribe to @{creator.username}</DialogTitle>
          </div>
          <DialogDescription>
            Unlock exclusive content and support your favorite creator.
          </DialogDescription>
        </DialogHeader>

        <div className={styles.priceInfo}>
          <span className={styles.priceLabel}>Monthly Price</span>
          <span className={styles.priceAmount}>${creator.monthlyPrice.toFixed(2)}</span>
        </div>

        <div className={styles.paymentSection}>
          <h3 className={styles.paymentTitle}>Choose Payment Method</h3>
          <div className={styles.paymentOptions}>
            <button
              className={`${styles.paymentOption} ${paymentMethod === 'coins' ? styles.active : ''}`}
              onClick={() => setPaymentMethod('coins')}
            >
              <Coins className={styles.paymentIcon} />
              <span>Pay with Coins</span>
              <span className={styles.balance}>
                (Balance: {userProfile && typeof userProfile.coin_balance === 'number' ? userProfile.coin_balance.toFixed(0) : 0})
              </span>
            </button>
            <button
              className={`${styles.paymentOption} ${paymentMethod === 'card' ? styles.active : ''}`}
              onClick={() => setPaymentMethod('card')}
              disabled
            >
              <CreditCard className={styles.paymentIcon} />
              <span>Credit Card</span>
              <span className={styles.comingSoon}>(Coming Soon)</span>
            </button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubscribing}>
            Cancel
          </Button>
          <Button onClick={handleSubscribe} disabled={isSubscribing}>
            {isSubscribing ? (
              <>
                <Loader2 className={styles.loaderIcon} />
                Subscribing...
              </>
            ) : (
              `Subscribe for $${creator.monthlyPrice.toFixed(2)}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
