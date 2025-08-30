"use client";

import React, { useState, useEffect } from 'react';
import { useAuth } from '../helpers/useAuth';
import { TransactionService } from '../helpers/supabaseDataServices';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { Badge } from './Badge';
import { Skeleton } from './Skeleton';
import { Coins, TrendingUp, Calendar, User } from 'lucide-react';
import styles from './CreatorEarnings.module.css';

interface Transaction {
  id: string;
  sender_id: string;
  amount: number;
  description: string;
  created_at: string;
  type: string;
  sender?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string;
  };
}

export const CreatorEarnings = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalEarnings, setTotalEarnings] = useState(0);

  useEffect(() => {
    if (user?.id) {
      fetchTransactions();
    }
  }, [user?.id]);

  const fetchTransactions = async () => {
    try {
      setIsLoading(true);
      const data = await TransactionService.getTransactionHistory(user.id, 'received');
      
      // Filter only tip transactions
      const tipTransactions = data.filter(t => t.type === 'tip');
      setTransactions(tipTransactions);
      
      // Calculate total earnings
      const total = tipTransactions.reduce((sum, t) => sum + t.amount, 0);
      setTotalEarnings(total);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h2 className={styles.title}>
            <TrendingUp size={20} />
            Creator Earnings
          </h2>
        </div>
        <div className={styles.content}>
          <div className={styles.earningsOverview}>
            <Skeleton className={styles.totalSkeleton} />
          </div>
          <div className={styles.transactionsList}>
            {[...Array(3)].map((_, i) => (
              <div key={i} className={styles.transactionItem}>
                <Skeleton className={styles.avatarSkeleton} />
                <div className={styles.transactionDetails}>
                  <Skeleton className={styles.nameSkeleton} />
                  <Skeleton className={styles.dateSkeleton} />
                </div>
                <Skeleton className={styles.amountSkeleton} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>
          <TrendingUp size={20} />
          Creator Earnings
        </h2>
      </div>
      <div className={styles.content}>
        <div className={styles.earningsOverview}>
          <div className={styles.totalEarnings}>
            <div className={styles.totalAmount}>
              <Coins size={24} className={styles.coinIcon} />
              <span className={styles.amount}>{totalEarnings.toLocaleString()}</span>
              <span className={styles.currency}>coins</span>
            </div>
            <p className={styles.subtitle}>Total tips received</p>
          </div>
        </div>

        <div className={styles.transactionsList}>
          <h3 className={styles.sectionTitle}>Recent Tips</h3>
          
          {transactions.length === 0 ? (
            <div className={styles.emptyState}>
              <Coins size={48} className={styles.emptyIcon} />
              <p className={styles.emptyTitle}>No tips yet</p>
              <p className={styles.emptyDescription}>
                Start creating amazing content and your fans will show their appreciation!
              </p>
            </div>
          ) : (
            <div className={styles.transactions}>
              {transactions.map((transaction) => (
                <div key={transaction.id} className={styles.transactionItem}>
                  <Avatar className={styles.avatar}>
                    <AvatarImage 
                      src={transaction.sender?.avatar_url} 
                      alt={transaction.sender?.display_name || 'User'} 
                    />
                    <AvatarFallback>
                      {transaction.sender ? 
                        getInitials(transaction.sender.display_name || transaction.sender.username) : 
                        '?'
                      }
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className={styles.transactionDetails}>
                    <div className={styles.sender}>
                      <span className={styles.senderName}>
                        {transaction.sender?.display_name || transaction.sender?.username || 'Anonymous'}
                      </span>
                      <Badge variant="secondary" className={styles.tipBadge}>
                        Tip
                      </Badge>
                    </div>
                    <div className={styles.date}>
                      <Calendar size={14} />
                      {formatDate(transaction.created_at)}
                    </div>
                  </div>
                  
                  <div className={styles.amount}>
                    <Coins size={16} className={styles.amountIcon} />
                    <span className={styles.amountValue}>+{transaction.amount}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
