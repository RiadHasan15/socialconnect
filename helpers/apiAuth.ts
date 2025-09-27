import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../supabase/client';

// Type-safe wrapper for supabase operations
const supabaseClient = supabase as any;

export interface AuthenticatedUser {
  id: string;
  email: string;
  username: string;
  plan: string;
  isAdmin: boolean;
}

export async function authenticateUser(req: NextApiRequest): Promise<AuthenticatedUser | null> {
  try {
    // Get the authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    
    // Verify the JWT token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return null;
    }

    // Get user profile data
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('id, username, plan, is_admin')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return null;
    }

    return {
      id: user.id,
      email: user.email || '',
      username: (profile as any).username,
      plan: (profile as any).plan,
      isAdmin: !!(profile as any).is_admin
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return null;
  }
}

export function withAuth(handler: (req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) => Promise<void>) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const user = await authenticateUser(req);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    return handler(req, res, user);
  };
}

export function requirePlan(requiredPlan: string) {
  return function(handler: (req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) => Promise<void>) {
    return withAuth(async (req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) => {
      const planHierarchy = ['free', 'pro', 'elite', 'creator'];
      const userPlanIndex = planHierarchy.indexOf(user.plan);
      const requiredPlanIndex = planHierarchy.indexOf(requiredPlan);

      if (userPlanIndex < requiredPlanIndex) {
        return res.status(403).json({
          success: false,
          message: `${requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)} plan required`
        });
      }

      return handler(req, res, user);
    });
  };
}

export function requireAdmin(handler: (req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) => Promise<void>) {
  return withAuth(async (req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) => {
    // Only allow users explicitly marked as admin
    if (!user.isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    // Check if admin has 2FA enabled
    try {
      const { TwoFactorService } = await import('./twoFactorService');
      const has2FA = await TwoFactorService.is2FAEnabled(user.id);
      if (!has2FA) {
        return res.status(403).json({
          success: false,
          message: 'Two-factor authentication required for admin access',
          code: 'ADMIN_2FA_REQUIRED'
        });
      }
    } catch (error) {
      console.error('2FA check error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to verify 2FA status'
      });
    }

    return handler(req, res, user);
  });
}
