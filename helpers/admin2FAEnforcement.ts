import { supabaseServer } from './supabaseServer';
import { TwoFactorService } from './twoFactorService';

export class Admin2FAEnforcement {
  // Check if admin has 2FA enabled before allowing admin actions
  static async enforceAdmin2FA(userId: string): Promise<boolean> {
    if (!supabaseServer) return false;

    try {
      // Check if user is admin
      const { data: profile, error: profileError } = await supabaseServer
        .from('profiles')
        .select('is_admin')
        .eq('id', userId)
        .single();

      if (profileError || !profile?.is_admin) {
        return true; // Not admin, no 2FA required
      }

      // Admin user - check if 2FA is enabled
      const has2FA = await TwoFactorService.is2FAEnabled(userId);
      return has2FA;
    } catch (error) {
      console.error('Error checking admin 2FA:', error);
      return false; // Fail secure - block if we can't verify
    }
  }

  // Middleware to enforce 2FA for admin routes
  static withAdmin2FAEnforcement(handler: any) {
    return async (req: any, res: any, user: any) => {
      if (!user?.id) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const has2FA = await this.enforceAdmin2FA(user.id);
      if (!has2FA) {
        return res.status(403).json({ 
          error: 'Two-factor authentication required for admin access',
          code: 'ADMIN_2FA_REQUIRED'
        });
      }

      return handler(req, res, user);
    };
  }

  // Get list of admins without 2FA
  static async getAdminsWithout2FA(): Promise<Array<{id: string, username: string, email: string}>> {
    if (!supabaseServer) return [];

    try {
      const { data: admins, error } = await supabaseServer
        .from('profiles')
        .select('id, username, email')
        .eq('is_admin', true);

      if (error || !admins) return [];

      const adminsWithout2FA: any[] = [];
      for (const admin of admins) {
        const has2FA = await TwoFactorService.is2FAEnabled(admin.id);
        if (!has2FA) {
          adminsWithout2FA.push(admin);
        }
      }

      return adminsWithout2FA;
    } catch (error) {
      console.error('Error getting admins without 2FA:', error);
      return [];
    }
  }

  // Send reminder to admin to enable 2FA
  static async send2FAReminder(adminId: string): Promise<void> {
    if (!supabaseServer) return;

    try {
      // Create notification for admin
      await supabaseServer
        .from('notifications')
        .insert({
          user_id: adminId,
          type: 'security',
          title: '2FA Required for Admin Account',
          content: 'Your admin account requires two-factor authentication to be enabled for security compliance.',
          data: {
            action_required: 'enable_2fa',
            priority: 'high'
          }
        });
    } catch (error) {
      console.error('Error sending 2FA reminder:', error);
    }
  }

  // Bulk send reminders to all admins without 2FA
  static async sendBulk2FAReminders(): Promise<void> {
    const adminsWithout2FA = await this.getAdminsWithout2FA();
    
    for (const admin of adminsWithout2FA) {
      await this.send2FAReminder(admin.id);
    }
  }
}
