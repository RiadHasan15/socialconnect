import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Check, Coins, ArrowLeft } from 'lucide-react';
import { Button } from '../../components/Button';
import { useAuth } from '../../helpers/useAuth';
import { toast } from 'sonner';
import styles from './success.module.css';

const PaymentSuccess: React.FC = () => {
  const router = useRouter();
  const { session_id } = router.query;
  const { user, refreshProfile } = useAuth() as any;
  const [isLoading, setIsLoading] = useState(true);
  const [sessionDetails, setSessionDetails] = useState<any>(null);

  useEffect(() => {
    // Refresh user profile to get updated coin balance
    const refreshBalance = async () => {
      try {
        // Wait a moment for webhook processing to complete
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        if (refreshProfile) {
          await refreshProfile();
        }
        
        // Force a hard refresh of the page to ensure all data is updated
        window.location.reload();
      } catch (error) {
        console.error('Error refreshing profile:', error);
      } finally {
        setIsLoading(false);
        toast.success('Payment completed successfully!', {
          description: 'Your coins have been credited to your account.',
        });
      }
    };

    if (session_id) {
      refreshBalance();
    } else {
      setIsLoading(false);
    }
  }, [session_id, refreshProfile]);

  const handleReturnToShop = () => {
    router.push('/shop');
  };

  const handleGoToFeed = () => {
    router.push('/feed');
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.successIcon}>
          <Check size={48} />
        </div>
        
        <h1 className={styles.title}>Payment Successful!</h1>
        
        <div className={styles.details}>
          <div className={styles.sessionInfo}>
            <Coins className={styles.coinIcon} size={20} />
            <span>Your coins have been credited to your account</span>
          </div>
          
          {session_id && (
            <div className={styles.sessionId}>
              <span className={styles.label}>Transaction ID:</span>
              <span className={styles.value}>{session_id}</span>
            </div>
          )}
          
          {user?.coins !== undefined && (
            <div className={styles.balance}>
              <span className={styles.label}>Current Balance:</span>
              <span className={styles.coinBalance}>
                <Coins size={16} />
                {user.coins?.toLocaleString() || '0'} coins
              </span>
            </div>
          )}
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
            Start Using Coins
          </Button>
        </div>
        
        <div className={styles.note}>
          <p>
            You can now use your coins to tip creators, subscribe to premium content, 
            and unlock exclusive features across the platform.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
