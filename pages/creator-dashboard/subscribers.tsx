import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useRouter } from 'next/router';
import { useAuth } from '../../helpers/useAuth';
import { supabase } from '../../supabase/client';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { 
  ArrowLeft,
  Users, 
  Crown,
  DollarSign,
  Calendar,
  Search,
  Filter
} from 'lucide-react';
import { getUserPlanBadge } from '../../helpers/UserPlanUtils';
import styles from './subscribers.module.css';

export default function CreatorSubscribersPage() {
  const router = useRouter();
  const auth = useAuth();
  const { user, userProfile, isLoading } = auth || {};
  const [hasPosts, setHasPosts] = useState(false);
  const [postsLoading, setPostsLoading] = useState(true);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalSubscribers: 0,
    activeSubscribers: 0,
    monthlyRevenue: 0,
    avgSubscriptionValue: 0
  });
  const [subscribersLoading, setSubscribersLoading] = useState(true);

  // Check if user has existing posts
  useEffect(() => {
    const checkUserPosts = async () => {
      if (!userProfile?.id) return;
      
      try {
        const { data, error } = await supabase
          .from('posts')
          .select('id')
          .eq('user_id', userProfile.id)
          .limit(1);

        if (error) {
          console.error('Error checking user posts:', error);
          return;
        }

        setHasPosts(data && data.length > 0);
      } catch (error) {
        console.error('Error in checkUserPosts:', error);
      } finally {
        setPostsLoading(false);
      }
    };

    checkUserPosts();
  }, [userProfile?.id]);

  // Fetch real subscriber data
  useEffect(() => {
    const fetchSubscribers = async () => {
      if (!userProfile?.id) return;
      
      try {
        // Fetch subscriptions with subscriber profile data
        const { data: subscriptions, error } = await supabase
          .from('subscriptions')
          .select(`
            id,
            subscriber_id,
            price,
            status,
            started_at,
            profiles!subscriber_id (
              id,
              username,
              display_name,
              email,
              avatar_url,
              plan
            )
          `)
          .eq('creator_id', userProfile.id)
          .order('started_at', { ascending: false });

        if (error) {
          console.error('Error fetching subscribers:', error);
          return;
        }

        // Transform subscription data
        const transformedSubscribers = (subscriptions || []).map(sub => {
          const profile = Array.isArray((sub as any).profiles) ? (sub as any).profiles[0] : (sub as any).profiles;
          return {
            id: (sub as any).id,
            subscriberId: (sub as any).subscriber_id,
            username: (profile as any)?.username || 'Unknown',
            displayName: (profile as any)?.display_name || 'Unknown User',
            email: (profile as any)?.email || '',
            avatarUrl: (profile as any)?.avatar_url || '',
            plan: (profile as any)?.plan || 'free',
            monthlyPrice: (sub as any).price,
            status: (sub as any).status,
            subscriptionDate: (sub as any).started_at
          };
        });

        setSubscribers(transformedSubscribers);

        // Calculate real stats
        const activeSubscriptions = transformedSubscribers.filter(sub => sub.status === 'active');
        const totalRevenue = activeSubscriptions.reduce((sum, sub) => sum + sub.monthlyPrice, 0);
        const avgValue = activeSubscriptions.length > 0 ? totalRevenue / activeSubscriptions.length : 0;

        setStats({
          totalSubscribers: transformedSubscribers.length,
          activeSubscribers: activeSubscriptions.length,
          monthlyRevenue: totalRevenue,
          avgSubscriptionValue: avgValue
        });

      } catch (error) {
        console.error('Error in fetchSubscribers:', error);
      } finally {
        setSubscribersLoading(false);
      }
    };

    fetchSubscribers();
  }, [userProfile?.id]);

  // Show loading state
  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.loadingSkeleton} />
        </div>
        <div className={styles.content}>
          <div className={styles.loadingSkeleton} />
        </div>
      </div>
    );
  }

  // Check if user is logged in
  if (!user) {
    return (
      <div className={styles.unauthorized}>
        <h1>Access Denied</h1>
        <p>Please log in to access subscriber management.</p>
        <Button onClick={() => router.push('/login')}>
          Log In
        </Button>
      </div>
    );
  }

  // Check if user has a profile
  if (!userProfile) {
    return (
      <div className={styles.unauthorized}>
        <h1>Profile Required</h1>
        <p>Please complete your profile to access subscriber management.</p>
        <Button onClick={() => router.push('/settings')}>
          Complete Profile
        </Button>
      </div>
    );
  }

  // Simple creator check - if user has elite plan or is marked as creator
  const isCreator = userProfile.plan === 'elite' || userProfile.is_creator === true || userProfile.creator_mode_status === 'approved';

  console.log('🔍 Simple Creator Check:', {
    plan: userProfile.plan,
    is_creator: userProfile.is_creator,
    creator_mode_status: userProfile.creator_mode_status,
    isCreator: isCreator
  });

  if (!isCreator) {
    return (
      <div className={styles.unauthorized}>
        <Crown size={48} className={styles.unauthorizedIcon} />
        <h1>Creator Access Required</h1>
        <p>You need to be a verified creator to manage subscribers.</p>
        <Button onClick={() => router.push('/settings')}>
          Apply for Creator Status
        </Button>
      </div>
    );
  }

  const planBadge = getUserPlanBadge(userProfile.plan);

  return (
    <div className={styles.container}>
      <Helmet>
        <title>Manage Subscribers - SocialConnect Tip</title>
        <meta name="description" content="Manage your subscribers and track subscription analytics on SocialConnect Tip" />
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
              <h1 className={styles.title}>Manage Subscribers</h1>
              <div className={styles.creatorMeta}>
                {planBadge && (
                  <Badge 
                    variant={planBadge.variant}
                    className={userProfile.plan === "elite" ? styles.eliteBadge : ""}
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
        {/* Stats Section */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statHeader}>
              <Users size={20} className={styles.statIcon} />
              <span>Total Subscribers</span>
            </div>
            <div className={styles.statValue}>
              {subscribersLoading ? '...' : stats.totalSubscribers}
            </div>
            <div className={styles.statChange}>
              {subscribersLoading ? 'Loading...' : `${stats.activeSubscribers} active`}
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statHeader}>
              <DollarSign size={20} className={styles.statIcon} />
              <span>Monthly Revenue</span>
            </div>
            <div className={styles.statValue}>
              {subscribersLoading ? '...' : `£${stats.monthlyRevenue.toFixed(2)}`}
            </div>
            <div className={styles.statChange}>
              {subscribersLoading ? 'Loading...' : `£${stats.avgSubscriptionValue.toFixed(2)} avg`}
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statHeader}>
              <Calendar size={20} className={styles.statIcon} />
              <span>Active Subscriptions</span>
            </div>
            <div className={styles.statValue}>
              {subscribersLoading ? '...' : stats.activeSubscribers}
            </div>
            <div className={styles.statChange}>
              {subscribersLoading ? 'Loading...' : `${stats.totalSubscribers - stats.activeSubscribers} inactive`}
            </div>
          </div>
        </div>

        {/* Subscribers Section */}
        <div className={styles.subscribersSection}>
          <div className={styles.sectionHeader}>
            <h2>Subscribers</h2>
            <div className={styles.controls}>
              <div className={styles.searchBox}>
                <Search size={16} />
                <input 
                  type="text" 
                  placeholder="Search subscribers..." 
                  className={styles.searchInput}
                />
              </div>
              <Button variant="outline" size="sm">
                <Filter size={16} />
                Filter
              </Button>
            </div>
          </div>

          {/* Subscribers List or Empty State */}
          {subscribersLoading ? (
            <div className={styles.loadingState}>
              <div className={styles.loadingSkeleton} />
              <p>Loading subscribers...</p>
            </div>
          ) : subscribers.length > 0 ? (
            <div className={styles.subscribersList}>
              {subscribers.map((subscriber) => (
                <div key={subscriber.id} className={styles.subscriberCard}>
                  <div className={styles.subscriberInfo}>
                    <div className={styles.subscriberAvatar}>
                      {subscriber.avatarUrl ? (
                        <img src={subscriber.avatarUrl} alt={subscriber.displayName} />
                      ) : (
                        <div className={styles.avatarPlaceholder}>
                          {subscriber.displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className={styles.subscriberDetails}>
                      <h4>{subscriber.displayName}</h4>
                      <p>@{subscriber.username}</p>
                      <div className={styles.subscriberMeta}>
                        <Badge variant={subscriber.status === 'active' ? 'default' : 'secondary'}>
                          {subscriber.status}
                        </Badge>
                        <span className={styles.subscriptionPrice}>£{subscriber.monthlyPrice}/month</span>
                      </div>
                    </div>
                  </div>
                  <div className={styles.subscriberActions}>
                    <Button variant="outline" size="sm">
                      View Profile
                    </Button>
                    <Button variant="outline" size="sm">
                      Message
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <Users size={48} className={styles.emptyIcon} />
              <h3>No Subscribers Yet</h3>
              {postsLoading ? (
                <p>Checking your content...</p>
              ) : hasPosts ? (
                <>
                  <p>You have great content but no subscribers yet. Keep creating and promoting your posts to attract subscribers.</p>
                  <div className={styles.emptyActions}>
                    <Button onClick={() => router.push('/post/new')}>
                      Create New Post
                    </Button>
                    <Button variant="outline" onClick={() => router.push('/settings')}>
                      Update Your Profile
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p>Start creating content to attract subscribers. Share valuable posts and engage with your audience to build a following.</p>
                  <div className={styles.emptyActions}>
                    <Button onClick={() => router.push('/post/new')}>
                      Create Your First Post
                    </Button>
                    <Button variant="outline" onClick={() => router.push('/settings')}>
                      Update Your Profile
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}