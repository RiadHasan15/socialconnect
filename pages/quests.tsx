import React, { useState, useEffect } from 'react';
import { useAuth } from '../helpers/useAuth';
import QuestCurrencyService from '../helpers/questCurrencyService';
import type { Quest, UserQuestProgress, CurrencyBalance } from '../types/quest-system';
import { toast } from 'sonner';
import styles from '../styles/Quests.module.css';

interface QuestItemProps {
  quest: Quest;
  progress?: UserQuestProgress;
  onComplete: (slug: string) => void;
  isCompleting?: boolean;
}

const QuestItem: React.FC<QuestItemProps> = ({ quest, progress, onComplete, isCompleting = false }) => {
  const cooldownInfo = QuestCurrencyService.getQuestCooldownInfo(quest, progress);
  const [timeRemaining, setTimeRemaining] = useState(cooldownInfo.timeRemaining || 0);

  // Update countdown timer
  useEffect(() => {
    if (!cooldownInfo.timeRemaining) return;

    const interval = setInterval(() => {
      const remaining = cooldownInfo.cooldownEndTime 
        ? cooldownInfo.cooldownEndTime.getTime() - Date.now()
        : 0;
      
      if (remaining <= 0) {
        setTimeRemaining(0);
        clearInterval(interval);
      } else {
        setTimeRemaining(remaining);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [cooldownInfo.cooldownEndTime]);

  const getStatusBadge = () => {
    if (progress?.status === 'claimed') {
      if (progress.claims_count >= quest.max_claims_per_user) {
        return <span className={styles.badge + ' ' + styles.completed}>Completed</span>;
      }
      return <span className={styles.badge + ' ' + styles.claimed}>Claimed</span>;
    }

    if (!cooldownInfo.canClaim) {
      if (timeRemaining > 0) {
        return (
          <span className={styles.badge + ' ' + styles.cooldown}>
            {QuestCurrencyService.formatTimeRemaining(timeRemaining)}
          </span>
        );
      }
      return <span className={styles.badge + ' ' + styles.unavailable}>Unavailable</span>;
    }

    return <span className={styles.badge + ' ' + styles.available}>Available</span>;
  };

  const canClaim = cooldownInfo.canClaim && timeRemaining <= 0;

  return (
    <div className={styles.questItem}>
      <div className={styles.questHeader}>
        <h3 className={styles.questTitle}>{quest.title}</h3>
        {getStatusBadge()}
      </div>
      
      {quest.description && (
        <p className={styles.questDescription}>{quest.description}</p>
      )}
      
      <div className={styles.questReward}>
        <span className={styles.rewardLabel}>Reward:</span>
        <span className={styles.rewardAmount}>
          {QuestCurrencyService.formatCurrency(quest.ruby_reward, 'rubies')}
        </span>
      </div>
      
      <div className={styles.questMeta}>
        <span className={styles.metaItem}>
          Claims: {progress?.claims_count || 0}/{quest.max_claims_per_user}
        </span>
        {quest.cooldown_seconds > 0 && (
          <span className={styles.metaItem}>
            Cooldown: {QuestCurrencyService.formatTimeRemaining(quest.cooldown_seconds * 1000)}
          </span>
        )}
      </div>
      
      {!cooldownInfo.canClaim && cooldownInfo.reason && (
        <p className={styles.questError}>{cooldownInfo.reason}</p>
      )}
      
      <button
        className={styles.claimButton}
        onClick={() => onComplete(quest.slug)}
        disabled={!canClaim || isCompleting}
      >
        {isCompleting ? 'Completing...' : canClaim ? 'Complete Quest' : 'Not Available'}
      </button>
    </div>
  );
};

const QuestsPage: React.FC = () => {
  const auth = useAuth();
  const user = auth?.user;
  
  const [quests, setQuests] = useState<Quest[]>([]);
  const [progress, setProgress] = useState<UserQuestProgress[]>([]);
  const [balance, setBalance] = useState<CurrencyBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [completingQuest, setCompletingQuest] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load quests (available to everyone)
      const questsData = await QuestCurrencyService.getActiveQuests();
      setQuests(questsData);
      
      if (user) {
        // Load user-specific data
        const [progressData, balanceData] = await Promise.all([
          QuestCurrencyService.getUserQuestProgress(user.id),
          QuestCurrencyService.getUserBalance(user.id)
        ]);
        
        setProgress(progressData);
        setBalance(balanceData);
      }
    } catch (error) {
      console.error('Error loading quests data:', error);
      toast.error('Failed to load quests');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteQuest = async (slug: string) => {
    if (!user) {
      toast.error('Please log in to complete quests');
      return;
    }

    try {
      setCompletingQuest(slug);
      
      const response = await fetch(`/api/quests/${slug}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ proof: {} })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to complete quest');
      }

      toast.success(result.message);
      
      // Update balance
      setBalance(result.new_balances);
      
      // Reload progress
      const updatedProgress = await QuestCurrencyService.getUserQuestProgress(user.id);
      setProgress(updatedProgress);
      
    } catch (error) {
      console.error('Error completing quest:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to complete quest');
    } finally {
      setCompletingQuest(null);
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading quests...</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Quests</h1>
        <p className={styles.subtitle}>Complete quests to earn Rubies and unlock rewards!</p>
        
        {balance && (
          <div className={styles.balance}>
            <div className={styles.balanceItem}>
              <span className={styles.balanceLabel}>Rubies:</span>
              <span className={styles.balanceAmount}>
                {QuestCurrencyService.formatCurrency(balance.rubies, 'rubies')}
              </span>
            </div>
            <div className={styles.balanceItem}>
              <span className={styles.balanceLabel}>Gold:</span>
              <span className={styles.balanceAmount}>
                {QuestCurrencyService.formatCurrency(balance.gold, 'gold')}
              </span>
            </div>
          </div>
        )}
      </div>

      {!user && (
        <div className={styles.loginPrompt}>
          <p>Please log in to track your quest progress and earn rewards.</p>
        </div>
      )}

      <div className={styles.questsList}>
        {quests.length === 0 ? (
          <div className={styles.noQuests}>No quests available at the moment.</div>
        ) : (
          quests.map(quest => {
            const questProgress = progress.find(p => p.quest_id === quest.id);
            return (
              <QuestItem
                key={quest.id}
                quest={quest}
                progress={questProgress}
                onComplete={handleCompleteQuest}
                isCompleting={completingQuest === quest.slug}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

export default QuestsPage;