/**
 * Rate My Fit - Public Page
 * Monthly outfit competition with likes and prizes
 */

import React, { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import { Trophy, Calendar, Upload, Filter, Heart } from 'lucide-react';
import { FitEntryCard } from '../components/RateMyFit/FitEntryCard';
import { UploadFlow } from '../components/RateMyFit/UploadFlow';
import { useAuth } from '../helpers/useAuth';
import type {
  FitEntryWithUser,
  FitPrize,
  LeaderboardEntry,
  MonthOption,
} from '../types/rate-my-fit';
import { getCurrentMonthKey, getMonthOptions } from '../helpers/rateMyFitValidation';
import styles from './rate-my-fit.module.css';

const RateMyFitPage: React.FC = () => {
  const auth = useAuth();
  const user = auth?.user;
  const isAuthenticated = !!user;
  
  // State
  const [entries, setEntries] = useState<FitEntryWithUser[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [prize, setPrize] = useState<FitPrize | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [monthOptions, setMonthOptions] = useState<MonthOption[]>([]);
  const [view, setView] = useState<'grid' | 'leaderboard'>('grid');
  const [sort, setSort] = useState<'top' | 'new'>('top');
  const [showUpload, setShowUpload] = useState(false);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Load month options
  useEffect(() => {
    const options = getMonthOptions(12);
    setMonthOptions(options);
  }, []);

  // Fetch entries
  const fetchEntries = useCallback(async (pageNum: number = 1, reset: boolean = false) => {
    try {
      setLoading(true);
      
      const token = localStorage.getItem('supabase.auth.token');
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(
        `/api/rate-my-fit/entries?month_key=${selectedMonth}&sort=${sort}&page=${pageNum}&limit=20`,
        { headers }
      );

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.code === 'SCHEMA_MISSING') {
          console.warn('Rate My Fit feature not configured:', errorData.error);
          setEntries([]);
          setHasMore(false);
          return;
        }
        throw new Error('Failed to fetch entries');
      }

      const data = await response.json();

      if (reset) {
        setEntries(data.entries);
      } else {
        setEntries((prev) => [...prev, ...data.entries]);
      }

      setHasMore(data.pagination.has_more);
      setPage(pageNum);
    } catch (error) {
      console.error('Failed to fetch entries:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, sort]);

  // Fetch leaderboard
  const fetchLeaderboard = useCallback(async () => {
    try {
      const response = await fetch(`/api/rate-my-fit/leaderboard?month_key=${selectedMonth}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.code === 'SCHEMA_MISSING') {
          console.warn('Rate My Fit feature not configured:', errorData.error);
          setLeaderboard([]);
          return;
        }
        throw new Error('Failed to fetch leaderboard');
      }

      const data = await response.json();
      setLeaderboard(data.leaderboard.entries);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    }
  }, [selectedMonth]);

  // Fetch prize
  const fetchPrize = useCallback(async () => {
    try {
      const response = await fetch(`/api/rate-my-fit/prize?month_key=${selectedMonth}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.code === 'SCHEMA_MISSING') {
          console.warn('Rate My Fit feature not configured:', errorData.error);
          setPrize(null);
          return;
        }
        throw new Error('Failed to fetch prize');
      }

      const data = await response.json();
      setPrize(data.prize);
    } catch (error) {
      console.error('Failed to fetch prize:', error);
    }
  }, [selectedMonth]);

  // Initial load
  useEffect(() => {
    fetchEntries(1, true);
    fetchLeaderboard();
    fetchPrize();
  }, [selectedMonth, sort, fetchEntries, fetchLeaderboard, fetchPrize]);

  // Handle like
  const handleLike = async (entryId: string) => {
    if (!isAuthenticated) {
      alert('Please sign in to like entries');
      return;
    }

    try {
      const token = localStorage.getItem('supabase.auth.token');
      const response = await fetch(`/api/rate-my-fit/entries/${entryId}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          device_fingerprint: 'browser-' + Date.now(), // Simple fingerprint
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to like entry');
      }

      // Update entry in state
      setEntries((prev) =>
        prev.map((entry) =>
          entry.id === entryId
            ? { ...entry, like_count: entry.like_count + 1, user_has_liked: true }
            : entry
        )
      );

      // Refresh leaderboard if on that view
      if (view === 'leaderboard') {
        fetchLeaderboard();
      }
    } catch (error: any) {
      alert(error.message);
    }
  };

  // Handle unlike
  const handleUnlike = async (entryId: string) => {
    if (!isAuthenticated) return;

    try {
      const token = localStorage.getItem('supabase.auth.token');
      const response = await fetch(`/api/rate-my-fit/entries/${entryId}/like`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to unlike entry');
      }

      // Update entry in state
      setEntries((prev) =>
        prev.map((entry) =>
          entry.id === entryId
            ? { ...entry, like_count: Math.max(0, entry.like_count - 1), user_has_liked: false }
            : entry
        )
      );

      // Refresh leaderboard if on that view
      if (view === 'leaderboard') {
        fetchLeaderboard();
      }
    } catch (error) {
      console.error('Failed to unlike entry:', error);
    }
  };

  // Load more entries
  const loadMore = () => {
    if (!loading && hasMore) {
      fetchEntries(page + 1, false);
    }
  };

  return (
    <>
      <Head>
        <title>Rate My Fit - Monthly Outfit Competition</title>
        <meta name="description" content="Show off your style and compete for prizes in our monthly outfit competition" />
      </Head>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerContent}>
            <h1 className={styles.title}>
              <Trophy className={styles.titleIcon} />
              Rate My Fit
            </h1>
            <p className={styles.subtitle}>
              Show off your style, get likes, and win prizes!
            </p>
          </div>

          {isAuthenticated && (
            <button
              className={styles.uploadButton}
              onClick={() => setShowUpload(true)}
            >
              <Upload size={20} />
              Upload Fit
            </button>
          )}
        </div>

          {/* Prize Card */}
          {prize && (
            <div className={styles.prizeCard}>
              {prize.image_url && (
                <div className={styles.prizeImage}>
                  <img src={prize.image_url} alt={prize.title} />
                </div>
              )}
              <div className={styles.prizeContent}>
                <h3 className={styles.prizeTitle}>{prize.title}</h3>
                {prize.description && (
                  <p className={styles.prizeDescription}>{prize.description}</p>
                )}
                <div className={styles.prizeMeta}>
                  <Trophy size={16} />
                  <span>This Month's Prize</span>
                </div>
              </div>
            </div>
          )}

          {/* Controls */}
          <div className={styles.controls}>
            {/* Month Selector */}
            <div className={styles.monthSelector}>
              <Calendar size={18} />
              <select
                value={selectedMonth}
                onChange={(e) => {
                  setSelectedMonth(e.target.value);
                  setPage(1);
                }}
                className={styles.select}
              >
                {monthOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                    {option.isCurrent && ' (Current)'}
                  </option>
                ))}
              </select>
            </div>

            {/* View Toggle */}
            <div className={styles.viewToggle}>
              <button
                className={`${styles.viewButton} ${view === 'grid' ? styles.active : ''}`}
                onClick={() => setView('grid')}
              >
                Grid
              </button>
              <button
                className={`${styles.viewButton} ${view === 'leaderboard' ? styles.active : ''}`}
                onClick={() => setView('leaderboard')}
              >
                Leaderboard
              </button>
            </div>

            {/* Sort */}
            {view === 'grid' && (
              <div className={styles.sortButtons}>
                <Filter size={18} />
                <button
                  className={`${styles.sortButton} ${sort === 'top' ? styles.active : ''}`}
                  onClick={() => setSort('top')}
                >
                  Top
                </button>
                <button
                  className={`${styles.sortButton} ${sort === 'new' ? styles.active : ''}`}
                  onClick={() => setSort('new')}
                >
                  New
                </button>
              </div>
            )}
          </div>

          {/* Content */}
          {view === 'grid' ? (
            <div className={styles.grid}>
              {entries.map((entry) => (
                <FitEntryCard
                  key={entry.id}
                  entry={entry}
                  onLike={handleLike}
                  onUnlike={handleUnlike}
                  isAuthenticated={isAuthenticated}
                />
              ))}
            </div>
          ) : (
            <div className={styles.leaderboard}>
              {leaderboard.map((item) => (
                <div 
                  key={item.entry.id} 
                  className={`${styles.leaderboardItem} ${
                    item.rank === 1 ? styles.top1 : 
                    item.rank === 2 ? styles.top2 : 
                    item.rank === 3 ? styles.top3 : ''
                  }`}
                >
                  {/* Rank */}
                  <div className={styles.rank}>
                    {item.rank <= 3 ? (
                      <Trophy
                        size={28}
                        className={styles[`trophy${item.rank}`]}
                      />
                    ) : (
                      <span className={styles.rankNumber}>{item.rank}</span>
                    )}
                  </div>

                  {/* Image */}
                  <div className={styles.leaderboardImage}>
                    <img 
                      src={item.entry.image_url_large} 
                      alt={`Outfit by ${item.entry.user?.username}`}
                    />
                  </div>

                  {/* User Info */}
                  <div className={styles.leaderboardUser}>
                    <div className={styles.leaderboardUsername}>
                      {item.entry.user?.display_name || item.entry.user?.username || 'User'}
                      {item.entry.user?.is_verified && (
                        <span className={styles.leaderboardVerified}>✓</span>
                      )}
                    </div>
                    <div className={styles.leaderboardUserHandle}>
                      @{item.entry.user?.username || 'unknown'}
                    </div>
                  </div>

                  {/* Likes */}
                  <div className={styles.leaderboardLikes}>
                    <Heart size={20} fill="currentColor" />
                    {item.like_count}
                  </div>

                  {/* Actions */}
                  <div className={styles.leaderboardActions}>
                    <button
                      className={styles.leaderboardButton}
                      onClick={() => {
                        if (item.entry.user_has_liked) {
                          handleUnlike(item.entry.id);
                        } else {
                          handleLike(item.entry.id);
                        }
                      }}
                      disabled={!isAuthenticated}
                    >
                      {item.entry.user_has_liked ? 'Unlike' : 'Like'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Load More */}
          {view === 'grid' && hasMore && (
            <div className={styles.loadMore}>
              <button
                className={styles.loadMoreButton}
                onClick={loadMore}
                disabled={loading}
              >
                {loading ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && entries.length === 0 && (
            <div className={styles.emptyState}>
              <Trophy size={64} className={styles.emptyIcon} />
              <h3>No entries yet</h3>
              <p>Be the first to upload your fit for this month!</p>
            </div>
          )}

        {/* Upload Modal */}
        {showUpload && (
          <div className={styles.modal}>
            <div className={styles.modalOverlay} onClick={() => setShowUpload(false)} />
            <div className={styles.modalContent}>
              <UploadFlow
                onSuccess={() => {
                  setShowUpload(false);
                  fetchEntries(1, true);
                }}
                onCancel={() => setShowUpload(false)}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default RateMyFitPage;

