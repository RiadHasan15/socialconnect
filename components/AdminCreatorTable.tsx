import React, { useState, useMemo } from 'react';
import Link from "next/link";
import { Search, MoreVertical, Crown, TrendingUp, Users, DollarSign } from 'lucide-react';
import { Input } from './Input';
import { Button } from './Button';
import { Badge } from './Badge';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import styles from './AdminCreatorTable.module.css';

// Dummy Creator Data
const dummyCreators = [
  { 
    id: 1, 
    username: 'creatorqueen', 
    displayName: 'Creator Queen', 
    plan: 'elite', 
    subscribers: 1250, 
    monthlyRevenue: 8750.50, 
    totalRevenue: 52200.00,
    verified: true,
    subscriptionPrice: 9.99,
    churnRate: 2.5,
    avatarUrl: '/avatars/queen.jpg' 
  },
  { 
    id: 2, 
    username: 'artmaster', 
    displayName: 'Art Master', 
    plan: 'pro', 
    subscribers: 890, 
    monthlyRevenue: 5340.00, 
    totalRevenue: 28900.00,
    verified: true,
    subscriptionPrice: 6.99,
    churnRate: 3.2,
    avatarUrl: 'https://i.pravatar.cc/150?u=artmaster' 
  },
  { 
    id: 3, 
    username: 'musicmaker', 
    displayName: 'Music Maker', 
    plan: 'elite', 
    subscribers: 750, 
    monthlyRevenue: 9000.00, 
    totalRevenue: 45000.00,
    verified: false,
    subscriptionPrice: 12.99,
    churnRate: 1.8,
    avatarUrl: 'https://i.pravatar.cc/150?u=musicmaker' 
  },
  { 
    id: 4, 
    username: 'fitnessguru', 
    displayName: 'Fitness Guru', 
    plan: 'pro', 
    subscribers: 650, 
    monthlyRevenue: 3250.00, 
    totalRevenue: 19500.00,
    verified: true,
    subscriptionPrice: 4.99,
    churnRate: 4.1,
    avatarUrl: 'https://i.pravatar.cc/150?u=fitnessguru' 
  },
  { 
    id: 5, 
    username: 'techreview', 
    displayName: 'Tech Reviewer', 
    plan: 'elite', 
    subscribers: 980, 
    monthlyRevenue: 7840.00, 
    totalRevenue: 41200.00,
    verified: false,
    subscriptionPrice: 7.99,
    churnRate: 2.9,
    avatarUrl: 'https://i.pravatar.cc/150?u=techreview' 
  },
];

type SortField = 'subscribers' | 'monthlyRevenue' | 'totalRevenue' | 'churnRate';
type SortDirection = 'asc' | 'desc';

export const AdminCreatorTable = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('monthlyRevenue');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const filteredAndSortedCreators = useMemo(() => {
    let filtered = dummyCreators.filter(creator => 
      creator.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      creator.username.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return filtered.sort((a, b) => {
      const aValue = a[sortField];
      const bValue = b[sortField];
      const multiplier = sortDirection === 'asc' ? 1 : -1;
      return (aValue - bValue) * multiplier;
    });
  }, [searchTerm, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const getPlanBadgeVariant = (plan: string) => {
    if (plan === 'elite') return 'default';
    if (plan === 'pro') return 'secondary';
    return 'outline';
  };

  const handleVerifyCreator = (creatorId: number) => {
    console.log(`Verifying creator ${creatorId}`);
    // In real app, this would call an API
  };

  return (
    <div className={styles.creatorTableContainer}>
      <div className={styles.tableHeader}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={18} />
          <Input
            placeholder="Search creators by name or username..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.headerStats}>
          <div className={styles.statItem}>
            <Users size={16} />
            <span>{dummyCreators.reduce((sum, c) => sum + c.subscribers, 0).toLocaleString()} Total Subscribers</span>
          </div>
          <div className={styles.statItem}>
            <DollarSign size={16} />
            <span>${dummyCreators.reduce((sum, c) => sum + c.monthlyRevenue, 0).toLocaleString()} Monthly Revenue</span>
          </div>
        </div>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Creator</th>
              <th>Plan</th>
              <th>
                <button 
                  className={styles.sortButton}
                  onClick={() => handleSort('subscribers')}
                >
                  Subscribers {sortField === 'subscribers' && (sortDirection === 'desc' ? '↓' : '↑')}
                </button>
              </th>
              <th>Subscription Price</th>
              <th>
                <button 
                  className={styles.sortButton}
                  onClick={() => handleSort('monthlyRevenue')}
                >
                  Monthly Revenue {sortField === 'monthlyRevenue' && (sortDirection === 'desc' ? '↓' : '↑')}
                </button>
              </th>
              <th>
                <button 
                  className={styles.sortButton}
                  onClick={() => handleSort('totalRevenue')}
                >
                  Total Revenue {sortField === 'totalRevenue' && (sortDirection === 'desc' ? '↓' : '↑')}
                </button>
              </th>
              <th>
                <button 
                  className={styles.sortButton}
                  onClick={() => handleSort('churnRate')}
                >
                  Churn Rate {sortField === 'churnRate' && (sortDirection === 'desc' ? '↓' : '↑')}
                </button>
              </th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSortedCreators.map(creator => (
              <tr key={creator.id}>
                <td>
                  <Link href={`/profile/${creator.username}`} className={styles.creatorCell}>
                    <Avatar>
                      <AvatarImage src={creator.avatarUrl} alt={creator.displayName} />
                      <AvatarFallback>{creator.displayName?.charAt(0) || creator.username?.charAt(0) || '?'}</AvatarFallback>
                    </Avatar>
                    <div className={styles.creatorInfo}>
                      <span className={styles.displayName}>{creator.displayName}</span>
                      <span className={styles.username}>@{creator.username}</span>
                    </div>
                  </Link>
                </td>
                <td>
                  <Badge variant={getPlanBadgeVariant(creator.plan)}>
                    {creator.plan.toUpperCase()}
                  </Badge>
                </td>
                <td>
                  <div className={styles.subscriberCount}>
                    <Users size={14} />
                    {creator.subscribers.toLocaleString()}
                  </div>
                </td>
                <td>${creator.subscriptionPrice}</td>
                <td>
                  <div className={styles.revenue}>
                    <TrendingUp size={14} />
                    ${creator.monthlyRevenue.toLocaleString()}
                  </div>
                </td>
                <td>${creator.totalRevenue.toLocaleString()}</td>
                <td>
                  <span className={`${styles.churnRate} ${creator.churnRate > 3.5 ? styles.highChurn : styles.lowChurn}`}>
                    {creator.churnRate}%
                  </span>
                </td>
                <td>
                  <div className={styles.statusCell}>
                    {creator.verified ? (
                      <Badge variant="default">
                        <Crown size={12} />
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="outline">Unverified</Badge>
                    )}
                  </div>
                </td>
                <td>
                  <div className={styles.actions}>
                    {!creator.verified && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleVerifyCreator(creator.id)}
                      >
                        Verify
                      </Button>
                    )}
                    <Button variant="ghost" size="icon-sm">
                      <MoreVertical size={16} />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredAndSortedCreators.length === 0 && (
          <div className={styles.noResults}>
            <p>No creators found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
};