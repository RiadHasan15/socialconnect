import { supabaseServer } from './supabaseServer';

export interface VerificationDocument {
  id: string;
  userId: string;
  documentType: 'id_card' | 'passport' | 'driver_license' | 'utility_bill' | 'bank_statement';
  documentNumber: string;
  documentImage: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
  expiresAt?: string;
}

export interface TrustScore {
  id: string;
  userId: string;
  score: number;
  factors: {
    identityVerification: number;
    accountAge: number;
    activityLevel: number;
    socialConnections: number;
    contentQuality: number;
    reportHistory: number;
    paymentHistory: number;
  };
  lastUpdated: string;
  level: 'new' | 'basic' | 'verified' | 'trusted' | 'premium';
}

export interface VerificationBadge {
  id: string;
  userId: string;
  badgeType: 'identity' | 'phone' | 'email' | 'payment' | 'social' | 'premium';
  badgeName: string;
  description: string;
  earnedAt: string;
  expiresAt?: string;
  isActive: boolean;
}

export class UserVerificationService {
  // Submit verification document
  static async submitVerificationDocument(
    userId: string,
    documentType: VerificationDocument['documentType'],
    documentNumber: string,
    documentImage: string
  ): Promise<VerificationDocument> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const document: VerificationDocument = {
      id: crypto.randomUUID(),
      userId,
      documentType,
      documentNumber,
      documentImage,
      status: 'pending',
      submittedAt: new Date().toISOString()
    };

    const { error } = await supabaseServer
      .from('verification_documents')
      .insert({
        id: document.id,
        user_id: userId,
        document_type: documentType,
        document_number: documentNumber,
        document_image: documentImage,
        status: document.status,
        submitted_at: document.submittedAt
      });

    if (error) throw error;

    // Update user verification status
    await this.updateUserVerificationStatus(userId);

    return document;
  }

  // Review verification document
  static async reviewVerificationDocument(
    documentId: string,
    reviewerId: string,
    status: 'approved' | 'rejected',
    rejectionReason?: string
  ): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const updateData: any = {
      status,
      reviewed_at: new Date().toISOString(),
      reviewed_by: reviewerId
    };

    if (status === 'rejected' && rejectionReason) {
      updateData.rejection_reason = rejectionReason;
    }

    if (status === 'approved') {
      updateData.expires_at = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(); // 1 year
    }

    const { error } = await supabaseServer
      .from('verification_documents')
      .update(updateData)
      .eq('id', documentId);

    if (error) throw error;

    // Get user ID from document
    const { data: document } = await supabaseServer
      .from('verification_documents')
      .select('user_id')
      .eq('id', documentId)
      .single();

    if (document) {
      // Update user verification status
      await this.updateUserVerificationStatus(document.user_id);
      
      // Award verification badge if approved
      if (status === 'approved') {
        await this.awardVerificationBadge(document.user_id, 'identity');
      }
    }
  }

  // Get user's verification documents
  static async getVerificationDocuments(userId: string): Promise<VerificationDocument[]> {
    if (!supabaseServer) return [];

    const { data, error } = await supabaseServer
      .from('verification_documents')
      .select('*')
      .eq('user_id', userId)
      .order('submitted_at', { ascending: false });

    if (error || !data) return [];

    return data.map(doc => ({
      id: doc.id,
      userId: doc.user_id,
      documentType: doc.document_type,
      documentNumber: doc.document_number,
      documentImage: doc.document_image,
      status: doc.status,
      submittedAt: doc.submitted_at,
      reviewedAt: doc.reviewed_at,
      reviewedBy: doc.reviewed_by,
      rejectionReason: doc.rejection_reason,
      expiresAt: doc.expires_at
    }));
  }

  // Update user verification status
  private static async updateUserVerificationStatus(userId: string): Promise<void> {
    if (!supabaseServer) return;

    // Get approved documents
    const { data: approvedDocs } = await supabaseServer
      .from('verification_documents')
      .select('document_type')
      .eq('user_id', userId)
      .eq('status', 'approved')
      .gt('expires_at', new Date().toISOString());

    const hasValidId = approvedDocs?.some(doc => 
      ['id_card', 'passport', 'driver_license'].includes(doc.document_type)
    );

    const hasValidAddress = approvedDocs?.some(doc => 
      ['utility_bill', 'bank_statement'].includes(doc.document_type)
    );

    // Update user profile
    await supabaseServer
      .from('profiles')
      .update({
        identity_verified: hasValidId,
        address_verified: hasValidAddress,
        verification_updated_at: new Date().toISOString()
      })
      .eq('id', userId);
  }

  // Calculate trust score
  static async calculateTrustScore(userId: string): Promise<TrustScore> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const factors = await this.calculateTrustFactors(userId);
    const totalScore = Object.values(factors).reduce((sum, score) => sum + score, 0) / Object.keys(factors).length;
    const level = this.determineTrustLevel(totalScore);

    const trustScore: TrustScore = {
      id: crypto.randomUUID(),
      userId,
      score: Math.round(totalScore),
      factors,
      lastUpdated: new Date().toISOString(),
      level
    };

    // Store trust score
    await supabaseServer
      .from('trust_scores')
      .upsert({
        user_id: userId,
        score: trustScore.score,
        factors: trustScore.factors,
        level: trustScore.level,
        last_updated: trustScore.lastUpdated
      });

    return trustScore;
  }

  // Calculate individual trust factors
  private static async calculateTrustFactors(userId: string): Promise<TrustScore['factors']> {
    if (!supabaseServer) {
      return {
        identityVerification: 0,
        accountAge: 0,
        activityLevel: 0,
        socialConnections: 0,
        contentQuality: 0,
        reportHistory: 0,
        paymentHistory: 0
      };
    }

    try {
      // Get user profile
      const { data: profile } = await supabaseServer
        .from('profiles')
        .select('created_at, identity_verified, address_verified')
        .eq('id', userId)
        .single();

      // Identity verification factor
      let identityVerification = 0;
      if (profile?.identity_verified) identityVerification += 50;
      if (profile?.address_verified) identityVerification += 30;
      if (profile?.email_verified) identityVerification += 20;

      // Account age factor
      const accountAge = profile ? 
        Math.min(100, (Date.now() - new Date(profile.created_at).getTime()) / (1000 * 60 * 60 * 24 * 30)) : 0; // Months

      // Activity level factor
      const { data: activity } = await supabaseServer
        .from('user_activity')
        .select('activity_score')
        .eq('user_id', userId)
        .single();
      const activityLevel = activity?.activity_score || 0;

      // Social connections factor
      const { data: connections } = await supabaseServer
        .from('follows')
        .select('id', { count: 'exact' })
        .eq('follower_id', userId)
        .eq('status', 'accepted');
      const socialConnections = Math.min(100, (connections?.count || 0) * 2);

      // Content quality factor
      const { data: content } = await supabaseServer
        .from('posts')
        .select('likes_count, comments_count')
        .eq('user_id', userId)
        .eq('deleted', false);
      
      const avgEngagement = content?.length ? 
        content.reduce((sum, post) => sum + (post.likes_count || 0) + (post.comments_count || 0), 0) / content.length : 0;
      const contentQuality = Math.min(100, avgEngagement * 10);

      // Report history factor
      const { data: reports } = await supabaseServer
        .from('user_reports')
        .select('id', { count: 'exact' })
        .eq('reported_id', userId)
        .eq('status', 'resolved');
      
      const reportCount = reports?.count || 0;
      const reportHistory = Math.max(0, 100 - (reportCount * 10));

      // Payment history factor
      const { data: payments } = await supabaseServer
        .from('transactions')
        .select('amount, status')
        .eq('sender_id', userId)
        .eq('status', 'completed');
      
      const successfulPayments = payments?.filter(p => p.status === 'completed').length || 0;
      const paymentHistory = Math.min(100, successfulPayments * 5);

      return {
        identityVerification,
        accountAge,
        activityLevel,
        socialConnections,
        contentQuality,
        reportHistory,
        paymentHistory
      };
    } catch (error) {
      console.error('Error calculating trust factors:', error);
      return {
        identityVerification: 0,
        accountAge: 0,
        activityLevel: 0,
        socialConnections: 0,
        contentQuality: 0,
        reportHistory: 0,
        paymentHistory: 0
      };
    }
  }

  // Determine trust level based on score
  private static determineTrustLevel(score: number): TrustScore['level'] {
    if (score >= 90) return 'premium';
    if (score >= 75) return 'trusted';
    if (score >= 60) return 'verified';
    if (score >= 40) return 'basic';
    return 'new';
  }

  // Award verification badge
  static async awardVerificationBadge(
    userId: string,
    badgeType: VerificationBadge['badgeType'],
    customName?: string,
    customDescription?: string
  ): Promise<VerificationBadge> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const badgeConfig = this.getBadgeConfig(badgeType);
    
    const badge: VerificationBadge = {
      id: crypto.randomUUID(),
      userId,
      badgeType,
      badgeName: customName || badgeConfig.name,
      description: customDescription || badgeConfig.description,
      earnedAt: new Date().toISOString(),
      expiresAt: badgeConfig.expiresAt,
      isActive: true
    };

    const { error } = await supabaseServer
      .from('verification_badges')
      .insert({
        id: badge.id,
        user_id: userId,
        badge_type: badgeType,
        badge_name: badge.badgeName,
        description: badge.description,
        earned_at: badge.earnedAt,
        expires_at: badge.expiresAt,
        is_active: badge.isActive
      });

    if (error) throw error;
    return badge;
  }

  // Get badge configuration
  private static getBadgeConfig(badgeType: VerificationBadge['badgeType']): {
    name: string;
    description: string;
    expiresAt?: string;
  } {
    const configs = {
      identity: {
        name: 'Identity Verified',
        description: 'Government ID verified',
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      },
      phone: {
        name: 'Phone Verified',
        description: 'Phone number verified'
      },
      email: {
        name: 'Email Verified',
        description: 'Email address verified'
      },
      payment: {
        name: 'Payment Verified',
        description: 'Payment method verified'
      },
      social: {
        name: 'Social Verified',
        description: 'Social media accounts linked'
      },
      premium: {
        name: 'Premium Member',
        description: 'Premium subscription active'
      }
    };

    return configs[badgeType];
  }

  // Get user's verification badges
  static async getVerificationBadges(userId: string): Promise<VerificationBadge[]> {
    if (!supabaseServer) return [];

    const { data, error } = await supabaseServer
      .from('verification_badges')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('earned_at', { ascending: false });

    if (error || !data) return [];

    return data.map(badge => ({
      id: badge.id,
      userId: badge.user_id,
      badgeType: badge.badge_type,
      badgeName: badge.badge_name,
      description: badge.description,
      earnedAt: badge.earned_at,
      expiresAt: badge.expires_at,
      isActive: badge.is_active
    }));
  }

  // Get user's trust score
  static async getTrustScore(userId: string): Promise<TrustScore | null> {
    if (!supabaseServer) return null;

    const { data, error } = await supabaseServer
      .from('trust_scores')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) return null;

    return {
      id: data.id,
      userId: data.user_id,
      score: data.score,
      factors: data.factors,
      lastUpdated: data.last_updated,
      level: data.level
    };
  }

  // Update trust score
  static async updateTrustScore(userId: string): Promise<TrustScore> {
    return await this.calculateTrustScore(userId);
  }

  // Get verification statistics
  static async getVerificationStats(): Promise<{
    totalUsers: number;
    verifiedUsers: number;
    pendingVerifications: number;
    trustLevelDistribution: Record<string, number>;
    badgeDistribution: Record<string, number>;
  }> {
    if (!supabaseServer) {
      return {
        totalUsers: 0,
        verifiedUsers: 0,
        pendingVerifications: 0,
        trustLevelDistribution: {},
        badgeDistribution: {}
      };
    }

    try {
      const [usersResult, verificationsResult, trustResult, badgesResult] = await Promise.all([
        supabaseServer.from('profiles').select('identity_verified', { count: 'exact' }),
        supabaseServer.from('verification_documents').select('status', { count: 'exact' }),
        supabaseServer.from('trust_scores').select('level', { count: 'exact' }),
        supabaseServer.from('verification_badges').select('badge_type', { count: 'exact' })
      ]);

      const totalUsers = usersResult.count || 0;
      const verifiedUsers = usersResult.data?.filter(u => u.identity_verified).length || 0;
      const pendingVerifications = verificationsResult.data?.filter(v => v.status === 'pending').length || 0;

      const trustLevelDistribution: Record<string, number> = {};
      trustResult.data?.forEach(trust => {
        trustLevelDistribution[trust.level] = (trustLevelDistribution[trust.level] || 0) + 1;
      });

      const badgeDistribution: Record<string, number> = {};
      badgesResult.data?.forEach(badge => {
        badgeDistribution[badge.badge_type] = (badgeDistribution[badge.badge_type] || 0) + 1;
      });

      return {
        totalUsers,
        verifiedUsers,
        pendingVerifications,
        trustLevelDistribution,
        badgeDistribution
      };
    } catch (error) {
      console.error('Error getting verification stats:', error);
      return {
        totalUsers: 0,
        verifiedUsers: 0,
        pendingVerifications: 0,
        trustLevelDistribution: {},
        badgeDistribution: {}
      };
    }
  }

  // Verify phone number
  static async verifyPhoneNumber(userId: string, phoneNumber: string): Promise<boolean> {
    // In a real implementation, this would send SMS verification
    // For now, we'll simulate the process
    
    if (!supabaseServer) return false;

    try {
      // Update user profile
      await supabaseServer
        .from('profiles')
        .update({
          phone_verified: true,
          phone_number: phoneNumber,
          phone_verified_at: new Date().toISOString()
        })
        .eq('id', userId);

      // Award phone verification badge
      await this.awardVerificationBadge(userId, 'phone');

      return true;
    } catch (error) {
      console.error('Error verifying phone number:', error);
      return false;
    }
  }

  // Verify email address
  static async verifyEmailAddress(userId: string, email: string): Promise<boolean> {
    if (!supabaseServer) return false;

    try {
      // Update user profile
      await supabaseServer
        .from('profiles')
        .update({
          email_verified: true,
          email: email,
          email_verified_at: new Date().toISOString()
        })
        .eq('id', userId);

      // Award email verification badge
      await this.awardVerificationBadge(userId, 'email');

      return true;
    } catch (error) {
      console.error('Error verifying email address:', error);
      return false;
    }
  }
}
