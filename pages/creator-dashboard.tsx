import React from 'react';
import { Helmet } from 'react-helmet';
import { useAuth } from '../helpers/useAuth';
import { CreatorEarnings } from '../components/CreatorEarnings';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Progress } from '../components/Progress';
import { Skeleton } from '../components/Skeleton';
import { 
  TrendingUp, 
  Users, 
  Coins, 
  BarChart3, 
  Settings, 
  Crown,
  Heart,
  Eye,
  Calendar,
  DollarSign
} from 'lucide-react';
import { getUserPlanBadge } from '../helpers/UserPlanUtils';
import styles from './creator-dashboard.module.css';

export default function CreatorDashboard() {
  const { user, isLoading } = useAuth();

  // Mock data - in real app, this would come from Supabase
  const stats = {
    totalEarnings: user?.coinBalance || 0,
    monthlyEarnings: 156,
    totalTips: 23,
    totalViews: 1250,
    followers: 89,
    avgTipAmount: 6.8
  };

  const planBadge = user ? getUserPlanBadge(user.plan) : null;

  if (isLoading) {
    return <CreatorDashboardSkeleton />;
  }

  if (!user) {
    return (
      <div className={styles.unauthorized}>
        <Crown size={48} className={styles.unauthorizedIcon} />
        <h1>Access Denied</h1>
        <p>Please log in to access the creator dashboard.</p>
      </div>
    );
  }

  if (!user.isCreator) {
    return (
      <div className={styles.unauthorized}>
        <Crown size={48} className={styles.unauthorizedIcon} />
        <h1>Creator Access Required</h1>
        <p>You need to be a verified creator to access this dashboard.</p>
        <Button onClick={() => window.location.href = '/settings'}>
          Apply for Creator Status
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      <Helmet>
        <title>Creator Dashboard - SocialConnect Tip</title>
        <meta name="description" content="Manage your creator profile and track your earnings on SocialConnect Tip" />
      </Helmet>

      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.profileInfo}>
            <h1 className={styles.welcomeTitle}>Welcome back, {user.displayName}</h1>
            <div className={styles.creatorMeta}>
              {planBadge && (
                <Badge 
                  variant={planBadge.variant}
                  className={user.plan === "elite" ? styles.eliteBadge : ""}
                >
                  {planBadge.label}
                </Badge>
              )}
              <span className={styles.creatorStatus}>Verified Creator</span>
            </div>
          </div>
          <Button variant="outline" className={styles.settingsButton}>
            <Settings size={16} />
            Settings
          </Button>
        </div>
      </div>

      <div className={styles.content}>
        {/* Overview Stats */}
        <div className={styles.statsGrid}>
          <StatCard
            title="Total Earnings"
            value={stats.totalEarnings}
            suffix="coins"
            icon={<Coins size={20} />}
            trend="+12%"
            className={styles.earningsCard}
          />
          <StatCard
            title="This Month"
            value={stats.monthlyEarnings}
            suffix="coins"
            icon={<TrendingUp size={20} />}
            trend="+8%"
          />
          <StatCard
            title="Total Tips"
            value={stats.totalTips}
            icon={<Heart size={20} />}
            trend="+3"
          />
          <StatCard
            title="Followers"
            value={stats.followers}
            icon={<Users size={20} />}
            trend="+15%"
          />
        </div>

        {/* Main Content Grid */}
        <div className={styles.mainGrid}>
          {/* Earnings Component */}
          <div className={styles.earningsSection}>
            <CreatorEarnings />
          </div>

          {/* Performance Insights */}
          <div className={styles.insightsSection}>
            <div className={styles.insightsCard}>
              <h3 className={styles.insightsTitle}>
                <BarChart3 size={20} />
                Performance Insights
              </h3>
              
              <div className={styles.insights}>
                <div className={styles.insightItem}>
                  <div className={styles.insightHeader}>
                    <span className={styles.insightLabel}>Average Tip</span>
                    <span className={styles.insightValue}>{stats.avgTipAmount} coins</span>
                  </div>
                  <Progress value={68} className={styles.insightProgress} />
                </div>
                
                <div className={styles.insightItem}>
                  <div className={styles.insightHeader}>
                    <span className={styles.insightLabel}>Engagement Rate</span>
                    <span className={styles.insightValue}>4.2%</span>
                  </div>
                  <Progress value={42} className={styles.insightProgress} />
                </div>
                
                <div className={styles.insightItem}>
                  <div className={styles.insightHeader}>
                    <span className={styles.insightLabel}>Content Views</span>
                    <span className={styles.insightValue}>{stats.totalViews.toLocaleString()}</span>
                  </div>
                  <Progress value={75} className={styles.insightProgress} />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className={styles.actionsSection}>
            <div className={styles.actionsCard}>
              <h3 className={styles.actionsTitle}>Quick Actions</h3>
              
              <div className={styles.actions}>
                <Button className={styles.actionButton} variant="outline">
                  <Calendar size={16} />
                  Schedule Post
                </Button>
                <Button className={styles.actionButton} variant="outline">
                  <Eye size={16} />
                  View Analytics
                </Button>
                <Button className={styles.actionButton} variant="outline">
                  <DollarSign size={16} />
                  Withdraw Earnings
                </Button>
                <Button className={styles.actionButton} variant="outline">
                  <Users size={16} />
                  Manage Subscribers
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Stat Card Component
const StatCard = ({ title, value, suffix, icon, trend, className }: {
  title: string;
  value: number | string;
  suffix?: string;
  icon?: React.ReactNode;
  trend?: string;
  className?: string;
}) => (
  <div className={`${styles.statCard} ${className || ''}`}>
    <div className={styles.statHeader}>
      <span className={styles.statTitle}>{title}</span>
      {icon && <div className={styles.statIcon}>{icon}</div>}
    </div>
    <div className={styles.statValue}>
      {typeof value === 'number' ? value.toLocaleString() : value}
      {suffix && <span className={styles.statSuffix}>{suffix}</span>}
    </div>
    {trend && (
      <div className={styles.statTrend}>
        <TrendingUp size={12} />
        {trend}
      </div>
    )}
  </div>
);

// Loading Skeleton
const CreatorDashboardSkeleton = () => (
  <div className={styles.dashboard}>
    <div className={styles.header}>
      <div className={styles.headerContent}>
        <div className={styles.profileInfo}>
          <Skeleton className={styles.titleSkeleton} />
          <Skeleton className={styles.metaSkeleton} />
        </div>
        <Skeleton className={styles.buttonSkeleton} />
      </div>
    </div>
    
    <div className={styles.content}>
      <div className={styles.statsGrid}>
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className={styles.statCardSkeleton} />
        ))}
      </div>
      
      <div className={styles.mainGrid}>
        <Skeleton className={styles.earningsSkeleton} />
        <Skeleton className={styles.insightsSkeleton} />
        <Skeleton className={styles.actionsSkeleton} />
      </div>
    </div>
  </div>
);
