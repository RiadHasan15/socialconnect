import { TwoFactorService } from './twoFactorService';

export interface HighValueTransaction {
  type: 'tip' | 'purchase' | 'withdrawal' | 'subscription';
  amount: number;
  currency: string;
  recipientId?: string;
  metadata?: Record<string, any>;
}

export class HighValueTransaction2FA {
  // Define thresholds for requiring 2FA
  private static readonly THRESHOLDS = {
    tip: 1000, // 1000 coins
    purchase: 5000, // 5000 coins
    withdrawal: 10000, // 10000 coins (minor units)
    subscription: 0 // Always require for subscriptions
  };

  // Check if transaction requires 2FA
  static requires2FA(transaction: HighValueTransaction): boolean {
    const threshold = this.THRESHOLDS[transaction.type];
    
    if (transaction.type === 'subscription') {
      return true; // Always require for subscriptions
    }

    return transaction.amount >= threshold;
  }

  // Verify 2FA for high-value transaction
  static async verifyTransaction2FA(
    userId: string, 
    transaction: HighValueTransaction,
    code: string,
    ip?: string,
    userAgent?: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      // Check if 2FA is required
      if (!this.requires2FA(transaction)) {
        return { success: true, message: '2FA not required for this transaction' };
      }

      // Check if user has 2FA enabled
      const has2FA = await TwoFactorService.is2FAEnabled(userId);
      if (!has2FA) {
        return { 
          success: false, 
          message: 'Two-factor authentication is required for high-value transactions. Please enable 2FA in your account settings.' 
        };
      }

      // Verify the 2FA code
      const isValid = await TwoFactorService.verify2FA(userId, code, ip, userAgent);
      if (!isValid) {
        return { 
          success: false, 
          message: 'Invalid 2FA code. Please try again.' 
        };
      }

      return { success: true, message: '2FA verification successful' };
    } catch (error) {
      console.error('High-value transaction 2FA error:', error);
      return { 
        success: false, 
        message: '2FA verification failed. Please try again.' 
      };
    }
  }

  // Get 2FA requirement message for UI
  static getRequirementMessage(transaction: HighValueTransaction): string | null {
    if (!this.requires2FA(transaction)) return null;

    const threshold = this.THRESHOLDS[transaction.type];
    
    switch (transaction.type) {
      case 'tip':
        return `Tips over ${threshold} coins require two-factor authentication for security.`;
      case 'purchase':
        return `Purchases over ${threshold} coins require two-factor authentication for security.`;
      case 'withdrawal':
        return `Withdrawals over ${threshold} minor units require two-factor authentication for security.`;
      case 'subscription':
        return `All subscription purchases require two-factor authentication for security.`;
      default:
        return 'This transaction requires two-factor authentication for security.';
    }
  }

  // Check if user can bypass 2FA (premium feature)
  static async canBypass2FA(userId: string): Promise<boolean> {
    // In a real implementation, you might check:
    // - User's subscription tier
    // - Trust score
    // - Previous transaction history
    // - Device trust
    
    // For now, we'll return false (no bypass allowed)
    return false;
  }
}
