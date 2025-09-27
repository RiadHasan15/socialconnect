import React, { useState, useEffect } from 'react';
import { useAuth } from '../helpers/useAuth';
import { SubscriptionDataService } from '../helpers/supabaseDataServices';
import { isUserCreator } from '../helpers/creatorStatusUtils';
import { SubscriberManagement } from './SubscriberManagement';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './Tabs';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { Button } from './Button';
import { Badge } from './Badge';
import { formatDisplayCurrency } from '../helpers/currencyUtils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from './Dialog';
import { toast } from 'sonner';
import {
  Users,
  DollarSign,
  Calendar,
  TrendingUp,
  XCircle,
  Loader2,
  Crown,
  Eye,
  EyeOff,
  Settings,
} from 'lucide-react';
import styles from './SubscriptionManager.module.css';

interface UserSubscription {
  id: string;
  creatorId: string;
  creatorUsername: string;
  creatorDisplayName: string;
  creatorAvatarUrl: string;
  subscriptionDate: string;
  expiryDate: string;
  monthlyPrice: number;
  status: 'active' | 'cancelled' | 'paused';
  totalSpent: number;
}

const UserSubscriptions = () => {
  const auth = useAuth();
  const user = auth?.user;
  const userProfile = auth?.userProfile;
  const unsubscribeFromCreator = auth?.unsubscribeFromCreator;
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState<UserSubscription | null>(null);

  useEffect(() => {
    if (user) {
      loadSubscriptions();
    }
  }, [user]);

  const loadSubscriptions = async () => {
    if (!user?.id) return;
    try {
      setIsLoading(true);
      const subscriptionsData = await SubscriptionDataService.getUserSubscriptions(user.id);
      
      // Transform the data to match our interface
      const transformedSubs = subscriptionsData.map(sub => ({
        id: sub.id,
        creatorId: sub.creator_id,
        creatorUsername: sub.profiles?.username || 'Unknown',
        creatorDisplayName: sub.profiles?.display_name || 'Unknown',
        creatorAvatarUrl: sub.profiles?.avatar_url || '',
        subscriptionDate: sub.start_date,
        expiryDate: sub.end_date,
        monthlyPrice: sub.monthly_price,
        status: sub.status,
        totalSpent: sub.total_spent || sub.monthly_price
      }));
      
      setSubscriptions(transformedSubs);
    } catch (error) {
      console.error('Error loading subscriptions:', error);
      toast.error('Failed to load subscriptions');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelClick = (subscription: UserSubscription) => {
    setSelectedSubscription(subscription);
    setShowConfirmDialog(true);
  };

  const handleConfirmCancel = async () => {
    if (!selectedSubscription || !unsubscribeFromCreator) return;

    setIsCancelling(selectedSubscription.creatorId);
    try {
      const result = await unsubscribeFromCreator(selectedSubscription.creatorId);
      if (result.success) {
        toast.success(result.message);
        // Update local state to reflect cancellation
        setSubscriptions(prev => 
          prev.map(sub => 
            sub.creatorId === selectedSubscription.creatorId 
              ? { ...sub, status: 'cancelled' as const }
              : sub
          )
        );
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Cancellation failed', error);
      toast.error('An unexpected error occurred.');
    } finally {
      setIsCancelling(null);
      setShowConfirmDialog(false);
      setSelectedSubscription(null);
    }
  };

  const getInitials = (name: string) => name.split(' ').map((n) => n[0]).join('').toUpperCase();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="default" className={styles.activeBadge}>Active</Badge>;
      case 'cancelled':
        return <Badge variant="destructive" className={styles.cancelledBadge}>Cancelled</Badge>;
      case 'paused':
        return <Badge variant="secondary" className={styles.pausedBadge}>Paused</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className={styles.loadingState}>
        <Loader2 className={styles.spinner} />
        <p>Loading your subscriptions...</p>
      </div>
    );
  }

  if (!user || subscriptions.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Crown className={styles.emptyIcon} />
        <h3 className={styles.emptyTitle}>No Active Subscriptions</h3>
        <p className={styles.emptyText}>
          Support your favorite creators to see their exclusive content.
        </p>
        <Button variant="link">Explore Creators</Button>
      </div>
    );
  }

  return (
    <div className={styles.subscriptionList}>
      {subscriptions.map((sub) => (
        <div key={sub.id} className={styles.subscriptionCard}>
          <div className={styles.cardHeader}>
            <Avatar>
              {sub.creatorAvatarUrl ? (
                <AvatarImage src={sub.creatorAvatarUrl} alt={sub.creatorDisplayName} />
              ) : (
                <AvatarFallback>{getInitials(sub.creatorDisplayName || sub.creatorUsername)}</AvatarFallback>
              )}
            </Avatar>
            <div className={styles.creatorDetails}>
              <div className={styles.creatorName}>
                <span className={styles.displayName}>{sub.creatorDisplayName}</span>
                <span className={styles.username}>@{sub.creatorUsername}</span>
              </div>
              <div className={styles.creatorMeta}>
                <span className={styles.price}>£{sub.monthlyPrice.toFixed(2)}/month</span>
                {getStatusBadge(sub.status)}
              </div>
            </div>
          </div>
          <div className={styles.cardBody}>
            <div className={styles.infoRow}>
              <Calendar size={16} />
              <span>Started: {formatDate(sub.subscriptionDate)}</span>
            </div>
            <div className={styles.infoRow}>
              <DollarSign size={16} />
              <span>Total spent: {formatDisplayCurrency(sub.totalSpent)}</span>
            </div>
            {sub.status === 'active' && (
              <div className={styles.infoRow}>
                <Calendar size={16} />
                <span>Next billing: {formatDate(sub.expiryDate)}</span>
              </div>
            )}
          </div>
          <div className={styles.cardFooter}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.href = `/creator/${sub.creatorUsername}`}
              className={styles.viewButton}
            >
              <Eye size={16} />
              View Profile
            </Button>
            
            {sub.status === 'active' && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleCancelClick(sub)}
                disabled={isCancelling === sub.creatorId}
              >
                {isCancelling === sub.creatorId ? (
                  <Loader2 className={styles.loaderIcon} size={16} />
                ) : (
                  <XCircle size={16} />
                )}
                Cancel
              </Button>
            )}
          </div>
        </div>
      ))}
      {selectedSubscription && (
        <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancel Subscription?</DialogTitle>
              <DialogDescription>
                Are you sure you want to cancel your subscription to @{selectedSubscription.creatorUsername}? You will lose access to their premium content at the end of your current billing cycle.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
                Keep Subscription
              </Button>
              <Button variant="destructive" onClick={handleConfirmCancel}>
                Confirm Cancellation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

const CreatorDashboard = () => {
  const auth = useAuth();
  const user = auth?.user;
  const userProfile = auth?.userProfile;

  if (!user || !isUserCreator(user, userProfile)) {
    return <p>You are not a creator.</p>;
  }

  // Dummy data for analytics
  const totalSubscribers = Math.round((userProfile?.subscription_revenue || 0) / (userProfile?.monthly_subscription_price || 9.99));
  const monthlyChange = 15; // Dummy percentage

  return (
    <div className={styles.dashboard}>
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statHeader}>
            <Users className={styles.statIcon} />
            <h4 className={styles.statTitle}>Total Subscribers</h4>
          </div>
          <p className={styles.statValue}>{totalSubscribers}</p>
          <p className={styles.statChange}>
            <TrendingUp size={14} /> {monthlyChange}% this month
          </p>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statHeader}>
            <DollarSign className={styles.statIcon} />
            <h4 className={styles.statTitle}>Monthly Revenue</h4>
          </div>
          <p className={styles.statValue}>£{(userProfile?.subscription_revenue || 0).toFixed(2)}</p>
          <p className={styles.statChange}>from {totalSubscribers} subscribers</p>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statHeader}>
            <DollarSign className={styles.statIcon} />
            <h4 className={styles.statTitle}>Your Price</h4>
          </div>
          <p className={styles.statValue}>£{(userProfile?.monthly_subscription_price || 0).toFixed(2)}</p>
          <Button variant="outline" size="sm" className={styles.editButton}>Edit Price</Button>
        </div>
      </div>
      <div className={styles.subscriberListSection}>
        <h3 className={styles.sectionTitle}>Recent Subscribers</h3>
        <p className={styles.comingSoonText}>Subscriber list coming soon!</p>
      </div>
    </div>
  );
};

export const SubscriptionManager = () => {
  const auth = useAuth();
  const user = auth?.user;
  const userProfile = auth?.userProfile;

  return (
    <div className={styles.managerContainer}>
      <Tabs defaultValue="subscriptions" className={styles.tabs}>
        <TabsList>
          <TabsTrigger value="subscriptions">My Subscriptions</TabsTrigger>
          {isUserCreator(user ?? null, userProfile) && <TabsTrigger value="dashboard">Creator Dashboard</TabsTrigger>}
          {isUserCreator(user ?? null, userProfile) && <TabsTrigger value="subscribers">Subscriber Management</TabsTrigger>}
        </TabsList>
        <TabsContent value="subscriptions" className={styles.tabContent}>
          <UserSubscriptions />
        </TabsContent>
        {isUserCreator(user ?? null, userProfile) && (
          <TabsContent value="dashboard" className={styles.tabContent}>
            <CreatorDashboard />
          </TabsContent>
        )}
        {isUserCreator(user ?? null, userProfile) && (
          <TabsContent value="subscribers" className={styles.tabContent}>
            <SubscriberManagement />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};
