import supabase from '../utils/supabase/client';

/**
 * Premium Refund Service
 * Handles refund processing and dispute handling for premium posts
 */

export interface RefundRequest {
  purchaseId: string;
  userId: string;
  reason: string;
  amount?: number;
  refundType: 'full' | 'partial';
}

export interface RefundResponse {
  success: boolean;
  message: string;
  refundId?: string;
  refundAmount?: number;
}

export interface DisputeRequest {
  purchaseId: string;
  userId: string;
  reason: string;
  evidence?: string[];
  category: 'unauthorized' | 'fraud' | 'not_delivered' | 'defective' | 'other';
}

export interface DisputeResponse {
  success: boolean;
  message: string;
  disputeId?: string;
  status?: 'pending' | 'under_review' | 'resolved' | 'rejected';
}

export interface RefundPolicy {
  maxRefundPeriod: number; // in days
  allowedReasons: string[];
  autoApproveThreshold: number; // amount below which refunds are auto-approved
  requiresEvidence: boolean;
}

class PremiumRefundService {
  private static readonly DEFAULT_REFUND_POLICY: RefundPolicy = {
    maxRefundPeriod: 7, // 7 days
    allowedReasons: [
      'unauthorized_purchase',
      'fraud',
      'not_delivered',
      'defective_content',
      'duplicate_purchase',
      'accidental_purchase',
      'other'
    ],
    autoApproveThreshold: 5, // £5
    requiresEvidence: false
  };

  /**
   * Process a refund request
   */
  static async processRefund(
    refundRequest: RefundRequest
  ): Promise<RefundResponse> {
    try {
      // Get purchase details
      const { data: purchase, error: purchaseError } = await supabase
        .from('post_purchases')
        .select(`
          id,
          user_id,
          post_id,
          amount_paid,
          currency,
          created_at
        `)
        .eq('id', refundRequest.purchaseId)
        .single();

      if (purchaseError || !purchase) {
        return {
          success: false,
          message: 'Purchase not found'
        };
      }

      // Verify user owns the purchase
      if (purchase.user_id !== refundRequest.userId) {
        return {
          success: false,
          message: 'Unauthorized refund request'
        };
      }

      // Check if refund is within allowed period
      const purchaseDate = new Date(purchase.created_at);
      const daysSincePurchase = (Date.now() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24);
      
      if (daysSincePurchase > this.DEFAULT_REFUND_POLICY.maxRefundPeriod) {
        return {
          success: false,
          message: `Refund period has expired. Maximum refund period is ${this.DEFAULT_REFUND_POLICY.maxRefundPeriod} days.`
        };
      }

      // Check if reason is allowed
      if (!this.DEFAULT_REFUND_POLICY.allowedReasons.includes(refundRequest.reason)) {
        return {
          success: false,
          message: 'Invalid refund reason'
        };
      }

      // Calculate refund amount
      const refundAmount = refundRequest.refundType === 'full' 
        ? purchase.amount_paid 
        : (refundRequest.amount || 0);

      if (refundAmount <= 0 || refundAmount > purchase.amount_paid) {
        return {
          success: false,
          message: 'Invalid refund amount'
        };
      }

      // Check if refund should be auto-approved
      const shouldAutoApprove = refundAmount <= this.DEFAULT_REFUND_POLICY.autoApproveThreshold;

      // Create refund record
      const { data: refund, error: refundError } = await supabase
        .from('premium_refunds')
        .insert({
          purchase_id: refundRequest.purchaseId,
          user_id: refundRequest.userId,
          post_id: purchase.post_id,
          refund_amount: refundAmount,
          currency: purchase.currency,
          reason: refundRequest.reason,
          status: shouldAutoApprove ? 'approved' : 'pending',
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (refundError) {
        console.error('Error creating refund record:', refundError);
        return {
          success: false,
          message: 'Failed to create refund record'
        };
      }

      // If auto-approved, process the refund immediately
      if (shouldAutoApprove) {
        const processResult = await this.executeRefund(refund.id);
        if (!processResult.success) {
          return processResult;
        }
      }

      return {
        success: true,
        message: shouldAutoApprove 
          ? 'Refund processed successfully' 
          : 'Refund request submitted for review',
        refundId: refund.id,
        refundAmount
      };
    } catch (error) {
      console.error('Error in processRefund:', error);
      return {
        success: false,
        message: 'Error processing refund request'
      };
    }
  }

  /**
   * Execute the actual refund
   */
  private static async executeRefund(
    refundId: string
  ): Promise<RefundResponse> {
    try {
      // Get refund details
      const { data: refund, error: refundError } = await supabase
        .from('premium_refunds')
        .select(`
          id,
          purchase_id,
          user_id,
          refund_amount,
          currency
        `)
        .eq('id', refundId)
        .single();

      if (refundError || !refund) {
        return {
          success: false,
          message: 'Refund record not found'
        };
      }

      // Defensive: check refund has expected properties (not a SelectQueryError)
      if (
        typeof refund !== 'object' ||
        refund === null ||
        Array.isArray(refund) ||
        typeof (refund as any).currency === 'undefined' ||
        typeof (refund as any).refund_amount === 'undefined' ||
        typeof (refund as any).user_id === 'undefined' ||
        typeof (refund as any).id === 'undefined'
      ) {
        return {
          success: false,
          message: 'Refund record is invalid (schema mismatch)'
        };
      }
      // Type assertion: refund is now the expected type
      type RefundRow = { id: string; purchase_id: string; user_id: string; refund_amount: number; currency: string };
      const safeRefund = refund as RefundRow;

      const refundAmountInGBP = safeRefund.currency === 'COINS' 
        ? safeRefund.refund_amount * 0.0095 
        : safeRefund.refund_amount;

      // TODO: Integrate with actual payment processor for refund
      // For now, we'll just update the refund status
      
      // Update refund status
      const { error: updateError } = await supabase
        .from('premium_refunds')
        .update({
          status: 'processed',
          processed_at: new Date().toISOString()
        })
        .eq('id', refundId);

      if (updateError) {
        console.error('Error updating refund status:', updateError);
        return {
          success: false,
          message: 'Failed to process refund'
        };
      }

      // Add coins back to user's balance
  if (safeRefund.currency === 'COINS') {
  // TODO: Implement coin refund logic
  console.log(`Refunding ${safeRefund.refund_amount} coins to user ${safeRefund.user_id}`);
      }

      // Log the refund transaction
        await this.logRefundTransaction(safeRefund);

      return {
  success: true,
  message: 'Refund processed successfully',
  refundId: safeRefund.id,
  refundAmount: refundAmountInGBP
      };
    } catch (error) {
      console.error('Error in executeRefund:', error);
      return {
        success: false,
        message: 'Error executing refund'
      };
    }
  }

  /**
   * Create a dispute for a purchase
   */
  static async createDispute(
    disputeRequest: DisputeRequest
  ): Promise<DisputeResponse> {
    try {
      // Get purchase details
      const { data: purchase, error: purchaseError } = await supabase
        .from('post_purchases')
        .select(`
          id,
          user_id,
          post_id,
          amount_paid,
          currency,
          created_at
        `)
        .eq('id', disputeRequest.purchaseId)
        .single();

      if (purchaseError || !purchase) {
        return {
          success: false,
          message: 'Purchase not found'
        };
      }

      // Verify user owns the purchase
      if (purchase.user_id !== disputeRequest.userId) {
        return {
          success: false,
          message: 'Unauthorized dispute request'
        };
      }

      // Create dispute record
      const { data: dispute, error: disputeError } = await supabase
        .from('premium_disputes')
        .insert({
          purchase_id: disputeRequest.purchaseId,
          user_id: disputeRequest.userId,
          post_id: purchase.post_id,
          reason: disputeRequest.reason,
          category: disputeRequest.category,
          evidence: disputeRequest.evidence || [],
          status: 'pending',
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (disputeError) {
        console.error('Error creating dispute record:', disputeError);
        return {
          success: false,
          message: 'Failed to create dispute record'
        };
      }

      // Notify admin about the dispute
      await this.notifyAdminAboutDispute(dispute.id);

      return {
        success: true,
        message: 'Dispute created successfully',
        disputeId: dispute.id,
        status: 'pending'
      };
    } catch (error) {
      console.error('Error in createDispute:', error);
      return {
        success: false,
        message: 'Error creating dispute'
      };
    }
  }

  /**
   * Get refund history for a user
   */
  static async getUserRefundHistory(
    userId: string,
    limit: number = 50
  ): Promise<Array<{
    id: string;
    postId: string;
    amount: number;
    currency: string;
    reason: string;
    status: string;
    createdAt: string;
    processedAt?: string;
  }>> {
    try {
      const { data: refunds, error } = await supabase
        .from('premium_refunds')
        .select(`
          id,
          post_id,
          refund_amount,
          currency,
          reason,
          status,
          created_at,
          processed_at
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching refund history:', error);
        return [];
      }

      return refunds?.map(refund => ({
        id: refund.id,
        postId: refund.post_id,
        amount: refund.refund_amount,
        currency: refund.currency,
        reason: refund.reason,
        status: refund.status === null ? '' : refund.status,
        createdAt: refund.created_at,
        processedAt: refund.processed_at === null ? undefined : refund.processed_at
      })) || [];
    } catch (error) {
      console.error('Error in getUserRefundHistory:', error);
      return [];
    }
  }

  /**
   * Get dispute history for a user
   */
  static async getUserDisputeHistory(
    userId: string,
    limit: number = 50
  ): Promise<Array<{
    id: string;
    postId: string;
    reason: string;
    category: string;
    status: string;
    createdAt: string;
    resolvedAt?: string;
  }>> {
    try {
      const { data: disputes, error } = await supabase
        .from('premium_disputes')
        .select(`
          id,
          post_id,
          reason,
          category,
          status,
          created_at,
          resolved_at
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching dispute history:', error);
        return [];
      }

      return disputes?.map(dispute => ({
        id: dispute.id,
        postId: dispute.post_id,
        reason: dispute.reason,
        category: dispute.category,
        status: dispute.status === null ? '' : dispute.status,
        createdAt: dispute.created_at,
        resolvedAt: dispute.resolved_at === null ? undefined : dispute.resolved_at
      })) || [];
    } catch (error) {
      console.error('Error in getUserDisputeHistory:', error);
      return [];
    }
  }

  /**
   * Log refund transaction for audit purposes
   */
  private static async logRefundTransaction(refund: any): Promise<void> {
    try {
      await supabase
        .from('premium_post_audit_log')
        .insert({
          user_id: refund.user_id,
          post_id: refund.post_id,
          action: 'refund',
          details: {
            refund_id: refund.id,
            refund_amount: refund.refund_amount,
            currency: refund.currency
          }
        });
    } catch (error) {
      console.error('Error logging refund transaction:', error);
      // Don't throw error as this is just for audit purposes
    }
  }

  /**
   * Notify admin about new dispute
   */
  private static async notifyAdminAboutDispute(disputeId: string): Promise<void> {
    try {
      // TODO: Implement admin notification system
      console.log(`New dispute created: ${disputeId}`);
    } catch (error) {
      console.error('Error notifying admin about dispute:', error);
      // Don't throw error as this is just for notification
    }
  }

  /**
   * Get refund statistics for admin dashboard
   */
  static async getRefundStatistics(
    startDate?: string,
    endDate?: string
  ): Promise<{
    totalRefunds: number;
    totalRefundAmount: number;
    pendingRefunds: number;
    approvedRefunds: number;
    rejectedRefunds: number;
    averageRefundAmount: number;
  }> {
    try {
      let query = supabase
        .from('premium_refunds')
        .select('refund_amount, status, created_at, currency');

      if (startDate) {
        query = query.gte('created_at', startDate);
      }
      
      if (endDate) {
        query = query.lte('created_at', endDate);
      }

      const { data: refunds, error } = await query;

      if (error) {
        console.error('Error fetching refund statistics:', error);
        return {
          totalRefunds: 0,
          totalRefundAmount: 0,
          pendingRefunds: 0,
          approvedRefunds: 0,
          rejectedRefunds: 0,
          averageRefundAmount: 0
        };
      }

      const totalRefunds = refunds?.length || 0;
      const totalRefundAmount = refunds?.reduce((total, refund) => {
        const amountInGBP = refund.currency === 'COINS' 
          ? refund.refund_amount * 0.0095 
          : refund.refund_amount;
        return total + amountInGBP;
      }, 0) || 0;

      const pendingRefunds = refunds?.filter(r => r.status === 'pending').length || 0;
      const approvedRefunds = refunds?.filter(r => r.status === 'approved' || r.status === 'processed').length || 0;
      const rejectedRefunds = refunds?.filter(r => r.status === 'rejected').length || 0;
      const averageRefundAmount = totalRefunds > 0 ? totalRefundAmount / totalRefunds : 0;

      return {
        totalRefunds,
        totalRefundAmount,
        pendingRefunds,
        approvedRefunds,
        rejectedRefunds,
        averageRefundAmount
      };
    } catch (error) {
      console.error('Error in getRefundStatistics:', error);
      return {
        totalRefunds: 0,
        totalRefundAmount: 0,
        pendingRefunds: 0,
        approvedRefunds: 0,
        rejectedRefunds: 0,
        averageRefundAmount: 0
      };
    }
  }
}

export default PremiumRefundService;
