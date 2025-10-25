/**
 * Rate My Fit Background Jobs / Cron Script
 * 
 * Run this script periodically to:
 * 1. Clean up expired rate limits
 * 2. Reconcile like counts
 * 3. Generate abuse detection reports
 * 
 * Usage:
 * node scripts/rateMyFitCron.js [task]
 * 
 * Tasks:
 * - cleanup: Clean up expired rate limits
 * - reconcile: Reconcile like counts for all entries
 * - reconcile-month: Reconcile like counts for current month only
 * - abuse-report: Generate abuse detection report
 * - all: Run all tasks
 */

import { createClient } from '@supabase/supabase-js';
import {
  cleanupExpiredRateLimits,
  reconcileLikeCounts,
} from '../helpers/rateMyFitAntiAbuse';
import { getCurrentMonthKey } from '../helpers/rateMyFitValidation';

// Configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables');
  process.exit(1);
}

// ============================================================================
// Tasks
// ============================================================================

/**
 * Task 1: Cleanup expired rate limits
 */
async function cleanupTask() {
  console.log('[Cleanup] Starting...');
  
  try {
    const deleted = await cleanupExpiredRateLimits(supabaseUrl, supabaseServiceKey);
    console.log(`[Cleanup] Deleted ${deleted} expired rate limit records`);
    return { success: true, deleted };
  } catch (error) {
    console.error('[Cleanup] Failed:', error);
    return { success: false, error };
  }
}

/**
 * Task 2: Reconcile like counts
 */
async function reconcileTask(monthOnly: boolean = false) {
  console.log(`[Reconcile] Starting (${monthOnly ? 'current month only' : 'all entries'})...`);
  
  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Get entries to reconcile
    let entryIds: string[] = [];
    
    if (monthOnly) {
      const currentMonth = getCurrentMonthKey();
      const { data: entries } = await supabase
        .from('fit_entries')
        .select('id')
        .eq('month_key', currentMonth)
        .eq('status', 'approved');
      
      entryIds = entries?.map(e => e.id) || [];
      console.log(`[Reconcile] Found ${entryIds.length} entries in current month`);
    }
    
    const result = await reconcileLikeCounts(
      supabaseUrl,
      supabaseServiceKey,
      monthOnly ? entryIds : undefined
    );
    
    console.log(`[Reconcile] Updated ${result.updated} entries, ${result.errors} errors`);
    return { success: true, ...result };
  } catch (error) {
    console.error('[Reconcile] Failed:', error);
    return { success: false, error };
  }
}

/**
 * Task 3: Generate abuse detection report
 */
async function abuseReportTask() {
  console.log('[Abuse Report] Starting...');
  
  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Get unresolved high/critical severity flags
    const { data: flags, error } = await supabase
      .from('fit_abuse_flags')
      .select('*')
      .eq('resolved', false)
      .in('severity', ['high', 'critical'])
      .order('created_at', { ascending: false });
    
    if (error) {
      throw error;
    }
    
    console.log(`[Abuse Report] Found ${flags?.length || 0} unresolved high/critical flags`);
    
    // Group by flag type
    const groupedFlags = (flags || []).reduce((acc, flag) => {
      acc[flag.flag_type] = (acc[flag.flag_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    console.log('[Abuse Report] Breakdown:');
    Object.entries(groupedFlags).forEach(([type, count]) => {
      console.log(`  - ${type}: ${count}`);
    });
    
    // Get suspicious likes count
    const { count: suspiciousCount } = await supabase
      .from('fit_likes')
      .select('*', { count: 'exact', head: true })
      .eq('suspicious', true)
      .eq('revoked', false);
    
    console.log(`[Abuse Report] Suspicious (non-revoked) likes: ${suspiciousCount || 0}`);
    
    return {
      success: true,
      unresolvedFlags: flags?.length || 0,
      flagTypes: groupedFlags,
      suspiciousLikes: suspiciousCount || 0,
    };
  } catch (error) {
    console.error('[Abuse Report] Failed:', error);
    return { success: false, error };
  }
}

/**
 * Task 4: Auto-finalize past months (optional)
 */
async function autoFinalizeTask() {
  console.log('[Auto Finalize] Starting...');
  
  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const currentMonth = getCurrentMonthKey();
    
    // Get the previous month
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    const prevMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    // Check if previous month is already finalized
    const { data: existing } = await supabase
      .from('fit_leaderboard_snapshots')
      .select('id')
      .eq('month_key', prevMonth)
      .single();
    
    if (existing) {
      console.log(`[Auto Finalize] ${prevMonth} is already finalized`);
      return { success: true, alreadyFinalized: true };
    }
    
    console.log(`[Auto Finalize] Month ${prevMonth} needs finalization`);
    console.log('[Auto Finalize] Skipping auto-finalize - requires manual admin action');
    
    return {
      success: true,
      needsFinalization: prevMonth,
    };
  } catch (error) {
    console.error('[Auto Finalize] Failed:', error);
    return { success: false, error };
  }
}

// ============================================================================
// Main
// ============================================================================

async function main() {
  const task = process.argv[2] || 'all';
  
  console.log('='.repeat(60));
  console.log('Rate My Fit - Background Jobs');
  console.log('='.repeat(60));
  console.log(`Task: ${task}`);
  console.log(`Time: ${new Date().toISOString()}`);
  console.log('='.repeat(60));
  console.log();
  
  const results: Record<string, any> = {};
  
  switch (task) {
    case 'cleanup':
      results.cleanup = await cleanupTask();
      break;
      
    case 'reconcile':
      results.reconcile = await reconcileTask(false);
      break;
      
    case 'reconcile-month':
      results.reconcile = await reconcileTask(true);
      break;
      
    case 'abuse-report':
      results.abuseReport = await abuseReportTask();
      break;
      
    case 'auto-finalize':
      results.autoFinalize = await autoFinalizeTask();
      break;
      
    case 'all':
      results.cleanup = await cleanupTask();
      console.log();
      results.reconcile = await reconcileTask(true);
      console.log();
      results.abuseReport = await abuseReportTask();
      console.log();
      results.autoFinalize = await autoFinalizeTask();
      break;
      
    default:
      console.error(`Unknown task: ${task}`);
      console.log('Available tasks: cleanup, reconcile, reconcile-month, abuse-report, auto-finalize, all');
      process.exit(1);
  }
  
  console.log();
  console.log('='.repeat(60));
  console.log('Results Summary:');
  console.log(JSON.stringify(results, null, 2));
  console.log('='.repeat(60));
  
  process.exit(0);
}

// Run if executed directly
if (require.main === module) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

export { cleanupTask, reconcileTask, abuseReportTask, autoFinalizeTask };

