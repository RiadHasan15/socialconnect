/**
 * Admin Data Hooks
 * Custom hooks for admin dashboard data management
 * Created: January 3, 2025
 */

import { useState, useEffect, useCallback } from 'react';
import { AdminDataService, AdminUser, AdminCreator, AdminTransaction, AdminStats, RevenueData, SubscriptionMetrics, CreatorMetrics } from './adminDataServices';

// =============================================
// ADMIN STATS HOOK
// =============================================

export const useAdminStats = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await AdminDataService.getAdminStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch admin stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, loading, error, refetch: fetchStats };
};

// =============================================
// ADMIN USERS HOOK
// =============================================

export const useAdminUsers = (
  limit = 50,
  offset = 0,
  searchTerm = '',
  planFilter: 'all' | 'free' | 'pro' | 'elite' = 'all'
) => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await AdminDataService.getAllUsers(limit, offset, searchTerm, planFilter);
      setUsers(data.users);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  }, [limit, offset, searchTerm, planFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  return { users, total, loading, error, refetch: fetchUsers };
};

// =============================================
// ADMIN CREATORS HOOK
// =============================================

export const useAdminCreators = (
  limit = 50,
  offset = 0,
  searchTerm = ''
) => {
  const [creators, setCreators] = useState<AdminCreator[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCreators = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await AdminDataService.getAllCreators(limit, offset, searchTerm);
      setCreators(data.creators);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch creators');
    } finally {
      setLoading(false);
    }
  }, [limit, offset, searchTerm]);

  useEffect(() => {
    fetchCreators();
  }, [fetchCreators]);

  return { creators, total, loading, error, refetch: fetchCreators };
};

// =============================================
// ADMIN TRANSACTIONS HOOK
// =============================================

export const useAdminTransactions = (
  limit = 100,
  offset = 0,
  searchTerm = '',
  typeFilter: 'all' | 'tip' | 'subscription' | 'coin_purchase' | 'creator_payout' | 'refund' = 'all'
) => {
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await AdminDataService.getAllTransactions(limit, offset, searchTerm, typeFilter);
      setTransactions(data.transactions);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  }, [limit, offset, searchTerm, typeFilter]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  return { transactions, total, loading, error, refetch: fetchTransactions };
};

// =============================================
// REVENUE DATA HOOK
// =============================================

export const useRevenueData = () => {
  const [data, setData] = useState<RevenueData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const revenueData = await AdminDataService.getRevenueData();
      setData(revenueData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch revenue data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

// =============================================
// SUBSCRIPTION METRICS HOOK
// =============================================

export const useSubscriptionMetrics = () => {
  const [data, setData] = useState<SubscriptionMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const metrics = await AdminDataService.getSubscriptionMetrics();
      setData(metrics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch subscription metrics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

// =============================================
// CREATOR METRICS HOOK
// =============================================

export const useCreatorMetrics = () => {
  const [data, setData] = useState<CreatorMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const metrics = await AdminDataService.getCreatorMetrics();
      setData(metrics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch creator metrics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

// =============================================
// ADMIN ACTIONS HOOK
// =============================================

export const useAdminActions = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateUserStatus = useCallback(async (userId: string, isBanned: boolean) => {
    try {
      setLoading(true);
      setError(null);
      const result = await AdminDataService.updateUserStatus(userId, isBanned);
      if (!result.success) {
        setError(result.message);
      }
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update user status';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyCreator = useCallback(async (creatorId: string) => {
    try {
      setLoading(true);
      setError(null);
      const result = await AdminDataService.verifyCreator(creatorId);
      if (!result.success) {
        setError(result.message);
      }
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to verify creator';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const updateUserProfile = useCallback(async (userId: string, updates: Partial<AdminUser>) => {
    try {
      setLoading(true);
      setError(null);
      const result = await AdminDataService.updateUserProfile(userId, updates);
      if (!result.success) {
        setError(result.message);
      }
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update user profile';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    updateUserStatus,
    verifyCreator,
    updateUserProfile,
    loading,
    error
  };
};

// =============================================
// SUBSCRIPTION DISTRIBUTION HOOK
// =============================================

export const useSubscriptionDistribution = () => {
  const [data, setData] = useState<Array<{ name: string; value: number; color: string; percentage: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const distribution = await AdminDataService.getSubscriptionDistribution();
      setData(distribution);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch subscription distribution');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

// =============================================
// CONVERSION FUNNEL HOOK
// =============================================

export const useConversionFunnel = () => {
  const [data, setData] = useState<Array<{ stage: string; count: number; percentage: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const funnel = await AdminDataService.getConversionFunnel();
      setData(funnel);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch conversion funnel');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};