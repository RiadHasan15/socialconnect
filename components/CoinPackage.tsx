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
  const { addCoins } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handlePurchase = () => {
    setIsDialogOpen(true);
  };

  const confirmPurchase = async () => {
    setIsLoading(true);
    
    try {
      const result = await addCoins(coins, `Purchased ${coins.toLocaleString()} coins for $${price.toFixed(2)}`);
      
      if (result.success) {
        setIsDialogOpen(false);
        setShowSuccess(true);
        toast.success(`Successfully purchased ${coins.toLocaleString()} coins!`, {
          description: `Your new balance: ${result.newBalance?.toLocaleString()} coins`,
        });
        
        // Hide success state after animation
        setTimeout(() => setShowSuccess(false), 2000);
      } else {
        toast.error('Purchase failed', {
          description: result.message,
        });
      }
    } catch (error) {
      console.error('Purchase error:', error);
      toast.error('Purchase failed', {
        description: 'An unexpected error occurred. Please try again.',
      });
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
                `$${price.toFixed(2)}`
              )}
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Purchase</DialogTitle>
            <DialogDescription>
              You are about to purchase {coins.toLocaleString()} coins for ${price.toFixed(2)}.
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
              <span>${price.toFixed(2)}</span>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={cancelPurchase}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button 
              onClick={confirmPurchase}
              disabled={isLoading}
            >
              {isLoading ? 'Processing...' : 'Confirm Purchase'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};