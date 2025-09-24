import React from 'react';
import { Helmet } from 'react-helmet';
import { useRouter } from 'next/router';
import { useAuth } from '../helpers/useAuth';
import { useCreatorAnalytics } from '../helpers/useCreatorAnalytics';
import { CreatorEarnings } from '../components/CreatorEarnings';
import { PremiumPostAnalytics } from '../components/PremiumPostAnalytics';
import PaywallManagement from '../components/PaywallManagement';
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
  DollarSign,
  PlusCircle
} from 'lucide-react';
import { getUserPlanBadge } from '../helpers/UserPlanUtils';
import { isUserCreator, debugCreatorStatus } from '../helpers/creatorStatusUtils';
import styles from './creator-dashboard.module.css';

export default function CreatorDashboard() {
  const router = useRouter();
  const { user, userProfile, isLoading } = useAuth();
  // Use userProfile.id if available, otherwise fall back to user.id
  const creatorId = userProfile?.id || user?.id || '';
  const { analytics, loading: analyticsLoading } = useCreatorAnalytics(creatorId);

  // Use real analytics data from Supabase
  const stats = analytics?.stats ? {
    totalEarnings: analytics.stats.totalRevenue,
    monthlyEarnings: analytics.stats.monthlyRevenue,
    totalTips: analytics.stats.totalTips,
    totalViews: analytics.stats.profileViews,
    followers: analytics.stats.activeSubscribers,
    avgTipAmount: analytics.stats.averageTipAmount,
    growthRate: analytics.stats.growthRate,
    totalPosts: analytics.stats.totalPosts,
    premiumPosts: analytics.stats.premiumPosts
  } : {
    totalEarnings: 0,
    monthlyEarnings: 0,
    totalTips: 0,
    totalViews: 0,
    followers: 0,
    avgTipAmount: 0,
    growthRate: 0,
    totalPosts: 0,
    premiumPosts: 0
  };

  const planBadge = user ? getUserPlanBadge(user.plan) : null;

  if (isLoading || analyticsLoading) {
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

  // Check if user is a creator using centralized utility
  const isCreator = isUserCreator(user, userProfile);

  // Debug logging
  console.log('🔍 Creator Dashboard Access Check:', debugCreatorStatus(user, userProfile));

  // Debug analytics data
  console.log('📊 Creator Dashboard Analytics:', {
    userId: user?.id,
    userProfileId: userProfile?.id,
    creatorId,
    analytics,
    stats,
    analyticsLoading
  });

  if (!isCreator) {
    return (
      <div className={styles.unauthorized}>
        <Crown size={48} className={styles.unauthorizedIcon} />
        <h1>Creator Access Required</h1>
        <p>You need to be a verified creator or have a Pro/Elite/Creator plan to access this dashboard.</p>
        <Button onClick={() => router.push('/settings')}>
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
          <Button 
            variant="outline" 
            className={styles.settingsButton}
            onClick={() => router.push('/settings')}
          >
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
            trend={stats.growthRate > 0 ? `+${stats.growthRate.toFixed(1)}%` : stats.growthRate < 0 ? `${stats.growthRate.toFixed(1)}%` : "0%"}
            className={styles.earningsCard}
          />
          <StatCard
            title="This Month"
            value={stats.monthlyEarnings}
            suffix="coins"
            icon={<TrendingUp size={20} />}
            trend={stats.monthlyEarnings > 0 ? "Active" : "No activity"}
          />
          <StatCard
            title="Total Tips"
            value={stats.totalTips}
            icon={<Heart size={20} />}
            trend={stats.totalTips > 0 ? `${stats.totalTips} received` : "No tips yet"}
          />
          <StatCard
            title="Subscribers"
            value={stats.followers}
            icon={<Users size={20} />}
            trend={stats.followers > 0 ? `${stats.followers} active` : "No subscribers"}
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
                    <span className={styles.insightValue}>{stats.avgTipAmount.toFixed(1)} coins</span>
                  </div>
                  <Progress value={Math.min(100, (stats.avgTipAmount / 10) * 100)} className={styles.insightProgress} />
                </div>
                
                <div className={styles.insightItem}>
                  <div className={styles.insightHeader}>
                    <span className={styles.insightLabel}>Premium Posts</span>
                    <span className={styles.insightValue}>{stats.premiumPosts} posts</span>
                  </div>
                  <Progress value={stats.totalPosts > 0 ? (stats.premiumPosts / stats.totalPosts) * 100 : 0} className={styles.insightProgress} />
                </div>
                
                <div className={styles.insightItem}>
                  <div className={styles.insightHeader}>
                    <span className={styles.insightLabel}>Profile Views</span>
                    <span className={styles.insightValue}>{stats.totalViews.toLocaleString()}</span>
                  </div>
                  <Progress value={Math.min(100, (stats.totalViews / 1000) * 100)} className={styles.insightProgress} />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className={styles.actionsSection}>
            <div className={styles.actionsCard}>
              <h3 className={styles.actionsTitle}>Quick Actions</h3>
              
              <div className={styles.actions}>
                <Button 
                  className={styles.actionButton} 
                  variant="outline"
                  onClick={() => router.push('/post/new')}
                >
                  <PlusCircle size={16} />
                  Create Post
                </Button>
                <Button 
                  className={styles.actionButton} 
                  variant="outline"
                  onClick={() => router.push('/post/new?schedule=true')}
                >
                  <Calendar size={16} />
                  Schedule Post
                </Button>
                <Button 
                  className={styles.actionButton} 
                  variant="outline"
                  onClick={() => router.push('/creator-dashboard/analytics')}
                >
                  <Eye size={16} />
                  View Analytics
                </Button>
                <Button 
                  className={styles.actionButton} 
                  variant="outline"
                  onClick={() => router.push('/wallet')}
                >
                  <DollarSign size={16} />
                  Withdraw Earnings
                </Button>
                <Button 
                  className={styles.actionButton} 
                  variant="outline"
                  onClick={() => router.push('/creator-dashboard/subscribers')}
                >
                  <Users size={16} />
                  Manage Subscribers
                </Button>
                <Button 
                  className={styles.actionButton} 
                  variant="outline"
                  onClick={() => router.push('/creator-dashboard/scheduled')}
                >
                  <Calendar size={16} />
                  Scheduled Posts
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Paywall Management */}
        <div className={styles.paywallSection}>
          <PaywallManagement />
        </div>

        {/* Premium Post Analytics */}
        <div className={styles.analyticsSection}>
          <PremiumPostAnalytics 
            analytics={analytics?.premiumPostAnalytics || []} 
            loading={analyticsLoading}
          />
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
