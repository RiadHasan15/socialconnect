/**
 * Platform Fee Service
 * Handles dynamic platform fee management and calculation
 * Created: January 3, 2025
 */

import { supabase } from '../supabase/client';

export interface PlatformFeeConfig {
  id: string;
  fee_percentage: number;
  minimum_fee: number;
  maximum_fee: number;
  is_active: boolean;
  effective_date: string;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface FeeCalculationResult {
  original_amount: number;
  fee_percentage: number;
  calculated_fee: number;
  final_fee: number;
  net_amount: number;
  platform_revenue: number;
}

export class PlatformFeeService {
  /**
   * Get current active platform fee configuration
   */
  static async getCurrentFeeConfig(): Promise<PlatformFeeConfig | null> {
    try {
      const { data, error } = await supabase
        .from('platform_fee_configs')
        .select('*')
        .eq('is_active', true)
        .order('effective_date', { ascending: false })
        .limit(1)
        .single();

      if (error) {
        console.error('Error fetching platform fee config:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in getCurrentFeeConfig:', error);
      return null;
    }
  }

  /**
   * Update platform fee configuration (admin only)
   */
  static async updateFeeConfig(
    feePercentage: number,
    minimumFee: number = 0,
    maximumFee: number = 1000,
    adminUserId?: string
  ): Promise<{ success: boolean; message: string; config?: PlatformFeeConfig }> {
    try {
      // First, deactivate current config
      await supabase
        .from('platform_fee_configs')
        .update({ is_active: false })
        .eq('is_active', true);

      // Create new active config
      const { data, error } = await supabase
        .from('platform_fee_configs')
        .insert({
          fee_percentage: feePercentage,
          minimum_fee: minimumFee,
          maximum_fee: maximumFee,
          is_active: true,
          effective_date: new Date().toISOString(),
          created_by: adminUserId || null
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating platform fee config:', error);
        return { success: false, message: error.message };
      }

      return {
        success: true,
        message: `Platform fee updated to ${feePercentage}%`,
        config: data
      };
    } catch (error) {
      console.error('Error in updateFeeConfig:', error);
      return {
        success: false,
        message: 'Failed to update platform fee configuration'
      };
    }
  }

  /**
   * Calculate platform fee for a transaction
   */
  static calculatePlatformFee(
    amount: number,
    feeConfig?: PlatformFeeConfig
  ): FeeCalculationResult {
    // Use provided config or get default values
    const feePercentage = feeConfig?.fee_percentage || 5.0;
    const minimumFee = feeConfig?.minimum_fee || 0;
    const maximumFee = feeConfig?.maximum_fee || 1000;

    // Calculate the fee
    const calculatedFee = (amount * feePercentage) / 100;
    
    // Apply minimum and maximum limits
    const finalFee = Math.max(minimumFee, Math.min(calculatedFee, maximumFee));
    
    // Calculate net amount and platform revenue
    const netAmount = amount - finalFee;
    const platformRevenue = finalFee;

    return {
      original_amount: amount,
      fee_percentage: feePercentage,
      calculated_fee: calculatedFee,
      final_fee: finalFee,
      net_amount: netAmount,
      platform_revenue: platformRevenue
    };
  }

  /**
   * Get fee calculation preview for different amounts
   */
  static getFeePreview(
    amounts: number[],
    feeConfig?: PlatformFeeConfig
  ): Array<{ amount: number; fee: number; net: number }> {
    return amounts.map(amount => {
      const calculation = this.calculatePlatformFee(amount, feeConfig);
      return {
        amount,
        fee: calculation.final_fee,
        net: calculation.net_amount
      };
    });
  }

  /**
   * Get platform fee history
   */
  static async getFeeHistory(limit: number = 10): Promise<PlatformFeeConfig[]> {
    try {
      const { data, error } = await supabase
        .from('platform_fee_configs')
        .select('*')
        .order('effective_date', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching fee history:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getFeeHistory:', error);
      return [];
    }
  }

  /**
   * Validate fee configuration
   */
  static validateFeeConfig(
    feePercentage: number,
    minimumFee: number,
    maximumFee: number
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (feePercentage < 0 || feePercentage > 100) {
      errors.push('Fee percentage must be between 0% and 100%');
    }

    if (minimumFee < 0) {
      errors.push('Minimum fee cannot be negative');
    }

    if (maximumFee < minimumFee) {
      errors.push('Maximum fee must be greater than or equal to minimum fee');
    }

    if (feePercentage > 50) {
      errors.push('Warning: Fee percentage above 50% may impact user experience');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get fee impact analysis
   */
  static async getFeeImpactAnalysis(
    newFeePercentage: number,
    days: number = 30
  ): Promise<{
    currentRevenue: number;
    projectedRevenue: number;
    revenueChange: number;
    percentageChange: number;
  }> {
    try {
      // Get current fee config
      const currentConfig = await this.getCurrentFeeConfig();
      
      // Get transaction data for the specified period
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      const { data: transactions, error } = await supabase
        .from('transactions')
        .select('amount, fee, type')
        .gte('created_at', startDate.toISOString())
        .eq('status', 'completed')
        .in('type', ['tip', 'subscription', 'coin_purchase']);

      if (error) {
        console.error('Error fetching transaction data:', error);
        return {
          currentRevenue: 0,
          projectedRevenue: 0,
          revenueChange: 0,
          percentageChange: 0
        };
      }

      // Calculate current revenue
      const currentRevenue = transactions?.reduce((sum, t) => sum + (t.fee || 0), 0) || 0;
      
      // Calculate projected revenue with new fee
      const projectedRevenue = transactions?.reduce((sum, t) => {
        const newCalculation = this.calculatePlatformFee(t.amount, {
          ...currentConfig,
          fee_percentage: newFeePercentage
        } as PlatformFeeConfig);
        return sum + newCalculation.final_fee;
      }, 0) || 0;

      const revenueChange = projectedRevenue - currentRevenue;
      const percentageChange = currentRevenue > 0 ? (revenueChange / currentRevenue) * 100 : 0;

      return {
        currentRevenue,
        projectedRevenue,
        revenueChange,
        percentageChange
      };
    } catch (error) {
      console.error('Error in getFeeImpactAnalysis:', error);
      return {
        currentRevenue: 0,
        projectedRevenue: 0,
        revenueChange: 0,
        percentageChange: 0
      };
    }
  }
}
