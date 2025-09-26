import { supabaseServer } from './supabaseServer';

export interface RetentionPolicy {
  id: string;
  dataType: string;
  retentionPeriod: number; // in days
  legalBasis: string;
  autoDelete: boolean;
  archiveBeforeDelete: boolean;
  createdAt: string;
}

export interface DataRetentionLog {
  id: string;
  dataType: string;
  recordId: string;
  action: 'archived' | 'deleted' | 'retained';
  reason: string;
  executedAt: string;
}

export class DataRetentionService {
  // Default retention policies
  private static readonly DEFAULT_POLICIES: RetentionPolicy[] = [
    {
      id: 'user_accounts',
      dataType: 'user_accounts',
      retentionPeriod: 1095, // 3 years
      legalBasis: 'Contract performance and legal compliance',
      autoDelete: false,
      archiveBeforeDelete: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'audit_logs',
      dataType: 'audit_logs',
      retentionPeriod: 2555, // 7 years
      legalBasis: 'Legal compliance and audit requirements',
      autoDelete: true,
      archiveBeforeDelete: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'financial_data',
      dataType: 'financial_data',
      retentionPeriod: 2555, // 7 years
      legalBasis: 'Financial regulations and tax compliance',
      autoDelete: false,
      archiveBeforeDelete: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'marketing_data',
      dataType: 'marketing_data',
      retentionPeriod: 365, // 1 year
      legalBasis: 'Marketing consent',
      autoDelete: true,
      archiveBeforeDelete: false,
      createdAt: new Date().toISOString()
    },
    {
      id: 'support_tickets',
      dataType: 'support_tickets',
      retentionPeriod: 730, // 2 years
      legalBasis: 'Customer service and quality improvement',
      autoDelete: true,
      archiveBeforeDelete: true,
      createdAt: new Date().toISOString()
    }
  ];

  // Get retention policy for data type
  static async getRetentionPolicy(dataType: string): Promise<RetentionPolicy | null> {
    if (!supabaseServer) return null;

    const { data, error } = await supabaseServer
      .from('data_retention_policies')
      .select('*')
      .eq('data_type', dataType)
      .single();

    if (error || !data) {
      // Return default policy if not found
      return this.DEFAULT_POLICIES.find(p => p.dataType === dataType) || null;
    }

    return {
      id: data.id,
      dataType: data.data_type,
      retentionPeriod: data.retention_period,
      legalBasis: data.legal_basis,
      autoDelete: data.auto_delete,
      archiveBeforeDelete: data.archive_before_delete,
      createdAt: data.created_at
    };
  }

  // Set retention policy
  static async setRetentionPolicy(policy: RetentionPolicy): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('data_retention_policies')
      .upsert({
        id: policy.id,
        data_type: policy.dataType,
        retention_period: policy.retentionPeriod,
        legal_basis: policy.legalBasis,
        auto_delete: policy.autoDelete,
        archive_before_delete: policy.archiveBeforeDelete,
        created_at: policy.createdAt
      });

    if (error) throw error;
  }

  // Archive data before deletion
  static async archiveData(
    dataType: string,
    recordId: string,
    data: any
  ): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('archived_data')
      .insert({
        data_type: dataType,
        record_id: recordId,
        data: data,
        archived_at: new Date().toISOString()
      });

    if (error) throw error;
  }

  // Delete expired data
  static async deleteExpiredData(dataType: string): Promise<{
    deletedCount: number;
    archivedCount: number;
  }> {
    if (!supabaseServer) {
      return { deletedCount: 0, archivedCount: 0 };
    }

    const policy = await this.getRetentionPolicy(dataType);
    if (!policy) {
      return { deletedCount: 0, archivedCount: 0 };
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - policy.retentionPeriod);

    let deletedCount = 0;
    let archivedCount = 0;

    try {
      // Get expired records
      const { data: expiredRecords, error: fetchError } = await supabaseServer
        .from(this.getTableName(dataType))
        .select('*')
        .lt('created_at', cutoffDate.toISOString());

      if (fetchError || !expiredRecords) {
        return { deletedCount: 0, archivedCount: 0 };
      }

      for (const record of expiredRecords) {
        // Archive if required
        if (policy.archiveBeforeDelete) {
          await this.archiveData(dataType, record.id, record);
          archivedCount++;
        }

        // Delete the record
        const { error: deleteError } = await supabaseServer
          .from(this.getTableName(dataType))
          .delete()
          .eq('id', record.id);

        if (!deleteError) {
          deletedCount++;
        }

        // Log the action
        await this.logRetentionAction({
          id: crypto.randomUUID(),
          dataType,
          recordId: record.id,
          action: policy.archiveBeforeDelete ? 'archived' : 'deleted',
          reason: `Data retention policy: ${policy.retentionPeriod} days exceeded`,
          executedAt: new Date().toISOString()
        });
      }

      return { deletedCount, archivedCount };
    } catch (error) {
      console.error(`Error deleting expired ${dataType} data:`, error);
      return { deletedCount: 0, archivedCount: 0 };
    }
  }

  // Run data retention cleanup for all data types
  static async runRetentionCleanup(): Promise<{
    totalDeleted: number;
    totalArchived: number;
    dataTypes: Record<string, { deleted: number; archived: number }>;
  }> {
    const results = {
      totalDeleted: 0,
      totalArchived: 0,
      dataTypes: {} as Record<string, { deleted: number; archived: number }>
    };

    const dataTypes = ['audit_logs', 'financial_data', 'marketing_data', 'support_tickets'];

    for (const dataType of dataTypes) {
      const result = await this.deleteExpiredData(dataType);
      results.totalDeleted += result.deletedCount;
      results.totalArchived += result.archivedCount;
      results.dataTypes[dataType] = {
        deleted: result.deletedCount,
        archived: result.archivedCount
      };
    }

    // Log the cleanup operation
    await this.logRetentionAction({
      id: crypto.randomUUID(),
      dataType: 'system',
      recordId: 'retention_cleanup',
      action: 'deleted',
      reason: 'Automated data retention cleanup',
      executedAt: new Date().toISOString()
    });

    return results;
  }

  // Get table name for data type
  private static getTableName(dataType: string): string {
    const tableMapping: Record<string, string> = {
      'audit_logs': 'audit_logs',
      'financial_data': 'transactions',
      'marketing_data': 'user_consents',
      'support_tickets': 'support_tickets',
      'user_accounts': 'profiles'
    };

    return tableMapping[dataType] || dataType;
  }

  // Log retention action
  private static async logRetentionAction(log: DataRetentionLog): Promise<void> {
    if (!supabaseServer) return;

    try {
      await supabaseServer
        .from('data_retention_logs')
        .insert({
          id: log.id,
          data_type: log.dataType,
          record_id: log.recordId,
          action: log.action,
          reason: log.reason,
          executed_at: log.executedAt
        });
    } catch (error) {
      console.error('Failed to log retention action:', error);
    }
  }

  // Get retention compliance report
  static async getRetentionComplianceReport(): Promise<{
    policies: RetentionPolicy[];
    recentActions: DataRetentionLog[];
    complianceScore: number;
    recommendations: string[];
  }> {
    if (!supabaseServer) {
      return {
        policies: [],
        recentActions: [],
        complianceScore: 0,
        recommendations: []
      };
    }

    try {
      // Get all policies
      const { data: policies } = await supabaseServer
        .from('data_retention_policies')
        .select('*')
        .order('data_type');

      const policyList = policies?.map(p => ({
        id: p.id,
        dataType: p.data_type,
        retentionPeriod: p.retention_period,
        legalBasis: p.legal_basis,
        autoDelete: p.auto_delete,
        archiveBeforeDelete: p.archive_before_delete,
        createdAt: p.created_at
      })) || [];

      // Get recent actions
      const { data: actions } = await supabaseServer
        .from('data_retention_logs')
        .select('*')
        .order('executed_at', { ascending: false })
        .limit(100);

      const recentActions = actions?.map(a => ({
        id: a.id,
        dataType: a.data_type,
        recordId: a.record_id,
        action: a.action,
        reason: a.reason,
        executedAt: a.executed_at
      })) || [];

      // Calculate compliance score
      const totalPolicies = policyList.length;
      const activePolicies = policyList.filter(p => p.autoDelete).length;
      const complianceScore = totalPolicies > 0 ? (activePolicies / totalPolicies) * 100 : 0;

      const recommendations = [
        'Review retention policies quarterly',
        'Implement automated retention cleanup',
        'Archive data before deletion',
        'Monitor retention compliance',
        'Update policies based on legal requirements'
      ];

      return {
        policies: policyList,
        recentActions,
        complianceScore,
        recommendations
      };
    } catch (error) {
      console.error('Retention compliance report error:', error);
      return {
        policies: [],
        recentActions: [],
        complianceScore: 0,
        recommendations: []
      };
    }
  }

  // Schedule retention cleanup (to be called by cron job)
  static async scheduleRetentionCleanup(): Promise<void> {
    console.log('Starting scheduled data retention cleanup...');
    
    const results = await this.runRetentionCleanup();
    
    console.log('Data retention cleanup completed:', {
      totalDeleted: results.totalDeleted,
      totalArchived: results.totalArchived,
      dataTypes: results.dataTypes
    });

    // Send notification if significant data was processed
    if (results.totalDeleted > 1000 || results.totalArchived > 1000) {
      console.warn('Large amount of data processed in retention cleanup:', results);
    }
  }
}
