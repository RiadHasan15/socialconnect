import React, { useState } from 'react';
import { useAuth } from '../helpers/useAuth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './Tabs';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { Button } from './Button';
import { Badge } from './Badge';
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
} from 'lucide-react';
import styles from './SubscriptionManager.module.css';

interface UserSubscription {
  creatorId: number;
  creatorUsername: string;
  subscriptionDate: Date;
  expiryDate: Date;
  monthlyPrice: number;
}

const UserSubscriptions = () => {
  const { user, unsubscribeFromCreator } = useAuth();
  const [isCancelling, setIsCancelling] = useState<number | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState<UserSubscription | null>(null);

  const handleCancelClick = (subscription: UserSubscription) => {
    setSelectedSubscription(subscription);
    setShowConfirmDialog(true);
  };

  const handleConfirmCancel = async () => {
    if (!selectedSubscription) return;

    setIsCancelling(selectedSubscription.creatorId);
    try {
      const result = await unsubscribeFromCreator(selectedSubscription.creatorId);
      if (result.success) {
        toast.success(result.message);
        // In a real app, we would invalidate a query to refetch subscriptions.
        // For this dummy setup, we rely on a page refresh or state management.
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

  if (!user || user.activeSubscriptions.length === 0) {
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
      {user.activeSubscriptions.map((sub) => (
        <div key={sub.creatorId} className={styles.subscriptionCard}>
          <div className={styles.cardHeader}>
            <Avatar>
              {/* In a real app, we'd fetch the creator's avatar URL */}
              <AvatarFallback>{getInitials(sub.creatorUsername)}</AvatarFallback>
            </Avatar>
            <div className={styles.creatorDetails}>
              <span className={styles.creatorName}>@{sub.creatorUsername}</span>
              <span className={styles.price}>${sub.monthlyPrice.toFixed(2)}/month</span>
            </div>
          </div>
          <div className={styles.cardBody}>
            <div className={styles.infoRow}>
              <Calendar size={16} />
              <span>Renews on: {new Date(sub.expiryDate).toLocaleDateString()}</span>
            </div>
          </div>
          <div className={styles.cardFooter}>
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
  const { user } = useAuth();

  if (!user || !user.isCreator) {
    return <p>You are not a creator.</p>;
  }

  // Dummy data for analytics
  const totalSubscribers = Math.round((user.subscriptionRevenue || 0) / (user.monthlySubscriptionPrice || 9.99));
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
          <p className={styles.statValue}>${(user.subscriptionRevenue || 0).toFixed(2)}</p>
          <p className={styles.statChange}>from {totalSubscribers} subscribers</p>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statHeader}>
            <DollarSign className={styles.statIcon} />
            <h4 className={styles.statTitle}>Your Price</h4>
          </div>
          <p className={styles.statValue}>${(user.monthlySubscriptionPrice || 0).toFixed(2)}</p>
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
  const { user } = useAuth();

  return (
    <div className={styles.managerContainer}>
      <Tabs defaultValue="subscriptions" className={styles.tabs}>
        <TabsList>
          <TabsTrigger value="subscriptions">My Subscriptions</TabsTrigger>
          {user?.isCreator && <TabsTrigger value="dashboard">Creator Dashboard</TabsTrigger>}
        </TabsList>
        <TabsContent value="subscriptions" className={styles.tabContent}>
          <UserSubscriptions />
        </TabsContent>
        {user?.isCreator && (
          <TabsContent value="dashboard" className={styles.tabContent}>
            <CreatorDashboard />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};