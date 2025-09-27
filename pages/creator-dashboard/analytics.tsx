import React from 'react';
import { Helmet } from 'react-helmet';
import { useRouter } from 'next/router';
import { useAuth } from '../../helpers/useAuth';
import { useCreatorAnalytics } from '../../helpers/useCreatorAnalytics';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { Progress } from '../../components/Progress';
import { Skeleton } from '../../components/Skeleton';
import { 
  ArrowLeft,
  TrendingUp, 
  Users, 
  Coins, 
  BarChart3, 
  Eye,
  Heart,
  DollarSign,
  Calendar,
  Target,
  Activity
} from 'lucide-react';
import { getUserPlanBadge } from '../../helpers/UserPlanUtils';
import { isUserCreator, debugCreatorStatus } from '../../helpers/creatorStatusUtils';
import styles from './analytics.module.css';

export default function CreatorAnalyticsPage() {
  const router = useRouter();
  const auth = useAuth();
  const { user, userProfile, isLoading } = auth || {};
  const creatorId = userProfile?.id || user?.id || '';
  const { analytics, loading: analyticsLoading } = useCreatorAnalytics(creatorId);

  const planBadge = userProfile ? getUserPlanBadge(userProfile.plan) : null;

  if (isLoading || analyticsLoading) {
    return <AnalyticsPageSkeleton />;
  }

  if (!user) {
    return (
      <div className={styles.unauthorized}>
        <h1>Access Denied</h1>
        <p>Please log in to access analytics.</p>
      </div>
    );
  }

  // Check if user is a creator using centralized utility
  const isCreator = isUserCreator(user, userProfile);

  if (!isCreator) {
    return (
      <div className={styles.unauthorized}>
        <h1>Creator Access Required</h1>
        <p>You need to be a verified creator to access analytics.</p>
        <Button onClick={() => router.push('/settings')}>
          Apply for Creator Status
        </Button>
      </div>
    );
  }

  const stats = analytics?.stats || {
    totalRevenue: 0,
    monthlyRevenue: 0,
    totalTips: 0,
    profileViews: 0,
    activeSubscribers: 0,
    averageTipAmount: 0,
    growthRate: 0,
    totalPosts: 0,
    premiumPosts: 0
  };

  return (
    <div className={styles.container}>
      <Helmet>
        <title>Creator Analytics - SocialConnect Tip</title>
        <meta name="description" content="Detailed analytics for your creator profile on SocialConnect Tip" />
      </Helmet>

      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.headerLeft}>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => router.push('/creator-dashboard')}
              className={styles.backButton}
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Button>
            <div className={styles.titleSection}>
              <h1 className={styles.title}>Creator Analytics</h1>
              <div className={styles.creatorMeta}>
                {planBadge && (
                  <Badge 
                    variant={planBadge.variant}
                    className={userProfile?.plan === "elite" ? styles.eliteBadge : ""}
                  >
                    {planBadge.label}
                  </Badge>
                )}
                <span className={styles.creatorStatus}>Verified Creator</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.content}>
        {/* Overview Stats */}
        <div className={styles.statsGrid}>
          <StatCard
            title="Total Revenue"
            value={stats.totalRevenue}
            suffix="coins"
            icon={<Coins size={20} />}
            trend={stats.growthRate > 0 ? `+${stats.growthRate.toFixed(1)}%` : stats.growthRate < 0 ? `${stats.growthRate.toFixed(1)}%` : "0%"}
            className={styles.revenueCard}
          />
          <StatCard
            title="Monthly Revenue"
            value={stats.monthlyRevenue}
            suffix="coins"
            icon={<TrendingUp size={20} />}
            trend={stats.monthlyRevenue > 0 ? "Active" : "No activity"}
          />
          <StatCard
            title="Total Tips"
            value={stats.totalTips}
            icon={<Heart size={20} />}
            trend={stats.totalTips > 0 ? `${stats.totalTips} received` : "No tips yet"}
          />
          <StatCard
            title="Profile Views"
            value={stats.profileViews}
            icon={<Eye size={20} />}
            trend={stats.profileViews > 0 ? `${stats.profileViews.toLocaleString()} views` : "No views yet"}
          />
          <StatCard
            title="Active Subscribers"
            value={stats.activeSubscribers}
            icon={<Users size={20} />}
            trend={stats.activeSubscribers > 0 ? `${stats.activeSubscribers} active` : "No subscribers"}
          />
          <StatCard
            title="Average Tip"
            value={stats.averageTipAmount}
            suffix="coins"
            icon={<DollarSign size={20} />}
            trend={stats.averageTipAmount > 0 ? "Good engagement" : "No tips yet"}
          />
        </div>

        {/* Content Performance */}
        <div className={styles.performanceSection}>
          <div className={styles.performanceCard}>
            <h3 className={styles.performanceTitle}>
              <BarChart3 size={20} />
              Content Performance
            </h3>
            
            <div className={styles.performanceGrid}>
              <div className={styles.performanceItem}>
                <div className={styles.performanceHeader}>
                  <span className={styles.performanceLabel}>Total Posts</span>
                  <span className={styles.performanceValue}>{stats.totalPosts}</span>
                </div>
                <Progress value={100} className={styles.performanceProgress} />
              </div>
              
              <div className={styles.performanceItem}>
                <div className={styles.performanceHeader}>
                  <span className={styles.performanceLabel}>Premium Posts</span>
                  <span className={styles.performanceValue}>{stats.premiumPosts}</span>
                </div>
                <Progress value={stats.totalPosts > 0 ? (stats.premiumPosts / stats.totalPosts) * 100 : 0} className={styles.performanceProgress} />
              </div>
              
              <div className={styles.performanceItem}>
                <div className={styles.performanceHeader}>
                  <span className={styles.performanceLabel}>Premium Conversion</span>
                  <span className={styles.performanceValue}>
                    {stats.totalPosts > 0 ? ((stats.premiumPosts / stats.totalPosts) * 100).toFixed(1) : 0}%
                  </span>
                </div>
                <Progress value={stats.totalPosts > 0 ? (stats.premiumPosts / stats.totalPosts) * 100 : 0} className={styles.performanceProgress} />
              </div>
            </div>
          </div>
        </div>

        {/* Growth Metrics */}
        <div className={styles.growthSection}>
          <div className={styles.growthCard}>
            <h3 className={styles.growthTitle}>
              <Activity size={20} />
              Growth Metrics
            </h3>
            
            <div className={styles.growthGrid}>
              <div className={styles.growthItem}>
                <div className={styles.growthIcon}>
                  <Target size={24} />
                </div>
                <div className={styles.growthContent}>
                  <h4>Growth Rate</h4>
                  <p className={styles.growthValue}>
                    {stats.growthRate > 0 ? '+' : ''}{stats.growthRate.toFixed(1)}%
                  </p>
                  <p className={styles.growthDescription}>
                    {stats.growthRate > 0 ? 'Growing steadily' : stats.growthRate < 0 ? 'Needs attention' : 'Stable performance'}
                  </p>
                </div>
              </div>
              
              <div className={styles.growthItem}>
                <div className={styles.growthIcon}>
                  <Calendar size={24} />
                </div>
                <div className={styles.growthContent}>
                  <h4>Monthly Activity</h4>
                  <p className={styles.growthValue}>
                    {stats.monthlyRevenue > 0 ? 'Active' : 'Inactive'}
                  </p>
                  <p className={styles.growthDescription}>
                    {stats.monthlyRevenue > 0 ? 'Consistent revenue stream' : 'No recent activity'}
                  </p>
                </div>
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
const AnalyticsPageSkeleton = () => (
  <div className={styles.container}>
    <div className={styles.header}>
      <div className={styles.headerContent}>
        <Skeleton className={styles.backButtonSkeleton} />
        <Skeleton className={styles.titleSkeleton} />
      </div>
    </div>
    
    <div className={styles.content}>
      <div className={styles.statsGrid}>
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className={styles.statCardSkeleton} />
        ))}
      </div>
      
      <div className={styles.performanceSection}>
        <Skeleton className={styles.performanceSkeleton} />
      </div>
      
      <div className={styles.growthSection}>
        <Skeleton className={styles.growthSkeleton} />
      </div>
    </div>
  </div>
);
