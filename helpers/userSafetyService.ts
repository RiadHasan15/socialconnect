import { supabaseServer } from './supabaseServer';

export interface EmergencyContact {
  id: string;
  userId: string;
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  isPrimary: boolean;
  createdAt: string;
}

export interface SafetyIncident {
  id: string;
  userId: string;
  incidentType: 'harassment' | 'threat' | 'stalking' | 'cyberbullying' | 'inappropriate_content' | 'other';
  description: string;
  evidence: string[];
  reportedAt: string;
  status: 'reported' | 'investigating' | 'resolved' | 'dismissed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo?: string;
  resolution?: string;
  resolvedAt?: string;
}

export interface SafetyCheck {
  id: string;
  userId: string;
  checkType: 'scheduled' | 'emergency' | 'manual';
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  scheduledFor: string;
  completedAt?: string;
  response?: string;
  emergencyContactNotified: boolean;
}

export class UserSafetyService {
  // Add emergency contact
  static async addEmergencyContact(
    userId: string,
    name: string,
    relationship: string,
    phone: string,
    email?: string,
    isPrimary: boolean = false
  ): Promise<EmergencyContact> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    // If this is set as primary, unset other primary contacts
    if (isPrimary) {
      await supabaseServer
        .from('emergency_contacts')
        .update({ is_primary: false })
        .eq('user_id', userId);
    }

    const contact: EmergencyContact = {
      id: crypto.randomUUID(),
      userId,
      name,
      relationship,
      phone,
      email,
      isPrimary,
      createdAt: new Date().toISOString()
    };

    const { error } = await supabaseServer
      .from('emergency_contacts')
      .insert({
        id: contact.id,
        user_id: userId,
        name,
        relationship,
        phone,
        email,
        is_primary: isPrimary,
        created_at: contact.createdAt
      });

    if (error) throw error;
    return contact;
  }

  // Get user's emergency contacts
  static async getEmergencyContacts(userId: string): Promise<EmergencyContact[]> {
    if (!supabaseServer) return [];

    const { data, error } = await supabaseServer
      .from('emergency_contacts')
      .select('*')
      .eq('user_id', userId)
      .order('is_primary', { ascending: false })
      .order('created_at', { ascending: true });

    if (error || !data) return [];

    return data.map(contact => ({
      id: contact.id,
      userId: contact.user_id,
      name: contact.name,
      relationship: contact.relationship,
      phone: contact.phone,
      email: contact.email,
      isPrimary: contact.is_primary,
      createdAt: contact.created_at
    }));
  }

  // Report safety incident
  static async reportSafetyIncident(
    userId: string,
    incidentType: SafetyIncident['incidentType'],
    description: string,
    evidence: string[] = [],
    priority: SafetyIncident['priority'] = 'medium'
  ): Promise<SafetyIncident> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const incident: SafetyIncident = {
      id: crypto.randomUUID(),
      userId,
      incidentType,
      description,
      evidence,
      reportedAt: new Date().toISOString(),
      status: 'reported',
      priority
    };

    const { error } = await supabaseServer
      .from('safety_incidents')
      .insert({
        id: incident.id,
        user_id: userId,
        incident_type: incidentType,
        description,
        evidence,
        reported_at: incident.reportedAt,
        status: incident.status,
        priority
      });

    if (error) throw error;

    // Notify emergency contacts if high priority
    if (priority === 'urgent' || priority === 'high') {
      await this.notifyEmergencyContacts(userId, incident);
    }

    // Auto-assign to safety team
    await this.assignToSafetyTeam(incident.id);

    return incident;
  }

  // Get safety incidents for user
  static async getSafetyIncidents(userId: string): Promise<SafetyIncident[]> {
    if (!supabaseServer) return [];

    const { data, error } = await supabaseServer
      .from('safety_incidents')
      .select('*')
      .eq('user_id', userId)
      .order('reported_at', { ascending: false });

    if (error || !data) return [];

    return data.map(incident => ({
      id: incident.id,
      userId: incident.user_id,
      incidentType: incident.incident_type,
      description: incident.description,
      evidence: incident.evidence,
      reportedAt: incident.reported_at,
      status: incident.status,
      priority: incident.priority,
      assignedTo: incident.assigned_to,
      resolution: incident.resolution,
      resolvedAt: incident.resolved_at
    }));
  }

  // Schedule safety check
  static async scheduleSafetyCheck(
    userId: string,
    checkType: SafetyCheck['checkType'],
    scheduledFor: string
  ): Promise<SafetyCheck> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const safetyCheck: SafetyCheck = {
      id: crypto.randomUUID(),
      userId,
      checkType,
      status: 'pending',
      scheduledFor,
      emergencyContactNotified: false
    };

    const { error } = await supabaseServer
      .from('safety_checks')
      .insert({
        id: safetyCheck.id,
        user_id: userId,
        check_type: checkType,
        status: safetyCheck.status,
        scheduled_for: scheduledFor
      });

    if (error) throw error;
    return safetyCheck;
  }

  // Complete safety check
  static async completeSafetyCheck(
    checkId: string,
    response: string
  ): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const { error } = await supabaseServer
      .from('safety_checks')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        response
      })
      .eq('id', checkId);

    if (error) throw error;
  }

  // Get pending safety checks
  static async getPendingSafetyChecks(): Promise<SafetyCheck[]> {
    if (!supabaseServer) return [];

    const { data, error } = await supabaseServer
      .from('safety_checks')
      .select(`
        *,
        user:profiles!safety_checks_user_id_fkey(id, username, display_name, email)
      `)
      .eq('status', 'pending')
      .lte('scheduled_for', new Date().toISOString())
      .order('scheduled_for', { ascending: true });

    if (error || !data) return [];

    return data.map(check => ({
      id: check.id,
      userId: check.user_id,
      checkType: check.check_type,
      status: check.status,
      scheduledFor: check.scheduled_for,
      completedAt: check.completed_at,
      response: check.response,
      emergencyContactNotified: check.emergency_contact_notified || false
    }));
  }

  // Notify emergency contacts
  private static async notifyEmergencyContacts(
    userId: string,
    incident: SafetyIncident
  ): Promise<void> {
    if (!supabaseServer) return;

    const contacts = await this.getEmergencyContacts(userId);
    const primaryContact = contacts.find(c => c.isPrimary);

    if (primaryContact) {
      // In a real implementation, this would send SMS/email notifications
      console.log(`Emergency notification sent to ${primaryContact.name} at ${primaryContact.phone}`);
      
      // Log the notification
      await supabaseServer
        .from('safety_notifications')
        .insert({
          user_id: userId,
          contact_id: primaryContact.id,
          incident_id: incident.id,
          notification_type: 'emergency',
          sent_at: new Date().toISOString(),
          status: 'sent'
        });
    }
  }

  // Assign incident to safety team
  private static async assignToSafetyTeam(incidentId: string): Promise<void> {
    if (!supabaseServer) return;

    // Get available safety team member
    const { data: safetyTeam, error } = await supabaseServer
      .from('profiles')
      .select('id')
      .eq('is_safety_team', true)
      .eq('active', true)
      .limit(1)
      .single();

    if (!error && safetyTeam) {
      await supabaseServer
        .from('safety_incidents')
        .update({ assigned_to: safetyTeam.id })
        .eq('id', incidentId);
    }
  }

  // Update incident status
  static async updateIncidentStatus(
    incidentId: string,
    status: SafetyIncident['status'],
    resolution?: string,
    assignedTo?: string
  ): Promise<void> {
    if (!supabaseServer) throw new Error('Supabase not configured');

    const updateData: any = {
      status,
      updated_at: new Date().toISOString()
    };

    if (resolution) {
      updateData.resolution = resolution;
    }

    if (assignedTo) {
      updateData.assigned_to = assignedTo;
    }

    if (status === 'resolved') {
      updateData.resolved_at = new Date().toISOString();
    }

    const { error } = await supabaseServer
      .from('safety_incidents')
      .update(updateData)
      .eq('id', incidentId);

    if (error) throw error;
  }

  // Get safety statistics
  static async getSafetyStats(): Promise<{
    totalIncidents: number;
    pendingIncidents: number;
    resolvedIncidents: number;
    incidentsByType: Record<string, number>;
    incidentsByPriority: Record<string, number>;
    averageResolutionTime: number;
  }> {
    if (!supabaseServer) {
      return {
        totalIncidents: 0,
        pendingIncidents: 0,
        resolvedIncidents: 0,
        incidentsByType: {},
        incidentsByPriority: {},
        averageResolutionTime: 0
      };
    }

    try {
      const { data, error } = await supabaseServer
        .from('safety_incidents')
        .select('incident_type, status, priority, reported_at, resolved_at');

      if (error || !data) {
        return {
          totalIncidents: 0,
          pendingIncidents: 0,
          resolvedIncidents: 0,
          incidentsByType: {},
          incidentsByPriority: {},
          averageResolutionTime: 0
        };
      }

      const stats = {
        totalIncidents: data.length,
        pendingIncidents: data.filter(d => d.status === 'reported' || d.status === 'investigating').length,
        resolvedIncidents: data.filter(d => d.status === 'resolved').length,
        incidentsByType: {} as Record<string, number>,
        incidentsByPriority: {} as Record<string, number>,
        averageResolutionTime: 0
      };

      // Count by type and priority
      data.forEach(incident => {
        stats.incidentsByType[incident.incident_type] = 
          (stats.incidentsByType[incident.incident_type] || 0) + 1;
        stats.incidentsByPriority[incident.priority] = 
          (stats.incidentsByPriority[incident.priority] || 0) + 1;
      });

      // Calculate average resolution time
      const resolvedIncidents = data.filter(d => d.resolved_at);
      if (resolvedIncidents.length > 0) {
        const totalTime = resolvedIncidents.reduce((sum, incident) => {
          const reported = new Date(incident.reported_at);
          const resolved = new Date(incident.resolved_at);
          return sum + (resolved.getTime() - reported.getTime());
        }, 0);
        stats.averageResolutionTime = totalTime / resolvedIncidents.length / (1000 * 60 * 60); // Hours
      }

      return stats;
    } catch (error) {
      console.error('Error getting safety stats:', error);
      return {
        totalIncidents: 0,
        pendingIncidents: 0,
        resolvedIncidents: 0,
        incidentsByType: {},
        incidentsByPriority: {},
        averageResolutionTime: 0
      };
    }
  }

  // Create safety profile for user
  static async createSafetyProfile(userId: string): Promise<void> {
    if (!supabaseServer) return;

    // Check if safety profile already exists
    const { data: existing } = await supabaseServer
      .from('user_safety_profiles')
      .select('id')
      .eq('user_id', userId)
      .single();

    if (existing) return;

    // Create safety profile
    await supabaseServer
      .from('user_safety_profiles')
      .insert({
        user_id: userId,
        safety_score: 100,
        risk_level: 'low',
        last_safety_check: new Date().toISOString(),
        created_at: new Date().toISOString()
      });
  }

  // Update safety score
  static async updateSafetyScore(
    userId: string,
    scoreChange: number,
    reason: string
  ): Promise<void> {
    if (!supabaseServer) return;

    // Get current safety profile
    const { data: profile, error: fetchError } = await supabaseServer
      .from('user_safety_profiles')
      .select('safety_score')
      .eq('user_id', userId)
      .single();

    if (fetchError || !profile) {
      await this.createSafetyProfile(userId);
      return;
    }

    const newScore = Math.max(0, Math.min(100, profile.safety_score + scoreChange));
    const riskLevel = this.calculateRiskLevel(newScore);

    await supabaseServer
      .from('user_safety_profiles')
      .update({
        safety_score: newScore,
        risk_level: riskLevel,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);

    // Log the score change
    await supabaseServer
      .from('safety_score_logs')
      .insert({
        user_id: userId,
        previous_score: profile.safety_score,
        new_score: newScore,
        change: scoreChange,
        reason,
        created_at: new Date().toISOString()
      });
  }

  // Calculate risk level based on safety score
  private static calculateRiskLevel(score: number): string {
    if (score >= 80) return 'low';
    if (score >= 60) return 'medium';
    if (score >= 40) return 'high';
    return 'critical';
  }

  // Get user's safety profile
  static async getSafetyProfile(userId: string): Promise<{
    safetyScore: number;
    riskLevel: string;
    lastSafetyCheck: string;
    emergencyContacts: number;
  } | null> {
    if (!supabaseServer) return null;

    const { data: profile, error } = await supabaseServer
      .from('user_safety_profiles')
      .select('safety_score, risk_level, last_safety_check')
      .eq('user_id', userId)
      .single();

    if (error || !profile) return null;

    const contacts = await this.getEmergencyContacts(userId);

    return {
      safetyScore: profile.safety_score,
      riskLevel: profile.risk_level,
      lastSafetyCheck: profile.last_safety_check,
      emergencyContacts: contacts.length
    };
  }
}
