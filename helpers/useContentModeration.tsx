/**
 * Content Moderation Hooks
 * React hooks for content moderation functionality
 * Created: January 3, 2025
 */

import { useState, useEffect, useCallback } from 'react';
import { ContentModerationService, ContentReport, ModerationAction, ModerationStats } from './contentModerationService';

type ActualModerationStats = {
  totalModerated: number;
  approved: number;
  flagged: number;
  hidden: number;
  removed: number;
  topCategories: Record<string, number>;
};

/**
 * Hook for fetching moderation queue
 */
export const useModerationQueue = (limit: number = 50, offset: number = 0) => {
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await ContentModerationService.getModerationQueue(limit, offset);
      setReports(result.reports);
      setTotal(result.total);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch moderation queue';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [limit, offset]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  return {
    reports,
    total,
    loading,
    error,
    refetch: fetchReports
  };
};

/**
 * Hook for moderation statistics
 */
export const useModerationStats = () => {
  const [stats, setStats] = useState<ActualModerationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await ContentModerationService.getModerationStats();
      setStats(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch moderation stats';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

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
 * Hook for moderation actions
 */
export const useModerationActions = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolveReport = useCallback(async (
    reportId: string,
    actionType: ModerationAction['action_type'],
    actionReason?: string
  ) => {
    try {
      setLoading(true);
      setError(null);
      const result = await ContentModerationService.resolveReport(reportId, actionType, actionReason);
      if (!result.success) {
        setError(result.message);
      }
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to resolve report';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const createReport = useCallback(async (
    postId: string,
    reason: string,
    description?: string
  ) => {
    try {
      setLoading(true);
      setError(null);
      const result = await ContentModerationService.createReport(postId, reason, description);
      if (!result.success) {
        setError(result.message);
      }
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create report';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    resolveReport,
    createReport,
    loading,
    error
  };
};

/**
 * Hook for report history
 */
export const useReportHistory = (limit: number = 50, offset: number = 0) => {
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await ContentModerationService.getReportHistory(limit, offset);
      setReports(result.reports);
      setTotal(result.total);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch report history';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [limit, offset]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return {
    reports,
    total,
    loading,
    error,
    refetch: fetchHistory
  };
};

/**
 * Hook for report actions
 */
export const useReportActions = (reportId: string) => {
  const [actions, setActions] = useState<ModerationAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActions = useCallback(async () => {
    if (!reportId) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await ContentModerationService.getReportActions(reportId);
      setActions(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch report actions';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [reportId]);

  useEffect(() => {
    fetchActions();
  }, [fetchActions]);

  return {
    actions,
    loading,
    error,
    refetch: fetchActions
  };
};
