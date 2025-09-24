import type { NextApiRequest, NextApiResponse } from 'next';
import { withApiMiddleware, middlewareConfigs } from '../_middleware';
import { ApiResponseHandler } from '../utils';

// GET /api/admin/feed-config - Get feed configuration
async function getFeedConfig(req: NextApiRequest, res: NextApiResponse, context: any) {
  const { supabase } = context;

  try {
    const { data: config, error } = await supabase
      .from('feed_configuration')
      .select('*')
      .order('config_key');

    if (error) {
      console.error('Error fetching feed config:', error);
      return ApiResponseHandler.serverError(res, 'Failed to fetch feed configuration');
    }

    // Convert array to object for easier access
    const configObject = config?.reduce((acc, item) => {
      acc[item.config_key] = {
        value: item.config_value,
        description: item.description,
        updated_at: item.updated_at
      };
      return acc;
    }, {} as any);

    return ApiResponseHandler.success(res, {
      configuration: configObject,
      lastUpdated: config?.[0]?.updated_at
    });
  } catch (error) {
    console.error('Error in getFeedConfig:', error);
    return ApiResponseHandler.serverError(res, 'Internal server error');
  }
}

// PUT /api/admin/feed-config - Update feed configuration
async function updateFeedConfig(req: NextApiRequest, res: NextApiResponse, context: any) {
  const { supabase } = context;
  const updates = req.body;

  try {
    if (!updates || typeof updates !== 'object') {
      return ApiResponseHandler.error(res, 'Invalid configuration data', 400);
    }

    const updatePromises = Object.entries(updates).map(async ([key, value]) => {
      if (typeof value !== 'number' || value < 0) {
        throw new Error(`Invalid value for ${key}: must be a positive number`);
      }

      const { error } = await supabase
        .from('feed_configuration')
        .update({
          config_value: value,
          updated_at: new Date().toISOString()
        })
        .eq('config_key', key);

      if (error) {
        throw new Error(`Failed to update ${key}: ${error.message}`);
      }

      return { key, value };
    });

    const results = await Promise.all(updatePromises);

    return ApiResponseHandler.success(res, {
      message: 'Feed configuration updated successfully',
      updatedKeys: results.map(r => r.key),
      configuration: updates
    });
  } catch (error) {
    console.error('Error updating feed config:', error);
    return ApiResponseHandler.error(res, error.message, 400);
  }
}

// POST /api/admin/feed-config/reset - Reset feed configuration to defaults
async function resetFeedConfig(req: NextApiRequest, res: NextApiResponse, context: any) {
  const { supabase } = context;

  try {
    const defaultConfig = {
      'likes_weight': 1.0,
      'comments_weight': 2.0,
      'tips_weight': 5.0,
      'views_weight': 0.1,
      'time_decay_hours': 24.0,
      'creator_tier_weight': 2.5,
      'elite_tier_weight': 2.0,
      'pro_tier_weight': 1.5,
      'free_tier_weight': 1.0,
      'following_weight': 3.0,
      'discovered_weight': 1.0
    };

    const updatePromises = Object.entries(defaultConfig).map(async ([key, value]) => {
      const { error } = await supabase
        .from('feed_configuration')
        .update({
          config_value: value,
          updated_at: new Date().toISOString()
        })
        .eq('config_key', key);

      if (error) {
        throw new Error(`Failed to reset ${key}: ${error.message}`);
      }

      return { key, value };
    });

    await Promise.all(updatePromises);

    return ApiResponseHandler.success(res, {
      message: 'Feed configuration reset to defaults',
      configuration: defaultConfig
    });
  } catch (error) {
    console.error('Error resetting feed config:', error);
    return ApiResponseHandler.serverError(res, 'Failed to reset configuration');
  }
}

// Main handler with middleware
const handler = withApiMiddleware(
  async (req: NextApiRequest, res: NextApiResponse, context: any) => {
    switch (req.method) {
      case 'GET':
        return getFeedConfig(req, res, context);
      case 'PUT':
        return updateFeedConfig(req, res, context);
      case 'POST':
        if (req.url?.includes('/reset')) {
          return resetFeedConfig(req, res, context);
        }
        return ApiResponseHandler.error(res, 'Invalid POST endpoint', 400);
      default:
        return ApiResponseHandler.error(res, 'Method not allowed', 405);
    }
  },
  {
    ...middlewareConfigs.admin, // Admin only access
    allowedMethods: ['GET', 'PUT', 'POST']
  }
);

export default handler;
