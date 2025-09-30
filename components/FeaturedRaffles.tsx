import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Gift, Trophy, Users, Clock } from 'lucide-react';
import { raffleService, Raffle } from '../helpers/raffleService';
import { Avatar } from './Avatar';
import styles from './FeaturedRaffles.module.css';

export function FeaturedRaffles() {
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFeaturedRaffles();
  }, []);

  const loadFeaturedRaffles = async () => {
    try {
      // Get live raffles that are set to show on feed
      const result = await raffleService.getRaffles({
        status: 'live',
        show_on_feed: true,
        limit: 6
      });
      
      setRaffles(result.raffles);
    } catch (error) {
      console.error('Failed to load featured raffles:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeRemaining = (endTime: string) => {
    const end = new Date(endTime);
    const now = new Date();
    const diff = end.getTime() - now.getTime();
    
    if (diff <= 0) return 'Ended';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d left`;
    if (hours > 0) return `${hours}h left`;
    return 'Ending soon';
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <h3 className={styles.title}>Latest Raffles</h3>
        <div className={styles.loading}>
          <div className={styles.loadingSkeleton}></div>
        </div>
      </div>
    );
  }

  if (raffles.length === 0) {
    return null; // Don't show section if no raffles
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          <Gift className={styles.titleIcon} />
          Latest Raffles
        </h3>
        <div className={styles.headerActions}>
          <Link href="/quests" className={styles.questsLink} title="Daily Quests">
            💎
          </Link>
          <Link href="/raffles" className={styles.viewAll}>
            View All
          </Link>
        </div>
      </div>
      
      <div className={styles.raffleGrid}>
        {raffles.map((raffle) => (
          <Link 
            key={raffle.id} 
            href={`/raffles/${raffle.id}`}
            className={styles.raffleCard}
          >
            <div className={styles.raffleImage}>
              {raffle.image_url ? (
                <img 
                  src={raffle.image_url} 
                  alt={raffle.title}
                  className={styles.image}
                />
              ) : (
                <div className={styles.imagePlaceholder}>
                  <Gift className={styles.placeholderIcon} />
                </div>
              )}
              
              <div className={styles.raffleStatus}>
                <span className={styles.statusBadge}>
                  <Trophy className={styles.statusIcon} />
                  LIVE
                </span>
              </div>
            </div>
            
            <div className={styles.raffleContent}>
              <h4 className={styles.raffleTitle}>{raffle.title}</h4>
              
              <div className={styles.raffleStats}>
                <div className={styles.stat}>
                  <Users className={styles.statIcon} />
                  <span>{raffle.total_participants}</span>
                </div>
                
                <div className={styles.stat}>
                  <Gift className={styles.statIcon} />
                  <span>{raffle.total_entries}</span>
                </div>
                
                <div className={styles.stat}>
                  <Clock className={styles.statIcon} />
                  <span>{formatTimeRemaining(raffle.end_time)}</span>
                </div>
              </div>
              
              {/* Entry costs */}
              <div className={styles.entryCosts}>
                {raffle.coin_entry_cost > 0 && (
                  <span className={styles.cost}>
                    {raffle.coin_entry_cost} coins
                  </span>
                )}
                {raffle.ruby_entry_cost > 0 && (
                  <span className={styles.cost}>
                    {raffle.ruby_entry_cost} rubies
                  </span>
                )}
              </div>
              
              {/* Winners count */}
              <div className={styles.winners}>
                <Trophy className={styles.winnersIcon} />
                <span>{raffle.winner_count} winner{raffle.winner_count > 1 ? 's' : ''}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}