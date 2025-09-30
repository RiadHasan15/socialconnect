import React, { useState, useEffect } from 'react';
import { ReferralRubyService, Referral, RubyBalance } from '../helpers/referralRubyService';
import { useRouter } from 'next/router';
import styles from './ReferralDashboard.module.css';

interface ReferralDashboardProps {
  userId: string;
  authToken: string;
}

const ReferralDashboard: React.FC<ReferralDashboardProps> = ({ userId, authToken }) => {
  const router = useRouter();
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [rubyBalance, setRubyBalance] = useState<RubyBalance | null>(null);
  const [newReferralCode, setNewReferralCode] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingReferral, setIsCreatingReferral] = useState(false);
  const [error, setError] = useState<string>('');
  const [copySuccess, setCopySuccess] = useState<string>('');

  const referralService = new ReferralRubyService();

  useEffect(() => {
    loadDashboardData();
  }, [userId]);

  const loadDashboardData = async () => {
    setIsLoading(true);
    setError('');

    try {
      const [referralsData, balanceData] = await Promise.all([
        referralService.getUserReferrals(),
        referralService.getRubyBalance()
      ]);

      setReferrals(referralsData);
      setRubyBalance(balanceData);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateReferral = async () => {
    setIsCreatingReferral(true);
    setError('');

    try {
      const newReferralData = await referralService.createReferralLink();
      setNewReferralCode(newReferralData.referral_code);
      // Reload referrals to get the full data
      const updatedReferrals = await referralService.getUserReferrals();
      setReferrals(updatedReferrals);
    } catch (err: any) {
      setError(err.message || 'Failed to create referral link');
    } finally {
      setIsCreatingReferral(false);
    }
  };

  const getReferralUrl = (code: string) => {
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    return `${baseUrl}/signup?ref=${code}`;
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(`${type} copied!`);
      setTimeout(() => setCopySuccess(''), 2000);
    } catch (err) {
      setError('Failed to copy to clipboard');
    }
  };

  const shareReferral = (code: string) => {
    const url = getReferralUrl(code);
    const text = `Join SocialConnect and earn exclusive Rubies! Use my referral link: ${url}`;
    
    if (navigator.share) {
      navigator.share({
        title: 'Join SocialConnect',
        text: text,
        url: url
      });
    } else {
      copyToClipboard(url, 'Referral link');
    }
  };

  if (isLoading) {
    return (
      <div className={styles.dashboard}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Loading your referral dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      <div className={styles.header}>
        <h1>🎯 Referral Dashboard</h1>
        <p>Invite friends and earn Rubies for every successful referral!</p>
      </div>

      {error && (
        <div className={styles.error}>
          <p>⚠️ {error}</p>
        </div>
      )}

      {copySuccess && (
        <div className={styles.success}>
          <p>✅ {copySuccess}</p>
        </div>
      )}

      {/* Ruby Balance Card */}
      <div className={styles.balanceCard}>
        <div className={styles.balanceHeader}>
          <h3>💎 Your Ruby Balance</h3>
        </div>
        <div className={styles.balanceContent}>
          <div className={styles.balanceStat}>
            <div className={styles.balanceAmount}>
              {rubyBalance?.balance || 0}
            </div>
            <div className={styles.balanceLabel}>Total Rubies</div>
          </div>
          <div className={styles.balanceStats}>
            <div className={styles.stat}>
              <span>Lifetime Earned: {rubyBalance?.total_earned || 0}</span>
            </div>
            <div className={styles.stat}>
              <span>Lifetime Spent: {rubyBalance?.total_spent || 0}</span>
            </div>
          </div>
          <button 
            className={styles.convertButton}
            onClick={() => router.push('/ruby/convert')}
            disabled={!rubyBalance?.balance || rubyBalance.balance < 100}
          >
            Convert to Coins
          </button>
        </div>
      </div>

      {/* Create New Referral */}
      <div className={styles.createSection}>
        <h3>✨ Create New Referral Link</h3>
        <p>Generate a new referral link to share with friends</p>
        <button 
          className={styles.createButton}
          onClick={handleCreateReferral}
          disabled={isCreatingReferral}
        >
          {isCreatingReferral ? 'Creating...' : '+ Create Referral Link'}
        </button>
        
        {newReferralCode && (
          <div className={styles.newReferralCard}>
            <h4>🎉 New Referral Link Created!</h4>
            <div className={styles.referralUrl}>
              {getReferralUrl(newReferralCode)}
            </div>
            <div className={styles.referralActions}>
              <button 
                className={styles.copyButton}
                onClick={() => copyToClipboard(getReferralUrl(newReferralCode), 'Referral link')}
              >
                📋 Copy Link
              </button>
              <button 
                className={styles.shareButton}
                onClick={() => shareReferral(newReferralCode)}
              >
                📤 Share
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Referral Statistics */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>{referrals.length}</div>
          <div className={styles.statLabel}>Total Referrals</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>
            {referrals.filter(r => r.status === 'completed').length}
          </div>
          <div className={styles.statLabel}>Successful Referrals</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>
            {referrals.filter(r => r.status === 'completed').length}
          </div>
          <div className={styles.statLabel}>Total Uses</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNumber}>
            {referrals.filter(r => r.status === 'completed').length * 50}
          </div>
          <div className={styles.statLabel}>Rubies Earned</div>
        </div>
      </div>

      {/* Referral Links List */}
      <div className={styles.referralsList}>
        <h3>📋 Your Referral Links</h3>
        {referrals.length === 0 ? (
          <div className={styles.emptyState}>
            <p>No referral links yet. Create your first one above!</p>
          </div>
        ) : (
          <div className={styles.referralsGrid}>
            {referrals.map((referral) => (
              <div key={referral.id} className={styles.referralCard}>
                <div className={styles.referralHeader}>
                  <div className={styles.referralCode}>{referral.referral_code}</div>
                  <div className={`${styles.referralStatus} ${styles[referral.status]}`}>
                    {referral.status}
                  </div>
                </div>
                
                <div className={styles.referralStats}>
                  <span>Status: {referral.is_valid ? 'Valid' : 'Invalid'}</span>
                  <span>Rubies: {referral.ruby_reward_amount || 0}</span>
                  <span>Processed: {referral.reward_processed ? 'Yes' : 'No'}</span>
                </div>

                <div className={styles.referralUrl}>
                  {getReferralUrl(referral.referral_code)}
                </div>

                <div className={styles.referralActions}>
                  <button 
                    className={styles.copyButton}
                    onClick={() => copyToClipboard(getReferralUrl(referral.referral_code), 'Link')}
                  >
                    📋 Copy
                  </button>
                  <button 
                    className={styles.shareButton}
                    onClick={() => shareReferral(referral.referral_code)}
                  >
                    📤 Share
                  </button>
                </div>

                {referral.completed_at && (
                  <div className={styles.referralExpiry}>
                    Completed: {new Date(referral.completed_at).toLocaleDateString()}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className={styles.quickActions}>
        <h3>⚡ Quick Actions</h3>
        <div className={styles.actionButtons}>
          <button 
            className={styles.actionButton}
            onClick={() => router.push('/achievements')}
          >
            🏆 View Achievements
          </button>
          <button 
            className={styles.actionButton}
            onClick={() => router.push('/leaderboard')}
          >
            📊 Leaderboard
          </button>
          <button 
            className={styles.actionButton}
            onClick={() => router.push('/ruby/transactions')}
          >
            📈 Ruby History
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReferralDashboard;