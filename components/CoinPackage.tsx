import React, { useState } from 'react';
import { Coins, Crown, Star, Check } from 'lucide-react';
import { Button } from './Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './Dialog';
import { useAuth } from '../helpers/useAuth';
import { toast } from 'sonner';
import styles from './CoinPackage.module.css';

export interface CoinPackageProps {
  coins: number;
  price: number;
  bonus?: number;
  isPopular?: boolean;
  isBestValue?: boolean;
  className?: string;
}

export const CoinPackage = ({
  coins,
  price,
  bonus,
  isPopular = false,
  isBestValue = false,
  className,
}: CoinPackageProps) => {
  const { user } = useAuth() as any;
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handlePurchase = () => {
    setIsDialogOpen(true);
  };

  const startStripeCheckout = async () => {
    try {
      setIsLoading(true);
      const amount_minor = Math.round(price * 100);
      const resp = await fetch('/api/payments/coins/stripe-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user?.id, coins, amount_minor, currency: 'GBP' }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Failed to create Stripe checkout');
      window.location.href = json.url;
    } catch (e: any) {
      toast.error('Stripe checkout failed', { description: e.message || 'Try again' });
    } finally {
      setIsLoading(false);
    }
  };

  const startPayPalCheckout = async () => {
    try {
      setIsLoading(true);
      const amount_minor = Math.round(price * 100);
      const resp = await fetch('/api/payments/coins/paypal-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user?.id, coins, amount_minor, currency: 'GBP' }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Failed to create PayPal order');
      if (json.approve_url) {
        window.location.href = json.approve_url;
      } else {
        toast.error('PayPal checkout failed', { description: 'No approval URL returned' });
      }
    } catch (e: any) {
      toast.error('PayPal checkout failed', { description: e.message || 'Try again' });
    } finally {
      setIsLoading(false);
    }
  };

  const cancelPurchase = () => {
    setIsDialogOpen(false);
  };

  const containerClasses = [
    styles.container,
    isPopular ? styles.popular : '',
    isBestValue ? styles.bestValue : '',
    className || '',
  ].join(' ');

  return (
    <>
      <div className={containerClasses}>
        <div className={styles.highlightBorder}></div>
        {isPopular && (
          <div className={`${styles.badge} ${styles.popularBadge}`}>
            <Star size={14} /> Most Popular
          </div>
        )}
        {isBestValue && (
          <div className={`${styles.badge} ${styles.bestValueBadge}`}>
            <Crown size={14} /> Best Value
          </div>
        )}

        <div className={styles.content}>
          <div className={styles.coinInfo}>
            <div className={styles.coinIconWrapper}>
              <Coins className={styles.coinIcon} size={48} />
              {showSuccess && (
                <div className={styles.successIcon}>
                  <Check size={24} />
                </div>
              )}
            </div>
            <div className={styles.coinAmount}>{coins.toLocaleString()}</div>
            <div className={styles.coinLabel}>Coins</div>
          </div>

          {bonus && (
            <div className={styles.bonusTag}>
              <span>+{bonus}% BONUS</span>
            </div>
          )}

          <div className={styles.purchaseSection}>
            <Button
              size="lg"
              className={styles.purchaseButton}
              onClick={handlePurchase}
              disabled={isLoading || showSuccess}
            >
              {showSuccess ? (
                <>
                  <Check size={20} />
                  Purchased!
                </>
              ) : (
                `£${price.toFixed(2)}`
              )}
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className={styles.purchaseModal}>
          <DialogHeader>
            <DialogTitle>Confirm Purchase</DialogTitle>
            <DialogDescription>
              You are about to purchase {coins.toLocaleString()} coins for £{price.toFixed(2)}.
              {bonus && ` This includes a ${bonus}% bonus!`}
            </DialogDescription>
          </DialogHeader>
          <div className={styles.confirmationDetails}>
            <div className={styles.confirmationRow}>
              <span>Coins:</span>
              <span>{coins.toLocaleString()}</span>
            </div>
            {bonus && (
              <div className={styles.confirmationRow}>
                <span>Bonus:</span>
                <span>+{bonus}%</span>
              </div>
            )}
            <div className={`${styles.confirmationRow} ${styles.total}`}>
              <span>Total:</span>
              <span>£{price.toFixed(2)}</span>
            </div>
          </div>
          <DialogFooter className={styles.dialogFooter}>
            <Button 
              variant="outline" 
              onClick={cancelPurchase}
              disabled={isLoading}
              className={styles.cancelButton}
            >
              Cancel
            </Button>
            <Button 
              onClick={startPayPalCheckout}
              disabled={isLoading || !user?.id}
              className={styles.paypalButton}
            >
              {isLoading ? 'Processing...' : (
                <>
                  <img src="/blue-paypal-circle-rounded-symbol-19602.svg" alt="PayPal" className={styles.paypalIcon} />
                  Pay with PayPal
                </>
              )}
            </Button>
            <Button 
              onClick={startStripeCheckout}
              disabled={isLoading || !user?.id}
              className={styles.stripeButton}
            >
              {isLoading ? 'Processing...' : 'Pay with Credit/Debit Card'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
