/**
 * Platform Fee Hook
 * React hook for managing platform fee configuration
 * Created: January 3, 2025
 */

import { useState, useEffect, useCallback } from 'react';
import { PlatformFeeService, PlatformFeeConfig, FeeCalculationResult } from './platformFeeService';
import { useAuth } from './useAuth';

export const usePlatformFee = () => {
  const { user } = useAuth();
  const [currentConfig, setCurrentConfig] = useState<PlatformFeeConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const fetchCurrentConfig = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const config = await PlatformFeeService.getCurrentFeeConfig();
      setCurrentConfig(config);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch platform fee config';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateFeeConfig = useCallback(async (
    feePercentage: number,
    minimumFee: number = 0,
    maximumFee: number = 1000
  ) => {
    try {
      setUpdating(true);
      setError(null);

      // Validate the configuration
      const validation = PlatformFeeService.validateFeeConfig(feePercentage, minimumFee, maximumFee);
      if (!validation.isValid) {
        setError(validation.errors.join(', '));
        return { success: false, message: validation.errors.join(', ') };
      }

      const result = await PlatformFeeService.updateFeeConfig(
        feePercentage,
        minimumFee,
        maximumFee,
        user?.id
      );

      if (result.success && result.config) {
        setCurrentConfig(result.config);
      }

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update platform fee';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setUpdating(false);
    }
  }, [user]);

  const calculateFee = useCallback((amount: number): FeeCalculationResult => {
    return PlatformFeeService.calculatePlatformFee(amount, currentConfig);
  }, [currentConfig]);

  const getFeePreview = useCallback((amounts: number[]) => {
    return PlatformFeeService.getFeePreview(amounts, currentConfig);
  }, [currentConfig]);

  const getImpactAnalysis = useCallback(async (newFeePercentage: number, days: number = 30) => {
    try {
      return await PlatformFeeService.getFeeImpactAnalysis(newFeePercentage, days);
    } catch (err) {
      console.error('Error getting impact analysis:', err);
      return {
        currentRevenue: 0,
        projectedRevenue: 0,
        revenueChange: 0,
        percentageChange: 0
      };
    }
  }, []);

  useEffect(() => {
    fetchCurrentConfig();
  }, [fetchCurrentConfig]);

  return {
    currentConfig,
    loading,
    error,
    updating,
    updateFeeConfig,
    calculateFee,
    getFeePreview,
    getImpactAnalysis,
    refetch: fetchCurrentConfig
  };
};

export const useFeeHistory = (limit: number = 10) => {
  const [history, setHistory] = useState<PlatformFeeConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const feeHistory = await PlatformFeeService.getFeeHistory(limit);
      setHistory(feeHistory);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch fee history';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return {
    history,
    loading,
    error,
    refetch: fetchHistory
  };
};
