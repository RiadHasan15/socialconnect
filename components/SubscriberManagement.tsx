import React, { useState, useEffect } from 'react';
import { useAuth } from '../helpers/useAuth';
import supabase from '../utils/supabase/client';
import { isUserCreator } from '../helpers/creatorStatusUtils';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { Button } from './Button';
import { Badge } from './Badge';
import { Input } from './Input';
import { 
  Search, 
  Users, 
  DollarSign, 
  Calendar, 
  Mail, 
  MessageCircle,
  Filter,
  Eye,
  EyeOff,
  Download,
  Ban,
  Star
} from 'lucide-react';
import styles from './SubscriberManagement.module.css';

interface Subscriber {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string;
  plan: 'free' | 'pro' | 'elite';
  subscriptionDate: string;
  monthlyPrice: number;
  totalSpent: number;
  status: 'active' | 'paused' | 'cancelled';
  lastSeen: string;
  isBlocked: boolean;
}

interface SubscriberStats {
  totalSubscribers: number;
  activeSubscribers: number;
  monthlyRevenue: number;
  avgSubscriptionValue: number;
  churnRate: number;
  newThisMonth: number;
}

export const SubscriberManagement = () => {
  const auth = useAuth();
  const user = auth?.user;
  const userProfile = auth?.userProfile;
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [filteredSubscribers, setFilteredSubscribers] = useState<Subscriber[]>([]);
  const [stats, setStats] = useState<SubscriberStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'cancelled' | 'paused'>('all');
  const [planFilter, setPlanFilter] = useState<'all' | 'free' | 'pro' | 'elite'>('all');

  useEffect(() => {
    console.log('🔍 SubscriberManagement useEffect:', { 
      user: user?.id, 
      userProfile: userProfile?.id, 
      isCreator: isUserCreator(user ?? null, userProfile) 
    });
    
    if (isUserCreator(user ?? null, userProfile)) {
      loadSubscribers();
      loadStats();
    }
  }, [user, userProfile]);

  useEffect(() => {
    filterSubscribers();
  }, [subscribers, searchTerm, statusFilter, planFilter]);

  const loadSubscribers = async () => {
    try {
      console.log('🔍 Loading subscribers for creator:', userProfile?.id);
      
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
        .eq('creator_id', userProfile?.id)
        .order('started_at', { ascending: false });

      console.log('🔍 Subscriptions query result:', { subscriptions, error });

      // Type assertion to help TypeScript understand the structure
      const typedSubscriptions = subscriptions as Array<{
        id: string;
        subscriber_id: string;
        price: number;
        status: string;
        started_at: string;
        profiles: {
          id: string;
          username: string;
          display_name: string;
          email: string;
          avatar_url: string | null;
          plan: string;
        } | null;
      }> | null;

      if (error) {
        console.error('Error loading subscribers:', error);
        return;
      }

      // Transform data
      const transformedSubscribers: Subscriber[] = (typedSubscriptions || []).map(sub => ({
        id: sub.id,
        userId: sub.subscriber_id,
        username: sub.profiles?.username || 'Unknown',
        displayName: sub.profiles?.display_name || 'Unknown User',
        email: sub.profiles?.email || '',
        avatarUrl: sub.profiles?.avatar_url || '',
        plan: (sub.profiles?.plan as 'free' | 'pro' | 'elite') || 'free',
        subscriptionDate: sub.started_at,
        monthlyPrice: sub.price,
        totalSpent: sub.price * 1, // Simplified calculation
        status: sub.status as 'active' | 'paused' | 'cancelled',
        lastSeen: new Date().toISOString(), // Mock data
        isBlocked: false // Mock data
      }));

      setSubscribers(transformedSubscribers);
    } catch (error) {
      console.error('Error in loadSubscribers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      console.log('🔍 Loading stats for creator:', userProfile?.id);
      
      const { data: subscriptions, error } = await supabase
        .from('subscriptions')
        .select('price, status, started_at')
        .eq('creator_id', userProfile?.id);

      console.log('🔍 Stats query result:', { subscriptions, error });

      // Type assertion for stats subscriptions
      const typedStatsSubscriptions = subscriptions as Array<{
        price: number;
        status: string;
        started_at: string;
      }> | null;

      if (error) {
        console.error('Error loading stats:', error);
        return;
      }

      const activeSubscriptions = (typedStatsSubscriptions || []).filter(sub => sub.status === 'active');
      const totalRevenue = activeSubscriptions.reduce((sum, sub) => sum + sub.price, 0);
      const thisMonth = new Date().getMonth();
      const thisYear = new Date().getFullYear();
      const newThisMonth = (typedStatsSubscriptions || []).filter(sub => {
        const subDate = new Date(sub.started_at);
        return subDate.getMonth() === thisMonth && subDate.getFullYear() === thisYear;
      }).length;

      const statsData: SubscriberStats = {
        totalSubscribers: typedStatsSubscriptions?.length || 0,
        activeSubscribers: activeSubscriptions.length,
        monthlyRevenue: totalRevenue,
        avgSubscriptionValue: activeSubscriptions.length > 0 ? totalRevenue / activeSubscriptions.length : 0,
        churnRate: 2.5, // Mock data
        newThisMonth
      };

      setStats(statsData);
    } catch (error) {
      console.error('Error in loadStats:', error);
    }
  };

  const filterSubscribers = () => {
    let filtered = subscribers;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(sub => 
        sub.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sub.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sub.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(sub => sub.status === statusFilter);
    }

    // Plan filter
    if (planFilter !== 'all') {
      filtered = filtered.filter(sub => sub.plan === planFilter);
    }

    setFilteredSubscribers(filtered);
  };

  const handleMessageSubscriber = (subscriber: Subscriber) => {
    window.location.href = `/messages?user=${subscriber.username}`;
  };

  const handleViewProfile = (subscriber: Subscriber) => {
    window.location.href = `/profile/${subscriber.username}`;
  };

  const exportSubscribers = () => {
    const csvContent = "data:text/csv;charset=utf-8," + 
      "Username,Display Name,Email,Plan,Status,Subscription Date,Monthly Price,Total Spent\n" +
      filteredSubscribers.map(sub => 
        `${sub.username},${sub.displayName},${sub.email},${sub.plan},${sub.status},${sub.subscriptionDate},${sub.monthlyPrice},${sub.totalSpent}`
      ).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "subscribers.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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

  const getPlanBadge = (plan: string) => {
    switch (plan) {
      case 'elite':
        return <Badge variant="default" className={styles.eliteBadge}>Elite</Badge>;
      case 'pro':
        return <Badge variant="default" className={styles.proBadge}>Pro</Badge>;
      default:
        return <Badge variant="outline">Free</Badge>;
    }
  };

  if (!isUserCreator(user ?? null, userProfile)) {
    return (
      <div className={styles.errorState}>
        <Users size={48} />
        <h3>Creator Access Required</h3>
        <p>You need to be a verified creator to access subscriber management.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={styles.loadingState}>
        <div className={styles.spinner} />
        <p>Loading your subscribers...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Stats Overview */}
      {stats && (
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statHeader}>
              <Users className={styles.statIcon} />
              <span>Total Subscribers</span>
            </div>
            <div className={styles.statValue}>{stats.totalSubscribers}</div>
            <div className={styles.statChange}>+{stats.newThisMonth} this month</div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statHeader}>
              <DollarSign className={styles.statIcon} />
              <span>Monthly Revenue</span>
            </div>
            <div className={styles.statValue}>£{stats.monthlyRevenue.toFixed(2)}</div>
            <div className={styles.statChange}>{stats.activeSubscribers} active</div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statHeader}>
              <Star className={styles.statIcon} />
              <span>Avg. Value</span>
            </div>
            <div className={styles.statValue}>£{stats.avgSubscriptionValue.toFixed(2)}</div>
            <div className={styles.statChange}>per subscriber</div>
          </div>
          
          <div className={styles.statCard}>
            <div className={styles.statHeader}>
              <Calendar className={styles.statIcon} />
              <span>Churn Rate</span>
            </div>
            <div className={styles.statValue}>{stats.churnRate}%</div>
            <div className={styles.statChange}>monthly</div>
          </div>
        </div>
      )}

      {/* Filters and Search */}
      <div className={styles.controls}>
        <div className={styles.searchBar}>
          <Search size={20} className={styles.searchIcon} />
          <Input
            placeholder="Search subscribers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        
        <div className={styles.filters}>
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className={styles.filterSelect}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="cancelled">Cancelled</option>
            <option value="paused">Paused</option>
          </select>
          
          <select 
            value={planFilter} 
            onChange={(e) => setPlanFilter(e.target.value as any)}
            className={styles.filterSelect}
          >
            <option value="all">All Plans</option>
            <option value="free">Free</option>
            <option value="pro">Pro</option>
            <option value="elite">Elite</option>
          </select>
          
          <Button variant="outline" onClick={exportSubscribers}>
            <Download size={16} />
            Export
          </Button>
        </div>
      </div>

      {/* Subscribers List */}
      {filteredSubscribers.length === 0 ? (
        <div className={styles.emptyState}>
          <Users size={64} className={styles.emptyIcon} />
          <h3>No Subscribers Found</h3>
          <p>
            {searchTerm || statusFilter !== 'all' || planFilter !== 'all' 
              ? 'Try adjusting your filters or search terms.'
              : 'Start creating amazing content to attract subscribers!'
            }
          </p>
        </div>
      ) : (
        <div className={styles.subscribersList}>
          {filteredSubscribers.map((subscriber) => (
            <div key={subscriber.id} className={styles.subscriberCard}>
              <div className={styles.subscriberHeader}>
                <Avatar className={styles.avatar}>
                  {subscriber.avatarUrl ? (
                    <AvatarImage src={subscriber.avatarUrl} alt={subscriber.displayName} />
                  ) : (
                    <AvatarFallback>{getInitials(subscriber.displayName)}</AvatarFallback>
                  )}
                </Avatar>
                
                <div className={styles.subscriberInfo}>
                  <div className={styles.subscriberName}>
                    <span className={styles.displayName}>{subscriber.displayName}</span>
                    <span className={styles.username}>@{subscriber.username}</span>
                  </div>
                  <div className={styles.subscriberMeta}>
                    {getPlanBadge(subscriber.plan)}
                    {getStatusBadge(subscriber.status)}
                  </div>
                </div>
                
                <div className={styles.subscriberActions}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewProfile(subscriber)}
                  >
                    <Eye size={16} />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleMessageSubscriber(subscriber)}
                  >
                    <MessageCircle size={16} />
                  </Button>
                </div>
              </div>
              
              <div className={styles.subscriberDetails}>
                <div className={styles.detailItem}>
                  <Calendar size={16} />
                  <span>Subscribed: {formatDate(subscriber.subscriptionDate)}</span>
                </div>
                <div className={styles.detailItem}>
                  <DollarSign size={16} />
                  <span>£{subscriber.monthlyPrice}/month</span>
                </div>
                <div className={styles.detailItem}>
                  <Star size={16} />
                  <span>Total spent: £{subscriber.totalSpent.toFixed(2)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
