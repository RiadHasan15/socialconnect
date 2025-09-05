#!/usr/bin/env node

/**
 * Scheduled Posts and Offers Processing Script
 * 
 * This script processes scheduled posts and time-limited offers.
 * It should be run as a cron job every minute to ensure timely processing.
 * 
 * Usage:
 * node scripts/process-scheduled-posts.js
 * 
 * Cron job example (every minute):
 * * * * * * cd /path/to/project && node scripts/process-scheduled-posts.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

class ScheduledPostsProcessor {
  constructor() {
    this.processedPosts = 0;
    this.processedOffers = 0;
    this.errors = [];
  }

  /**
   * Process scheduled posts that are ready to be published
   */
  async processScheduledPosts() {
    try {
      console.log('🕐 Processing scheduled posts...');
      
      // Call the database function to publish scheduled posts
      const { data, error } = await supabase.rpc('publish_scheduled_posts');
      
      if (error) {
        console.error('❌ Error processing scheduled posts:', error);
        this.errors.push(`Scheduled posts: ${error.message}`);
        return;
      }
      
      // Get count of posts that were scheduled
      const { data: scheduledCount, error: countError } = await supabase
        .from('scheduled_posts')
        .select('id', { count: 'exact' })
        .eq('status', 'pending')
        .lt('scheduled_at', new Date().toISOString());
      
      if (!countError && scheduledCount) {
        this.processedPosts = scheduledCount.length;
        console.log(`✅ Processed ${this.processedPosts} scheduled posts`);
      }
      
    } catch (error) {
      console.error('❌ Unexpected error processing scheduled posts:', error);
      this.errors.push(`Scheduled posts: ${error.message}`);
    }
  }

  /**
   * Process time-limited offers (start and expire)
   */
  async processTimeLimitedOffers() {
    try {
      console.log('🏷️ Processing time-limited offers...');
      
      // Start offers that should begin
      const { error: startError } = await supabase.rpc('start_time_limited_offers');
      if (startError) {
        console.error('❌ Error starting offers:', startError);
        this.errors.push(`Starting offers: ${startError.message}`);
      } else {
        console.log('✅ Started time-limited offers');
      }
      
      // Expire offers that should end
      const { error: expireError } = await supabase.rpc('expire_time_limited_offers');
      if (expireError) {
        console.error('❌ Error expiring offers:', expireError);
        this.errors.push(`Expiring offers: ${expireError.message}`);
      } else {
        console.log('✅ Expired time-limited offers');
      }
      
      // Get count of active offers
      const { data: activeOffers, error: countError } = await supabase
        .from('time_limited_offers')
        .select('id', { count: 'exact' })
        .eq('status', 'active');
      
      if (!countError && activeOffers) {
        this.processedOffers = activeOffers.length;
        console.log(`📊 ${this.processedOffers} active offers remaining`);
      }
      
    } catch (error) {
      console.error('❌ Unexpected error processing offers:', error);
      this.errors.push(`Time-limited offers: ${error.message}`);
    }
  }

  /**
   * Clean up old scheduled posts and offers
   */
  async cleanupOldRecords() {
    try {
      console.log('🧹 Cleaning up old records...');
      
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      // Clean up old published scheduled posts
      const { error: scheduledError } = await supabase
        .from('scheduled_posts')
        .delete()
        .eq('status', 'published')
        .lt('updated_at', thirtyDaysAgo.toISOString());
      
      if (scheduledError) {
        console.error('❌ Error cleaning up scheduled posts:', scheduledError);
      } else {
        console.log('✅ Cleaned up old scheduled posts');
      }
      
      // Clean up old expired offers
      const { error: offersError } = await supabase
        .from('time_limited_offers')
        .delete()
        .eq('status', 'expired')
        .lt('updated_at', thirtyDaysAgo.toISOString());
      
      if (offersError) {
        console.error('❌ Error cleaning up expired offers:', offersError);
      } else {
        console.log('✅ Cleaned up old expired offers');
      }
      
    } catch (error) {
      console.error('❌ Unexpected error during cleanup:', error);
      this.errors.push(`Cleanup: ${error.message}`);
    }
  }

  /**
   * Generate processing report
   */
  generateReport() {
    const timestamp = new Date().toISOString();
    const report = {
      timestamp,
      processedPosts: this.processedPosts,
      processedOffers: this.processedOffers,
      errors: this.errors,
      success: this.errors.length === 0
    };
    
    console.log('\n📋 Processing Report:');
    console.log(`⏰ Timestamp: ${timestamp}`);
    console.log(`📝 Scheduled Posts Processed: ${this.processedPosts}`);
    console.log(`🏷️ Active Offers: ${this.processedOffers}`);
    console.log(`❌ Errors: ${this.errors.length}`);
    
    if (this.errors.length > 0) {
      console.log('\n🚨 Errors:');
      this.errors.forEach((error, index) => {
        console.log(`  ${index + 1}. ${error}`);
      });
    }
    
    return report;
  }

  /**
   * Main processing function
   */
  async run() {
    console.log('🚀 Starting scheduled posts and offers processing...');
    console.log(`⏰ Current time: ${new Date().toISOString()}`);
    
    try {
      // Process scheduled posts
      await this.processScheduledPosts();
      
      // Process time-limited offers
      await this.processTimeLimitedOffers();
      
      // Clean up old records (run less frequently)
      const shouldCleanup = Math.random() < 0.1; // 10% chance
      if (shouldCleanup) {
        await this.cleanupOldRecords();
      }
      
      // Generate and return report
      const report = this.generateReport();
      
      if (report.success) {
        console.log('\n✅ Processing completed successfully!');
        process.exit(0);
      } else {
        console.log('\n⚠️ Processing completed with errors!');
        process.exit(1);
      }
      
    } catch (error) {
      console.error('💥 Fatal error during processing:', error);
      process.exit(1);
    }
  }
}

// Run the processor if this script is executed directly
if (require.main === module) {
  const processor = new ScheduledPostsProcessor();
  processor.run().catch((error) => {
    console.error('💥 Unhandled error:', error);
    process.exit(1);
  });
}

module.exports = ScheduledPostsProcessor;
