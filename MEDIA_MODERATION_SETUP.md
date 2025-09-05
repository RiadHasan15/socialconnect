# Media Moderation System Setup

## Overview
The Media Moderation system allows admins to review all uploaded images and videos to ensure content safety and compliance. This is crucial for preventing inappropriate content, especially child safety concerns.

## Manual Setup Instructions

### 1. Database Setup
Run the following SQL in your Supabase SQL Editor:

```sql
-- Copy and paste the entire contents of sql/create_media_moderation_table.sql
-- This will create the media_moderation table and all necessary triggers
```

### 2. Features Included

#### ✅ **Comprehensive Media Review**
- **All uploaded media** automatically appears in the moderation queue
- **Image and video support** - review both types of content
- **Full-screen preview** - click to view media in detail
- **User context** - see who uploaded the content and when

#### ✅ **Admin Controls**
- **Approve/Reject** - one-click decisions on content
- **Moderation notes** - add comments about decisions
- **Status tracking** - see what's been reviewed
- **Search and filter** - find specific content quickly

#### ✅ **Safety Features**
- **Automatic detection** - new posts with media are automatically queued
- **Status tracking** - know what's been reviewed and what's pending
- **Audit trail** - track who made moderation decisions
- **Real-time updates** - see changes immediately

### 3. How to Use

1. **Access**: Go to Admin Dashboard → Media Moderation tab
2. **Review**: Click on any media item to view it full-screen
3. **Decide**: Click "Approve" or "Reject" with optional notes
4. **Track**: Use filters to see pending, approved, or rejected content

### 4. Database Schema

The system creates a `media_moderation` table that tracks:
- Media URL and type
- Moderation status (pending/approved/rejected/flagged)
- Moderator notes and decisions
- Timestamps and user tracking

### 5. Automatic Triggers

- **New posts**: Automatically creates moderation records for all media
- **Updated posts**: Updates moderation records when posts change
- **Deleted posts**: Cleans up moderation records when posts are deleted

### 6. Security

- **Admin-only access**: Only admins can view and moderate content
- **RLS policies**: Database-level security for moderation data
- **Audit trail**: Track all moderation decisions

## Important Notes

⚠️ **Content Safety**: This system is designed to help prevent inappropriate content, especially child safety issues. All uploaded media should be reviewed before being visible to users.

⚠️ **Manual Review Required**: While the system provides tools, human review is essential for content safety.

⚠️ **Legal Compliance**: Ensure your content moderation policies comply with local laws and platform requirements.

## Troubleshooting

If the automated setup fails:
1. Go to Supabase Dashboard → SQL Editor
2. Copy the contents of `sql/create_media_moderation_table.sql`
3. Paste and execute the SQL
4. Refresh your admin dashboard

## Support

For issues with the media moderation system, check:
- Database permissions for admin users
- RLS policies are properly configured
- Media URLs are accessible
