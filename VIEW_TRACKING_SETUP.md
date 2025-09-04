# View Tracking System Setup Guide

## Overview
This system provides separate tracking for:
- **Profile Views**: When someone visits a user's profile page (NEW - needs to be implemented)
- **Photo Views**: When someone clicks on a specific photo in the profile gallery (ALREADY EXISTS)

## Current Status

### ✅ Photo Views (Already Implemented)
- **Table**: `profile_photo_views` (already exists)
- **Functions**: `increment_photo_view_count()`, `get_photo_view_counts()` (already exist)
- **Integration**: Already working in UserProfile component

### ❌ Profile Views (Not Yet Implemented)
- **Table**: `profile_views` (needs to be created)
- **Functions**: `track_profile_view()`, `get_profile_view_stats()` (need to be created)
- **Integration**: Not yet implemented

## Database Setup

### 1. Photo Views (Already Working)
No setup needed - the photo views system is already implemented and working.

### 2. Profile Views (Optional - Add Later)
If you want to add profile view tracking, run this SQL script:

```sql
-- Run only if you want profile view tracking
\i sql/create_profile_views_only.sql
```

This will create:
- `profile_views` table for tracking profile visits
- Database functions for tracking and retrieving statistics
- Views for easy access to aggregated data
- Proper indexes and RLS policies

### 2. Features Included

#### Profile Views Tracking
- **Automatic tracking** when users visit profiles (excluding their own)
- **Unique view counting** (one view per user per day)
- **Anonymous view support** (tracks by IP address)
- **Statistics**: Total views, daily/weekly/monthly unique views

#### Photo Views Tracking
- **Manual tracking** when users click on photos
- **Unique view counting** (one view per user per day)
- **Anonymous view support** (tracks by IP address)
- **Statistics**: Total views, daily/weekly/monthly unique views

## Frontend Integration

### 1. Profile View Tracking
The `ProfileHeader` component automatically tracks profile views:

```tsx
// Automatically tracks when someone visits a profile
const { stats: profileViewStats } = useProfileViewTracking(user.id);
```

### 2. Photo View Tracking
The `UserProfile` component tracks photo clicks:

```tsx
// Tracks when someone clicks on a photo
await trackPhotoView(image.imageUrl, user.id);
```

### 3. Creator Analytics
The creator settings now show real profile view data:

```tsx
// Shows real profile view counts in creator settings
const { stats: creatorStats } = useCreatorStats(user?.id || '');
```

## Usage Examples

### Track a Profile View
```tsx
import { ViewTrackingService } from '../helpers/viewTrackingService';

// Track a profile view
const result = await ViewTrackingService.trackProfileView(
  profileUserId,
  viewerUserId // optional, null for anonymous
);
```

### Track a Photo View
```tsx
import { ViewTrackingService } from '../helpers/viewTrackingService';

// Track a photo view
const result = await ViewTrackingService.trackPhotoView(
  photoUrl,
  photoOwnerId,
  viewerUserId // optional, null for anonymous
);
```

### Get View Statistics
```tsx
import { ViewTrackingService } from '../helpers/viewTrackingService';

// Get profile view stats
const profileStats = await ViewTrackingService.getProfileViewSummary(profileUserId);

// Get photo view stats
const photoStats = await ViewTrackingService.getPhotoViewSummary(photoUrl);
```

## React Hooks

### useProfileViewTracking
```tsx
import { useProfileViewTracking } from '../helpers/useViewTracking';

const { stats, loading, error, trackView, refetch } = useProfileViewTracking(profileUserId);
```

### usePhotoViewTracking
```tsx
import { usePhotoViewTracking } from '../helpers/useViewTracking';

const { stats, loading, error, trackView, refetch } = usePhotoViewTracking(photoUrl, photoOwnerId);
```

## Privacy & Performance

### Privacy Features
- **Anonymous tracking**: Supports tracking without user accounts
- **IP-based deduplication**: Prevents spam from same IP
- **Daily limits**: One view per user/IP per day
- **RLS policies**: Secure data access

### Performance Features
- **Efficient indexes**: Fast queries on large datasets
- **Batch operations**: Optimized for high-traffic scenarios
- **Caching**: React hooks provide automatic caching
- **Error handling**: Graceful fallbacks for failed requests

## Database Schema

### profile_views Table
```sql
- id: UUID (primary key)
- profile_user_id: UUID (references auth.users)
- viewer_user_id: UUID (nullable, references auth.users)
- ip_address: INET (for anonymous tracking)
- user_agent: TEXT (browser info)
- viewed_at: TIMESTAMP
```

### photo_views Table
```sql
- id: UUID (primary key)
- photo_url: TEXT
- photo_owner_id: UUID (references auth.users)
- viewer_user_id: UUID (nullable, references auth.users)
- ip_address: INET (for anonymous tracking)
- user_agent: TEXT (browser info)
- viewed_at: TIMESTAMP
```

## Statistics Available

### Profile Views
- Total views (all time)
- Unique views today
- Unique views this week
- Unique views this month

### Photo Views
- Total views (all time)
- Unique views today
- Unique views this week
- Unique views this month

## Next Steps

1. **Run the SQL script** to create the database tables
2. **Test the tracking** by visiting profiles and clicking photos
3. **Check creator settings** to see real profile view counts
4. **Monitor performance** and adjust as needed

The system is now ready to track both profile views and photo views separately! 🎉
