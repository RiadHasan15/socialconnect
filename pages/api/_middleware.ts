import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../helpers/_publicConfigs';

export interface MiddlewareContext {
  supabase: typeof supabase;
  user?: any;
}

export interface MiddlewareConfig {
  requireAuth?: boolean;
  requireAdmin?: boolean;
  rateLimit?: {
    windowMs: number;
    max: number;
  };
}

export const middlewareConfigs: Record<string, MiddlewareConfig> = {
  default: {
    requireAuth: false,
    requireAdmin: false,
  },
  admin: {
    requireAuth: true,
    requireAdmin: true,
  },
  auth: {
    requireAuth: true,
    requireAdmin: false,
  }
};

export function withApiMiddleware(
  handler: (req: NextApiRequest, res: NextApiResponse, context: MiddlewareContext) => Promise<void>,
  config: MiddlewareConfig = middlewareConfigs.default
) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    try {
      const context: MiddlewareContext = {
        supabase,
        user: null
      };

      // Add authentication logic here if needed
      if (config.requireAuth || config.requireAdmin) {
        // TODO: Implement authentication check
        console.log('Authentication required but not implemented yet');
      }

      await handler(req, res, context);
    } catch (error) {
      console.error('Middleware error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}
