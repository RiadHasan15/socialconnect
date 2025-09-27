/**
 * Financial Transaction Security Service
 * Implements critical security measures for all financial operations
 * - Balance validation middleware
 * - Fraud detection algorithms
 * - Secure transaction processing
 * - Double-entry bookkeeping
 * - Transaction monitoring and alerts
 */

import { supabaseServer as supabase } from './supabaseServer';
import { Database } from '../types/supabase';

// Types for financial security
export interface TransactionData {
  sender_id: string;
  recipient_id: string;
  amount: number;
  transaction_type: 'tip' | 'subscription' | 'coin_purchase' | 'premium_unlock' | 'refund' | 'withdrawal';
  description?: string;
  metadata?: Record<string, any>;
  reference_id?: string;
}

export interface BalanceValidationResult {
  isValid: boolean;
  currentBalance: number;
  requiredAmount: number;
  error?: string;
  availableBalance?: number;
  heldBalance?: number;
}

export interface FraudDetectionResult {
  isSuspicious: boolean;
  riskScore: number;
  reasons: string[];
  shouldBlock: boolean;
  requiresManualReview: boolean;
}

export interface TransactionLimits {
  dailyLimit: number;
  monthlyLimit: number;
  perTransactionLimit: number;
  dailySpent: number;
  monthlySpent: number;
}

export class FinancialSecurityService {
  
  /**
   * Validates user balance before any coin spending operation
   * CRITICAL: Must be called before any financial transaction
   */
  static async validateBalance(
    userId: string, 
    requiredAmount: number, 
    transactionType: string = 'general'
  ): Promise<BalanceValidationResult> {
    try {
      console.log(`[FinancialSecurity] Validating balance for user ${userId}, amount: ${requiredAmount}, type: ${transactionType}`);

      // Get current user balance with row-level security
      const { data: user, error } = await supabase
        .from('profiles')
        .select('coin_balance, held_balance')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('[FinancialSecurity] Balance validation error:', error);
        return {
          isValid: false,
          currentBalance: 0,
          requiredAmount,
          error: 'Unable to verify balance - please try again'
        };
      }

      if (!user) {
        console.error('[FinancialSecurity] User not found during balance validation:', userId);
        return {
          isValid: false,
          currentBalance: 0,
          requiredAmount,
          error: 'User account not found'
        };
      }

      const currentBalance = user.coin_balance || 0;
      const heldBalance = user.held_balance || 0;
      const availableBalance = Math.max(0, currentBalance - heldBalance);
      
      const isValid = availableBalance >= requiredAmount;

      // Additional validation for minimum amounts
      if (requiredAmount <= 0) {
        return {
          isValid: false,
          currentBalance,
          requiredAmount,
          availableBalance,
          heldBalance,
          error: 'Invalid transaction amount'
        };
      }

      if (!isValid) {
        console.warn(`[FinancialSecurity] Insufficient balance for user ${userId}: available ${availableBalance} < required ${requiredAmount}`);
      }

      return {
        isValid,
        currentBalance,
        requiredAmount,
        availableBalance,
        heldBalance,
        error: isValid ? undefined : `Insufficient balance. Available: ${availableBalance} coins, Required: ${requiredAmount} coins`
      };

    } catch (error) {
      console.error('[FinancialSecurity] Balance validation exception:', error);
      return {
        isValid: false,
        currentBalance: 0,
        requiredAmount,
        error: 'Balance validation system error'
      };
    }
  }

  /**
   * Fraud detection for transactions
   * Analyzes patterns and flags suspicious activity
   */
  static async detectFraudulentActivity(
    userId: string, 
    amount: number, 
    transactionType: string,
    recipientId?: string
  ): Promise<FraudDetectionResult> {
    try {
      console.log(`[FinancialSecurity] Running fraud detection for user ${userId}, amount: ${amount}, type: ${transactionType}`);

      const now = new Date();
      const oneHour = new Date(now.getTime() - 60 * 60 * 1000);
      const oneDay = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const oneWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      // Get recent transaction history
      const { data: recentTransactions } = await supabase
        .from('financial_transactions')
        .select('*')
        .eq('sender_id', userId)
        .gte('created_at', oneWeek.toISOString())
        .order('created_at', { ascending: false });

      let riskScore = 0;
      const reasons: string[] = [];

      // Check for high-frequency transactions (velocity check)
      const hourlyTransactions = recentTransactions?.filter(t => 
        new Date(t.created_at) >= oneHour
      ).length || 0;

      if (hourlyTransactions > 10) {
        riskScore += 40;
        reasons.push('High frequency transactions detected');
      } else if (hourlyTransactions > 5) {
        riskScore += 20;
        reasons.push('Elevated transaction frequency');
      }

      // Check for unusually large amounts
      const dailyTransactions = recentTransactions?.filter(t => 
        new Date(t.created_at) >= oneDay
      ) || [];

      const dailyTotal = dailyTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
      const averageDaily = dailyTotal / Math.max(1, dailyTransactions.length);

      if (amount > averageDaily * 10 && amount > 100) {
        riskScore += 30;
        reasons.push('Unusually large transaction amount');
      }

      // Check for rapid successive transactions to same recipient
      if (recipientId) {
        const recentToSameRecipient = recentTransactions?.filter(t => 
          t.recipient_id === recipientId && new Date(t.created_at) >= oneHour
        ).length || 0;

        if (recentToSameRecipient > 3) {
          riskScore += 25;
          reasons.push('Multiple rapid transactions to same recipient');
        }
      }

      // Check for round-number patterns (potential bot behavior)
      if (amount % 100 === 0 && amount > 100) {
        const recentRoundAmounts = recentTransactions?.filter(t => 
          t.amount && t.amount % 100 === 0 && new Date(t.created_at) >= oneDay
        ).length || 0;

        if (recentRoundAmounts > 5) {
          riskScore += 15;
          reasons.push('Suspicious round-number transaction pattern');
        }
      }

      // Check daily spending limits based on user tier
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('user_plan')
        .eq('id', userId)
        .single();

      const userTier = userProfile?.user_plan || 'free';
      const limits = this.getTransactionLimits(userTier);

      if (dailyTotal + amount > limits.dailyLimit) {
        riskScore += 35;
        reasons.push('Transaction would exceed daily spending limit');
      }

      // Check for new account activity
      const { data: userCreated } = await supabase
        .from('profiles')
        .select('created_at')
        .eq('id', userId)
        .single();

      if (userCreated) {
        const accountAge = now.getTime() - new Date(userCreated.created_at).getTime();
        const hoursOld = accountAge / (1000 * 60 * 60);

        if (hoursOld < 24 && amount > 50) {
          riskScore += 20;
          reasons.push('High-value transaction from new account');
        }
      }

      const isSuspicious = riskScore > 25;
      const shouldBlock = riskScore > 60;
      const requiresManualReview = riskScore > 40;

      console.log(`[FinancialSecurity] Fraud detection result - Risk Score: ${riskScore}, Suspicious: ${isSuspicious}, Block: ${shouldBlock}`);

      return {
        isSuspicious,
        riskScore,
        reasons,
        shouldBlock,
        requiresManualReview
      };

    } catch (error) {
      console.error('[FinancialSecurity] Fraud detection error:', error);
      return {
        isSuspicious: true,
        riskScore: 100,
        reasons: ['Fraud detection system error'],
        shouldBlock: true,
        requiresManualReview: true
      };
    }
  }

  /**
   * Get transaction limits based on user tier
   */
  static getTransactionLimits(userTier: string): TransactionLimits {
    const limits = {
      free: {
        dailyLimit: 100,
        monthlyLimit: 500,
        perTransactionLimit: 25
      },
      pro: {
        dailyLimit: 500,
        monthlyLimit: 2500,
        perTransactionLimit: 100
      },
      elite: {
        dailyLimit: 1000,
        monthlyLimit: 5000,
        perTransactionLimit: 250
      },
      creator: {
        dailyLimit: 2000,
        monthlyLimit: 10000,
        perTransactionLimit: 500
      }
    };

    const tierLimits = limits[userTier as keyof typeof limits] || limits.free;

    return {
      ...tierLimits,
      dailySpent: 0, // Will be calculated separately
      monthlySpent: 0 // Will be calculated separately
    };
  }

  /**
   * Creates secure financial transaction with atomic operations
   * Uses database functions to ensure atomicity and prevent race conditions
   */
  static async createSecureTransaction(transactionData: TransactionData): Promise<{
    success: boolean;
    transactionId?: string;
    error?: string;
    requiresApproval?: boolean;
  }> {
    try {
      console.log(`[FinancialSecurity] Creating secure transaction:`, {
        sender: transactionData.sender_id.substring(0, 8) + '...',
        recipient: transactionData.recipient_id.substring(0, 8) + '...',
        amount: transactionData.amount,
        type: transactionData.transaction_type
      });

      // Step 1: Validate balance
      const balanceCheck = await this.validateBalance(
        transactionData.sender_id, 
        transactionData.amount,
        transactionData.transaction_type
      );

      if (!balanceCheck.isValid) {
        console.warn('[FinancialSecurity] Transaction failed balance validation:', balanceCheck.error);
        return {
          success: false,
          error: balanceCheck.error || 'Insufficient balance'
        };
      }

      // Step 2: Run fraud detection
      const fraudCheck = await this.detectFraudulentActivity(
        transactionData.sender_id,
        transactionData.amount,
        transactionData.transaction_type,
        transactionData.recipient_id
      );

      if (fraudCheck.shouldBlock) {
        console.warn('[FinancialSecurity] Transaction blocked due to fraud detection:', {
          riskScore: fraudCheck.riskScore,
          reasons: fraudCheck.reasons
        });

        // Log the blocked transaction attempt
        await this.logSecurityEvent({
          user_id: transactionData.sender_id,
          event_type: 'transaction_blocked',
          severity: 'high',
          details: {
            amount: transactionData.amount,
            recipient: transactionData.recipient_id,
            riskScore: fraudCheck.riskScore,
            reasons: fraudCheck.reasons
          }
        });

        return {
          success: false,
          error: 'Transaction blocked for security reasons. Please contact support if you believe this is an error.'
        };
      }

      // Step 3: Use atomic database function for transaction
      const { data, error } = await supabase.rpc('create_secure_financial_transaction', {
        p_sender_id: transactionData.sender_id,
        p_recipient_id: transactionData.recipient_id,
        p_amount: transactionData.amount,
        p_transaction_type: transactionData.transaction_type,
        p_description: transactionData.description || '',
        p_metadata: transactionData.metadata || {},
        p_reference_id: transactionData.reference_id
      });

      if (error) {
        console.error('[FinancialSecurity] Secure transaction creation failed:', error);
        return {
          success: false,
          error: 'Transaction processing failed - please try again'
        };
      }

      // Step 4: Log successful transaction for audit
      await this.logTransactionAudit({
        transaction_id: data.transaction_id,
        action: 'transaction_created',
        user_id: transactionData.sender_id,
        details: {
          recipient: transactionData.recipient_id,
          amount: transactionData.amount,
          type: transactionData.transaction_type,
          riskScore: fraudCheck.riskScore,
          suspicious: fraudCheck.isSuspicious
        }
      });

      // Step 5: Check if manual review is required
      if (fraudCheck.requiresManualReview) {
        await this.flagForManualReview(data.transaction_id, fraudCheck);
      }

      console.log(`[FinancialSecurity] Transaction created successfully: ${data.transaction_id}`);

      return {
        success: true,
        transactionId: data.transaction_id,
        requiresApproval: fraudCheck.requiresManualReview
      };

    } catch (error) {
      console.error('[FinancialSecurity] Transaction creation exception:', error);
      return {
        success: false,
        error: 'Transaction system error - please contact support'
      };
    }
  }

  /**
   * Logs security events for monitoring
   */
  static async logSecurityEvent(event: {
    user_id: string;
    event_type: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    details: Record<string, any>;
  }): Promise<void> {
    try {
      await supabase
        .from('security_events')
        .insert({
          user_id: event.user_id,
          event_type: event.event_type,
          severity: event.severity,
          details: event.details,
          created_at: new Date().toISOString()
        });
    } catch (error) {
      console.error('[FinancialSecurity] Failed to log security event:', error);
    }
  }

  /**
   * Logs transaction audit trail
   */
  static async logTransactionAudit(audit: {
    transaction_id: string;
    action: string;
    user_id: string;
    details: Record<string, any>;
  }): Promise<void> {
    try {
      await supabase
        .from('transaction_audit_log')
        .insert({
          transaction_id: audit.transaction_id,
          action: audit.action,
          user_id: audit.user_id,
          details: audit.details,
          created_at: new Date().toISOString()
        });
    } catch (error) {
      console.error('[FinancialSecurity] Failed to log transaction audit:', error);
    }
  }

  /**
   * Flags transaction for manual review
   */
  static async flagForManualReview(
    transactionId: string, 
    fraudCheck: FraudDetectionResult
  ): Promise<void> {
    try {
      await supabase
        .from('manual_review_queue')
        .insert({
          transaction_id: transactionId,
          risk_score: fraudCheck.riskScore,
          reasons: fraudCheck.reasons,
          status: 'pending',
          created_at: new Date().toISOString()
        });

      console.log(`[FinancialSecurity] Transaction ${transactionId} flagged for manual review`);
    } catch (error) {
      console.error('[FinancialSecurity] Failed to flag transaction for manual review:', error);
    }
  }

  /**
   * Real-time transaction monitoring
   * Detects patterns across all users
   */
  static async monitorTransactionPatterns(): Promise<{
    alerts: Array<{
      type: string;
      severity: string;
      message: string;
      affectedUsers?: number;
      details?: Record<string, any>;
    }>;
  }> {
    try {
      const now = new Date();
      const oneHour = new Date(now.getTime() - 60 * 60 * 1000);
      
      const alerts: Array<{
        type: string;
        severity: string;
        message: string;
        affectedUsers?: number;
        details?: Record<string, any>;
      }> = [];

      // Check for unusual transaction volume
      const { data: recentTransactions } = await supabase
        .from('financial_transactions')
        .select('*')
        .gte('created_at', oneHour.toISOString());

      const transactionCount = recentTransactions?.length || 0;
      const totalVolume = recentTransactions?.reduce((sum, t) => sum + (t.amount || 0), 0) || 0;

      if (transactionCount > 100) {
        alerts.push({
          type: 'high_volume',
          severity: 'medium',
          message: `High transaction volume detected: ${transactionCount} transactions in the last hour`,
          details: { count: transactionCount, volume: totalVolume }
        });
      }

      if (totalVolume > 10000) {
        alerts.push({
          type: 'high_value_volume',
          severity: 'high',
          message: `High value transaction volume: ${totalVolume} coins in the last hour`,
          details: { volume: totalVolume, count: transactionCount }
        });
      }

      // Check for coordinated suspicious activity
      const suspiciousUsers = new Set();
      recentTransactions?.forEach(transaction => {
        if (transaction.amount && transaction.amount % 100 === 0 && transaction.amount > 100) {
          suspiciousUsers.add(transaction.sender_id);
        }
      });

      if (suspiciousUsers.size > 10) {
        alerts.push({
          type: 'coordinated_activity',
          severity: 'high',
          message: `Potential coordinated suspicious activity detected`,
          affectedUsers: suspiciousUsers.size,
          details: { pattern: 'round_amounts', users: suspiciousUsers.size }
        });
      }

      return { alerts };

    } catch (error) {
      console.error('[FinancialSecurity] Transaction monitoring error:', error);
      return { alerts: [] };
    }
  }
}
