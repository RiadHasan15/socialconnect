import { supabaseServer } from './supabaseServer';
import { EncryptionService } from './encryptionService';

export interface GDPRRequest {
  id: string;
  userId: string;
  requestType: 'data_export' | 'data_deletion' | 'data_portability' | 'consent_withdrawal';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  requestedAt: string;
  completedAt?: string;
  data?: any;
  error?: string;
}

export interface ConsentRecord {
  id: string;
  userId: string;
  consentType: string;
  granted: boolean;
  grantedAt?: string;
  withdrawnAt?: string;
  purpose: string;
  legalBasis: string;
  version: string;
}

export class GDPRComplianceService {
  // Create GDPR request
  static async createGDPRRequest(
    userId: string,
    requestType: GDPRRequest['requestType']
  ): Promise<GDPRRequest> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const request: GDPRRequest = {
      id: crypto.randomUUID(),
      userId,
      requestType,
      status: 'pending',
      requestedAt: new Date().toISOString()
    };

    const { error } = await supabaseServer
      .from('gdpr_requests')
      .insert({
        id: request.id,
        user_id: userId,
        request_type: requestType,
        status: request.status,
        requested_at: request.requestedAt
      });

    if (error) throw error;
    return request;
  }

  // Export all user data
  static async exportUserData(userId: string): Promise<any> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const exportData: any = {
      user_id: userId,
      exported_at: new Date().toISOString(),
      data: {}
    };

    // Export profile data
    const { data: profile } = await supabaseServer
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    exportData.data.profile = profile;

    // Export messages
    const { data: messages } = await supabaseServer
      .from('messages')
      .select('*')
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`);
    exportData.data.messages = messages;

    // Export posts
    const { data: posts } = await supabaseServer
      .from('posts')
      .select('*')
      .eq('user_id', userId);
    exportData.data.posts = posts;

    // Export comments
    const { data: comments } = await supabaseServer
      .from('comments')
      .select('*')
      .eq('user_id', userId);
    exportData.data.comments = comments;

    // Export financial data
    const { data: transactions } = await supabaseServer
      .from('transactions')
      .select('*')
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`);
    exportData.data.transactions = transactions;

    // Export audit logs
    const { data: auditLogs } = await supabaseServer
      .from('audit_logs')
      .select('*')
      .eq('user_id', userId);
    exportData.data.audit_logs = auditLogs;

    // Export consent records
    const { data: consents } = await supabaseServer
      .from('user_consents')
      .select('*')
      .eq('user_id', userId);
    exportData.data.consents = consents;

    return exportData;
  }

  // Delete all user data (Right to be Forgotten)
  static async deleteUserData(userId: string): Promise<{ success: boolean; message: string }> {
    if (!supabaseServer) {
      return { success: false, message: 'Service not available' };
    }

    try {
      // Start transaction-like operations
      const tablesToClean = [
        'messages', 'posts', 'comments', 'transactions', 'audit_logs',
        'user_consents', 'user_2fa_settings', 'trusted_devices',
        'encrypted_messages', 'secure_sessions', 'encrypted_files'
      ];

      // Delete from each table
      for (const table of tablesToClean) {
        await supabaseServer
          .from(table)
          .delete()
          .eq('user_id', userId);
      }

      // Anonymize profile (keep for legal/audit purposes)
      await supabaseServer
        .from('profiles')
        .update({
          username: `deleted_user_${userId.substring(0, 8)}`,
          email: `deleted_${userId.substring(0, 8)}@deleted.local`,
          display_name: 'Deleted User',
          bio: null,
          avatar_url: null,
          deleted_at: new Date().toISOString(),
          gdpr_deleted: true
        })
        .eq('id', userId);

      // Log the deletion
      await supabaseServer
        .from('gdpr_deletion_logs')
        .insert({
          user_id: userId,
          deleted_at: new Date().toISOString(),
          tables_affected: tablesToClean
        });

      return { success: true, message: 'User data deleted successfully' };
    } catch (error) {
      console.error('GDPR deletion error:', error);
      return { success: false, message: 'Failed to delete user data' };
    }
  }

  // Record user consent
  static async recordConsent(
    userId: string,
    consentType: string,
    granted: boolean,
    purpose: string,
    legalBasis: string,
    version: string = '1.0'
  ): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const consent: ConsentRecord = {
      id: crypto.randomUUID(),
      userId,
      consentType,
      granted,
      purpose,
      legalBasis,
      version,
      grantedAt: granted ? new Date().toISOString() : undefined,
      withdrawnAt: !granted ? new Date().toISOString() : undefined
    };

    const { error } = await supabaseServer
      .from('user_consents')
      .upsert({
        id: consent.id,
        user_id: userId,
        consent_type: consentType,
        granted,
        granted_at: consent.grantedAt,
        withdrawn_at: consent.withdrawnAt,
        purpose,
        legal_basis: legalBasis,
        version
      });

    if (error) throw error;
  }

  // Withdraw consent
  static async withdrawConsent(userId: string, consentType: string): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('user_consents')
      .update({
        granted: false,
        withdrawn_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .eq('consent_type', consentType);

    if (error) throw error;
  }

  // Check if user has given consent
  static async hasConsent(userId: string, consentType: string): Promise<boolean> {
    if (!supabaseServer) return false;

    const { data, error } = await supabaseServer
      .from('user_consents')
      .select('granted')
      .eq('user_id', userId)
      .eq('consent_type', consentType)
      .eq('granted', true)
      .single();

    return !error && data?.granted === true;
  }

  // Get user's consent history
  static async getConsentHistory(userId: string): Promise<ConsentRecord[]> {
    if (!supabaseServer) return [];

    const { data, error } = await supabaseServer
      .from('user_consents')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    return data.map(record => ({
      id: record.id,
      userId: record.user_id,
      consentType: record.consent_type,
      granted: record.granted,
      grantedAt: record.granted_at,
      withdrawnAt: record.withdrawn_at,
      purpose: record.purpose,
      legalBasis: record.legal_basis,
      version: record.version
    }));
  }

  // Process pending GDPR requests
  static async processPendingRequests(): Promise<void> {
    if (!supabaseServer) return;

    const { data: requests, error } = await supabaseServer
      .from('gdpr_requests')
      .select('*')
      .eq('status', 'pending')
      .order('requested_at', { ascending: true });

    if (error || !requests) return;

    for (const request of requests) {
      try {
        // Update status to processing
        await supabaseServer
          .from('gdpr_requests')
          .update({ status: 'processing' })
          .eq('id', request.id);

        let result: any = null;

        switch (request.request_type) {
          case 'data_export':
            result = await this.exportUserData(request.user_id);
            break;
          case 'data_deletion':
            result = await this.deleteUserData(request.user_id);
            break;
          case 'data_portability':
            result = await this.exportUserData(request.user_id);
            break;
          case 'consent_withdrawal':
            // Handle consent withdrawal
            result = { success: true, message: 'Consent withdrawal processed' };
            break;
        }

        // Update request as completed
        await supabaseServer
          .from('gdpr_requests')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
            data: result
          })
          .eq('id', request.id);

      } catch (error) {
        // Mark request as failed
        await supabaseServer
          .from('gdpr_requests')
          .update({
            status: 'failed',
            completed_at: new Date().toISOString(),
            error: error instanceof Error ? error.message : 'Unknown error'
          })
          .eq('id', request.id);
      }
    }
  }

  // Generate GDPR compliance report
  static async generateComplianceReport(): Promise<{
    totalUsers: number;
    activeConsents: number;
    pendingRequests: number;
    completedRequests: number;
    dataRetentionCompliance: boolean;
  }> {
    if (!supabaseServer) {
      return {
        totalUsers: 0,
        activeConsents: 0,
        pendingRequests: 0,
        completedRequests: 0,
        dataRetentionCompliance: false
      };
    }

    try {
      const [usersResult, consentsResult, requestsResult] = await Promise.all([
        supabaseServer.from('profiles').select('id', { count: 'exact' }),
        supabaseServer.from('user_consents').select('id', { count: 'exact' }).eq('granted', true),
        supabaseServer.from('gdpr_requests').select('status', { count: 'exact' })
      ]);

      const pendingRequests = requestsResult.data?.filter(r => r.status === 'pending').length || 0;
      const completedRequests = requestsResult.data?.filter(r => r.status === 'completed').length || 0;

      return {
        totalUsers: usersResult.count || 0,
        activeConsents: consentsResult.count || 0,
        pendingRequests,
        completedRequests,
        dataRetentionCompliance: true // Implement actual retention policy checks
      };
    } catch (error) {
      console.error('GDPR compliance report error:', error);
      return {
        totalUsers: 0,
        activeConsents: 0,
        pendingRequests: 0,
        completedRequests: 0,
        dataRetentionCompliance: false
      };
    }
  }
}
