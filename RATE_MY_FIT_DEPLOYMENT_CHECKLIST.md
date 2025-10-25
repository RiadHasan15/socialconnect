# Rate My Fit - Deployment Checklist

Use this checklist to ensure a smooth deployment of the Rate My Fit feature.

## ☐ Pre-Deployment

### 1. Environment Setup
- [ ] Node.js and npm installed
- [ ] Supabase project created
- [ ] Environment variables configured in `.env.local`:
  ```
  NEXT_PUBLIC_SUPABASE_URL=your_url
  SUPABASE_SERVICE_ROLE_KEY=your_key
  RATE_MY_FIT_HMAC_SECRET=your_secret
  ```

### 2. Install Dependencies
- [ ] Run: `npm install formidable sharp`
- [ ] Verify all dependencies installed without errors

## ☐ Database Setup

### 3. Run Migration
- [ ] Execute `supabase/rate_my_fit_schema.sql` in Supabase SQL Editor
- [ ] Verify all 8 tables created:
  - [ ] `fit_entries`
  - [ ] `fit_likes`
  - [ ] `fit_prizes`
  - [ ] `fit_leaderboard_snapshots`
  - [ ] `fit_moderation_events`
  - [ ] `fit_abuse_flags`
  - [ ] `fit_rate_limits`
  - [ ] `fit_settings`
- [ ] Check that `fit_settings` has default values populated
- [ ] Verify RLS policies are enabled

### 4. Storage Bucket
- [ ] Go to Supabase Dashboard → Storage
- [ ] Create new bucket: `rate-my-fit-images`
- [ ] Set bucket as **Public**
- [ ] Set file size limit: **3 MB**
- [ ] Set allowed MIME types: `image/jpeg, image/jpg, image/png, image/webp`

## ☐ Configuration

### 5. Review Settings
- [ ] Check `fit_settings` table values
- [ ] Adjust rate limits if needed
- [ ] Set `moderation_enabled` based on preference (true/false)
- [ ] Configure abuse detection thresholds in `helpers/rateMyFitAntiAbuse.ts`

### 6. Admin Access
- [ ] Ensure your user account has `is_admin = true` in users table
- [ ] Verify admin can access `/admin`
- [ ] Check that "Rate My Fit" tab appears in admin dashboard

## ☐ Testing

### 7. Test Upload Flow
- [ ] Navigate to `/rate-my-fit`
- [ ] Click "Upload Fit" button
- [ ] Upload a test image (< 3 MB, valid format)
- [ ] Verify entry appears (or goes to moderation queue)
- [ ] Check Supabase Storage for uploaded images

### 8. Test Like System
- [ ] Like an entry as authenticated user
- [ ] Verify like count increments
- [ ] Try to like same entry again (should be prevented)
- [ ] Unlike the entry
- [ ] Verify like count decrements

### 9. Test Leaderboard
- [ ] View leaderboard tab
- [ ] Verify entries sorted by like count
- [ ] Check month selector works
- [ ] Confirm top 3 have trophy icons

### 10. Test Admin Dashboard
- [ ] Access `/admin` as admin
- [ ] Click on "Rate My Fit" tab
- [ ] Test moderation sub-tab (approve/reject entries)
- [ ] View abuse flags sub-tab
- [ ] Create a test prize for current month (or via API)
- [ ] Verify all sub-tabs load without errors

### 11. Test Moderation (if enabled)
- [ ] Upload entry as regular user
- [ ] Verify entry status is "pending"
- [ ] Approve as admin
- [ ] Verify entry now appears on public page

## ☐ Production Setup

### 12. Cron Jobs
- [ ] Set up cleanup job: `0 2 * * *` (daily at 2 AM)
- [ ] Set up reconciliation: `0 * * * *` (hourly)
- [ ] Set up abuse report: `0 9 * * 1` (Mondays at 9 AM)
- [ ] Test cron script manually: `node scripts/rateMyFitCron.js all`

### 13. Monitoring
- [ ] Set up error logging/monitoring
- [ ] Configure Supabase alerts
- [ ] Monitor storage usage
- [ ] Set up admin email notifications (optional)

### 14. Performance
- [ ] Verify leaderboard caching works (check X-Cache header)
- [ ] Test with multiple concurrent uploads
- [ ] Check database query performance
- [ ] Monitor Supabase usage limits

## ☐ Launch Preparation

### 15. Create First Prize
- [ ] Go to `/admin/rate-my-fit` → Prizes tab
- [ ] Create prize for current month:
  - [ ] Add title and description
  - [ ] Upload prize image (optional)
  - [ ] Set start/end dates
  - [ ] Add terms & conditions

### 16. Announce Feature
- [ ] Update site navigation to include `/rate-my-fit` link
- [ ] Create announcement post/email
- [ ] Prepare guidelines for users
- [ ] Set moderation policy
- [ ] Ensure admin team knows about new "Rate My Fit" tab in admin dashboard

### 17. Final Checks
- [ ] All pages load without console errors
- [ ] Mobile responsiveness works
- [ ] All images display correctly
- [ ] Links open in new tabs (promo links)
- [ ] Forms validate properly
- [ ] Error messages are user-friendly

## ☐ Post-Launch

### 18. Monitor First Week
- [ ] Watch for abuse patterns
- [ ] Monitor upload volume
- [ ] Check for technical errors
- [ ] Gather user feedback
- [ ] Adjust rate limits if needed

### 19. Monthly Finalization
- [ ] End of month: finalize leaderboard
- [ ] Announce winner
- [ ] Award prize
- [ ] Archive snapshot
- [ ] Set up next month's prize

### 20. Regular Maintenance
- [ ] Weekly: Review abuse flags
- [ ] Monthly: Reconcile all counts
- [ ] Quarterly: Review and adjust settings
- [ ] Monitor storage costs

---

## Quick Reference Commands

```bash
# Test database connection
node scripts/rateMyFitCron.js abuse-report

# Reconcile counts
node scripts/rateMyFitCron.js reconcile-month

# Full maintenance
node scripts/rateMyFitCron.js all

# Build for production
npm run build

# Start production server
npm start
```

## Rollback Plan

If issues arise:
1. Set `moderation_enabled = true` in `fit_settings` (manual review all entries)
2. Disable uploads temporarily by commenting out upload button in UI
3. Clear leaderboard cache by restarting server
4. Revert database with backup if needed
5. Check Supabase logs for errors

---

**Status**: Ready when all checkboxes are ticked! ✅

See `docs/RATE_MY_FIT_SETUP.md` for detailed documentation.

