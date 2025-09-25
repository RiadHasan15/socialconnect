import React from 'react';
import { useRouter } from 'next/router';
import { X, ArrowLeft, ShoppingCart } from 'lucide-react';
import { Button } from '../../components/Button';
import styles from './cancel.module.css';

const PaymentCancel: React.FC = () => {
  const router = useRouter();

  const handleReturnToShop = () => {
    router.push('/shop');
  };

  const handleGoToFeed = () => {
    router.push('/feed');
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.cancelIcon}>
          <X size={48} />
        </div>
        
        <h1 className={styles.title}>Payment Cancelled</h1>
        
        <div className={styles.message}>
          <p>Your payment was cancelled. No charges were made to your account.</p>
          <p>You can try again anytime or explore other ways to engage with creators.</p>
        </div>

        <div className={styles.actions}>
          <Button 
            variant="outline" 
            onClick={handleReturnToShop}
            className={styles.actionButton}
          >
            <ArrowLeft size={16} />
            Back to Shop
          </Button>
          
          <Button 
            onClick={handleGoToFeed}
            className={styles.actionButton}
          >
            <ShoppingCart size={16} />
            Browse Feed
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PaymentCancel;
