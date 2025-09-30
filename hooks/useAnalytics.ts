import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../helpers/useAuth';

export interface BasicAnalytics {
  totalEarnings: number;
  totalSubscribers: number;
  totalFollowers: number;
  totalTips: number;
  totalTipAmount: number;
  averageTipAmount: number;
  thisMonthEarnings: number;
  thisMonthSubscribers: number;
  thisMonthTips: number;
  profileViews: number;
  premiumPosts: number;
}

export interface AnalyticsData {
  overview: BasicAnalytics;
  recentActivity: {
    date: string;
    earnings: number;
    tips: number;
    subscribers: number;
  }[];
}

export function useAnalytics() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const auth = useAuth();

  const fetchAnalytics = useCallback(async () => {
    if (!auth?.user) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/analytics/creator');
      const result = await response.json();

      if (response.ok && result.success) {
        setAnalytics(result.data);
      } else {
        setError(result.error || 'Failed to fetch analytics');
      }
    } catch (err) {
      setError('An error occurred while fetching analytics');
      console.error('Analytics error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [auth?.user]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    analytics,
    isLoading,
    error,
    refreshAnalytics: fetchAnalytics
  };
}