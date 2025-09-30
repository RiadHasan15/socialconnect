import { NextApiRequest, NextApiResponse } from 'next';
import { withErrorHandling, withRateLimit, withAuditLogging } from '../../../helpers/apiUtils';
import { withAuth, AuthenticatedUser } from '../../../helpers/apiAuth';
import { UserBlockingService } from '../../../helpers/userBlockingService';
import { z } from 'zod';

// Validation schema
const blockUserSchema = z.object({
  targetUserId: z.string().uuid('Invalid user ID format'),
  reason: z.string().min(1, 'Reason is required').max(500, 'Reason too long'),
  category: z.enum(['harassment', 'spam', 'inappropriate_content', 'fake_account', 'other']),
  evidence: z.array(z.string()).optional()
});

const unblockUserSchema = z.object({
  targetUserId: z.string().uuid('Invalid user ID format')
});

async function handler(req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) {
  const { method } = req;
  const userId = user.id;

  switch (method) {
    case 'POST':
      // Block a user
      try {
        const { targetUserId, reason, category, evidence } = blockUserSchema.parse(req.body);

        // Prevent self-blocking
        if (userId === targetUserId) {
          return res.status(400).json({ error: 'Cannot block yourself' });
        }

        // Check if already blocked
        const isAlreadyBlocked = await UserBlockingService.isUserBlocked(userId, targetUserId);
        if (isAlreadyBlocked) {
          return res.status(400).json({ error: 'User is already blocked' });
        }

        const blockAction = await UserBlockingService.blockUser(
          userId,
          targetUserId,
          reason,
          category,
          evidence
        );

        return res.status(200).json({
          success: true,
          message: 'User blocked successfully',
          data: {
            blockId: blockAction.id,
            blockedAt: blockAction.createdAt
          }
        });

      } catch (error: any) {
        if (error.name === 'ZodError') {
          return res.status(400).json({ 
            error: 'Invalid request data', 
            details: error.errors 
          });
        }
        
        console.error('Error blocking user:', error);
        return res.status(500).json({ 
          error: 'Failed to block user',
          message: error.message 
        });
      }

    case 'DELETE':
      // Unblock a user
      try {
        const { targetUserId } = unblockUserSchema.parse(req.body);

        // Check if user is blocked
        const isBlocked = await UserBlockingService.isUserBlocked(userId, targetUserId);
        if (!isBlocked) {
          return res.status(400).json({ error: 'User is not blocked' });
        }

        await UserBlockingService.unblockUser(userId, targetUserId);

        return res.status(200).json({
          success: true,
          message: 'User unblocked successfully'
        });

      } catch (error: any) {
        if (error.name === 'ZodError') {
          return res.status(400).json({ 
            error: 'Invalid request data', 
            details: error.errors 
          });
        }
        
        console.error('Error unblocking user:', error);
        return res.status(500).json({ 
          error: 'Failed to unblock user',
          message: error.message 
        });
      }

    case 'GET':
      // Get blocked users list
      try {
        const blockedUsers = await UserBlockingService.getBlockedUsers(userId);
        
        return res.status(200).json({
          success: true,
          data: blockedUsers
        });

      } catch (error: any) {
        console.error('Error fetching blocked users:', error);
        return res.status(500).json({ 
          error: 'Failed to fetch blocked users',
          message: error.message 
        });
      }

    default:
      res.setHeader('Allow', ['POST', 'DELETE', 'GET']);
      return res.status(405).json({ error: `Method ${method} not allowed` });
  }
}

export default withAuth(handler);