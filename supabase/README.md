# Supabase Configuration for SocialConnect-Tip Platform

## Overview
This directory contains the complete database schema and configuration for the SocialConnect-Tip platform using Supabase as the backend.

## Files Structure

```
supabase/
├── schema.sql              # Main database schema with all tables and relationships
├── rls-policies.sql        # Row Level Security policies and advanced security features
├── README.md               # This file
├── migrations/             # Database migrations (created after initial setup)
├── functions/              # Edge functions (if needed)
└── config.toml             # Supabase project configuration
```

## Database Schema Overview

### Core Tables
- **profiles** - Enhanced user profiles with creator features
- **creator_verifications** - Creator verification system
- **follows** - User following relationships
- **posts** - User content with premium support
- **post_likes** - Post engagement tracking
- **post_comments** - Comment system with threading
- **conversations** - Message conversations
- **messages** - Individual messages
- **subscriptions** - Creator subscription management
- **transactions** - Financial transactions and tips
- **notifications** - User notifications
- **user_blocks** - Blocking and muting system
- **location_data** - Geographic data for discovery
- **user_location_preferences** - User location settings
- **audit_logs** - Security and compliance logging

### Key Features
1. **Authentication Integration** - Seamless Supabase Auth integration
2. **Row Level Security** - Comprehensive RLS policies for data protection
3. **Premium Content** - Subscription-based content access
4. **Financial System** - Tips, subscriptions, and transaction tracking
5. **Blocking System** - User privacy and safety controls
6. **Content Moderation** - Admin and moderator capabilities
7. **Rate Limiting** - Spam and abuse prevention
8. **Audit Logging** - Compliance and security tracking

## Setup Instructions

### 1. Create Supabase Project
1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Note down your project URL and anon key

### 2. Environment Configuration
Create a `.env.local` file in your project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Google OAuth (from Google Cloud Console)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Stripe Configuration (for payments)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# Application Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret
```

### 3. Database Setup ✅ COMPLETED
1. ✅ Database schema successfully installed using `schema-compatible.sql`
2. ✅ All 14 tables created with proper relationships
3. ✅ Row Level Security policies enabled
4. ✅ Indexes and triggers configured
5. ✅ Initial location data populated

**Verification** (Optional):
- Run `verify-schema.sql` in Supabase SQL Editor to check all components

### 4. Authentication Setup
1. In Supabase dashboard, go to Authentication > Settings
2. Enable Google provider:
   - Add your Google Client ID and Secret
   - Add redirect URL: `https://your-project.supabase.co/auth/v1/callback`
3. Configure email templates if needed
4. Set up custom SMTP (optional)

### 5. Storage Setup (for media uploads)
1. Go to Storage in Supabase dashboard
2. Create buckets:
   - `avatars` (for profile pictures)
   - `banners` (for profile banners)
   - `posts` (for post media)
   - `verification-docs` (for creator verification documents)
3. Set up bucket policies for proper access control

### 6. Real-time Setup
Enable real-time for tables that need live updates:
- `messages` (for live chat)
- `notifications` (for real-time notifications)
- `post_likes` (for live engagement updates)

## Security Configuration

### Row Level Security Policies
All tables have RLS enabled with the following access patterns:
- Users can only access their own data
- Premium content requires valid subscriptions
- Blocked users cannot interact
- Admins have elevated access for moderation
- Rate limiting prevents abuse

### Data Privacy
- Personal information is protected
- Financial data is encrypted and audited
- Blocking system provides user control
- Audit logs track sensitive operations

### Content Moderation
- Admins and moderators can manage inappropriate content
- Automated rate limiting prevents spam
- Blocking system prevents harassment
- Verification system ensures creator authenticity

## API Integration

### Helper Functions
The schema includes several PostgreSQL functions for common operations:
- `get_user_feed()` - Secure feed generation
- `get_creator_analytics()` - Creator performance data
- `can_access_premium_content()` - Subscription verification
- `check_post_rate_limit()` - Spam prevention
- `check_message_rate_limit()` - Message throttling

### Usage Examples
```sql
-- Get user feed with pagination
SELECT * FROM get_user_feed('user-uuid', 0, 10);

-- Check if user can access premium content
SELECT can_access_premium_content('creator-uuid', 'subscriber-uuid');

-- Get creator analytics (only for the creator or admins)
SELECT * FROM get_creator_analytics('creator-uuid', 'requesting-user-uuid');
```

## Maintenance

### Automated Cleanup
The `cleanup_old_data()` function removes:
- Failed transactions older than 90 days
- Read notifications older than 30 days
- Old audit logs (except admin changes)

Set up a scheduled job to run this function periodically.

### Monitoring
Monitor these metrics:
- Database size and growth
- Query performance
- RLS policy efficiency
- Rate limiting effectiveness
- Storage usage

### Backup Strategy
- Supabase provides automated backups
- Consider additional backup for critical data
- Test restore procedures regularly

## Migration Strategy

### From Mock Data
1. Export existing mock user data
2. Transform to match new schema
3. Import using Supabase client
4. Verify data integrity
5. Update API endpoints

### Future Schema Changes
1. Create migration files in `migrations/` directory
2. Test on staging environment
3. Apply with proper rollback plan
4. Update RLS policies if needed

## Troubleshooting

### Common Issues
1. **RLS Policy Errors**: Check policy conditions and user authentication
2. **Performance Issues**: Review indexes and query patterns
3. **Rate Limiting**: Adjust limits based on usage patterns
4. **Storage Issues**: Check bucket policies and file permissions

### Debug Mode
Enable detailed logging in development:
```javascript
const supabase = createClient(url, key, {
  auth: {
    debug: true
  }
});
```

## Production Considerations

### Performance
- Monitor query performance regularly
- Optimize indexes based on usage patterns
- Consider read replicas for high traffic
- Use connection pooling

### Security
- Regularly audit RLS policies
- Monitor for suspicious activity
- Keep Supabase and dependencies updated
- Implement proper backup verification

### Scaling
- Monitor database size and performance
- Consider table partitioning for large tables
- Optimize queries for better performance
- Plan for horizontal scaling if needed

## Support and Documentation

- [Supabase Documentation](https://supabase.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [Real-time Documentation](https://supabase.com/docs/guides/realtime)

## Version History

- **v1.0** - Initial schema with core features
- **v1.1** - Added RLS policies and security enhancements
- **v1.2** - Performance optimizations and helper functions

---

**Note**: Always test schema changes in a development environment before applying to production.
