import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { Switch } from './Switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './Dialog';
import { Badge } from './Badge';
import { Avatar, AvatarFallback, AvatarImage } from './Avatar';
import { 
  Users, 
  DollarSign, 
  Crown, 
  Settings, 
  TrendingUp,
  Search,
  Filter,
  Edit,
  Trash2,
  Plus,
  CheckCircle,
  XCircle,
  Calendar,
  CreditCard
} from 'lucide-react';
import { toast } from 'sonner';
import supabase from '../utils/supabase/client';
import styles from './AdminSubscriptionManagement.module.css';

interface Subscription {
  id: string;
  creator_id: string;
  subscriber_id: string;
  price: number;
  status: 'active' | 'cancelled' | 'expired';
  billing_cycle: string;
  stripe_subscription_id?: string;
  started_at: string;
  ends_at?: string;
  cancelled_at?: string;
  created_at: string;
  creator: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
    monthly_subscription_price?: number;
  };
  subscriber: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}

interface CreatorSettings {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  monthly_subscription_price?: number;
  is_creator: boolean;
  subscription_enabled: boolean;
  subscriber_count: number;
  total_revenue: number;
}

export const AdminSubscriptionManagement = () => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [creators, setCreators] = useState<CreatorSettings[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'cancelled' | 'expired'>('all');
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [selectedCreator, setSelectedCreator] = useState<CreatorSettings | null>(null);
  const [newPrice, setNewPrice] = useState<number>(0);

  // Load subscriptions and creator data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load subscriptions with creator and subscriber data
      const { data: subscriptionsData, error: subsError } = await supabase
        .from('subscriptions')
        .select(`
          *,
          creator:profiles!creator_id(id, username, display_name, avatar_url, monthly_subscription_price),
          subscriber:profiles!subscriber_id(id, username, display_name, avatar_url)
        `)
        .order('created_at', { ascending: false });

      if (subsError) throw subsError;

        // Load creators with subscription stats
        const { data: creatorsData, error: creatorsError } = await supabase
          .from('profiles')
          .select(`
            id,
            username,
            display_name,
            avatar_url,
            monthly_subscription_price,
            is_creator
          `)
          .eq('is_creator', true)
          .order('display_name');

        if (creatorsError) throw creatorsError;

        // Get subscription counts and revenue for each creator
        const creatorsWithStats = await Promise.all(
          (creatorsData || []).map(async (creator) => {
            const { count } = await supabase
              .from('subscriptions')
              .select('*', { count: 'exact', head: true })
              .eq('creator_id', creator.id)
              .eq('status', 'active');

            const { data: revenueData } = await supabase
              .from('subscriptions')
              .select('price')
              .eq('creator_id', creator.id)
              .eq('status', 'active');

            const totalRevenue = revenueData?.reduce((sum, sub) => sum + sub.price, 0) || 0;

            return {
              ...creator,
              subscriber_count: count || 0,
              total_revenue: totalRevenue,
              subscription_enabled: true
            };
          })
        );      setSubscriptions((subscriptionsData || []) as Subscription[]);
      setCreators(creatorsWithStats as CreatorSettings[]);
    } catch (error) {
      console.error('Error loading subscription data:', error);
      toast.error('Failed to load subscription data');
    } finally {
      setLoading(false);
    }
  };

  // Filter subscriptions
  const filteredSubscriptions = subscriptions.filter(sub => {
    const matchesSearch = 
      sub.creator.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.creator.display_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.subscriber.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.subscriber.display_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || sub.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Update creator subscription pricing
  const handleUpdatePricing = async () => {
    if (!selectedCreator || newPrice < 0.99 || newPrice > 99.99) {
      toast.error('Price must be between £0.99 and £99.99');
      return;
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          monthly_subscription_price: newPrice,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedCreator.id);

      if (error) throw error;

      toast.success('Subscription price updated successfully');
      setShowPricingModal(false);
      setSelectedCreator(null);
      setNewPrice(0);
      loadData();
    } catch (error) {
      console.error('Error updating pricing:', error);
      toast.error('Failed to update pricing');
    }
  };

  // Cancel subscription
  const handleCancelSubscription = async (subscriptionId: string) => {
    if (!confirm('Are you sure you want to cancel this subscription?')) return;

    try {
      const { error } = await supabase
        .from('subscriptions')
        .update({ 
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', subscriptionId);

      if (error) throw error;

      toast.success('Subscription cancelled successfully');
      loadData();
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      toast.error('Failed to cancel subscription');
    }
  };

  // Toggle creator subscription status
  const handleToggleCreatorStatus = async (creatorId: string, enabled: boolean) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          subscription_enabled: enabled,
          updated_at: new Date().toISOString()
        })
        .eq('id', creatorId);

      if (error) throw error;

      toast.success(`Subscriptions ${enabled ? 'enabled' : 'disabled'} for creator`);
      loadData();
    } catch (error) {
      console.error('Error updating creator status:', error);
      toast.error('Failed to update creator status');
    }
  };

  const formatCurrency = (amount: number) => `£${amount.toFixed(2)}`;
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString();

  const getStatusBadge = (status: string) => {
    const variants = {
      active: 'default',
      cancelled: 'destructive',
      expired: 'secondary'
    } as const;
    
    return (
      <Badge variant={variants[status as keyof typeof variants] || 'secondary'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (loading) {
    return <div className={styles.loading}>Loading subscription data...</div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>
          <Crown className={styles.titleIcon} />
          Subscription Management
        </h2>
        <p className={styles.description}>
          Manage creator subscriptions, pricing, and subscriber relationships
        </p>
      </div>

      {/* Creator Management Section */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>
          <Settings className={styles.sectionIcon} />
          Creator Subscription Settings
        </h3>
        
        <div className={styles.creatorsGrid}>
          {creators.map(creator => (
            <div key={creator.id} className={styles.creatorCard}>
              <div className={styles.creatorInfo}>
                <Avatar className={styles.creatorAvatar}>
                  <AvatarImage src={creator.avatar_url} />
                  <AvatarFallback>{creator.display_name?.charAt(0) || creator.username?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className={styles.creatorDetails}>
                  <h4 className={styles.creatorName}>{creator.display_name || creator.username}</h4>
                  <p className={styles.creatorUsername}>@{creator.username}</p>
                  <div className={styles.creatorStats}>
                    <span className={styles.stat}>
                      <Users size={14} />
                      {creator.subscriber_count} subscribers
                    </span>
                    <span className={styles.stat}>
                      <DollarSign size={14} />
                      {formatCurrency(creator.total_revenue)}/mo
                    </span>
                  </div>
                </div>
              </div>
              
              <div className={styles.creatorActions}>
                <div className={styles.priceInfo}>
                  <span className={styles.currentPrice}>
                    {creator.monthly_subscription_price 
                      ? formatCurrency(creator.monthly_subscription_price) 
                      : 'No price set'}
                  </span>
                </div>
                
                <div className={styles.actionButtons}>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedCreator(creator);
                      setNewPrice(creator.monthly_subscription_price || 9.99);
                      setShowPricingModal(true);
                    }}
                  >
                    <Edit size={14} />
                    Edit Price
                  </Button>
                  
                  <Switch
                    checked={creator.subscription_enabled !== false}
                    onCheckedChange={(checked) => handleToggleCreatorStatus(creator.id, checked)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Subscriptions List */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <h3 className={styles.sectionTitle}>
            <Users className={styles.sectionIcon} />
            Active Subscriptions ({filteredSubscriptions.length})
          </h3>
          
          <div className={styles.filters}>
            <div className={styles.searchBox}>
              <Search size={16} className={styles.searchIcon} />
              <Input
                placeholder="Search creators or subscribers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={styles.searchInput}
              />
            </div>
            
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className={styles.statusFilter}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        <div className={styles.subscriptionsTable}>
          <div className={styles.tableHeader}>
            <div className={styles.headerCell}>Creator</div>
            <div className={styles.headerCell}>Subscriber</div>
            <div className={styles.headerCell}>Amount</div>
            <div className={styles.headerCell}>Status</div>
            <div className={styles.headerCell}>Period</div>
            <div className={styles.headerCell}>Actions</div>
          </div>
          
          {filteredSubscriptions.map(subscription => (
            <div key={subscription.id} className={styles.tableRow}>
              <div className={styles.tableCell}>
                <div className={styles.userInfo}>
                  <Avatar className={styles.userAvatar}>
                    <AvatarImage src={subscription.creator.avatar_url} />
                    <AvatarFallback>{subscription.creator.display_name?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className={styles.userName}>{subscription.creator.display_name}</p>
                    <p className={styles.userUsername}>@{subscription.creator.username}</p>
                  </div>
                </div>
              </div>
              
              <div className={styles.tableCell}>
                <div className={styles.userInfo}>
                  <Avatar className={styles.userAvatar}>
                    <AvatarImage src={subscription.subscriber.avatar_url} />
                    <AvatarFallback>{subscription.subscriber.display_name?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className={styles.userName}>{subscription.subscriber.display_name}</p>
                    <p className={styles.userUsername}>@{subscription.subscriber.username}</p>
                  </div>
                </div>
              </div>
              
              <div className={styles.tableCell}>
                <span className={styles.amount}>{formatCurrency(subscription.price)}</span>
              </div>
              
              <div className={styles.tableCell}>
                {getStatusBadge(subscription.status)}
              </div>
              
              <div className={styles.tableCell}>
                <div className={styles.periodInfo}>
                  <p className={styles.periodDate}>
                    Started: {formatDate(subscription.started_at)}
                    {subscription.ends_at && ` - Ends: ${formatDate(subscription.ends_at)}`}
                  </p>
                </div>
              </div>
              
              <div className={styles.tableCell}>
                <div className={styles.actionButtons}>
                  {subscription.status === 'active' && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleCancelSubscription(subscription.id)}
                    >
                      <XCircle size={14} />
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing Modal */}
      <Dialog open={showPricingModal} onOpenChange={setShowPricingModal}>
        <DialogContent className={styles.modal}>
          <DialogHeader>
            <DialogTitle>Update Subscription Price</DialogTitle>
          </DialogHeader>
          
          {selectedCreator && (
            <div className={styles.modalContent}>
              <div className={styles.creatorPreview}>
                <Avatar className={styles.modalAvatar}>
                  <AvatarImage src={selectedCreator.avatar_url} />
                  <AvatarFallback>{selectedCreator.display_name?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <h4>{selectedCreator.display_name}</h4>
                  <p>@{selectedCreator.username}</p>
                </div>
              </div>
              
              <div className={styles.priceInput}>
                <label htmlFor="newPrice">Monthly Subscription Price (£)</label>
                <Input
                  id="newPrice"
                  type="number"
                  min="0.99"
                  max="99.99"
                  step="0.01"
                  value={newPrice}
                  onChange={(e) => setNewPrice(parseFloat(e.target.value))}
                  placeholder="9.99"
                />
                <p className={styles.priceHint}>
                  Minimum £0.99, maximum £99.99. This will affect all new subscriptions.
                </p>
              </div>
              
              <div className={styles.modalActions}>
                <Button variant="outline" onClick={() => setShowPricingModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdatePricing}>
                  Update Price
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};