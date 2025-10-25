# Rate My Fit - Setup & Usage Guide

## Overview

Rate My Fit is a monthly outfit competition feature where users can upload their outfit photos, receive likes from other users, and compete for prizes. The feature includes anti-abuse measures, admin moderation, and a monthly leaderboard system.

## Features

- **User Upload**: Authenticated users can upload a single outfit photo (max 3 MB) with an optional promo link
- **Like System**: One like per user per entry, auth-only, with anti-abuse detection
- **Monthly Leaderboard**: Ranks entries by like count within calendar months
- **Prizes**: Admins can set/manage monthly prizes
- **Moderation**: Optional approval queue for new entries
- **Anti-Manipulation**: Rate limits, IP/device tracking, suspicious activity flagging
- **Admin Dashboard**: Manage entries, prizes, abuse flags, and finalize winners

## Installation

### 1. Database Setup

Run the database migration to create all required tables:

```bash
# Using Supabase CLI
supabase db push supabase/rate_my_fit_schema.sql

# Or execute the SQL directly in your Supabase dashboard
```

This creates:
- `fit_entries` - User-submitted outfit photos
- `fit_likes` - Likes with anti-abuse tracking
- `fit_prizes` - Monthly prize configurations
- `fit_leaderboard_snapshots` - Immutable monthly snapshots
- `fit_moderation_events` - Audit trail for moderation
- `fit_abuse_flags` - Suspicious activity flags
- `fit_rate_limits` - Rate limiting tracking
- `fit_settings` - Feature configuration

### 2. Environment Variables

Add the following to your `.env.local`:

```bash
# Required
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Optional - For enhanced security
RATE_MY_FIT_HMAC_SECRET=your_secret_key_for_hashing
```

### 3. Storage Bucket

The feature uses Supabase Storage for images. The bucket will be created automatically on first upload, or you can create it manually:

```sql
-- In Supabase Storage dashboard, create a bucket named:
rate-my-fit-images

-- Settings:
Public: Yes
File size limit: 3 MB
Allowed MIME types: image/jpeg, image/jpg, image/png, image/webp
```

### 4. Install Dependencies

The feature requires these npm packages (likely already installed):

```bash
npm install @supabase/supabase-js
npm install formidable  # For file uploads
npm install sharp       # For image processing (server-side)
npm install lucide-react # For icons
```

## Usage

### Public Page

Access the main Rate My Fit page at:
```
/rate-my-fit
```

Features:
- View monthly entries (grid or leaderboard view)
- Like/unlike entries (requires authentication)
- Upload your own outfit (button in header)
- Switch between months
- View current month's prize

### Admin Dashboard

Access the admin panel at:
```
/admin
```

Then navigate to the **Rate My Fit** tab.

**Note**: Requires admin privileges. Check the `is_admin` field in your users table.

Features:
- **Moderation Sub-tab**: Approve/reject pending entries
- **Prizes Sub-tab**: Create/edit monthly prizes
- **Abuse Sub-tab**: Review flagged suspicious activities
- **Finalize Sub-tab**: Lock leaderboard and declare winners

## Configuration

### Settings

Adjust feature settings in the `fit_settings` table:

```typescript
// Default settings (adjustable)
{
  moderation_enabled: true,           // Require approval for new entries
  max_file_size_mb: 3,                // Max image upload size
  allowed_mime_types: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  min_image_dimensions: { width: 400, height: 400 },
  rate_limit_likes_per_minute: 10,   // Per user
  rate_limit_likes_per_day_user: 50, // Per user
  rate_limit_likes_per_day_ip: 200,  // Per IP address
  rate_limit_likes_per_day_device: 150, // Per device
  abuse_detection_enabled: true,
  captcha_threshold: 5                // Likes before requiring CAPTCHA (future)
}
```

### Anti-Abuse Thresholds

Edit in `helpers/rateMyFitAntiAbuse.ts`:

```typescript
const ABUSE_THRESHOLDS = {
  same_device_accounts: 5,    // Max accounts per device in 24h
  velocity_spike: 10,         // Max likes on one entry in 2 min
  ip_subnet_burst: 15,        // Max likes from same /24 subnet in 5 min
  suspicious_ua_count: 3,     // Max accounts with same user agent
};
```

## API Endpoints

### Public Endpoints

- `GET /api/rate-my-fit/entries` - List entries (paginated)
- `POST /api/rate-my-fit/entries` - Upload new entry (auth required)
- `POST /api/rate-my-fit/entries/[id]/like` - Like an entry
- `DELETE /api/rate-my-fit/entries/[id]/like` - Unlike an entry
- `GET /api/rate-my-fit/leaderboard` - Get monthly leaderboard (cached)
- `GET /api/rate-my-fit/prize` - Get current month prize

### Admin Endpoints

- `GET /api/admin/rate-my-fit/entries` - List all entries (with filters)
- `PATCH /api/admin/rate-my-fit/entries/[id]` - Update entry status
- `DELETE /api/admin/rate-my-fit/entries/[id]` - Delete entry
- `GET /api/admin/rate-my-fit/prizes` - List all prizes
- `POST /api/admin/rate-my-fit/prizes` - Create prize
- `PATCH /api/admin/rate-my-fit/prizes/[id]` - Update prize
- `DELETE /api/admin/rate-my-fit/prizes/[id]` - Delete prize
- `POST /api/admin/rate-my-fit/finalize` - Finalize month
- `GET /api/admin/rate-my-fit/abuse` - List abuse flags
- `POST /api/admin/rate-my-fit/abuse` - Bulk revoke likes
- `PATCH /api/admin/rate-my-fit/abuse/[id]` - Resolve abuse flag

## Background Jobs / Cron

Run periodic maintenance tasks:

```bash
# Clean up expired rate limits
node scripts/rateMyFitCron.js cleanup

# Reconcile like counts (all entries)
node scripts/rateMyFitCron.js reconcile

# Reconcile current month only
node scripts/rateMyFitCron.js reconcile-month

# Generate abuse report
node scripts/rateMyFitCron.js abuse-report

# Check for months needing finalization
node scripts/rateMyFitCron.js auto-finalize

# Run all tasks
node scripts/rateMyFitCron.js all
```

### Recommended Cron Schedule

```bash
# Daily cleanup at 2 AM
0 2 * * * cd /path/to/project && node scripts/rateMyFitCron.js cleanup

# Reconcile current month hourly
0 * * * * cd /path/to/project && node scripts/rateMyFitCron.js reconcile-month

# Weekly abuse report (Mondays at 9 AM)
0 9 * * 1 cd /path/to/project && node scripts/rateMyFitCron.js abuse-report
```

## Admin Workflows

### Setting Up a Monthly Prize

1. Go to `/admin/rate-my-fit`
2. Click **Prizes** tab
3. Create a new prize with:
   - Month key (YYYY-MM format)
   - Title and description
   - Prize image URL (optional)
   - Terms & conditions (Markdown supported)
   - Start/end dates

### Moderating Entries

1. Go to `/admin/rate-my-fit`
2. Click **Moderation** tab
3. Review pending entries:
   - **Approve**: Entry goes live immediately
   - **Reject**: Entry hidden with reason
   - **Disqualify**: Remove from competition

### Handling Abuse

1. Go to `/admin/rate-my-fit`
2. Click **Abuse** tab
3. Review flagged activities:
   - View flag type, severity, and details
   - Bulk revoke suspicious likes
   - Resolve flags with notes

### Finalizing a Month

1. Wait until the month ends
2. Go to `/admin/rate-my-fit`
3. Click **Finalize** tab
4. Select the completed month
5. Click **Finalize** (creates immutable snapshot)
6. Winner is automatically determined
7. (Optional) Send winner notification

## Security Considerations

### Privacy

- IP addresses are HMAC-hashed (not stored in plaintext)
- Device fingerprints are hashed
- User agents stored for analysis but anonymized

### Rate Limiting

- Per-user limits prevent spam
- Per-IP limits prevent coordinated attacks
- Per-device limits catch account switching

### Abuse Detection

- Automatic flagging of suspicious patterns
- Admin review before action
- Reversible like revocation
- Audit trail for all actions

## Troubleshooting

### Images not uploading

1. Check Supabase Storage bucket exists: `rate-my-fit-images`
2. Verify bucket is public
3. Check file size < 3 MB
4. Ensure allowed MIME types include your image format

### Likes not counting

1. Run reconciliation: `node scripts/rateMyFitCron.js reconcile-month`
2. Check for revoked likes in database
3. Verify user is authenticated
4. Check rate limits haven't been exceeded

### Moderation not working

1. Check `fit_settings` table: `moderation_enabled = true`
2. Verify admin has `is_admin = true` in users table
3. Check RLS policies allow admin access

### Leaderboard not updating

1. Cache may be active (60s TTL)
2. Check entry status is 'approved'
3. Verify month_key matches current month
4. Run reconciliation to fix counts

## Extending the Feature

### Adding Custom Validation

Edit `helpers/rateMyFitValidation.ts` to add custom rules:

```typescript
export async function customValidation(file: File): Promise<boolean> {
  // Add your logic here
  return true;
}
```

### Custom Abuse Detection

Edit `helpers/rateMyFitAntiAbuse.ts`:

```typescript
export async function customAbuseCheck(
  entryId: string,
  userId: string
): Promise<AbuseDetectionResult> {
  // Add your logic here
}
```

### Notifications

Integrate with your notification system in:
- `pages/api/rate-my-fit/entries.ts` - Entry approved
- `pages/api/admin/rate-my-fit/finalize.ts` - Winner declared

## Support

For issues or questions:
1. Check this documentation
2. Review the inline code comments
3. Check Supabase logs for errors
4. Run the cron script for diagnostics

## License

Part of the SocialConnect platform.

