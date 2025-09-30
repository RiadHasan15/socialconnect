"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { QuestCurrencyService } from '../helpers/questCurrencyService';
import { Quest } from '../types/quest-system';
import { useAuth } from '../helpers/useAuth';
import styles from './FeaturedQuests.module.css';

export function FeaturedQuests() {
  const [quests, setQuests] = useState<Quest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth() || {};

  useEffect(() => {
    loadFeaturedQuests();
  }, [user]);

  const loadFeaturedQuests = async () => {
    try {
      if (!user) return;
      
      // Get active quests that are featured on the feed
      const result = await QuestCurrencyService.getActiveQuests();
      
      // Filter to show only the first 3 active quests for featured display
      const featuredQuests = result
        .filter(quest => quest.active)
        .slice(0, 3);
      
      setQuests(featuredQuests);
    } catch (error) {
      console.error('Failed to load featured quests:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatReward = (reward: number) => {
    return `${reward} Rubies`;
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>Loading Quests...</h3>
        </div>
      </div>
    );
  }

  if (quests.length === 0) {
    return null; // Don't show section if no quests
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          <span className={styles.questIcon}>🎯</span>
          Daily Quests
        </h3>
        <Link href="/quests" className={styles.viewAll}>
          View All
        </Link>
      </div>
      
      <div className={styles.questsGrid}>
        {quests.map((quest) => (
          <Link 
            key={quest.id} 
            href="/quests" 
            className={styles.questCard}
          >
            <div className={styles.questIcon}>
              {quest.slug.includes('login') && '📅'}
              {quest.slug.includes('post') && '📝'}
              {quest.slug.includes('social') && '❤️'}
              {quest.slug.includes('engagement') && '👀'}
              {!quest.slug.includes('login') && !quest.slug.includes('post') && !quest.slug.includes('social') && !quest.slug.includes('engagement') && '🎯'}
            </div>
            <div className={styles.questInfo}>
              <h4 className={styles.questTitle}>{quest.title}</h4>
              <p className={styles.questDescription}>{quest.description}</p>
              <div className={styles.questReward}>
                <span className={styles.rewardIcon}>💎</span>
                <span className={styles.rewardText}>{formatReward(quest.ruby_reward)}</span>
              </div>
            </div>
            <div className={styles.questStatus}>
              <div className={styles.questAction}>
                Start Quest
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}