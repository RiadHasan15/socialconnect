/**
 * View Tracking Hooks
 * React hooks for profile and photo view tracking
 * Created: January 3, 2025
 */

import { useState, useEffect, useCallback } from 'react';
import { ViewTrackingService, ProfileViewStats, PhotoViewStats } from './viewTrackingService';
import { useAuth } from './useAuth';

/**
 * Hook for tracking profile views
 */
export const useProfileViewTracking = (profileUserId: string) => {
  const auth = useAuth();
  const user = auth?.user;
  const [stats, setStats] = useState<ProfileViewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const trackView = useCallback(async () => {
    if (!profileUserId) return;
    
    try {
      setError(null);
      const result = await ViewTrackingService.trackProfileView(
        profileUserId,
        user?.id
      );
      
      if (result.success && result.stats) {
        setStats(result.stats);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to track profile view';
      setError(errorMessage);
    }
  }, [profileUserId, user?.id]);

  const fetchStats = useCallback(async () => {
    if (!profileUserId) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await ViewTrackingService.getProfileViewSummary(profileUserId);
      setStats(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch profile view stats';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [profileUserId]);

  // Auto-track view when component mounts (if not the user's own profile)
  useEffect(() => {
    if (profileUserId && user?.id !== profileUserId) {
      trackView();
    }
  }, [profileUserId, user?.id, trackView]);

  // Fetch initial stats
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    trackView,
    refetch: fetchStats
  };
};

/**
 * Hook for tracking photo views
 */
export const usePhotoViewTracking = (photoUrl: string, photoOwnerId: string) => {
  const auth = useAuth();
  const user = auth?.user;
  const [stats, setStats] = useState<PhotoViewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const trackView = useCallback(async () => {
    if (!photoUrl || !photoOwnerId) return;
    
    try {
      setError(null);
      const result = await ViewTrackingService.trackPhotoView(
        photoUrl,
        photoOwnerId,
        user?.id
      );
      
      if (result.success && result.stats) {
        setStats(result.stats);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to track photo view';
      setError(errorMessage);
    }
  }, [photoUrl, photoOwnerId, user?.id]);

  const fetchStats = useCallback(async () => {
    if (!photoUrl) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await ViewTrackingService.getPhotoViewSummary(photoUrl);
      if (result) {
        result.photoOwnerId = photoOwnerId; // Set the owner ID
        setStats(result);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch photo view stats';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [photoUrl, photoOwnerId]);

  // Fetch initial stats
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    trackView,
    refetch: fetchStats
  };
};

/**
 * Hook for getting profile view stats without auto-tracking
 */
export const useProfileViewStats = (profileUserId: string) => {
  const [stats, setStats] = useState<ProfileViewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    if (!profileUserId) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await ViewTrackingService.getProfileViewSummary(profileUserId);
      setStats(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch profile view stats';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [profileUserId]);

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
 * Hook for getting photo view stats without auto-tracking
 */
export const usePhotoViewStats = (photoUrl: string, photoOwnerId: string) => {
  const [stats, setStats] = useState<PhotoViewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    if (!photoUrl) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await ViewTrackingService.getPhotoViewSummary(photoUrl);
      if (result) {
        result.photoOwnerId = photoOwnerId; // Set the owner ID
        setStats(result);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch photo view stats';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [photoUrl, photoOwnerId]);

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
