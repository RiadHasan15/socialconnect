import { NextApiRequest, NextApiResponse } from 'next';
import { withAuth, AuthenticatedUser } from '../../../helpers/apiAuth';
import { UserBlockingService } from '../../../helpers/userBlockingService';
import { z } from 'zod';

// Validation schema
const reportUserSchema = z.object({
  reportedUserId: z.string().uuid('Invalid user ID format'),
  contentType: z.enum(['user', 'post', 'comment', 'message']),
  contentId: z.string().optional(),
  reason: z.string().min(1, 'Reason is required').max(500, 'Reason too long'),
  category: z.enum(['harassment', 'spam', 'inappropriate_content', 'fake_account', 'violence', 'hate_speech', 'other']),
  description: z.string().min(1, 'Description is required').max(1000, 'Description too long'),
  evidence: z.array(z.string()).optional()
});

async function handler(req: NextApiRequest, res: NextApiResponse, user: AuthenticatedUser) {
  const { method } = req;
  const userId = user.id;

  switch (method) {
    case 'POST':
      // Report a user or content
      try {
        const { 
          reportedUserId, 
          contentType, 
          contentId, 
          reason, 
          category, 
          description, 
          evidence 
        } = reportUserSchema.parse(req.body);

        // Prevent self-reporting
        if (userId === reportedUserId) {
          return res.status(400).json({ error: 'Cannot report yourself' });
        }

        const reportAction = await UserBlockingService.reportUser(
          userId,
          reportedUserId,
          contentType,
          contentId,
          reason,
          category,
          description,
          evidence
        );

        return res.status(200).json({
          success: true,
          message: 'Report submitted successfully',
          data: {
            reportId: reportAction.id,
            reportedAt: reportAction.createdAt
          }
        });

      } catch (error: any) {
        if (error.name === 'ZodError') {
          return res.status(400).json({ 
            error: 'Invalid request data', 
            details: error.errors 
          });
        }
        
        console.error('Error reporting user:', error);
        return res.status(500).json({ 
          error: 'Failed to submit report',
          message: error.message 
        });
      }

    case 'GET':
      // Get user's reports (if admin or own reports)
      try {
        if (user.isAdmin) {
          // Admin can view pending reports
          const reports = await UserBlockingService.getPendingReports(50);
          return res.status(200).json({
            success: true,
            data: reports
          });
        } else {
          // Regular users can only view their own submitted reports
          return res.status(403).json({ 
            error: 'Access denied. Admin required to view reports.' 
          });
        }

      } catch (error: any) {
        console.error('Error fetching reports:', error);
        return res.status(500).json({ 
          error: 'Failed to fetch reports',
          message: error.message 
        });
      }

    default:
      res.setHeader('Allow', ['POST', 'GET']);
      return res.status(405).json({ error: `Method ${method} not allowed` });
  }
}

export default withAuth(handler);