import React, { useState, useMemo } from 'react';
import { Search, Filter, DollarSign, CreditCard, Users, TrendingUp } from 'lucide-react';
import { Input } from './Input';
import { Button } from './Button';
import { Badge } from './Badge';
import styles from './AdminTransactionLog.module.css';

// Extended transaction types to include subscription transactions
interface Transaction {
  id: string;
  type: 'tip' | 'subscription' | 'coin_purchase' | 'creator_payout' | 'subscription_revenue' | 'refund';
  amount: number;
  fee?: number;
  netAmount: number;
  userId: number;
  username: string;
  creatorId?: number;
  creatorUsername?: string;
  description: string;
  timestamp: Date;
  status: 'completed' | 'pending' | 'failed' | 'refunded';
}

// Dummy transaction data with subscription transactions
const dummyTransactions: Transaction[] = [
  {
    id: 'txn_001',
    type: 'subscription',
    amount: 9.99,
    fee: 0.99,
    netAmount: 9.00,
    userId: 101,
    username: 'user123',
    creatorId: 1,
    creatorUsername: 'creatorqueen',
    description: 'Monthly subscription to @creatorqueen',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
    status: 'completed'
  },
  {
    id: 'txn_002',
    type: 'subscription_revenue',
    amount: 50.00,
    fee: 5.00,
    netAmount: 45.00,
    userId: 1,
    username: 'creatorqueen',
    description: 'Subscription revenue payout (5 subscribers)',
    timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
    status: 'completed'
  },
  {
    id: 'txn_003',
    type: 'tip',
    amount: 25.00,
    fee: 2.50,
    netAmount: 22.50,
    userId: 102,
    username: 'tipper456',
    creatorId: 2,
    creatorUsername: 'artmaster',
    description: 'Tip to @artmaster',
    timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
    status: 'completed'
  },
  {
    id: 'txn_004',
    type: 'coin_purchase',
    amount: 100.00,
    fee: 3.00,
    netAmount: 100.00,
    userId: 103,
    username: 'coinbuyer',
    description: 'Purchased 1000 coins',
    timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000),
    status: 'completed'
  },
  {
    id: 'txn_005',
    type: 'subscription',
    amount: 6.99,
    fee: 0.70,
    netAmount: 6.29,
    userId: 104,
    username: 'subscriber789',
    creatorId: 2,
    creatorUsername: 'artmaster',
    description: 'Monthly subscription to @artmaster',
    timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000),
    status: 'pending'
  },
  {
    id: 'txn_006',
    type: 'creator_payout',
    amount: 156.75,
    fee: 15.68,
    netAmount: 141.07,
    userId: 3,
    username: 'musicmaker',
    description: 'Creator payout for tips and subscriptions',
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    status: 'completed'
  },
  {
    id: 'txn_007',
    type: 'refund',
    amount: 9.99,
    fee: -0.99,
    netAmount: 9.99,
    userId: 105,
    username: 'refunduser',
    creatorId: 1,
    creatorUsername: 'creatorqueen',
    description: 'Refund for subscription to @creatorqueen',
    timestamp: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000),
    status: 'completed'
  }
];

type TransactionFilter = 'all' | 'subscription' | 'tip' | 'coin_purchase' | 'creator_payout' | 'refund';

export const AdminTransactionLog = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<TransactionFilter>('all');

  const filteredTransactions = useMemo(() => {
    return dummyTransactions.filter(transaction => {
      const matchesSearch = transaction.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            transaction.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            (transaction.creatorUsername && transaction.creatorUsername.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesType = typeFilter === 'all' || transaction.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [searchTerm, typeFilter]);

  const getTransactionIcon = (type: Transaction['type']) => {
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

  const getTransactionBadgeVariant = (type: Transaction['type']) => {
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

  const getStatusBadgeVariant = (status: Transaction['status']) => {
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

  const formatTransactionType = (type: Transaction['type']) => {
    return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  // Calculate summary stats
  const totalRevenue = filteredTransactions
    .filter(t => ['subscription', 'tip', 'coin_purchase'].includes(t.type) && t.status === 'completed')
    .reduce((sum, t) => sum + t.amount, 0);

  const subscriptionRevenue = filteredTransactions
    .filter(t => t.type === 'subscription' && t.status === 'completed')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalFees = filteredTransactions
    .filter(t => t.status === 'completed')
    .reduce((sum, t) => sum + (t.fee || 0), 0);

  return (
    <div className={styles.transactionLogContainer}>
      <div className={styles.summaryStats}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <DollarSign size={20} />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Total Revenue</span>
            <span className={styles.statValue}>${totalRevenue.toFixed(2)}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <Users size={20} />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Subscription Revenue</span>
            <span className={styles.statValue}>${subscriptionRevenue.toFixed(2)}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <CreditCard size={20} />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Platform Fees</span>
            <span className={styles.statValue}>${totalFees.toFixed(2)}</span>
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
            {filteredTransactions.map(transaction => (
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
                  <span className={styles.username}>@{transaction.username}</span>
                </td>
                <td>
                  {transaction.creatorUsername ? (
                    <span className={styles.username}>@{transaction.creatorUsername}</span>
                  ) : (
                    <span className={styles.noCreator}>—</span>
                  )}
                </td>
                <td>
                  <span className={styles.amount}>${transaction.amount.toFixed(2)}</span>
                </td>
                <td>
                  <span className={styles.fee}>
                    {transaction.fee ? `$${transaction.fee.toFixed(2)}` : '—'}
                  </span>
                </td>
                <td>
                  <span className={styles.netAmount}>${transaction.netAmount.toFixed(2)}</span>
                </td>
                <td>
                  <Badge variant={getStatusBadgeVariant(transaction.status)}>
                    {transaction.status.toUpperCase()}
                  </Badge>
                </td>
                <td>
                  <span className={styles.timestamp}>
                    {transaction.timestamp.toLocaleDateString()}{' '}
                    {transaction.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredTransactions.length === 0 && (
          <div className={styles.noResults}>
            <p>No transactions found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
};