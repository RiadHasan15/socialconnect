import { useState, useEffect, useCallback } from 'react';
import { ProfileViewService, ProfileViewStats } from './profileViewService';

export interface UseProfileViewTrackingResult {
  stats: ProfileViewStats | null;
  loading: boolean;
  error: string | null;
  trackView: () => Promise<void>;
  refetch: () => Promise<void>;
}

/**
 * Hook for tracking and managing profile views
 */
export function useProfileViewTracking(profileUserId: string): UseProfileViewTrackingResult {
  const [stats, setStats] = useState<ProfileViewStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    if (!profileUserId) return;

    setLoading(true);
    setError(null);

    try {
      const profileStats = await ProfileViewService.getProfileViewStats(profileUserId);
      setStats(profileStats);
    } catch (err) {
      console.error('Error fetching profile view stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch profile view stats');
    } finally {
      setLoading(false);
    }
  }, [profileUserId]);

  const trackView = useCallback(async () => {
    if (!profileUserId) return;

    try {
      // Get user's IP and user agent for tracking
      const userAgent = navigator.userAgent;
      
      // For now, we'll track without IP (Supabase will handle this)
      // In a real app, you might want to get the user's IP from your backend
      await ProfileViewService.trackProfileView(
        profileUserId,
        undefined, // viewerUserId - will be null for anonymous tracking
        undefined, // ipAddress - will be null for now
        userAgent
      );

      // Refresh stats after tracking
      await fetchStats();
    } catch (err) {
      console.error('Error tracking profile view:', err);
      // Don't set error state for tracking failures to avoid disrupting UX
    }
  }, [profileUserId, fetchStats]);

  const refetch = useCallback(async () => {
    await fetchStats();
  }, [fetchStats]);

  // Fetch stats on mount
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    trackView,
    refetch
  };
}

/**
 * Hook for just tracking profile views (without fetching stats)
 */
export function useProfileViewTracker(profileUserId: string) {
  const [isTracking, setIsTracking] = useState(false);

  const trackView = useCallback(async () => {
    if (!profileUserId || isTracking) return;

    setIsTracking(true);

    try {
      const userAgent = navigator.userAgent;
      
      await ProfileViewService.trackProfileView(
        profileUserId,
        undefined, // viewerUserId
        undefined, // ipAddress
        userAgent
      );
    } catch (err) {
      console.error('Error tracking profile view:', err);
    } finally {
      setIsTracking(false);
    }
  }, [profileUserId, isTracking]);

  return {
    trackView,
    isTracking
  };
}
