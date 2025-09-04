import React from 'react';
import { useRouter } from 'next/router';
import { 
  TrendingUp, 
  Eye, 
  Unlock, 
  DollarSign, 
  Star, 
  Crown,
  Calendar,
  BarChart3
} from 'lucide-react';
import { PremiumPostAnalytics as PremiumPostAnalyticsType } from '../helpers/creatorAnalyticsService';
import { Badge } from './Badge';
import { Button } from './Button';
import styles from './PremiumPostAnalytics.module.css';

interface PremiumPostAnalyticsProps {
  analytics: PremiumPostAnalyticsType[];
  loading?: boolean;
}

export const PremiumPostAnalytics: React.FC<PremiumPostAnalyticsProps> = ({ 
  analytics, 
  loading = false 
}) => {
  const router = useRouter();
  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>
            <BarChart3 size={20} />
            Premium Post Analytics
          </h3>
        </div>
        <div className={styles.loading}>
          <div className={styles.skeleton}></div>
          <div className={styles.skeleton}></div>
          <div className={styles.skeleton}></div>
        </div>
      </div>
    );
  }

  if (!analytics || analytics.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>
            <BarChart3 size={20} />
            Premium Post Analytics
          </h3>
        </div>
        <div className={styles.emptyState}>
          <Star size={48} className={styles.emptyIcon} />
          <h4>No Premium Posts Yet</h4>
          <p>Create your first premium post to start tracking analytics and earning revenue.</p>
          <Button variant="outline" onClick={() => window.location.href = '/post/new'}>
            Create Premium Post
          </Button>
        </div>
      </div>
    );
  }

  // Calculate summary stats
  const totalViews = analytics.reduce((sum, post) => sum + post.views, 0);
  const totalUnlocks = analytics.reduce((sum, post) => sum + post.unlocks, 0);
  const totalRevenue = analytics.reduce((sum, post) => sum + post.revenue, 0);
  const averageUnlockRate = totalViews > 0 ? (totalUnlocks / totalViews) * 100 : 0;

  // Sort posts by revenue (highest first)
  const sortedAnalytics = [...analytics].sort((a, b) => b.revenue - a.revenue);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          <BarChart3 size={20} />
          Premium Post Analytics
        </h3>
        <div className={styles.summaryStats}>
          <div className={styles.summaryStat}>
            <Eye size={16} />
            <span>{totalViews.toLocaleString()} views</span>
          </div>
          <div className={styles.summaryStat}>
            <Unlock size={16} />
            <span>{totalUnlocks.toLocaleString()} unlocks</span>
          </div>
          <div className={styles.summaryStat}>
            <DollarSign size={16} />
            <span>£{totalRevenue.toLocaleString()} coins</span>
          </div>
          <div className={styles.summaryStat}>
            <TrendingUp size={16} />
            <span>{averageUnlockRate.toFixed(1)}% rate</span>
          </div>
        </div>
      </div>

      <div className={styles.postsList}>
        {sortedAnalytics.map((post) => (
          <div key={post.postId} className={styles.postCard}>
            <div className={styles.postHeader}>
              <div className={styles.postInfo}>
                <div className={styles.postTitle}>
                  {post.caption.length > 60 
                    ? `${post.caption.substring(0, 60)}...` 
                    : post.caption || 'Untitled Post'
                  }
                </div>
                <div className={styles.postMeta}>
                  <Calendar size={12} />
                  <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                  <Badge 
                    variant={post.contentType === 'pay-per-post' ? 'outline' : 'secondary'}
                    className={styles.contentTypeBadge}
                  >
                    {post.contentType === 'pay-per-post' ? (
                      <>
                        <Star size={10} />
                        £{post.price?.toFixed(2)}
                      </>
                    ) : (
                      <>
                        <Crown size={10} />
                        Subscription
                      </>
                    )}
                  </Badge>
                </div>
              </div>
              {post.mediaUrl && (
                <div className={styles.postThumbnail}>
                  <img src={post.mediaUrl} alt="Post thumbnail" />
                </div>
              )}
            </div>

            <div className={styles.postMetrics}>
              <div className={styles.metric}>
                <div className={styles.metricIcon}>
                  <Eye size={14} />
                </div>
                <div className={styles.metricContent}>
                  <div className={styles.metricValue}>{post.views.toLocaleString()}</div>
                  <div className={styles.metricLabel}>Views</div>
                </div>
              </div>

              <div className={styles.metric}>
                <div className={styles.metricIcon}>
                  <Unlock size={14} />
                </div>
                <div className={styles.metricContent}>
                  <div className={styles.metricValue}>{post.unlocks.toLocaleString()}</div>
                  <div className={styles.metricLabel}>Unlocks</div>
                </div>
              </div>

              <div className={styles.metric}>
                <div className={styles.metricIcon}>
                  <TrendingUp size={14} />
                </div>
                <div className={styles.metricContent}>
                  <div className={styles.metricValue}>{post.unlockRate.toFixed(1)}%</div>
                  <div className={styles.metricLabel}>Unlock Rate</div>
                </div>
              </div>

              <div className={styles.metric}>
                <div className={styles.metricIcon}>
                  <DollarSign size={14} />
                </div>
                <div className={styles.metricContent}>
                  <div className={styles.metricValue}>£{post.revenue.toLocaleString()}</div>
                  <div className={styles.metricLabel}>Revenue (coins)</div>
                </div>
              </div>
            </div>

            <div className={styles.postActions}>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => router.push(`/post/edit/${post.postId}`)}
              >
                Edit
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
