import { NotificationService } from './notificationService';
import { supabaseServer } from './supabaseServer';

export interface PaymentNotificationData {
  user_id?: string;
  creator_id?: string;
  admin_user_id?: string;
  amount: number;
  currency: string;
  payment_method?: string;
  external_id?: string;
  metadata?: Record<string, any>;
}

/**
 * Send payment success notification to user
 */
export async function notifyPaymentSuccess(data: PaymentNotificationData): Promise<void> {
  if (!data.user_id) return;
  
  const amount = `${data.currency === 'GBP' ? '£' : data.currency === 'USD' ? '$' : '€'}${(data.amount / 100).toFixed(2)}`;
  
  await NotificationService.createNotification(
    data.user_id,
    'premium_purchase',
    '✅ Payment successful',
    `Your payment of ${amount} has been processed successfully.`,
    {
      amount: data.amount,
      currency: data.currency,
      payment_method: data.payment_method,
      external_id: data.external_id,
      ...data.metadata,
    }
  );
}

/**
 * Send payment failure notification to user
 */
export async function notifyPaymentFailed(data: PaymentNotificationData & { reason?: string }): Promise<void> {
  if (!data.user_id) return;
  
  const amount = `${data.currency === 'GBP' ? '£' : data.currency === 'USD' ? '$' : '€'}${(data.amount / 100).toFixed(2)}`;
  
  await NotificationService.createNotification(
    data.user_id,
    'premium_purchase',
    '❌ Payment failed',
    `Your payment of ${amount} could not be processed. ${data.reason || 'Please try again.'}`,
    {
      amount: data.amount,
      currency: data.currency,
      payment_method: data.payment_method,
      failure_reason: data.reason,
      external_id: data.external_id,
      ...data.metadata,
    }
  );
}

/**
 * Send coins credited notification to user
 */
export async function notifyCoinsCredited(data: PaymentNotificationData & { coins: number; hold_required?: boolean }): Promise<void> {
  if (!data.user_id) return;
  
  if (data.hold_required) {
    await NotificationService.createNotification(
      data.user_id,
      'premium_purchase',
      '🔒 Coins under review',
      `${data.coins} coins have been credited but are temporarily held for security review. They will be available after verification.`,
      {
        coins: data.coins,
        amount: data.amount,
        currency: data.currency,
        hold_required: true,
        ...data.metadata,
      }
    );
  } else {
    await NotificationService.createNotification(
      data.user_id,
      'premium_purchase',
      '✅ Coins credited',
      `${data.coins} coins have been added to your wallet.`,
      {
        coins: data.coins,
        amount: data.amount,
        currency: data.currency,
        ...data.metadata,
      }
    );
  }
}

/**
 * Send subscription activated notification to user
 */
export async function notifySubscriptionActive(data: PaymentNotificationData & { plan_name?: string; creator_name?: string }): Promise<void> {
  if (!data.user_id) return;
  
  const creatorName = data.creator_name || 'creator';
  const planName = data.plan_name || 'subscription';
  
  await NotificationService.createNotification(
    data.user_id,
    'subscription_status',
    '🎉 Subscription activated',
    `Your ${planName} to ${creatorName} is now active. Enjoy exclusive content!`,
    {
      creator_id: data.creator_id,
      plan_name: planName,
      amount: data.amount,
      currency: data.currency,
      ...data.metadata,
    }
  );
}

/**
 * Send subscription expired notification to user
 */
export async function notifySubscriptionExpired(data: PaymentNotificationData & { plan_name?: string; creator_name?: string }): Promise<void> {
  if (!data.user_id) return;
  
  const creatorName = data.creator_name || 'creator';
  const planName = data.plan_name || 'subscription';
  
  await NotificationService.createNotification(
    data.user_id,
    'subscription_status',
    '⏰ Subscription expired',
    `Your ${planName} to ${creatorName} has expired. Renew to continue accessing exclusive content.`,
    {
      creator_id: data.creator_id,
      plan_name: planName,
      ...data.metadata,
    }
  );
}

/**
 * Send new earnings notification to creator
 */
export async function notifyCreatorEarnings(data: PaymentNotificationData & { net_amount: number; commission?: number }): Promise<void> {
  if (!data.creator_id) return;
  
  const netAmount = `${data.currency === 'GBP' ? '£' : data.currency === 'USD' ? '$' : '€'}${(data.net_amount / 100).toFixed(2)}`;
  const grossAmount = `${data.currency === 'GBP' ? '£' : data.currency === 'USD' ? '$' : '€'}${(data.amount / 100).toFixed(2)}`;
  
  await NotificationService.createNotification(
    data.creator_id,
    'creator_earnings',
    '💰 New earnings',
    `You earned ${netAmount} (${grossAmount} gross) from a fan.`,
    {
      user_id: data.user_id,
      gross_amount: data.amount,
      net_amount: data.net_amount,
      commission: data.commission,
      currency: data.currency,
      ...data.metadata,
    }
  );
}

/**
 * Send payout recorded notification to creator
 */
export async function notifyCreatorPayout(data: PaymentNotificationData & { payout_id: string; method: string }): Promise<void> {
  if (!data.creator_id) return;
  
  const amount = `${data.currency === 'GBP' ? '£' : data.currency === 'USD' ? '$' : '€'}${(data.amount / 100).toFixed(2)}`;
  
  await NotificationService.createNotification(
    data.creator_id,
    'creator_payout',
    '💸 Payout processed',
    `${amount} has been sent to your ${data.method} account.`,
    {
      payout_id: data.payout_id,
      amount: data.amount,
      currency: data.currency,
      method: data.method,
      admin_user_id: data.admin_user_id,
      ...data.metadata,
    }
  );
}

/**
 * Send dispute opened notification to admin
 */
export async function notifyAdminDispute(data: PaymentNotificationData & { dispute_id: string; reason: string }): Promise<void> {
  if (!supabaseServer) return;
  
  try {
    // Get all admin users
    const { data: admins } = await supabaseServer
      .from('profiles')
      .select('id')
      .eq('is_admin', true);
    
    if (!admins || admins.length === 0) return;
    
    const amount = `${data.currency === 'GBP' ? '£' : data.currency === 'USD' ? '$' : '€'}${(data.amount / 100).toFixed(2)}`;
    
    // Send notification to all admins
    for (const admin of admins) {
      await NotificationService.createNotification(
        admin.id,
        'admin_alert',
        '⚠️ Dispute opened',
        `A ${amount} payment dispute has been opened. Reason: ${data.reason}`,
        {
          dispute_id: data.dispute_id,
          amount: data.amount,
          currency: data.currency,
          reason: data.reason,
          user_id: data.user_id,
          creator_id: data.creator_id,
          external_id: data.external_id,
          ...data.metadata,
        }
      );
    }
  } catch (error) {
    console.error('Failed to notify admins of dispute:', error);
  }
}

/**
 * Send payout error notification to admin
 */
export async function notifyAdminPayoutError(data: PaymentNotificationData & { error_message: string }): Promise<void> {
  if (!supabaseServer) return;
  
  try {
    // Get all admin users
    const { data: admins } = await supabaseServer
      .from('profiles')
      .select('id')
      .eq('is_admin', true);
    
    if (!admins || admins.length === 0) return;
    
    const amount = `${data.currency === 'GBP' ? '£' : data.currency === 'USD' ? '$' : '€'}${(data.amount / 100).toFixed(2)}`;
    
    // Send notification to all admins
    for (const admin of admins) {
      await NotificationService.createNotification(
        admin.id,
        'admin_alert',
        '🚨 Payout error',
        `Failed to process ${amount} payout to creator. Error: ${data.error_message}`,
        {
          creator_id: data.creator_id,
          amount: data.amount,
          currency: data.currency,
          error_message: data.error_message,
          admin_user_id: data.admin_user_id,
          ...data.metadata,
        }
      );
    }
  } catch (error) {
    console.error('Failed to notify admins of payout error:', error);
  }
}

/**
 * Send high-risk transaction notification to admin
 */
export async function notifyAdminHighRisk(data: PaymentNotificationData & { risk_score: number; reasons: string[] }): Promise<void> {
  if (!supabaseServer) return;
  
  try {
    // Get all admin users
    const { data: admins } = await supabaseServer
      .from('profiles')
      .select('id')
      .eq('is_admin', true);
    
    if (!admins || admins.length === 0) return;
    
    const amount = `${data.currency === 'GBP' ? '£' : data.currency === 'USD' ? '$' : '€'}${(data.amount / 100).toFixed(2)}`;
    
    // Send notification to all admins
    for (const admin of admins) {
      await NotificationService.createNotification(
        admin.id,
        'admin_alert',
        '🔍 High-risk transaction',
        `High-risk ${amount} transaction detected. Risk score: ${data.risk_score}. Reasons: ${data.reasons.join(', ')}`,
        {
          user_id: data.user_id,
          amount: data.amount,
          currency: data.currency,
          risk_score: data.risk_score,
          reasons: data.reasons,
          external_id: data.external_id,
          ...data.metadata,
        }
      );
    }
  } catch (error) {
    console.error('Failed to notify admins of high-risk transaction:', error);
  }
}
