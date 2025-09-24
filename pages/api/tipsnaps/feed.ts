import type { NextApiRequest, NextApiResponse } from 'next';
import { withApiMiddleware, middlewareConfigs } from '../_middleware';
import { ApiResponseHandler, calculatePagination } from '../utils';
import { TipSnapService } from '@/helpers/tipsnapService';

// GET /api/tipsnaps/feed - Get prioritized TipSnaps feed
async function getFeed(req: NextApiRequest, res: NextApiResponse, context: any) {
  const { type, page, limit, userId, includeFollowing, includeDiscovered, timeWindow } = req.query;
  const { user } = context;

  try {
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 20;
    const timeWindowHours = Number(timeWindow) || 24;

    let result;

    switch (type) {
      case 'personalized':
        if (!userId && !user?.id) {
          return ApiResponseHandler.error(res, 'User ID required for personalized feed', 400);
        }
        result = await TipSnapService.getPersonalizedFeed(
          userId as string || user.id,
          pageNum,
          limitNum,
          includeFollowing !== 'false',
          includeDiscovered !== 'false'
        );
        break;

      case 'trending':
        result = await TipSnapService.getTrendingTipSnaps(
          pageNum,
          limitNum,
          timeWindowHours
        );
        break;

      case 'prioritized':
      default:
        result = await TipSnapService.getPrioritizedFeed(pageNum, limitNum);
        break;
    }

    if (!result.success) {
      return ApiResponseHandler.serverError(res, 'Failed to fetch feed');
    }

    const pagination = calculatePagination(pageNum, limitNum, 0); // We don't have total count from RPC

    return ApiResponseHandler.success(res, {
      tipSnaps: result.tipSnaps,
      feedType: type || 'prioritized',
      hasMore: result.hasMore,
      pagination
    });
  } catch (error) {
    console.error('Error in getFeed:', error);
    return ApiResponseHandler.serverError(res, 'Internal server error');
  }
}

// GET /api/tipsnaps/feed/analytics - Get feed analytics for creators
async function getFeedAnalytics(req: NextApiRequest, res: NextApiResponse, context: any) {
  const { creatorId, timePeriod } = req.query;
  const { user } = context;

  try {
    const targetCreatorId = creatorId as string || user?.id;
    if (!targetCreatorId) {
      return ApiResponseHandler.error(res, 'Creator ID required', 400);
    }

    // Check if user can view analytics (own analytics or admin)
    if (targetCreatorId !== user?.id && user?.plan !== 'admin') {
      return ApiResponseHandler.forbidden(res, 'Cannot view other creators\' analytics');
    }

    const timePeriodDays = Number(timePeriod) || 7;
    const result = await TipSnapService.getCreatorFeedAnalytics(targetCreatorId, timePeriodDays);

    if (!result.success) {
      return ApiResponseHandler.serverError(res, 'Failed to fetch analytics');
    }

    return ApiResponseHandler.success(res, {
      analytics: result.analytics,
      timePeriod: timePeriodDays,
      creatorId: targetCreatorId
    });
  } catch (error) {
    console.error('Error in getFeedAnalytics:', error);
    return ApiResponseHandler.serverError(res, 'Internal server error');
  }
}

// Main handler with middleware
const handler = withApiMiddleware(
  async (req: NextApiRequest, res: NextApiResponse, context: any) => {
    switch (req.method) {
      case 'GET':
        // Check if it's analytics request
        if (req.url?.includes('/analytics')) {
          return getFeedAnalytics(req, res, context);
        }
        // Otherwise get feed
        return getFeed(req, res, context);
      default:
        return ApiResponseHandler.error(res, 'Method not allowed', 405);
    }
  },
  {
    ...middlewareConfigs.auth, // Require authentication
    allowedMethods: ['GET']
  }
);

export default handler;
