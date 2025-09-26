import { EncryptionService } from './encryptionService';
import { supabaseServer } from './supabaseServer';
import jwt from 'jsonwebtoken';

export interface SecureSession {
  id: string;
  userId: string;
  encryptedToken: string;
  expiresAt: string;
  deviceInfo: string;
  ipAddress: string;
  createdAt: string;
  lastUsed: string;
}

export class SecureSessionManager {
  private static readonly JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';
  private static readonly SESSION_KEY = process.env.SESSION_ENCRYPTION_KEY || EncryptionService.generateKey();
  private static readonly SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours

  // Create a new secure session
  static async createSession(
    userId: string,
    deviceInfo: string,
    ipAddress: string
  ): Promise<{ sessionId: string; token: string }> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const sessionId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + this.SESSION_DURATION);

    // Create JWT token
    const tokenPayload = {
      userId,
      sessionId,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(expiresAt.getTime() / 1000)
    };

    const token = jwt.sign(tokenPayload, this.JWT_SECRET, { algorithm: 'HS256' });

    // Encrypt the token
    const encryptedToken = EncryptionService.encrypt(token, this.SESSION_KEY);

    // Store session in database
    const { error } = await supabaseServer
      .from('secure_sessions')
      .insert({
        id: sessionId,
        user_id: userId,
        encrypted_token: JSON.stringify(encryptedToken),
        expires_at: expiresAt.toISOString(),
        device_info: deviceInfo,
        ip_address: ipAddress,
        created_at: new Date().toISOString(),
        last_used: new Date().toISOString()
      });

    if (error) throw error;

    return { sessionId, token };
  }

  // Verify and refresh session
  static async verifySession(token: string): Promise<{ valid: boolean; userId?: string; sessionId?: string }> {
    try {
      // Verify JWT token
      const decoded = jwt.verify(token, this.JWT_SECRET) as any;
      
      if (!supabaseServer) {
        return { valid: false };
      }

      // Check if session exists and is not expired
      const { data: session, error } = await supabaseServer
        .from('secure_sessions')
        .select('*')
        .eq('id', decoded.sessionId)
        .eq('user_id', decoded.userId)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (error || !session) {
        return { valid: false };
      }

      // Update last used timestamp
      await supabaseServer
        .from('secure_sessions')
        .update({ last_used: new Date().toISOString() })
        .eq('id', decoded.sessionId);

      return { 
        valid: true, 
        userId: decoded.userId, 
        sessionId: decoded.sessionId 
      };
    } catch (error) {
      return { valid: false };
    }
  }

  // Revoke session
  static async revokeSession(sessionId: string): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('secure_sessions')
      .update({ expires_at: new Date().toISOString() })
      .eq('id', sessionId);

    if (error) throw error;
  }

  // Revoke all sessions for user
  static async revokeAllUserSessions(userId: string): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('secure_sessions')
      .update({ expires_at: new Date().toISOString() })
      .eq('user_id', userId);

    if (error) throw error;
  }

  // Get active sessions for user
  static async getUserSessions(userId: string): Promise<SecureSession[]> {
    if (!supabaseServer) return [];

    const { data: sessions, error } = await supabaseServer
      .from('secure_sessions')
      .select('*')
      .eq('user_id', userId)
      .gt('expires_at', new Date().toISOString())
      .order('last_used', { ascending: false });

    if (error || !sessions) return [];

    return sessions.map(session => ({
      id: session.id,
      userId: session.user_id,
      encryptedToken: session.encrypted_token,
      expiresAt: session.expires_at,
      deviceInfo: session.device_info,
      ipAddress: session.ip_address,
      createdAt: session.created_at,
      lastUsed: session.last_used
    }));
  }

  // Clean up expired sessions
  static async cleanupExpiredSessions(): Promise<void> {
    if (!supabaseServer) return;

    const { error } = await supabaseServer
      .from('secure_sessions')
      .delete()
      .lt('expires_at', new Date().toISOString());

    if (error) {
      console.error('Failed to cleanup expired sessions:', error);
    }
  }

  // Rotate session encryption key
  static async rotateSessionKey(): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const newKey = EncryptionService.generateKey();
    
    // Get all active sessions
    const { data: sessions, error: fetchError } = await supabaseServer
      .from('secure_sessions')
      .select('*')
      .gt('expires_at', new Date().toISOString());

    if (fetchError) throw fetchError;

    // Re-encrypt all sessions with new key
    for (const session of sessions || []) {
      try {
        // Decrypt with old key
        const encryptedToken = JSON.parse(session.encrypted_token);
        const token = EncryptionService.decrypt(encryptedToken, this.SESSION_KEY);
        
        // Encrypt with new key
        const newEncryptedToken = EncryptionService.encrypt(token, newKey);
        
        // Update session
        await supabaseServer
          .from('secure_sessions')
          .update({ encrypted_token: JSON.stringify(newEncryptedToken) })
          .eq('id', session.id);
      } catch (error) {
        console.error(`Failed to rotate key for session ${session.id}:`, error);
      }
    }

    // Update environment variable (in production, this should be done securely)
    process.env.SESSION_ENCRYPTION_KEY = newKey;
  }

  // Generate device fingerprint
  static generateDeviceFingerprint(userAgent: string, ipAddress: string): string {
    const fingerprint = `${userAgent}-${ipAddress}`;
    return EncryptionService.hash(fingerprint);
  }

  // Check for suspicious session activity
  static async detectSuspiciousActivity(userId: string, ipAddress: string, userAgent: string): Promise<{
    suspicious: boolean;
    reasons: string[];
  }> {
    if (!supabaseServer) {
      return { suspicious: false, reasons: [] };
    }

    const reasons: string[] = [];
    
    // Check for multiple sessions from different IPs
    const { data: sessions } = await supabaseServer
      .from('secure_sessions')
      .select('ip_address')
      .eq('user_id', userId)
      .gt('expires_at', new Date().toISOString());

    if (sessions) {
      const uniqueIPs = new Set(sessions.map(s => s.ip_address));
      if (uniqueIPs.size > 3) {
        reasons.push('Multiple sessions from different IP addresses');
      }
    }

    // Check for rapid session creation
    const { data: recentSessions } = await supabaseServer
      .from('secure_sessions')
      .select('created_at')
      .eq('user_id', userId)
      .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString()); // Last hour

    if (recentSessions && recentSessions.length > 5) {
      reasons.push('Rapid session creation detected');
    }

    return {
      suspicious: reasons.length > 0,
      reasons
    };
  }
}
