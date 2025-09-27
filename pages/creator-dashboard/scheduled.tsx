import React from 'react';
import { Helmet } from 'react-helmet';
import { useRouter } from 'next/router';
import { useAuth } from '../../helpers/useAuth';
import { ScheduledPostsDashboard } from '../../components/ScheduledPostsDashboard';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { 
  ArrowLeft,
  Calendar, 
  Crown
} from 'lucide-react';
import { getUserPlanBadge } from '../../helpers/UserPlanUtils';
import { isUserCreator, debugCreatorStatus } from '../../helpers/creatorStatusUtils';
import styles from './scheduled.module.css';

export default function CreatorScheduledPage() {
  const router = useRouter();
  const auth = useAuth();
  const { user, userProfile, isLoading } = auth || {};

  const planBadge = userProfile ? getUserPlanBadge(userProfile.plan) : null;

  if (isLoading) {
    return <ScheduledPageSkeleton />;
  }

  if (!user) {
    return (
      <div className={styles.unauthorized}>
        <h1>Access Denied</h1>
        <p>Please log in to access scheduled posts.</p>
      </div>
    );
  }

  // Check if user is a creator using centralized utility
  const isCreator = isUserCreator(user, userProfile);

  if (!isCreator) {
    return (
      <div className={styles.unauthorized}>
        <Crown size={48} className={styles.unauthorizedIcon} />
        <h1>Creator Access Required</h1>
        <p>You need to be a verified creator to manage scheduled posts.</p>
        <Button onClick={() => router.push('/settings')}>
          Apply for Creator Status
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Helmet>
        <title>Scheduled Posts - SocialConnect Tip</title>
        <meta name="description" content="Manage your scheduled posts and time-limited offers on SocialConnect Tip" />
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
              <h1 className={styles.title}>Scheduled Posts</h1>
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
        <ScheduledPostsDashboard />
      </div>
    </div>
  );
}

// Loading Skeleton
const ScheduledPageSkeleton = () => (
  <div className={styles.container}>
    <div className={styles.header}>
      <div className={styles.headerContent}>
        <div className={styles.headerLeft}>
          <div className={styles.backButtonSkeleton} />
          <div className={styles.titleSkeleton} />
        </div>
      </div>
    </div>
    
    <div className={styles.content}>
      <div className={styles.scheduledSkeleton} />
    </div>
  </div>
);
