"use client";

import React, { useState, useEffect } from 'react';
import { useAuth } from '../helpers/useAuth';
import supabase from '../utils/supabase/client';
import { Avatar, AvatarImage, AvatarFallback } from './Avatar';
import { Badge } from './Badge';
import { Skeleton } from './Skeleton';
import { Coins, TrendingUp, Calendar, User } from 'lucide-react';
import styles from './CreatorEarnings.module.css';

interface TipEntry {
  id: string;
  amount: number;
  metadata: any;
  created_at: string;
  sender?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string;
  };
}

export const CreatorEarnings = () => {
  const auth = useAuth();
  const { user, userProfile } = auth || {};
  // Use userProfile.id if available, otherwise fall back to user.id (same as creator dashboard)
  const creatorId = userProfile?.id || user?.id || '';
  const [tips, setTips] = useState<TipEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalEarnings, setTotalEarnings] = useState(0);

  useEffect(() => {
    if (creatorId) {
      fetchTips();
    }
  }, [creatorId]);

  const fetchTips = async () => {
    try {
      setIsLoading(true);
      
      console.log('🔍 CreatorEarnings: Fetching tips for creatorId:', creatorId);
      
      // Fetch tips from ledger_entries table
      const { data: ledgerEntries, error } = await (supabase as any)
        .from('ledger_entries')
        .select(`
          id,
          amount,
          metadata,
          created_at,
          user_id
        `)
        .eq('creator_id', creatorId)
        .eq('type', 'coin_credit')
        .eq('metadata->>type', 'tip_received')
        .order('created_at', { ascending: false });

      console.log('📊 CreatorEarnings: Ledger entries query result:', { ledgerEntries, error });

      if (error) {
        console.error('Error fetching tips:', error);
        return;
      }

      // Get sender information for each tip
      const tipsWithSenders = await Promise.all(
        (ledgerEntries || []).map(async (entry) => {
          let sender: any = null;
          if (entry.metadata?.sender_id) {
            const { data: senderData } = await supabase
              .from('profiles')
              .select('id, username, display_name, avatar_url')
              .eq('id', entry.metadata.sender_id)
              .single();
            sender = senderData;
          }

          return {
            id: entry.id,
            amount: entry.amount,
            metadata: entry.metadata,
            created_at: entry.created_at,
            sender
          };
        })
      );

      setTips(tipsWithSenders);
      
      console.log('💰 CreatorEarnings: Processed tips:', tipsWithSenders);
      
      // Calculate total earnings (convert coins to GBP)
      const COIN_TO_GBP_RATE = 0.0095;
      const total = tipsWithSenders.reduce((sum, tip) => sum + (tip.amount * COIN_TO_GBP_RATE), 0);
      setTotalEarnings(total);
      
      console.log('💵 CreatorEarnings: Total earnings calculated:', total);
    } catch (error) {
      console.error('Error fetching tips:', error);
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
              <span className={styles.amount}>£{totalEarnings.toFixed(2)}</span>
            </div>
            <p className={styles.subtitle}>Total tips received</p>
          </div>
        </div>

        <div className={styles.transactionsList}>
          <h3 className={styles.sectionTitle}>Recent Tips</h3>
          
          {tips.length === 0 ? (
            <div className={styles.emptyState}>
              <Coins size={48} className={styles.emptyIcon} />
              <p className={styles.emptyTitle}>No tips yet</p>
              <p className={styles.emptyDescription}>
                Start creating amazing content and your fans will show their appreciation!
              </p>
            </div>
          ) : (
            <div className={styles.transactions}>
              {tips.map((tip) => {
                const COIN_TO_GBP_RATE = 0.0095;
                const amountInGBP = tip.amount * COIN_TO_GBP_RATE;
                
                return (
                  <div key={tip.id} className={styles.transactionItem}>
                    <Avatar className={styles.avatar}>
                      <AvatarImage 
                        src={tip.sender?.avatar_url} 
                        alt={tip.sender?.display_name || 'User'} 
                      />
                      <AvatarFallback>
                        {tip.sender ? 
                          getInitials(tip.sender.display_name || tip.sender.username) : 
                          '?'
                        }
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className={styles.transactionDetails}>
                      <div className={styles.sender}>
                        <span className={styles.senderName}>
                          {tip.sender?.display_name || tip.sender?.username || 'Anonymous'}
                        </span>
                        <Badge variant="secondary" className={styles.tipBadge}>
                          Tip
                        </Badge>
                      </div>
                      <div className={styles.date}>
                        <Calendar size={14} />
                        {formatDate(tip.created_at)}
                      </div>
                    </div>
                    
                    <div className={styles.amount}>
                      <Coins size={16} className={styles.amountIcon} />
                      <span className={styles.amountValue}>+£{amountInGBP.toFixed(2)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
