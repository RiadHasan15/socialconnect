import { NextApiRequest, NextApiResponse } from 'next';
import supabase from '../../utils/supabase/client';

/**
 * API endpoint for processing scheduled posts and time-limited offers
 * 
 * This endpoint can be called by external cron services like:
 * - Vercel Cron Jobs
 * - GitHub Actions
 * - External cron services
 * 
 * Usage:
 * POST /api/process-scheduled-posts
 * 
 * Headers:
 * Authorization: Bearer <API_KEY> (optional, for security)
 */

interface ProcessingResult {
  success: boolean;
  timestamp: string;
  processedPosts: number;
  processedOffers: number;
  errors: string[];
  message: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ProcessingResult>
) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      timestamp: new Date().toISOString(),
      processedPosts: 0,
      processedOffers: 0,
      errors: ['Method not allowed'],
      message: 'Only POST requests are allowed'
    });
  }

  // Optional API key validation for security
  const apiKey = req.headers.authorization?.replace('Bearer ', '');
  const expectedApiKey = process.env.CRON_API_KEY;
  
  if (expectedApiKey && apiKey !== expectedApiKey) {
    return res.status(401).json({
      success: false,
      timestamp: new Date().toISOString(),
      processedPosts: 0,
      processedOffers: 0,
      errors: ['Unauthorized'],
      message: 'Invalid API key'
    });
  }

  const errors: string[] = [];
  let processedPosts = 0;
  let processedOffers = 0;

  try {
    console.log('🚀 Processing scheduled posts and offers...');

    // Process scheduled posts
    try {
  const { error: postsError } = await supabase.rpc('publish_scheduled_posts' as any);
      
      if (postsError) {
        console.error('❌ Error processing scheduled posts:', postsError);
        errors.push(`Scheduled posts: ${postsError.message}`);
      } else {
        // Get count of posts that were processed
        const { data: scheduledCount } = await supabase
          .from('scheduled_posts' as any)
          .select('id', { count: 'exact' })
          .eq('status', 'pending')
          .lt('scheduled_at', new Date().toISOString());
        
        processedPosts = scheduledCount?.length || 0;
        console.log(`✅ Processed ${processedPosts} scheduled posts`);
      }
    } catch (error) {
      console.error('❌ Unexpected error processing scheduled posts:', error);
      errors.push(`Scheduled posts: ${error.message}`);
    }

    // Process time-limited offers
    try {
      // Start offers that should begin
  const { error: startError } = await supabase.rpc('start_time_limited_offers' as any);
      if (startError) {
        console.error('❌ Error starting offers:', startError);
        errors.push(`Starting offers: ${startError.message}`);
      }

      // Expire offers that should end
  const { error: expireError } = await supabase.rpc('expire_time_limited_offers' as any);
      if (expireError) {
        console.error('❌ Error expiring offers:', expireError);
        errors.push(`Expiring offers: ${expireError.message}`);
      }

      // Get count of active offers
      const { data: activeOffers } = await supabase
        .from('time_limited_offers' as any)
        .select('id', { count: 'exact' })
        .eq('status', 'active');
      
      processedOffers = activeOffers?.length || 0;
      console.log(`✅ Processed time-limited offers, ${processedOffers} active offers remaining`);
    } catch (error) {
      console.error('❌ Unexpected error processing offers:', error);
      errors.push(`Time-limited offers: ${error.message}`);
    }

    // Clean up old records (10% chance to avoid over-processing)
    if (Math.random() < 0.1) {
      try {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        // Clean up old published scheduled posts
        await supabase
          .from('scheduled_posts' as any)
          .delete()
          .eq('status', 'published')
          .lt('updated_at', thirtyDaysAgo.toISOString());

        // Clean up old expired offers
        await supabase
          .from('time_limited_offers' as any)
          .delete()
          .eq('status', 'expired')
          .lt('updated_at', thirtyDaysAgo.toISOString());

        console.log('✅ Cleaned up old records');
      } catch (error) {
        console.error('❌ Error during cleanup:', error);
        errors.push(`Cleanup: ${error.message}`);
      }
    }

    const success = errors.length === 0;
    const timestamp = new Date().toISOString();

    console.log(`📋 Processing completed: ${processedPosts} posts, ${processedOffers} offers, ${errors.length} errors`);

    return res.status(200).json({
      success,
      timestamp,
      processedPosts,
      processedOffers,
      errors,
      message: success 
        ? `Successfully processed ${processedPosts} scheduled posts and ${processedOffers} active offers`
        : `Processing completed with ${errors.length} errors`
    });

  } catch (error) {
    console.error('💥 Fatal error during processing:', error);
    
    return res.status(500).json({
      success: false,
      timestamp: new Date().toISOString(),
      processedPosts: 0,
      processedOffers: 0,
      errors: [`Fatal error: ${error.message}`],
      message: 'Internal server error during processing'
    });
  }
}
