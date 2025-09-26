import { TwoFactorService } from './twoFactorService';
import { TwoFactorRecovery } from './twoFactorRecovery';
import { HighValueTransaction2FA } from './highValueTransaction2FA';

export class TwoFactorTesting {
  // Test TOTP code generation and verification
  static async testTOTPFunctionality(): Promise<{ passed: boolean; errors: string[] }> {
    const errors: string[] = [];
    
    try {
      // Test secret generation
      const secret = TwoFactorService.generateSecret();
      if (!secret || secret.length < 20) {
        errors.push('Secret generation failed or too short');
      }

      // Test code generation
      const code = TwoFactorService.generateTOTPCode(secret);
      if (!code || code.length !== 6 || !/^\d{6}$/.test(code)) {
        errors.push('TOTP code generation failed or invalid format');
      }

      // Test code verification
      const isValid = TwoFactorService.verifyTOTPCode(secret, code);
      if (!isValid) {
        errors.push('TOTP code verification failed');
      }

      // Test invalid code rejection
      const invalidCode = '123456';
      const isInvalid = TwoFactorService.verifyTOTPCode(secret, invalidCode);
      if (isInvalid) {
        errors.push('Invalid TOTP code was accepted');
      }

      // Test time window tolerance
      const timeStep = Math.floor(Date.now() / 1000 / 30) - 1; // Previous time step
      const prevCode = TwoFactorService.generateTOTPCode(secret, timeStep);
      const isPrevValid = TwoFactorService.verifyTOTPCode(secret, prevCode);
      if (!isPrevValid) {
        errors.push('Previous time step code was rejected (should be valid within window)');
      }

    } catch (error) {
      errors.push(`TOTP test error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return { passed: errors.length === 0, errors };
  }

  // Test backup codes functionality
  static async testBackupCodes(): Promise<{ passed: boolean; errors: string[] }> {
    const errors: string[] = [];
    
    try {
      // Test backup code generation
      const codes = TwoFactorService.generateBackupCodes();
      if (codes.length !== 10) {
        errors.push('Backup codes count incorrect');
      }

      // Test backup code format
      const invalidCodes = codes.filter(code => !/^[A-F0-9]{8}$/.test(code));
      if (invalidCodes.length > 0) {
        errors.push('Backup codes have invalid format');
      }

      // Test backup code hashing
      const hashedCodes = TwoFactorService.hashBackupCodes(codes);
      if (hashedCodes.length !== codes.length) {
        errors.push('Backup code hashing failed');
      }

      // Test backup code verification
      const testCode = codes[0];
      const isValid = TwoFactorService.verifyBackupCode(hashedCodes, testCode);
      if (!isValid) {
        errors.push('Backup code verification failed');
      }

      // Test invalid backup code rejection
      const invalidCode = 'INVALID1';
      const isInvalid = TwoFactorService.verifyBackupCode(hashedCodes, invalidCode);
      if (isInvalid) {
        errors.push('Invalid backup code was accepted');
      }

    } catch (error) {
      errors.push(`Backup codes test error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return { passed: errors.length === 0, errors };
  }

  // Test high-value transaction 2FA requirements
  static async testHighValueTransaction2FA(): Promise<{ passed: boolean; errors: string[] }> {
    const errors: string[] = [];
    
    try {
      // Test tip threshold
      const smallTip = { type: 'tip' as const, amount: 100, currency: 'COIN' };
      const largeTip = { type: 'tip' as const, amount: 1500, currency: 'COIN' };
      
      if (HighValueTransaction2FA.requires2FA(smallTip)) {
        errors.push('Small tip incorrectly requires 2FA');
      }
      
      if (!HighValueTransaction2FA.requires2FA(largeTip)) {
        errors.push('Large tip incorrectly does not require 2FA');
      }

      // Test subscription requirement
      const subscription = { type: 'subscription' as const, amount: 100, currency: 'COIN' };
      if (!HighValueTransaction2FA.requires2FA(subscription)) {
        errors.push('Subscription incorrectly does not require 2FA');
      }

      // Test withdrawal threshold
      const smallWithdrawal = { type: 'withdrawal' as const, amount: 5000, currency: 'GBP' };
      const largeWithdrawal = { type: 'withdrawal' as const, amount: 15000, currency: 'GBP' };
      
      if (HighValueTransaction2FA.requires2FA(smallWithdrawal)) {
        errors.push('Small withdrawal incorrectly requires 2FA');
      }
      
      if (!HighValueTransaction2FA.requires2FA(largeWithdrawal)) {
        errors.push('Large withdrawal incorrectly does not require 2FA');
      }

    } catch (error) {
      errors.push(`High-value transaction test error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return { passed: errors.length === 0, errors };
  }

  // Test recovery mechanisms
  static async testRecoveryMechanisms(): Promise<{ passed: boolean; errors: string[] }> {
    const errors: string[] = [];
    
    try {
      // Test recovery token generation
      const testUserId = 'test-user-id';
      const reason = 'test recovery';
      
      const token = await TwoFactorRecovery.generateRecoveryToken(testUserId, reason);
      if (!token || token.length !== 64) {
        errors.push('Recovery token generation failed or invalid format');
      }

      // Test recovery token verification
      const isValid = await TwoFactorRecovery.verifyRecoveryToken(testUserId, token);
      if (!isValid) {
        errors.push('Recovery token verification failed');
      }

      // Test token reuse prevention
      const isReused = await TwoFactorRecovery.verifyRecoveryToken(testUserId, token);
      if (isReused) {
        errors.push('Used recovery token was accepted');
      }

    } catch (error) {
      errors.push(`Recovery mechanisms test error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return { passed: errors.length === 0, errors };
  }

  // Run all 2FA tests
  static async runAllTests(): Promise<{
    passed: boolean;
    results: {
      totp: { passed: boolean; errors: string[] };
      backupCodes: { passed: boolean; errors: string[] };
      highValueTransactions: { passed: boolean; errors: string[] };
      recovery: { passed: boolean; errors: string[] };
    };
    summary: string;
  }> {
    const totp = await this.testTOTPFunctionality();
    const backupCodes = await this.testBackupCodes();
    const highValueTransactions = await this.testHighValueTransaction2FA();
    const recovery = await this.testRecoveryMechanisms();

    const allPassed = totp.passed && backupCodes.passed && highValueTransactions.passed && recovery.passed;
    
    const summary = allPassed 
      ? 'All 2FA tests passed successfully'
      : 'Some 2FA tests failed - check individual test results';

    return {
      passed: allPassed,
      results: { totp, backupCodes, highValueTransactions, recovery },
      summary
    };
  }
}
