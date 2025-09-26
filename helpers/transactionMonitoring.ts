/**
 * Transaction Monitoring Service
 * Real-time transaction monitoring and fraud detection system
 * Monitors transactions for suspicious patterns and triggers security responses
 */

import { createClient } from '@supabase/supabase-js';
import { FinancialSecurityService } from './financialSecurity';

export interface TransactionPattern {
  userId: string;
  transactionType: string;
  amount: number;
  timestamp: Date;
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  location?: {
    country?: string;
    region?: string;
    city?: string;
  };
}

export interface SuspiciousActivity {
  userId: string;
  activityType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  details: Record<string, any>;
  timestamp: Date;
  recommendedAction: 'monitor' | 'verify' | 'block' | 'manual_review';
}

export class TransactionMonitoringService {
  private static supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  /**
   * Monitor a transaction in real-time
   */
  static async monitorTransaction(transaction: TransactionPattern): Promise<{
    isAllowed: boolean;
    suspiciousActivities: SuspiciousActivity[];
    riskScore: number;
    requiredActions: string[];
  }> {
    console.log(`[TransactionMonitor] Monitoring transaction for user ${transaction.userId}`);
    
    const suspiciousActivities: SuspiciousActivity[] = [];
    let riskScore = 0;
    const requiredActions: string[] = [];

    try {
      // 1. Check for rapid transaction patterns
      const rapidTransactionCheck = await this.checkRapidTransactions(transaction);
      if (rapidTransactionCheck.isSuspicious && rapidTransactionCheck.activity) {
        suspiciousActivities.push(rapidTransactionCheck.activity);
        riskScore += rapidTransactionCheck.riskPoints;
      }

      // 2. Check for unusual amount patterns
      const amountPatternCheck = await this.checkAmountPatterns(transaction);
      if (amountPatternCheck.isSuspicious && amountPatternCheck.activity) {
        suspiciousActivities.push(amountPatternCheck.activity);
        riskScore += amountPatternCheck.riskPoints;
      }

      // 3. Check for location-based anomalies
      const locationCheck = await this.checkLocationAnomalies(transaction);
      if (locationCheck.isSuspicious && locationCheck.activity) {
        suspiciousActivities.push(locationCheck.activity);
        riskScore += locationCheck.riskPoints;
      }

      // 4. Check for velocity-based fraud
      const velocityCheck = await this.checkTransactionVelocity(transaction);
      if (velocityCheck.isSuspicious && velocityCheck.activity) {
        suspiciousActivities.push(velocityCheck.activity);
        riskScore += velocityCheck.riskPoints;
      }

      // 5. Check for account compromise indicators
      const compromiseCheck = await this.checkAccountCompromise(transaction);
      if (compromiseCheck.isSuspicious && compromiseCheck.activity) {
        suspiciousActivities.push(compromiseCheck.activity);
        riskScore += compromiseCheck.riskPoints;
      }

      // Determine required actions based on risk score
      if (riskScore >= 80) {
        requiredActions.push('block_transaction', 'freeze_account', 'manual_review');
      } else if (riskScore >= 60) {
        requiredActions.push('require_2fa', 'manual_review');
      } else if (riskScore >= 40) {
        requiredActions.push('require_verification', 'enhanced_monitoring');
      } else if (riskScore >= 20) {
        requiredActions.push('monitor_closely');
      }

      // Log suspicious activities
      if (suspiciousActivities.length > 0) {
        await this.logSuspiciousActivities(transaction, suspiciousActivities, riskScore);
      }

      // Record transaction monitoring event
      await this.recordMonitoringEvent(transaction, riskScore, requiredActions);

      const isAllowed = riskScore < 80; // Block if risk score is too high

      console.log(`[TransactionMonitor] Transaction ${isAllowed ? 'allowed' : 'blocked'} (risk score: ${riskScore})`);

      return {
        isAllowed,
        suspiciousActivities,
        riskScore,
        requiredActions
      };

    } catch (error) {
      console.error('[TransactionMonitor] Error monitoring transaction:', error);
      
      // In case of system error, allow transaction but log the issue
      await this.logSystemError(transaction, error);
      
      return {
        isAllowed: true,
        suspiciousActivities: [],
        riskScore: 0,
        requiredActions: ['system_error_occurred']
      };
    }
  }

  /**
   * Check for rapid transaction patterns (multiple transactions in short time)
   */
  private static async checkRapidTransactions(transaction: TransactionPattern): Promise<{
    isSuspicious: boolean;
    activity?: SuspiciousActivity;
    riskPoints: number;
  }> {
    const { data: recentTransactions } = await this.supabase
      .from('financial_transactions')
      .select('amount, created_at')
      .eq('user_id', transaction.userId)
      .gte('created_at', new Date(Date.now() - 5 * 60 * 1000).toISOString()) // Last 5 minutes
      .order('created_at', { ascending: false });

    if (!recentTransactions || recentTransactions.length < 3) {
      return { isSuspicious: false, riskPoints: 0 };
    }

    // Check if there are more than 5 transactions in 5 minutes
    if (recentTransactions.length >= 5) {
      return {
        isSuspicious: true,
        riskPoints: 30,
        activity: {
          userId: transaction.userId,
          activityType: 'rapid_transactions',
          severity: 'high',
          details: {
            transactionCount: recentTransactions.length,
            timeWindow: '5_minutes',
            totalAmount: recentTransactions.reduce((sum, t) => sum + t.amount, 0)
          },
          timestamp: new Date(),
          recommendedAction: 'verify'
        }
      };
    }

    return { isSuspicious: false, riskPoints: 0 };
  }

  /**
   * Check for unusual amount patterns
   */
  private static async checkAmountPatterns(transaction: TransactionPattern): Promise<{
    isSuspicious: boolean;
    activity?: SuspiciousActivity;
    riskPoints: number;
  }> {
    // Get user's transaction history for pattern analysis
    const { data: userTransactions } = await this.supabase
      .from('financial_transactions')
      .select('amount')
      .eq('user_id', transaction.userId)
      .eq('status', 'completed')
      .limit(50)
      .order('created_at', { ascending: false });

    if (!userTransactions || userTransactions.length < 5) {
      return { isSuspicious: false, riskPoints: 0 };
    }

    const amounts = userTransactions.map(t => t.amount);
    const avgAmount = amounts.reduce((sum, amt) => sum + amt, 0) / amounts.length;
    const maxAmount = Math.max(...amounts);
    
    // Check if current transaction is significantly higher than usual
    const isUnusuallyHigh = transaction.amount > avgAmount * 5 && transaction.amount > 100;
    const isMaxAmountExceeded = transaction.amount > maxAmount * 2;

    if (isUnusuallyHigh || isMaxAmountExceeded) {
      return {
        isSuspicious: true,
        riskPoints: isMaxAmountExceeded ? 40 : 25,
        activity: {
          userId: transaction.userId,
          activityType: 'unusual_amount',
          severity: isMaxAmountExceeded ? 'high' : 'medium',
          details: {
            currentAmount: transaction.amount,
            averageAmount: avgAmount,
            maxHistoricalAmount: maxAmount,
            deviationMultiple: transaction.amount / avgAmount
          },
          timestamp: new Date(),
          recommendedAction: isMaxAmountExceeded ? 'manual_review' : 'verify'
        }
      };
    }

    return { isSuspicious: false, riskPoints: 0 };
  }

  /**
   * Check for location-based anomalies
   */
  private static async checkLocationAnomalies(transaction: TransactionPattern): Promise<{
    isSuspicious: boolean;
    activity?: SuspiciousActivity;
    riskPoints: number;
  }> {
    if (!transaction.location?.country) {
      return { isSuspicious: false, riskPoints: 0 };
    }

    // Get user's recent transaction locations
    const { data: recentTransactions } = await this.supabase
      .from('security_events')
      .select('event_data')
      .eq('user_id', transaction.userId)
      .eq('event_type', 'transaction_location')
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()) // Last 7 days
      .order('created_at', { ascending: false })
      .limit(10);

    if (!recentTransactions || recentTransactions.length === 0) {
      return { isSuspicious: false, riskPoints: 0 };
    }

    const recentCountries = recentTransactions
      .map(t => t.event_data?.location?.country)
      .filter(Boolean);

    const currentCountry = transaction.location.country;
    const isNewCountry = !recentCountries.includes(currentCountry);

    if (isNewCountry && recentCountries.length > 0) {
      return {
        isSuspicious: true,
        riskPoints: 20,
        activity: {
          userId: transaction.userId,
          activityType: 'location_anomaly',
          severity: 'medium',
          details: {
            currentLocation: transaction.location,
            recentCountries: [...new Set(recentCountries)],
            isNewCountry: true
          },
          timestamp: new Date(),
          recommendedAction: 'verify'
        }
      };
    }

    return { isSuspicious: false, riskPoints: 0 };
  }

  /**
   * Check transaction velocity (spending rate)
   */
  private static async checkTransactionVelocity(transaction: TransactionPattern): Promise<{
    isSuspicious: boolean;
    activity?: SuspiciousActivity;
    riskPoints: number;
  }> {
    // Check spending in last 24 hours
    const { data: dailyTransactions } = await this.supabase
      .from('financial_transactions')
      .select('amount')
      .eq('user_id', transaction.userId)
      .eq('status', 'completed')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    if (!dailyTransactions) {
      return { isSuspicious: false, riskPoints: 0 };
    }

    const dailyTotal = dailyTransactions.reduce((sum, t) => sum + t.amount, 0);
    const newDailyTotal = dailyTotal + transaction.amount;

    // Get user's average daily spending
    const { data: historicalTransactions } = await this.supabase
      .from('financial_transactions')
      .select('amount, created_at')
      .eq('user_id', transaction.userId)
      .eq('status', 'completed')
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()) // Last 30 days
      .limit(1000);

    if (!historicalTransactions || historicalTransactions.length < 10) {
      return { isSuspicious: false, riskPoints: 0 };
    }

    // Calculate average daily spending
    const dailySpending: Record<string, number> = {};
    historicalTransactions.forEach(t => {
      const date = new Date(t.created_at).toDateString();
      dailySpending[date] = (dailySpending[date] || 0) + t.amount;
    });

    const dailyAmounts = Object.values(dailySpending);
    const avgDailySpending = dailyAmounts.reduce((sum, amt) => sum + amt, 0) / dailyAmounts.length;

    // Check if today's spending (including current transaction) is unusually high
    const isVelocityAnomalous = newDailyTotal > avgDailySpending * 3 && newDailyTotal > 200;

    if (isVelocityAnomalous) {
      return {
        isSuspicious: true,
        riskPoints: 35,
        activity: {
          userId: transaction.userId,
          activityType: 'high_velocity',
          severity: 'high',
          details: {
            dailySpending: newDailyTotal,
            averageDailySpending: avgDailySpending,
            velocityMultiple: newDailyTotal / avgDailySpending,
            transactionCount: dailyTransactions.length + 1
          },
          timestamp: new Date(),
          recommendedAction: 'manual_review'
        }
      };
    }

    return { isSuspicious: false, riskPoints: 0 };
  }

  /**
   * Check for account compromise indicators
   */
  private static async checkAccountCompromise(transaction: TransactionPattern): Promise<{
    isSuspicious: boolean;
    activity?: SuspiciousActivity;
    riskPoints: number;
  }> {
    // Check for recent password changes, failed login attempts, etc.
    const { data: securityEvents } = await this.supabase
      .from('security_events')
      .select('event_type, created_at')
      .eq('user_id', transaction.userId)
      .in('event_type', ['password_change', 'failed_login', 'suspicious_login', 'account_recovery'])
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // Last 24 hours
      .order('created_at', { ascending: false });

    if (!securityEvents || securityEvents.length === 0) {
      return { isSuspicious: false, riskPoints: 0 };
    }

    const recentPasswordChange = securityEvents.some(e => e.event_type === 'password_change');
    const failedLogins = securityEvents.filter(e => e.event_type === 'failed_login').length;
    const suspiciousLogins = securityEvents.some(e => e.event_type === 'suspicious_login');

    let riskPoints = 0;
    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low';

    if (recentPasswordChange) riskPoints += 15;
    if (failedLogins >= 3) riskPoints += 25;
    if (suspiciousLogins) riskPoints += 30;

    if (riskPoints >= 30) severity = 'high';
    else if (riskPoints >= 15) severity = 'medium';

    if (riskPoints > 0) {
      return {
        isSuspicious: true,
        riskPoints,
        activity: {
          userId: transaction.userId,
          activityType: 'account_compromise_indicators',
          severity,
          details: {
            recentPasswordChange,
            failedLoginCount: failedLogins,
            suspiciousLogins,
            securityEvents: securityEvents.map(e => ({
              type: e.event_type,
              timestamp: e.created_at
            }))
          },
          timestamp: new Date(),
          recommendedAction: severity === 'high' ? 'manual_review' : 'verify'
        }
      };
    }

    return { isSuspicious: false, riskPoints: 0 };
  }

  /**
   * Log suspicious activities to database
   */
  private static async logSuspiciousActivities(
    transaction: TransactionPattern,
    activities: SuspiciousActivity[],
    riskScore: number
  ): Promise<void> {
    for (const activity of activities) {
      await this.supabase.from('security_events').insert({
        user_id: transaction.userId,
        event_type: 'suspicious_transaction_activity',
        event_data: {
          activityType: activity.activityType,
          severity: activity.severity,
          details: activity.details,
          riskScore,
          transaction: {
            type: transaction.transactionType,
            amount: transaction.amount,
            timestamp: transaction.timestamp
          }
        },
        ip_address: transaction.ipAddress,
        user_agent: transaction.userAgent
      });

      // Add to manual review queue if severity is high or critical
      if (activity.severity === 'high' || activity.severity === 'critical') {
        await this.supabase.from('manual_review_queue').insert({
          user_id: transaction.userId,
          review_type: 'suspicious_transaction',
          priority: activity.severity === 'critical' ? 1 : 2,
          details: {
            activity,
            transaction,
            riskScore
          }
        });
      }
    }
  }

  /**
   * Record transaction monitoring event
   */
  private static async recordMonitoringEvent(
    transaction: TransactionPattern,
    riskScore: number,
    requiredActions: string[]
  ): Promise<void> {
    await this.supabase.from('security_events').insert({
      user_id: transaction.userId,
      event_type: 'transaction_monitored',
      event_data: {
        transaction: {
          type: transaction.transactionType,
          amount: transaction.amount,
          timestamp: transaction.timestamp
        },
        riskScore,
        requiredActions,
        location: transaction.location
      },
      ip_address: transaction.ipAddress,
      user_agent: transaction.userAgent
    });
  }

  /**
   * Log system errors during monitoring
   */
  private static async logSystemError(transaction: TransactionPattern, error: any): Promise<void> {
    await this.supabase.from('security_events').insert({
      user_id: transaction.userId,
      event_type: 'monitoring_system_error',
      event_data: {
        error: error.message || 'Unknown error',
        transaction: {
          type: transaction.transactionType,
          amount: transaction.amount,
          timestamp: transaction.timestamp
        }
      }
    });
  }

  /**
   * Get real-time risk assessment for a user
   */
  static async getUserRiskAssessment(userId: string): Promise<{
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    riskScore: number;
    recentActivities: SuspiciousActivity[];
    recommendedActions: string[];
  }> {
    // Get recent suspicious activities
    const { data: recentEvents } = await this.supabase
      .from('security_events')
      .select('event_data, created_at')
      .eq('user_id', userId)
      .eq('event_type', 'suspicious_transaction_activity')
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()) // Last 7 days
      .order('created_at', { ascending: false })
      .limit(10);

    const recentActivities: SuspiciousActivity[] = (recentEvents || []).map(event => ({
      userId,
      activityType: event.event_data?.activityType || 'unknown',
      severity: event.event_data?.severity || 'low',
      details: event.event_data?.details || {},
      timestamp: new Date(event.created_at),
      recommendedAction: event.event_data?.recommendedAction || 'monitor'
    }));

    // Calculate current risk score based on recent activities
    let riskScore = 0;
    recentActivities.forEach(activity => {
      const ageInHours = (Date.now() - activity.timestamp.getTime()) / (1000 * 60 * 60);
      const decayFactor = Math.max(0.1, 1 - (ageInHours / 168)); // Decay over 7 days
      
      let points = 0;
      switch (activity.severity) {
        case 'critical': points = 50; break;
        case 'high': points = 30; break;
        case 'medium': points = 15; break;
        case 'low': points = 5; break;
      }
      
      riskScore += points * decayFactor;
    });

    // Determine risk level
    let riskLevel: 'low' | 'medium' | 'high' | 'critical';
    if (riskScore >= 80) riskLevel = 'critical';
    else if (riskScore >= 50) riskLevel = 'high';
    else if (riskScore >= 25) riskLevel = 'medium';
    else riskLevel = 'low';

    // Determine recommended actions
    const recommendedActions: string[] = [];
    if (riskLevel === 'critical') {
      recommendedActions.push('immediate_account_review', 'restrict_high_value_transactions', 'require_manual_approval');
    } else if (riskLevel === 'high') {
      recommendedActions.push('enhanced_monitoring', 'require_2fa', 'limit_transaction_amounts');
    } else if (riskLevel === 'medium') {
      recommendedActions.push('monitor_closely', 'periodic_verification');
    }

    return {
      riskLevel,
      riskScore: Math.round(riskScore),
      recentActivities,
      recommendedActions
    };
  }
}
