import React, { useState, useMemo } from 'react';
import { Search, Filter, DollarSign, CreditCard, Users, TrendingUp } from 'lucide-react';
import { Input } from './Input';
import { Button } from './Button';
import { Badge } from './Badge';
import { useAdminTransactions } from '../helpers/useAdminData';
import { Skeleton } from './Skeleton';
import { formatDisplayCurrency } from '../helpers/currencyUtils';
import styles from './AdminTransactionLog.module.css';

type TransactionFilter = 'all' | 'tip' | 'subscription' | 'coin_purchase' | 'creator_payout' | 'refund';

export const AdminTransactionLog = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<TransactionFilter>('all');
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(50);

  // Use real data from Supabase
  const { transactions, total, loading, error } = useAdminTransactions(
    pageSize,
    currentPage * pageSize,
    searchTerm,
    typeFilter
  );

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'subscription':
      case 'subscription_revenue':
        return <Users size={16} />;
      case 'tip':
        return <TrendingUp size={16} />;
      case 'coin_purchase':
        return <CreditCard size={16} />;
      case 'creator_payout':
        return <DollarSign size={16} />;
      case 'refund':
        return <DollarSign size={16} />;
      default:
        return <DollarSign size={16} />;
    }
  };

  const getTransactionBadgeVariant = (type: string) => {
    switch (type) {
      case 'subscription':
      case 'subscription_revenue':
        return 'default';
      case 'tip':
        return 'secondary';
      case 'coin_purchase':
        return 'outline';
      case 'creator_payout':
        return 'default';
      case 'refund':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'pending':
        return 'secondary';
      case 'failed':
        return 'destructive';
      case 'refunded':
        return 'outline';
      default:
        return 'outline';
    }
  };

  const formatTransactionType = (type: string) => {
    return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  // Calculate summary stats
  const totalRevenue = transactions
    .filter(t => ['subscription', 'tip', 'coin_purchase'].includes(t.type) && t.status === 'completed')
    .reduce((sum, t) => sum + t.amount, 0);

  const subscriptionRevenue = transactions
    .filter(t => t.type === 'subscription' && t.status === 'completed')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalFees = transactions
    .filter(t => t.status === 'completed')
    .reduce((sum, t) => sum + (t.fee || 0), 0);

  if (loading) {
    return (
      <div className={styles.transactionLogContainer}>
        <div className={styles.summaryStats}>
          <Skeleton style={{ width: '200px', height: '80px' }} />
          <Skeleton style={{ width: '200px', height: '80px' }} />
          <Skeleton style={{ width: '200px', height: '80px' }} />
        </div>
        <div className={styles.filters}>
          <Skeleton style={{ width: '300px', height: '40px' }} />
          <div style={{ display: 'flex', gap: '8px' }}>
            <Skeleton style={{ width: '80px', height: '32px' }} />
            <Skeleton style={{ width: '80px', height: '32px' }} />
            <Skeleton style={{ width: '80px', height: '32px' }} />
            <Skeleton style={{ width: '80px', height: '32px' }} />
          </div>
        </div>
        <div className={styles.tableWrapper}>
          <Skeleton style={{ width: '100%', height: '400px' }} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.transactionLogContainer}>
        <div className={styles.errorMessage}>
          <p>Error loading transactions: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.transactionLogContainer}>
      <div className={styles.summaryStats}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <DollarSign size={20} />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Total Revenue</span>
            <span className={styles.statValue}>{formatDisplayCurrency(totalRevenue)}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <Users size={20} />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Subscription Revenue</span>
            <span className={styles.statValue}>{formatDisplayCurrency(subscriptionRevenue)}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <CreditCard size={20} />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Platform Fees</span>
            <span className={styles.statValue}>{formatDisplayCurrency(totalFees)}</span>
          </div>
        </div>
      </div>

      <div className={styles.filters}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={18} />
          <Input
            placeholder="Search transactions by user, creator, or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.typeFilters}>
          {(['all', 'subscription', 'tip', 'coin_purchase', 'creator_payout', 'refund'] as TransactionFilter[]).map(type => (
            <Button
              key={type}
              variant={typeFilter === type ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setTypeFilter(type)}
              className={styles.filterButton}
            >
              {type === 'all' ? 'All' : formatTransactionType(type)}
            </Button>
          ))}
        </div>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Transaction ID</th>
              <th>Type</th>
              <th>User</th>
              <th>Creator</th>
              <th>Amount</th>
              <th>Fee</th>
              <th>Net Amount</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map(transaction => (
              <tr key={transaction.id}>
                <td>
                  <code className={styles.transactionId}>{transaction.id}</code>
                </td>
                <td>
                  <div className={styles.typeCell}>
                    {getTransactionIcon(transaction.type)}
                    <Badge variant={getTransactionBadgeVariant(transaction.type)}>
                      {formatTransactionType(transaction.type)}
                    </Badge>
                  </div>
                </td>
                <td>
                  <span className={styles.username}>@{transaction.sender?.username || 'System'}</span>
                </td>
                <td>
                  {transaction.recipient?.username ? (
                    <span className={styles.username}>@{transaction.recipient.username}</span>
                  ) : (
                    <span className={styles.noCreator}>—</span>
                  )}
                </td>
                <td>
                  <span className={styles.amount}>{formatDisplayCurrency(transaction.amount)}</span>
                </td>
                <td>
                  <span className={styles.fee}>
                    {transaction.fee ? formatDisplayCurrency(transaction.fee) : '—'}
                  </span>
                </td>
                <td>
                  <span className={styles.netAmount}>{formatDisplayCurrency(transaction.net_amount)}</span>
                </td>
                <td>
                  <Badge variant={getStatusBadgeVariant(transaction.status)}>
                    {transaction.status.toUpperCase()}
                  </Badge>
                </td>
                <td>
                  <span className={styles.timestamp}>
                    {new Date(transaction.created_at).toLocaleDateString()}{' '}
                    {new Date(transaction.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {transactions.length === 0 && (
          <div className={styles.noResults}>
            <p>No transactions found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
};
