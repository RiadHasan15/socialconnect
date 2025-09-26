import { supabaseServer } from './supabaseServer';
import { TwoFactorService } from './twoFactorService';
import crypto from 'crypto';

export class TwoFactorRecovery {
  // Generate recovery token for 2FA bypass
  static async generateRecoveryToken(userId: string, reason: string): Promise<string> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store recovery token
    const { error } = await supabaseServer
      .from('twofa_recovery_tokens')
      .insert({
        user_id: userId,
        token: crypto.createHash('sha256').update(token).digest('hex'),
        reason,
        expires_at: expiresAt.toISOString(),
        used: false
      });

    if (error) throw error;
    return token;
  }

  // Verify recovery token
  static async verifyRecoveryToken(userId: string, token: string): Promise<boolean> {
    if (!supabaseServer) return false;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    
    const { data, error } = await supabaseServer
      .from('twofa_recovery_tokens')
      .select('*')
      .eq('user_id', userId)
      .eq('token', hashedToken)
      .eq('used', false)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (error || !data) return false;

    // Mark token as used
    await supabaseServer
      .from('twofa_recovery_tokens')
      .update({ used: true, used_at: new Date().toISOString() })
      .eq('id', data.id);

    return true;
  }

  // Emergency access via identity verification
  static async requestEmergencyAccess(userId: string, verificationData: {
    email: string;
    phone?: string;
    securityQuestions?: Record<string, string>;
  }): Promise<{ success: boolean; recoveryToken?: string; message: string }> {
    if (!supabaseServer) {
      return { success: false, message: 'Service unavailable' };
    }

    try {
      // Get user profile for verification
      const { data: profile, error: profileError } = await supabaseServer
        .from('profiles')
        .select('email, phone, security_questions')
        .eq('id', userId)
        .single();

      if (profileError || !profile) {
        return { success: false, message: 'User not found' };
      }

      // Verify email matches
      if (profile.email !== verificationData.email) {
        return { success: false, message: 'Email verification failed' };
      }

      // Verify phone if provided
      if (verificationData.phone && profile.phone !== verificationData.phone) {
        return { success: false, message: 'Phone verification failed' };
      }

      // Verify security questions if provided
      if (verificationData.securityQuestions && profile.security_questions) {
        const storedQuestions = profile.security_questions as Record<string, string>;
        for (const [question, answer] of Object.entries(verificationData.securityQuestions)) {
          if (storedQuestions[question]?.toLowerCase() !== answer.toLowerCase()) {
            return { success: false, message: 'Security question verification failed' };
          }
        }
      }

      // Generate recovery token
      const recoveryToken = await this.generateRecoveryToken(userId, 'emergency_access');
      
      // Log the emergency access request
      await supabaseServer
        .from('security_events')
        .insert({
          user_id: userId,
          event_type: 'emergency_2fa_access',
          severity: 'high',
          description: 'Emergency 2FA access granted via identity verification',
          metadata: { verification_method: 'identity_verification' }
        });

      return { 
        success: true, 
        recoveryToken, 
        message: 'Emergency access granted. Use the recovery token within 24 hours.' 
      };
    } catch (error) {
      console.error('Emergency access error:', error);
      return { success: false, message: 'Emergency access failed' };
    }
  }

  // Disable 2FA via recovery (for lost devices)
  static async disable2FAViaRecovery(userId: string, recoveryToken: string): Promise<boolean> {
    if (!supabaseServer) return false;

    try {
      // Verify recovery token
      const isValid = await this.verifyRecoveryToken(userId, recoveryToken);
      if (!isValid) return false;

      // Disable 2FA
      await TwoFactorService.disable2FA(userId);

      // Log the recovery action
      await supabaseServer
        .from('security_events')
        .insert({
          user_id: userId,
          event_type: '2fa_disabled_via_recovery',
          severity: 'high',
          description: '2FA disabled via recovery token',
          metadata: { method: 'recovery_token' }
        });

      return true;
    } catch (error) {
      console.error('2FA recovery disable error:', error);
      return false;
    }
  }
}
