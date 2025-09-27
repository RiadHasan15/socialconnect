import { supabaseServer } from './supabaseServer';
import { TwoFactorService } from './twoFactorService';

export interface SecurityBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  requirements: string[];
  benefits: string[];
}

export class SecurityBadges {
  // Define available security badges
  private static readonly BADGES: SecurityBadge[] = [
    {
      id: '2fa_enabled',
      name: 'Security Guardian',
      description: 'Two-Factor Authentication enabled',
      icon: '🛡️',
      color: 'blue',
      requirements: ['Enable 2FA'],
      benefits: ['Extra account protection', 'Required for admin features']
    },
    {
      id: 'webauthn_enabled',
      name: 'Hardware Security',
      description: 'Hardware security key registered',
      icon: '🔐',
      color: 'purple',
      requirements: ['Register WebAuthn/FIDO2 key'],
      benefits: ['Premium security', 'Phishing protection', 'Device-level security']
    },
    {
      id: 'trusted_device',
      name: 'Device Trusted',
      description: 'Device marked as trusted',
      icon: '📱',
      color: 'green',
      requirements: ['Mark device as trusted'],
      benefits: ['Reduced login friction', 'Enhanced security']
    },
    {
      id: 'security_audit',
      name: 'Security Audit',
      description: 'Completed security audit',
      icon: '🔍',
      color: 'orange',
      requirements: ['Complete security checklist'],
      benefits: ['Account security score', 'Security recommendations']
    }
  ];

  // Get user's earned badges
  static async getUserBadges(userId: string): Promise<SecurityBadge[]> {
    if (!supabaseServer) return [];

    try {
      const earnedBadges: SecurityBadge[] = [];

      // Check 2FA badge
      const has2FA = await TwoFactorService.is2FAEnabled(userId);
      if (has2FA) {
        earnedBadges.push(this.BADGES.find(b => b.id === '2fa_enabled')!);
      }

      // Check WebAuthn badge
      const { WebAuthnService } = await import('./webauthnService');
      const hasWebAuthn = await WebAuthnService.hasWebAuthnEnabled(userId);
      if (hasWebAuthn) {
        earnedBadges.push(this.BADGES.find(b => b.id === 'webauthn_enabled')!);
      }

      // Check trusted device badge
      const { data: trustedDevices } = await supabaseServer
        .from('trusted_devices')
        .select('id')
        .eq('user_id', userId)
        .limit(1);

      if (trustedDevices && trustedDevices.length > 0) {
        earnedBadges.push(this.BADGES.find(b => b.id === 'trusted_device')!);
      }

      // Check security audit badge
      const { data: audit } = await supabaseServer
        .from('user_security_audits')
        .select('completed')
        .eq('user_id', userId)
        .eq('completed', true)
        .limit(1);

      if (audit && audit.length > 0) {
        earnedBadges.push(this.BADGES.find(b => b.id === 'security_audit')!);
      }

      return earnedBadges;
    } catch (error) {
      console.error('Error getting user badges:', error);
      return [];
    }
  }

  // Get available badges for user
  static async getAvailableBadges(userId: string): Promise<SecurityBadge[]> {
    const earnedBadges = await this.getUserBadges(userId);
    const earnedIds = earnedBadges.map(b => b.id);
    
    return this.BADGES.filter(badge => !earnedIds.includes(badge.id));
  }

  // Award a badge to user
  static async awardBadge(userId: string, badgeId: string): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const badge = this.BADGES.find(b => b.id === badgeId);
    if (!badge) throw new Error('Invalid badge ID');

    const { error } = await supabaseServer
      .from('user_security_badges')
      .insert({
        user_id: userId,
        badge_id: badgeId,
        earned_at: new Date().toISOString()
      });

    if (error) throw error;
  }

  // Get security score based on badges
  static async getSecurityScore(userId: string): Promise<number> {
    const badges = await this.getUserBadges(userId);
    const totalBadges = this.BADGES.length;
    
    return Math.round((badges.length / totalBadges) * 100);
  }

  // Get premium features unlocked by security badges
  static async getUnlockedFeatures(userId: string): Promise<string[]> {
    const badges = await this.getUserBadges(userId);
    const features: string[] = [];

    badges.forEach(badge => {
      features.push(...badge.benefits);
    });

    // Remove duplicates
    return [...new Set(features)];
  }

  // Check if user qualifies for premium features
  static async qualifiesForPremiumFeatures(userId: string): Promise<boolean> {
    const score = await this.getSecurityScore(userId);
    return score >= 75; // 75% security score required
  }
}
