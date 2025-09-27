/**
 * Platform Fee Hook
 * React hook for managing platform fee configuration
 * Created: January 3, 2025
 */

import { useState, useEffect, useCallback } from 'react';
import { CommissionCalculation } from './platformFeeService';
import { useAuth } from './useAuth';

// Temporary type definitions until these are properly implemented
type PlatformFeeConfig = {
  id: string;
  rate: number;
  minFee: number;
  maxFee: number;
  createdAt: string;
  fee_percentage: number;
  minimum_fee: number;
  maximum_fee: number;
  effective_date: string;
  is_active: boolean;
};

type FeeCalculationResult = {
  amount: number;
  fee: number;
  netAmount: number;
};

// Stub service methods until PlatformFeeService is fully implemented
const PlatformFeeService = {
  getCurrentFeeConfig: async (): Promise<PlatformFeeConfig> => ({
    id: '1',
    rate: 0.1,
    minFee: 1,
    maxFee: 500,
    createdAt: new Date().toISOString(),
    fee_percentage: 10,
    minimum_fee: 1,
    maximum_fee: 500,
    effective_date: new Date().toISOString(),
    is_active: true
  }),
  validateFeeConfig: (feePercentage: number, minimumFee: number, maximumFee: number) => ({ 
    isValid: true,
    valid: true,
    errors: [] as string[]
  }),
  updateFeeConfig: async (feePercentage: number, minimumFee: number, maximumFee: number, userId?: string) => ({ 
    success: true,
    message: 'Platform fee configuration updated successfully',
    config: {
      id: '1',
      rate: feePercentage / 100,
      minFee: minimumFee,
      maxFee: maximumFee,
      createdAt: new Date().toISOString(),
      fee_percentage: feePercentage,
      minimum_fee: minimumFee,
      maximum_fee: maximumFee,
      effective_date: new Date().toISOString(),
      is_active: true
    }
  }),
  calculatePlatformFee: (amount: number, config?: PlatformFeeConfig): FeeCalculationResult => ({
    amount,
    fee: Math.max(1, Math.min(500, amount * 0.1)),
    netAmount: amount * 0.9
  }),
  getFeePreview: (amounts: number[], config?: PlatformFeeConfig) => [],
  getFeeImpactAnalysis: async (newFeePercentage: number, days: number) => ({ impact: 'low' }),
  getFeeHistory: async (limit: number) => [] as PlatformFeeConfig[]
};

export const usePlatformFee = () => {
  const auth = useAuth();
  const user = auth?.user;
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
    return PlatformFeeService.calculatePlatformFee(amount, currentConfig || undefined);
  }, [currentConfig]);

  const getFeePreview = useCallback((amounts: number[]) => {
    return PlatformFeeService.getFeePreview(amounts, currentConfig || undefined);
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
