import React from 'react';
import { DollarSign, Users, Heart, TrendingUp } from 'lucide-react';
import { useAnalytics } from '../hooks/useAnalytics';
import styles from './SimpleAnalytics.module.css';

export const SimpleAnalytics: React.FC = () => {
  const { analytics, isLoading, error } = useAnalytics();

  if (error) {
    return (
      <div className={styles.error}>
        <p>Unable to load analytics</p>
        <span>{error}</span>
      </div>
    );
  }

  if (isLoading || !analytics) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Loading analytics...</p>
      </div>
    );
  }

  const { overview } = analytics;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Your Stats</h2>
        <p>Simple overview of your performance</p>
      </div>

      {/* Main stats grid - Instagram style */}
      <div className={styles.statsGrid}>
        <StatCard
          icon={<DollarSign />}
          title="Total Earnings"
          value={`£${overview.totalEarnings.toFixed(2)}`}
          subtitle={`£${overview.thisMonthEarnings.toFixed(2)} this month`}
          trend="up"
        />
        
        <StatCard
          icon={<Heart />}
          title="Total Tips"
          value={`£${overview.totalTipAmount.toFixed(2)}`}
          subtitle={`${overview.totalTips} tips received`}
          trend="up"
        />
        
        <StatCard
          icon={<TrendingUp />}
          title="Average Tip"
          value={`£${overview.averageTipAmount.toFixed(2)}`}
          subtitle={`${overview.thisMonthTips} tips this month`}
          trend="neutral"
        />
        
        <StatCard
          icon={<Users />}
          title="Subscribers"
          value={overview.totalSubscribers.toString()}
          subtitle={`+${overview.thisMonthSubscribers} this month`}
          trend="up"
        />
      </div>

      {/* Additional insights section */}
      <div className={styles.insightsSection}>
        <h3>Performance Insights</h3>
        <div className={styles.insightsGrid}>
          <div className={styles.insightItem}>
            <span className={styles.insightLabel}>Profile Views</span>
            <span className={styles.insightValue}>{overview.profileViews.toLocaleString()}</span>
          </div>
          <div className={styles.insightItem}>
            <span className={styles.insightLabel}>Premium Posts</span>
            <span className={styles.insightValue}>{overview.premiumPosts} posts</span>
          </div>
          <div className={styles.insightItem}>
            <span className={styles.insightLabel}>Followers</span>
            <span className={styles.insightValue}>{overview.totalFollowers.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Keep it simple - just show the main stats for now */}
      <div className={styles.footer}>
        <p>More detailed analytics coming soon!</p>
      </div>
    </div>
  );
};

interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: string;
  subtitle: string;
  trend: 'up' | 'down' | 'neutral';
}

const StatCard: React.FC<StatCardProps> = ({ icon, title, value, subtitle, trend }) => {
  return (
    <div className={styles.statCard}>
      <div className={styles.statHeader}>
        <div className={styles.statIcon}>{icon}</div>
        <h3 className={styles.statTitle}>{title}</h3>
      </div>
      
      <div className={styles.statValue}>{value}</div>
      
      <div className={`${styles.statSubtitle} ${styles[`trend-${trend}`]}`}>
        {subtitle}
      </div>
    </div>
  );
};