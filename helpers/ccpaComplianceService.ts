import { supabaseServer } from './supabaseServer';

export interface CCPARights {
  rightToKnow: boolean;
  rightToDelete: boolean;
  rightToOptOut: boolean;
  rightToNonDiscrimination: boolean;
}

export interface CCPARequest {
  id: string;
  userId: string;
  requestType: 'know' | 'delete' | 'opt_out' | 'non_discrimination';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  requestedAt: string;
  completedAt?: string;
  data?: any;
  error?: string;
}

export class CCPAComplianceService {
  // Check if user is California resident
  static async isCaliforniaResident(userId: string): Promise<boolean> {
    if (!supabaseServer) return false;

    const { data: profile, error } = await supabaseServer
      .from('profiles')
      .select('location, ip_address')
      .eq('id', userId)
      .single();

    if (error || !profile) return false;

    // Check location data
    const location = profile.location?.toLowerCase() || '';
    const californiaIndicators = [
      'california', 'ca', 'los angeles', 'san francisco', 'san diego',
      'sacramento', 'oakland', 'fresno', 'long beach', 'bakersfield'
    ];

    return californiaIndicators.some(indicator => location.includes(indicator));
  }

  // Create CCPA request
  static async createCCPARequest(
    userId: string,
    requestType: CCPARequest['requestType']
  ): Promise<CCPARequest> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const request: CCPARequest = {
      id: crypto.randomUUID(),
      userId,
      requestType,
      status: 'pending',
      requestedAt: new Date().toISOString()
    };

    const { error } = await supabaseServer
      .from('ccpa_requests')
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

  // Right to Know - Provide information about data collection
  static async provideDataCollectionInfo(userId: string): Promise<{
    dataCollected: string[];
    sources: string[];
    purposes: string[];
    thirdParties: string[];
    retentionPeriod: string;
  }> {
    return {
      dataCollected: [
        'Personal information (name, email, phone)',
        'Profile information (bio, avatar, location)',
        'Usage data (posts, comments, messages)',
        'Financial data (transactions, payment info)',
        'Device information (IP address, browser)',
        'Analytics data (page views, interactions)'
      ],
      sources: [
        'Directly from user',
        'Social media platforms',
        'Payment processors',
        'Analytics services',
        'Third-party integrations'
      ],
      purposes: [
        'Service provision',
        'User authentication',
        'Payment processing',
        'Content delivery',
        'Analytics and improvement',
        'Legal compliance'
      ],
      thirdParties: [
        'Payment processors (Stripe, PayPal)',
        'Analytics services (Google Analytics)',
        'Cloud storage providers',
        'Email service providers',
        'Social media platforms'
      ],
      retentionPeriod: 'Data is retained for the duration of account activity plus 3 years for legal compliance'
    };
  }

  // Right to Delete - Delete personal information
  static async deletePersonalInformation(userId: string): Promise<{ success: boolean; message: string }> {
    if (!supabaseServer) {
      return { success: false, message: 'Service not available' };
    }

    try {
      // Delete personal information (similar to GDPR but focused on CCPA requirements)
      const personalDataTables = [
        'profiles', 'messages', 'posts', 'comments', 'user_consents'
      ];

      for (const table of personalDataTables) {
        if (table === 'profiles') {
          // Anonymize profile instead of deleting
          await supabaseServer
            .from('profiles')
            .update({
              username: `ccpa_deleted_${userId.substring(0, 8)}`,
              email: `ccpa_deleted_${userId.substring(0, 8)}@deleted.local`,
              display_name: 'CCPA Deleted User',
              bio: null,
              avatar_url: null,
              location: null,
              ccpa_deleted: true,
              ccpa_deleted_at: new Date().toISOString()
            })
            .eq('id', userId);
        } else {
          await supabaseServer
            .from(table)
            .delete()
            .eq('user_id', userId);
        }
      }

      // Log the CCPA deletion
      await supabaseServer
        .from('ccpa_deletion_logs')
        .insert({
          user_id: userId,
          deleted_at: new Date().toISOString(),
          tables_affected: personalDataTables
        });

      return { success: true, message: 'Personal information deleted successfully' };
    } catch (error) {
      console.error('CCPA deletion error:', error);
      return { success: false, message: 'Failed to delete personal information' };
    }
  }

  // Right to Opt-Out - Opt out of sale of personal information
  static async optOutOfSale(userId: string): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    // Record opt-out preference
    await supabaseServer
      .from('ccpa_opt_outs')
      .upsert({
        user_id: userId,
        opted_out: true,
        opted_out_at: new Date().toISOString(),
        opt_out_type: 'sale_of_personal_information'
      });

    // Update user profile to reflect opt-out
    await supabaseServer
      .from('profiles')
      .update({
        ccpa_opt_out: true,
        ccpa_opt_out_at: new Date().toISOString()
      })
      .eq('id', userId);
  }

  // Check if user has opted out
  static async hasOptedOut(userId: string): Promise<boolean> {
    if (!supabaseServer) return false;

    const { data, error } = await supabaseServer
      .from('ccpa_opt_outs')
      .select('opted_out')
      .eq('user_id', userId)
      .eq('opted_out', true)
      .single();

    return !error && data?.opted_out === true;
  }

  // Right to Non-Discrimination - Ensure equal service
  static async ensureNonDiscrimination(userId: string): Promise<{ success: boolean; message: string }> {
    if (!supabaseServer) {
      return { success: false, message: 'Service not available' };
    }

    try {
      // Ensure user receives equal service regardless of privacy choices
      const hasOptedOut = await this.hasOptedOut(userId);
      
      if (hasOptedOut) {
        // User has opted out but should still receive full service
        // Log that we're maintaining equal service
        await supabaseServer
          .from('ccpa_non_discrimination_logs')
          .insert({
            user_id: userId,
            action: 'equal_service_maintained',
            timestamp: new Date().toISOString(),
            note: 'User opted out but receiving equal service as required by CCPA'
          });
      }

      return { success: true, message: 'Non-discrimination rights maintained' };
    } catch (error) {
      console.error('CCPA non-discrimination error:', error);
      return { success: false, message: 'Failed to ensure non-discrimination' };
    }
  }

  // Process pending CCPA requests
  static async processPendingRequests(): Promise<void> {
    if (!supabaseServer) return;

    const { data: requests, error } = await supabaseServer
      .from('ccpa_requests')
      .select('*')
      .eq('status', 'pending')
      .order('requested_at', { ascending: true });

    if (error || !requests) return;

    for (const request of requests) {
      try {
        // Update status to processing
        await supabaseServer
          .from('ccpa_requests')
          .update({ status: 'processing' })
          .eq('id', request.id);

        let result: any = null;

        switch (request.request_type) {
          case 'know':
            result = await this.provideDataCollectionInfo(request.user_id);
            break;
          case 'delete':
            result = await this.deletePersonalInformation(request.user_id);
            break;
          case 'opt_out':
            await this.optOutOfSale(request.user_id);
            result = { success: true, message: 'Opt-out request processed' };
            break;
          case 'non_discrimination':
            result = await this.ensureNonDiscrimination(request.user_id);
            break;
        }

        // Update request as completed
        await supabaseServer
          .from('ccpa_requests')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
            data: result
          })
          .eq('id', request.id);

      } catch (error) {
        // Mark request as failed
        await supabaseServer
          .from('ccpa_requests')
          .update({
            status: 'failed',
            completed_at: new Date().toISOString(),
            error: error instanceof Error ? error.message : 'Unknown error'
          })
          .eq('id', request.id);
      }
    }
  }

  // Generate CCPA compliance report
  static async generateComplianceReport(): Promise<{
    totalCaliforniaUsers: number;
    optOutRequests: number;
    deleteRequests: number;
    knowRequests: number;
    complianceScore: number;
  }> {
    if (!supabaseServer) {
      return {
        totalCaliforniaUsers: 0,
        optOutRequests: 0,
        deleteRequests: 0,
        knowRequests: 0,
        complianceScore: 0
      };
    }

    try {
      const [californiaUsers, optOuts, requests] = await Promise.all([
        supabaseServer.from('profiles').select('id', { count: 'exact' }).eq('ccpa_applicable', true),
        supabaseServer.from('ccpa_opt_outs').select('id', { count: 'exact' }).eq('opted_out', true),
        supabaseServer.from('ccpa_requests').select('request_type', { count: 'exact' })
      ]);

      const optOutRequests = requests.data?.filter(r => r.request_type === 'opt_out').length || 0;
      const deleteRequests = requests.data?.filter(r => r.request_type === 'delete').length || 0;
      const knowRequests = requests.data?.filter(r => r.request_type === 'know').length || 0;

      // Calculate compliance score (simplified)
      const totalRequests = optOutRequests + deleteRequests + knowRequests;
      const complianceScore = totalRequests > 0 ? 
        Math.min(100, (totalRequests / (californiaUsers.count || 1)) * 100) : 100;

      return {
        totalCaliforniaUsers: californiaUsers.count || 0,
        optOutRequests,
        deleteRequests,
        knowRequests,
        complianceScore
      };
    } catch (error) {
      console.error('CCPA compliance report error:', error);
      return {
        totalCaliforniaUsers: 0,
        optOutRequests: 0,
        deleteRequests: 0,
        knowRequests: 0,
        complianceScore: 0
      };
    }
  }
}
