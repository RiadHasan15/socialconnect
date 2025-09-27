/**
 * Financial Security Integration Service
 * Main integration point for all financial security operations
 * Coordinates between security service, monitoring, and validation middleware
 */

import { NextRequest } from 'next/server';
import { FinancialSecurityService, TransactionData } from './financialSecurity';
import { TransactionMonitoringService, TransactionPattern } from './transactionMonitoring';
import { createClient } from '@supabase/supabase-js';

export interface SecureTransactionRequest {
  userId: string;
  recipientId?: string; // For tips, transfers
  contentId?: string; // For content unlocks, subscriptions
  amount: number;
  transactionType: 'tip' | 'subscription' | 'content_unlock' | 'coin_purchase' | 'withdrawal' | 'transfer';
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  location?: {
    country?: string;
    region?: string;
    city?: string;
  };
}

export interface SecureTransactionResult {
  success: boolean;
  transactionId?: string;
  error?: string;
  errorCode?: string;
  riskScore?: number;
  requiredActions?: string[];
  balanceInfo?: {
    previousBalance: number;
    newBalance: number;
    availableBalance: number;
  };
}

export class FinancialSecurityIntegration {
  private static supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  /**
   * Process a secure financial transaction with full security checks
   */
  static async processSecureTransaction(
    request: SecureTransactionRequest
  ): Promise<SecureTransactionResult> {
    console.log(`[FinancialIntegration] Processing secure transaction: ${request.transactionType} for user ${request.userId}`);

    try {
      // Step 1: Create transaction pattern for monitoring
      const transactionPattern: TransactionPattern = {
        userId: request.userId,
        transactionType: request.transactionType,
        amount: request.amount,
        timestamp: new Date(),
        metadata: request.metadata,
        ipAddress: request.ipAddress,
        userAgent: request.userAgent,
        location: request.location
      };

      // Step 2: Real-time transaction monitoring
      const monitoringResult = await TransactionMonitoringService.monitorTransaction(transactionPattern);
      
      if (!monitoringResult.isAllowed) {
        console.warn(`[FinancialIntegration] Transaction blocked by monitoring system (risk score: ${monitoringResult.riskScore})`);
        
        return {
          success: false,
          error: 'Transaction blocked due to security concerns',
          errorCode: 'SECURITY_BLOCK',
          riskScore: monitoringResult.riskScore,
          requiredActions: monitoringResult.requiredActions
        };
      }

      // Step 3: Validate balance and get hold
      const balanceValidation = await FinancialSecurityService.validateBalance(
        request.userId,
        request.amount,
        request.transactionType
      );

      if (!balanceValidation.isValid) {
        console.warn(`[FinancialIntegration] Balance validation failed:`, balanceValidation.error);
        
        return {
          success: false,
          error: balanceValidation.error || 'Insufficient balance',
          errorCode: 'INSUFFICIENT_BALANCE',
          balanceInfo: {
            previousBalance: balanceValidation.currentBalance,
            newBalance: balanceValidation.currentBalance,
            availableBalance: balanceValidation.availableBalance || 0
          }
        };
      }

      // Step 4: Process the actual transaction
      let transactionResult;
      
      switch (request.transactionType) {
        case 'tip':
          transactionResult = await this.processTipTransaction(request);
          break;
        case 'subscription':
          transactionResult = await this.processSubscriptionTransaction(request);
          break;
        case 'content_unlock':
          transactionResult = await this.processContentUnlockTransaction(request);
          break;
        case 'coin_purchase':
          transactionResult = await this.processCoinPurchaseTransaction(request);
          break;
        case 'withdrawal':
          transactionResult = await this.processWithdrawalTransaction(request);
          break;
        case 'transfer':
          transactionResult = await this.processTransferTransaction(request);
          break;
        default:
          throw new Error(`Unsupported transaction type: ${request.transactionType}`);
      }

      if (!transactionResult.success) {
        return transactionResult;
      }

      // Step 5: Log successful transaction
      await this.logSuccessfulTransaction(request, transactionResult.transactionId!, monitoringResult.riskScore);

      console.log(`[FinancialIntegration] Transaction completed successfully: ${transactionResult.transactionId}`);

      return {
        success: true,
        transactionId: transactionResult.transactionId,
        riskScore: monitoringResult.riskScore,
        requiredActions: monitoringResult.requiredActions
      };

    } catch (error) {
      console.error('[FinancialIntegration] Transaction processing error:', error);
      
      // Log system error
      await this.logSystemError(request, error);
      
      return {
        success: false,
        error: 'System error during transaction processing',
        errorCode: 'SYSTEM_ERROR'
      };
    }
  }

  /**
   * Process tip transaction
   */
  private static async processTipTransaction(request: SecureTransactionRequest): Promise<SecureTransactionResult> {
    if (!request.recipientId) {
      return {
        success: false,
        error: 'Recipient ID required for tip transaction',
        errorCode: 'MISSING_RECIPIENT'
      };
    }

    // Verify recipient exists and can receive tips
    const { data: recipient } = await this.supabase
      .from('profiles')
      .select('id, can_receive_tips, is_creator')
      .eq('id', request.recipientId)
      .single();

    if (!recipient) {
      return {
        success: false,
        error: 'Recipient not found',
        errorCode: 'RECIPIENT_NOT_FOUND'
      };
    }

    if (!recipient.can_receive_tips) {
      return {
        success: false,
        error: 'Recipient cannot receive tips',
        errorCode: 'RECIPIENT_TIPS_DISABLED'
      };
    }

    // Create secure transaction using the financial security service
    const transactionResult = await FinancialSecurityService.createSecureTransaction({
      sender_id: request.userId,
      recipient_id: request.recipientId,
      amount: request.amount,
      transaction_type: 'tip',
      description: `Tip to creator`,
      metadata: request.metadata
    });

    if (!transactionResult.success) {
      return {
        success: false,
        error: transactionResult.error,
        errorCode: 'TRANSACTION_FAILED'
      };
    }

    // Update creator earnings if recipient is a creator
    if (recipient.is_creator) {
      await this.updateCreatorEarnings(request.recipientId, request.amount);
    }

    return {
      success: true,
      transactionId: transactionResult.transactionId
    };
  }

  /**
   * Process subscription transaction
   */
  private static async processSubscriptionTransaction(request: SecureTransactionRequest): Promise<SecureTransactionResult> {
    if (!request.recipientId) {
      return {
        success: false,
        error: 'Creator ID required for subscription transaction',
        errorCode: 'MISSING_CREATOR'
      };
    }

    // Verify creator exists and has subscriptions enabled
    const { data: creator } = await this.supabase
      .from('profiles')
      .select('id, is_creator, subscription_price')
      .eq('id', request.recipientId)
      .single();

    if (!creator || !creator.is_creator) {
      return {
        success: false,
        error: 'Creator not found or not available for subscriptions',
        errorCode: 'CREATOR_NOT_FOUND'
      };
    }

    // Verify subscription amount matches creator's price
    if (request.amount !== creator.subscription_price) {
      return {
        success: false,
        error: 'Subscription amount does not match creator price',
        errorCode: 'INVALID_SUBSCRIPTION_AMOUNT'
      };
    }

    // Check if user is already subscribed
    const { data: existingSubscription } = await this.supabase
      .from('subscriptions')
      .select('id, status')
      .eq('subscriber_id', request.userId)
      .eq('creator_id', request.recipientId)
      .eq('status', 'active')
      .single();

    if (existingSubscription) {
      return {
        success: false,
        error: 'Already subscribed to this creator',
        errorCode: 'ALREADY_SUBSCRIBED'
      };
    }

    // Create secure transaction
    const transactionResult = await FinancialSecurityService.createSecureTransaction({
      sender_id: request.userId,
      recipient_id: request.recipientId,
      amount: request.amount,
      transaction_type: 'subscription',
      description: `Monthly subscription`,
      metadata: {
        creator_id: request.recipientId,
        subscription_period: 'monthly',
        ...request.metadata
      }
    });

    if (!transactionResult.success) {
      return {
        success: false,
        error: transactionResult.error,
        errorCode: 'TRANSACTION_FAILED'
      };
    }

    // Create subscription record
    await this.supabase.from('subscriptions').insert({
      subscriber_id: request.userId,
      creator_id: request.recipientId,
      status: 'active',
      amount: request.amount,
      billing_cycle: 'monthly',
      next_billing_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      transaction_id: transactionResult.transactionId
    });

    // Update creator earnings
    await this.updateCreatorEarnings(request.recipientId, request.amount);

    return {
      success: true,
      transactionId: transactionResult.transactionId
    };
  }

  /**
   * Process content unlock transaction
   */
  private static async processContentUnlockTransaction(request: SecureTransactionRequest): Promise<SecureTransactionResult> {
    if (!request.contentId) {
      return {
        success: false,
        error: 'Content ID required for content unlock transaction',
        errorCode: 'MISSING_CONTENT'
      };
    }

    // Verify content exists and is premium
    const { data: content } = await this.supabase
      .from('posts')
      .select('id, author_id, is_premium, premium_price')
      .eq('id', request.contentId)
      .single();

    if (!content) {
      return {
        success: false,
        error: 'Content not found',
        errorCode: 'CONTENT_NOT_FOUND'
      };
    }

    if (!content.is_premium) {
      return {
        success: false,
        error: 'Content is not premium',
        errorCode: 'CONTENT_NOT_PREMIUM'
      };
    }

    // Verify unlock amount matches content price
    if (request.amount !== content.premium_price) {
      return {
        success: false,
        error: 'Unlock amount does not match content price',
        errorCode: 'INVALID_UNLOCK_AMOUNT'
      };
    }

    // Check if user already unlocked this content
    const { data: existingUnlock } = await this.supabase
      .from('content_unlocks')
      .select('id')
      .eq('user_id', request.userId)
      .eq('content_id', request.contentId)
      .single();

    if (existingUnlock) {
      return {
        success: false,
        error: 'Content already unlocked',
        errorCode: 'ALREADY_UNLOCKED'
      };
    }

    // Create secure transaction
    const transactionResult = await FinancialSecurityService.createSecureTransaction({
      sender_id: request.userId,
      recipient_id: content.author_id,
      amount: request.amount,
      transaction_type: 'premium_unlock',
      description: `Premium content unlock`,
      metadata: {
        content_id: request.contentId,
        creator_id: content.author_id,
        ...request.metadata
      }
    });

    if (!transactionResult.success) {
      return {
        success: false,
        error: transactionResult.error,
        errorCode: 'TRANSACTION_FAILED'
      };
    }

    // Create content unlock record
    await this.supabase.from('content_unlocks').insert({
      user_id: request.userId,
      content_id: request.contentId,
      amount_paid: request.amount,
      transaction_id: transactionResult.transactionId
    });

    // Update creator earnings
    await this.updateCreatorEarnings(content.author_id, request.amount);

    return {
      success: true,
      transactionId: transactionResult.transactionId
    };
  }

  /**
   * Process coin purchase transaction
   */
  private static async processCoinPurchaseTransaction(request: SecureTransactionRequest): Promise<SecureTransactionResult> {
    // For coin purchases, we need to integrate with payment processor
    // This is a placeholder for the actual payment processing logic
    
    // Create secure transaction for coin purchase
    const transactionResult = await FinancialSecurityService.createSecureTransaction({
      sender_id: request.userId,
      recipient_id: request.userId, // For coin purchases, sender and recipient are the same
      amount: request.amount,
      transaction_type: 'coin_purchase',
      description: `Coin purchase via ${request.metadata?.payment_method || 'unknown method'}`,
      metadata: {
        payment_method: request.metadata?.payment_method,
        coins_purchased: request.metadata?.coins_purchased,
        ...request.metadata
      }
    });

    if (!transactionResult.success) {
      return {
        success: false,
        error: transactionResult.error,
        errorCode: 'TRANSACTION_FAILED'
      };
    }

    return {
      success: true,
      transactionId: transactionResult.transactionId
    };
  }

  /**
   * Process withdrawal transaction
   */
  private static async processWithdrawalTransaction(request: SecureTransactionRequest): Promise<SecureTransactionResult> {
    // Additional validation for withdrawals
    const { data: userProfile } = await this.supabase
      .from('profiles')
      .select('is_creator, verified_creator')
      .eq('id', request.userId)
      .single();

    if (!userProfile?.is_creator || !userProfile?.verified_creator) {
      return {
        success: false,
        error: 'Only verified creators can withdraw funds',
        errorCode: 'WITHDRAWAL_NOT_ALLOWED'
      };
    }

    // Create secure transaction for withdrawal
    const transactionResult = await FinancialSecurityService.createSecureTransaction({
      sender_id: request.userId,
      recipient_id: request.userId, // For withdrawals, sender and recipient are the same
      amount: -Math.abs(request.amount), // Negative amount for withdrawal
      transaction_type: 'withdrawal',
      description: `Withdrawal via ${request.metadata?.withdrawal_method || 'unknown method'}`,
      metadata: {
        withdrawal_method: request.metadata?.withdrawal_method,
        ...request.metadata
      }
    });

    if (!transactionResult.success) {
      return {
        success: false,
        error: transactionResult.error,
        errorCode: 'TRANSACTION_FAILED'
      };
    }

    return {
      success: true,
      transactionId: transactionResult.transactionId
    };
  }

  /**
   * Process transfer transaction
   */
  private static async processTransferTransaction(request: SecureTransactionRequest): Promise<SecureTransactionResult> {
    if (!request.recipientId) {
      return {
        success: false,
        error: 'Recipient ID required for transfer transaction',
        errorCode: 'MISSING_RECIPIENT'
      };
    }

    // Verify recipient exists
    const { data: recipient } = await this.supabase
      .from('profiles')
      .select('id')
      .eq('id', request.recipientId)
      .single();

    if (!recipient) {
      return {
        success: false,
        error: 'Recipient not found',
        errorCode: 'RECIPIENT_NOT_FOUND'
      };
    }

    // Create secure transaction for transfer
    const transactionResult = await FinancialSecurityService.createSecureTransaction({
      sender_id: request.userId,
      recipient_id: request.recipientId,
      amount: request.amount,
      transaction_type: 'tip', // Using 'tip' as the closest valid type for transfers
      description: `Transfer to user`,
      metadata: {
        ...request.metadata
      }
    });

    if (!transactionResult.success) {
      return {
        success: false,
        error: transactionResult.error,
        errorCode: 'TRANSACTION_FAILED'
      };
    }

    return {
      success: true,
      transactionId: transactionResult.transactionId
    };
  }

  /**
   * Update creator earnings
   */
  private static async updateCreatorEarnings(creatorId: string, amount: number): Promise<void> {
    await this.supabase.rpc('update_creator_earnings', {
      p_creator_id: creatorId,
      p_amount: amount
    });
  }

  /**
   * Log successful transaction
   */
  private static async logSuccessfulTransaction(
    request: SecureTransactionRequest,
    transactionId: string,
    riskScore: number
  ): Promise<void> {
    await this.supabase.from('security_events').insert({
      user_id: request.userId,
      event_type: 'transaction_completed',
      event_data: {
        transactionId,
        transactionType: request.transactionType,
        amount: request.amount,
        recipientId: request.recipientId,
        contentId: request.contentId,
        riskScore,
        metadata: request.metadata
      },
      ip_address: request.ipAddress,
      user_agent: request.userAgent
    });
  }

  /**
   * Log system error
   */
  private static async logSystemError(request: SecureTransactionRequest, error: any): Promise<void> {
    await this.supabase.from('security_events').insert({
      user_id: request.userId,
      event_type: 'transaction_system_error',
      event_data: {
        error: error.message || 'Unknown error',
        transactionType: request.transactionType,
        amount: request.amount,
        stack: error.stack
      },
      ip_address: request.ipAddress,
      user_agent: request.userAgent
    });
  }

  /**
   * Get user's transaction history with security context
   */
  static async getUserTransactionHistory(
    userId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{
    transactions: any[];
    totalCount: number;
    riskAssessment: any;
  }> {
    // Get transaction history
    const { data: transactions, count } = await this.supabase
      .from('financial_transactions')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Get user risk assessment
    const riskAssessment = await TransactionMonitoringService.getUserRiskAssessment(userId);

    return {
      transactions: transactions || [],
      totalCount: count || 0,
      riskAssessment
    };
  }
}
