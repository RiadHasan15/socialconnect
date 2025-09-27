import crypto from 'crypto';
import { supabaseServer } from './supabaseServer';

// TOTP implementation using RFC 6238
export class TwoFactorService {
  private static readonly TOTP_WINDOW = 1; // Allow 1 step before/after current time
  private static readonly BACKUP_CODE_LENGTH = 8;
  private static readonly BACKUP_CODE_COUNT = 10;

  // Generate a random TOTP secret
  static generateSecret(): string {
    // Use base64url encoding (without padding) as it's more compatible
    return crypto.randomBytes(20).toString('base64url');
  }

  // Generate QR code data URL for Google Authenticator
  static generateQRCodeDataURL(userEmail: string, secret: string, issuer: string = 'SocialConnect'): string {
    const otpAuthURL = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(userEmail)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpAuthURL)}`;
  }

  // Generate TOTP code from secret
  static generateTOTPCode(secret: string, timeStep: number = Math.floor(Date.now() / 1000 / 30)): string {
    const key = Buffer.from(secret, 'base64url');
    const timeBuffer = Buffer.alloc(8);
    timeBuffer.writeUInt32BE(0, 0);
    timeBuffer.writeUInt32BE(timeStep, 4);

    const hmac = crypto.createHmac('sha1', key).update(timeBuffer).digest();
    const offset = hmac[19] & 0xf;
    const code = ((hmac[offset] & 0x7f) << 24) |
                 ((hmac[offset + 1] & 0xff) << 16) |
                 ((hmac[offset + 2] & 0xff) << 8) |
                 (hmac[offset + 3] & 0xff);

    return (code % 1000000).toString().padStart(6, '0');
  }

  // Verify TOTP code
  static verifyTOTPCode(secret: string, code: string): boolean {
    const currentTimeStep = Math.floor(Date.now() / 1000 / 30);
    
    // Check current time step and window
    for (let i = -this.TOTP_WINDOW; i <= this.TOTP_WINDOW; i++) {
      const timeStep = currentTimeStep + i;
      const expectedCode = this.generateTOTPCode(secret, timeStep);
      if (expectedCode === code) {
        return true;
      }
    }
    return false;
  }

  // Generate backup codes
  static generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < this.BACKUP_CODE_COUNT; i++) {
      const code = crypto.randomBytes(4).toString('hex').toUpperCase();
      codes.push(code);
    }
    return codes;
  }

  // Hash backup codes for storage
  static hashBackupCodes(codes: string[]): string[] {
    return codes.map(code => crypto.createHash('sha256').update(code).digest('hex'));
  }

  // Verify backup code
  static verifyBackupCode(hashedCodes: string[], code: string): boolean {
    const hashedCode = crypto.createHash('sha256').update(code.toUpperCase()).digest('hex');
    return hashedCodes.includes(hashedCode);
  }

  // Setup 2FA for user
  static async setup2FA(userId: string, secret: string, backupCodes: string[]): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const hashedBackupCodes = this.hashBackupCodes(backupCodes);
    
    const { error } = await supabaseServer
      .from('user_2fa_settings')
      .upsert({
        user_id: userId,
        is_enabled: false, // Will be enabled after verification
        totp_secret: secret, // In production, encrypt this
        backup_codes: hashedBackupCodes,
        updated_at: new Date().toISOString()
      });

    if (error) throw error;
  }

  // Enable 2FA after verification
  static async enable2FA(userId: string): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('user_2fa_settings')
      .update({ 
        is_enabled: true,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);

    if (error) throw error;
  }

  // Verify 2FA code (TOTP or backup)
  static async verify2FA(userId: string, code: string, ip?: string, userAgent?: string): Promise<boolean> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    // Get user's 2FA settings
    const { data: settings, error: settingsError } = await supabaseServer
      .from('user_2fa_settings')
      .select('totp_secret, backup_codes, last_used_backup_code')
      .eq('user_id', userId)
      .single();

    if (settingsError || !settings) {
      await this.logAttempt(userId, 'totp', false, ip, userAgent);
      return false;
    }

    let isValid = false;
    let attemptType = 'totp';

    // Try TOTP first
    if (this.verifyTOTPCode(settings.totp_secret, code)) {
      isValid = true;
    } else if (settings.backup_codes && this.verifyBackupCode(settings.backup_codes, code)) {
      // Check if backup code was already used
      const hashedCode = crypto.createHash('sha256').update(code.toUpperCase()).digest('hex');
      if (hashedCode === settings.last_used_backup_code) {
        await this.logAttempt(userId, 'backup_code', false, ip, userAgent);
        return false;
      }
      
      isValid = true;
      attemptType = 'backup_code';
      
      // Mark backup code as used
      await supabaseServer
        .from('user_2fa_settings')
        .update({ last_used_backup_code: hashedCode })
        .eq('user_id', userId);
    }

    await this.logAttempt(userId, attemptType, isValid, ip, userAgent);
    return isValid;
  }

  // Log 2FA attempt
  private static async logAttempt(
    userId: string, 
    attemptType: string, 
    success: boolean, 
    ip?: string, 
    userAgent?: string
  ): Promise<void> {
    if (!supabaseServer) return;

    await supabaseServer
      .from('twofa_attempts')
      .insert({
        user_id: userId,
        attempt_type: attemptType,
        success,
        ip_address: ip,
        user_agent: userAgent
      });
  }

  // Check if user has 2FA enabled
  static async is2FAEnabled(userId: string): Promise<boolean> {
    if (!supabaseServer) return false;

    const { data, error } = await supabaseServer
      .rpc('user_has_2fa_enabled', { p_user_id: userId });

    return !error && data === true;
  }

  // Disable 2FA
  static async disable2FA(userId: string): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('user_2fa_settings')
      .update({ 
        is_enabled: false,
        totp_secret: null,
        backup_codes: null,
        last_used_backup_code: null,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);

    if (error) throw error;
  }

  // Generate new backup codes
  static async regenerateBackupCodes(userId: string): Promise<string[]> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const newCodes = this.generateBackupCodes();
    const hashedCodes = this.hashBackupCodes(newCodes);

    const { error } = await supabaseServer
      .from('user_2fa_settings')
      .update({ 
        backup_codes: hashedCodes,
        last_used_backup_code: null,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);

    if (error) throw error;
    return newCodes;
  }
}
