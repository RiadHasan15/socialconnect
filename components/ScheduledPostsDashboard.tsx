"use client";

import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Percent, Tag, AlertCircle, CheckCircle, X, Play, Pause, Trash2, Edit } from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { Card } from './Card';
import { toast } from 'sonner';
import { PremiumSchedulingService, ScheduledPost, TimeLimitedOffer } from '../helpers/premiumSchedulingService';
import { useAuth } from '../helpers/useAuth';
import styles from './ScheduledPostsDashboard.module.css';

interface ScheduledPostsDashboardProps {
  onClose?: () => void;
  className?: string;
}

export const ScheduledPostsDashboard: React.FC<ScheduledPostsDashboardProps> = ({
  onClose,
  className = ""
}) => {
  const { user } = useAuth();
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [activeOffers, setActiveOffers] = useState<TimeLimitedOffer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'scheduled' | 'offers'>('scheduled');

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      // Load scheduled posts
      const scheduledResult = await PremiumSchedulingService.getScheduledPosts(user.id);
      if (scheduledResult.success && scheduledResult.scheduledPosts) {
        setScheduledPosts(scheduledResult.scheduledPosts);
      }

      // Load active offers
      const offersResult = await PremiumSchedulingService.getActiveOffers(user.id);
      if (offersResult.success && offersResult.offers) {
        setActiveOffers(offersResult.offers);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load scheduled posts and offers');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelScheduledPost = async (postId: string) => {
    if (!user) return;
    
    setIsProcessing(true);
    try {
      const result = await PremiumSchedulingService.cancelScheduledPost(postId, user.id);
      if (result.success) {
        toast.success('Scheduled post cancelled');
        loadData(); // Reload data
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error cancelling scheduled post:', error);
      toast.error('Failed to cancel scheduled post');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelOffer = async (offerId: string) => {
    if (!user) return;
    
    setIsProcessing(true);
    try {
      const result = await PremiumSchedulingService.cancelOffer(offerId, user.id);
      if (result.success) {
        toast.success('Time-limited offer cancelled');
        loadData(); // Reload data
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error cancelling offer:', error);
      toast.error('Failed to cancel offer');
    } finally {
      setIsProcessing(false);
    }
  };

  const getOfferBadgeColor = (type: string) => {
    switch (type) {
      case 'early_bird': return 'bg-green-100 text-green-800';
      case 'flash_sale': return 'bg-red-100 text-red-800';
      case 'limited_time': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getOfferIcon = (type: string) => {
    switch (type) {
      case 'early_bird': return '🐦';
      case 'flash_sale': return '⚡';
      case 'limited_time': return '⏰';
      default: return '💰';
    }
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getTimeUntil = (dateString: string) => {
    const now = new Date();
    const target = new Date(dateString);
    const diff = target.getTime() - now.getTime();
    
    if (diff <= 0) return 'Now';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  if (isLoading) {
    return (
      <div className={`${styles.container} ${className}`}>
        <div className={styles.loading}>
          <div className={styles.spinner} />
          <p>Loading scheduled posts and offers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.container} ${className}`}>
      <div className={styles.header}>
        <h2 className={styles.title}>Scheduled Posts & Offers</h2>
        {onClose && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className={styles.closeButton}
          >
            <X size={16} />
          </Button>
        )}
      </div>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === 'scheduled' ? styles.active : ''}`}
          onClick={() => setActiveTab('scheduled')}
        >
          <Calendar size={16} />
          Scheduled Posts ({scheduledPosts.length})
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'offers' ? styles.active : ''}`}
          onClick={() => setActiveTab('offers')}
        >
          <Tag size={16} />
          Active Offers ({activeOffers.length})
        </button>
      </div>

      <div className={styles.content}>
        {activeTab === 'scheduled' && (
          <div className={styles.section}>
            {scheduledPosts.length === 0 ? (
              <div className={styles.emptyState}>
                <Calendar size={48} className={styles.emptyIcon} />
                <h3>No Scheduled Posts</h3>
                <p>You don't have any posts scheduled for publication.</p>
              </div>
            ) : (
              <div className={styles.postsList}>
                {scheduledPosts.map((scheduledPost) => (
                  <Card key={scheduledPost.id} className={styles.postCard}>
                    <div className={styles.postHeader}>
                      <div className={styles.postInfo}>
                        <h4 className={styles.postTitle}>
                          {scheduledPost.posts?.caption?.substring(0, 50) || 'Untitled Post'}
                          {scheduledPost.posts?.caption?.length > 50 && '...'}
                        </h4>
                        <div className={styles.postMeta}>
                          <span className={styles.scheduledTime}>
                            <Clock size={14} />
                            {formatDateTime(scheduledPost.scheduled_at)}
                          </span>
                          <span className={styles.timeUntil}>
                            {getTimeUntil(scheduledPost.scheduled_at)}
                          </span>
                        </div>
                      </div>
                      <div className={styles.postActions}>
                        <Badge 
                          variant={scheduledPost.status === 'pending' ? 'default' : 'secondary'}
                          className={styles.statusBadge}
                        >
                          {scheduledPost.status}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCancelScheduledPost(scheduledPost.post_id)}
                          disabled={isProcessing || scheduledPost.status !== 'pending'}
                          className={styles.cancelButton}
                        >
                          <X size={14} />
                          Cancel
                        </Button>
                      </div>
                    </div>
                    {scheduledPost.posts?.pay_per_post_price && (
                      <div className={styles.priceInfo}>
                        <span className={styles.priceLabel}>Price:</span>
                        <span className={styles.price}>£{scheduledPost.posts.pay_per_post_price.toFixed(2)}</span>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'offers' && (
          <div className={styles.section}>
            {activeOffers.length === 0 ? (
              <div className={styles.emptyState}>
                <Tag size={48} className={styles.emptyIcon} />
                <h3>No Active Offers</h3>
                <p>You don't have any time-limited offers running.</p>
              </div>
            ) : (
              <div className={styles.offersList}>
                {activeOffers.map((offer) => (
                  <Card key={offer.id} className={styles.offerCard}>
                    <div className={styles.offerHeader}>
                      <div className={styles.offerInfo}>
                        <h4 className={styles.offerTitle}>
                          {offer.posts?.caption?.substring(0, 50) || 'Untitled Post'}
                          {offer.posts?.caption?.length > 50 && '...'}
                        </h4>
                        <div className={styles.offerMeta}>
                          <Badge className={`${styles.offerBadge} ${getOfferBadgeColor(offer.offer_type)}`}>
                            {getOfferIcon(offer.offer_type)} {offer.offer_type.replace('_', ' ')}
                          </Badge>
                          <span className={styles.discount}>
                            {offer.discount_percentage}% OFF
                          </span>
                        </div>
                      </div>
                      <div className={styles.offerActions}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCancelOffer(offer.id)}
                          disabled={isProcessing}
                          className={styles.cancelButton}
                        >
                          <X size={14} />
                          Cancel
                        </Button>
                      </div>
                    </div>
                    
                    <div className={styles.offerDetails}>
                      <div className={styles.priceRow}>
                        <span className={styles.priceLabel}>Original Price:</span>
                        <span className={styles.originalPrice}>£{offer.original_price.toFixed(2)}</span>
                      </div>
                      <div className={styles.priceRow}>
                        <span className={styles.priceLabel}>Discounted Price:</span>
                        <span className={styles.discountedPrice}>£{offer.discounted_price.toFixed(2)}</span>
                      </div>
                      <div className={styles.priceRow}>
                        <span className={styles.priceLabel}>Savings:</span>
                        <span className={styles.savings}>£{(offer.original_price - offer.discounted_price).toFixed(2)}</span>
                      </div>
                    </div>

                    <div className={styles.offerStats}>
                      <div className={styles.stat}>
                        <span className={styles.statLabel}>Purchases:</span>
                        <span className={styles.statValue}>{offer.purchases_count}</span>
                      </div>
                      <div className={styles.stat}>
                        <span className={styles.statLabel}>Revenue:</span>
                        <span className={styles.statValue}>£{offer.revenue_generated.toFixed(2)}</span>
                      </div>
                      <div className={styles.stat}>
                        <span className={styles.statLabel}>Ends:</span>
                        <span className={styles.statValue}>{getTimeUntil(offer.ends_at)}</span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
