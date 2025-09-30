import React from 'react';
import { useAuth } from '../helpers/useAuth';
import ReferralDashboard from '../components/ReferralDashboard';
import styles from './referrals.module.css';

export default function ReferralsPage() {
  const auth = useAuth();
  const user = auth?.user;
  const userProfile = auth?.userProfile;
  const loading = auth?.isLoading;

  console.log('Referrals page - Auth state:', { 
    user: !!user, 
    loading, 
    userId: user?.id,
    rubyBalance: userProfile?.ruby_balance 
  });

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={styles.container}>
        <div className={styles.loginPrompt}>
          <h1>Invite Friends & Earn Rubies</h1>
          <p>Please log in to access the referral system and start earning rewards!</p>
          <a href="/login" className={styles.loginButton}>
            Log In
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Invite Friends & Earn Rubies</h1>
        <p className={styles.subtitle}>
          Share your referral code and earn rewards when friends join Tip!
        </p>
      </div>
      
      <ReferralDashboard 
        userId={user.id} 
        authToken={user.access_token || ''} 
        userProfile={userProfile}
      />
    </div>
  );
}