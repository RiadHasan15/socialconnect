/**
 * Report Notification Service
 * Handles notifications for report actions and admin communications
 * Created: September 26, 2025
 */

import supabase from '../utils/supabase/client';
import { toast } from 'sonner';

interface ReportNotificationData {
  reportId: string;
  actionType: string;
  actionReason?: string;
  reporterId?: string;
  targetUserId?: string;
  targetType: string;
  targetTitle?: string;
}

interface AdminMessageData {
  userId: string;
  reportId: string;
  title: string;
  message: string;
  actionType: string;
}

export class ReportNotificationService {
  /**
   * Send notification to reporter when report is resolved
   */
  static async notifyReporter(data: ReportNotificationData): Promise<void> {
    try {
      if (!data.reporterId) {
        console.log('No reporter ID provided, skipping notification');
        return;
      }

      // Create admin message to notify reporter
      const reporterMessage = this.getReporterMessage(data.actionType, data.targetType, data.targetTitle);
      
      const { error } = await (supabase as any)
        .from('admin_messages')
        .insert([{
          type: 'content_report',
          title: 'Report Update',
          message: reporterMessage,
          user_id: data.reporterId,
          post_id: null,
          status: 'unread',
          priority: 'medium'
        }]);

      if (error) {
        console.error('Error creating reporter notification:', error);
      } else {
        console.log('Reporter notification sent successfully');
      }
      
    } catch (error) {
      console.error('Error in notifyReporter:', error);
    }
  }

  /**
   * Send admin message to target user when action is taken
   */
  static async sendAdminMessage(data: AdminMessageData): Promise<void> {
    try {
      const { error } = await (supabase as any)
        .from('admin_messages')
        .insert([{
          type: 'user_report',
          title: data.title,
          message: data.message,
          user_id: data.userId,
          post_id: null,
          status: 'unread',
          priority: 'high'
        }]);

      if (error) {
        console.error('Error sending admin message:', error);
        toast.error('Failed to send admin message');
        return;
      }

      toast.success('Admin message sent to user');
    } catch (error) {
      console.error('Error in sendAdminMessage:', error);
      toast.error('Failed to send admin message');
    }
  }

  /**
   * Get appropriate message for reporter based on action type
   */
  private static getReporterMessage(actionType: string, targetType: string, targetTitle?: string): string {
    const contentDesc = targetTitle ? `"${targetTitle}"` : `the ${targetType}`;
    
    switch (actionType) {
      case 'content_removed':
        return `Thank you for your report. After review, we have removed ${contentDesc} for violating our community guidelines.`;
      
      case 'user_warned':
        return `Thank you for your report. After review, we have issued a warning to the user regarding ${contentDesc}.`;
      
      case 'user_banned':
        return `Thank you for your report. After review, we have taken action against the user account related to ${contentDesc}.`;
      
      case 'dismissed':
        return `Thank you for your report regarding ${contentDesc}. After review, we found it does not violate our community guidelines.`;
      
      case 'escalated':
        return `Thank you for your report regarding ${contentDesc}. This has been escalated to our senior moderation team for further review.`;
      
      default:
        return `Thank you for your report regarding ${contentDesc}. Our moderation team has reviewed and taken appropriate action.`;
    }
  }

  /**
   * Generate admin message content for user notifications
   */
  static generateAdminMessageContent(actionType: string, reason?: string, targetType?: string): string {
    const baseMessages = {
      'content_removed': 'Your content has been removed for violating our community guidelines.',
      'user_warned': 'This is a warning regarding content that violates our community guidelines.',
      'user_banned': 'Your account has been temporarily restricted due to community guideline violations.',
      'escalated': 'Your content is under review by our senior moderation team.'
    };

    let message = baseMessages[actionType as keyof typeof baseMessages] || 'Action taken on your content.';
    
    if (reason) {
      message += `\n\nReason: ${reason}`;
    }

    message += '\n\nIf you believe this action was taken in error, please contact our support team. Please review our community guidelines to avoid future violations.';
    
    return message;
  }

  /**
   * Get admin message title based on action type
   */
  static getAdminMessageTitle(actionType: string): string {
    const titles = {
      'content_removed': 'Content Removed - Community Guidelines',
      'user_warned': 'Account Warning - Community Guidelines',
      'user_banned': 'Account Restriction - Community Guidelines',
      'escalated': 'Content Under Review'
    };

    return titles[actionType as keyof typeof titles] || 'Moderation Action';
  }
}