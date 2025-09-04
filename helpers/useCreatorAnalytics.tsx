/**
 * Creator Analytics Hook
 * React hook for creator statistics and analytics
 * Created: January 3, 2025
 */

import { useState, useEffect, useCallback } from 'react';
import { CreatorAnalyticsService, CreatorStats, CreatorAnalytics } from './creatorAnalyticsService';

/**
 * Hook for fetching creator statistics
 */
export const useCreatorStats = (creatorId: string) => {
  const [stats, setStats] = useState<CreatorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    if (!creatorId) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await CreatorAnalyticsService.getCreatorStats(creatorId);
      setStats(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch creator stats';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [creatorId]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    refetch: fetchStats
  };
};

/**
 * Hook for comprehensive creator analytics
 */
export const useCreatorAnalytics = (creatorId: string) => {
  const [analytics, setAnalytics] = useState<CreatorAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    if (!creatorId) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await CreatorAnalyticsService.getCreatorAnalytics(creatorId);
      setAnalytics(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch creator analytics';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [creatorId]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    analytics,
    loading,
    error,
    refetch: fetchAnalytics
  };
};
