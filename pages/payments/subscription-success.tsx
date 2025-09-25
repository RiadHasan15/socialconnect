import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { CheckCircle, Loader2, Crown } from 'lucide-react';
import { Button } from '../../components/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/Card';
import { useAuth } from '../../helpers/useAuth';
import styles from './subscription-success.module.css';

export default function SubscriptionSuccess() {
  const router = useRouter();
  const { session_id } = router.query;
  const { user } = useAuth() as any;
  const [loading, setLoading] = useState(true);
  const [subscriptionDetails, setSubscriptionDetails] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session_id || !user) return;

    const verifySubscription = async () => {
      try {
        const response = await fetch('/api/subscriptions/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id })
        });

        const data = await response.json();
        
        if (response.ok) {
          setSubscriptionDetails(data);
        } else {
          setError(data.error || 'Failed to verify subscription');
        }
      } catch (err) {
        setError('Something went wrong verifying your subscription');
      } finally {
        setLoading(false);
      }
    };

    verifySubscription();
  }, [session_id, user]);

  if (loading) {
    return (
      <div className={styles.container}>
        <Card className={styles.card}>
          <CardContent className={styles.loadingContent}>
            <Loader2 size={48} className={styles.spinner} />
            <h2>Verifying your subscription...</h2>
            <p>Please wait while we confirm your payment.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <Card className={styles.card}>
          <CardContent className={styles.errorContent}>
            <h2>Subscription Error</h2>
            <p>{error}</p>
            <Button onClick={() => router.push('/')}>
              Return Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Card className={styles.card}>
        <CardHeader className={styles.header}>
          <div className={styles.iconContainer}>
            <CheckCircle size={64} className={styles.successIcon} />
          </div>
          <CardTitle className={styles.title}>
            <Crown size={24} />
            Subscription Successful!
          </CardTitle>
        </CardHeader>
        <CardContent className={styles.content}>
          {subscriptionDetails && (
            <>
              <p className={styles.successText}>
                You're now subscribed to <strong>@{subscriptionDetails.creator_username}</strong>
              </p>
              <div className={styles.details}>
                <div className={styles.detailItem}>
                  <span className={styles.label}>Monthly Price:</span>
                  <span className={styles.value}>£{subscriptionDetails.monthly_price}</span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.label}>Next Billing:</span>
                  <span className={styles.value}>{subscriptionDetails.next_billing_date}</span>
                </div>
              </div>
              <p className={styles.description}>
                You now have access to all premium content from this creator. 
                Your subscription will automatically renew monthly.
              </p>
              <div className={styles.actions}>
                <Button 
                  onClick={() => router.push(`/profile/${subscriptionDetails.creator_username}`)}
                  className={styles.primaryButton}
                >
                  <Crown size={16} />
                  View Creator Profile
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => router.push('/')}
                >
                  Back to Feed
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
