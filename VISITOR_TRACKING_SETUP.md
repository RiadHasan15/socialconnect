# Visitor Tracking System Setup

This document explains how to set up and use the real visitor tracking system that replaces the estimated visitor count in your conversion funnel.

## 🚀 Quick Setup

### 1. Run the Database Setup

```bash
node scripts/setup-visitor-tracking.js
```

This will create the necessary tables and functions in your Supabase database.

### 2. The System is Already Integrated

The visitor tracking is automatically integrated into your app through `pages/_app.tsx`. It will start tracking visitors immediately.

## 📊 What Gets Tracked

### Visitor Sessions
- **Unique visitors** (based on session ID)
- **User agent** and bot detection
- **Referrer** information
- **UTM parameters** (utm_source, utm_medium, utm_campaign)
- **Geographic data** (country, city) - ready for integration
- **Visit frequency** and session duration

### Page Views
- **Page path** and title
- **View duration** (time spent on page)
- **Referrer** information
- **UTM parameters**

### Conversion Events
- **Registration** events
- **Subscription** events
- **Tip** events
- **Profile views**
- **Follow/Unfollow** events

## 🔧 Database Tables Created

### `visitor_sessions`
Tracks unique visitor sessions with metadata.

### `page_views`
Tracks individual page views within sessions.

### `conversion_events`
Tracks conversion events like registrations and subscriptions.

## 📈 Real Conversion Funnel Data

The conversion funnel now shows:
- **Visitors**: Real unique visitors (last 30 days)
- **Registered**: Actual registered users
- **Subscribers**: Pro/Elite plan users
- **Active Subscribers**: Users with active subscriptions

## 🎯 Adding Conversion Tracking

### In Components

```tsx
import { useConversionTracking } from '../helpers/useVisitorTracking';

function MyComponent() {
  const { trackSubscription, trackTip, trackFollow } = useConversionTracking();

  const handleSubscribe = async (creator) => {
    // Your subscription logic
    await subscribeToCreator(creator.id);
    
    // Track the conversion
    trackSubscription({
      creator_id: creator.id,
      creator_username: creator.username,
      amount: creator.monthly_subscription_price,
      plan: 'monthly'
    });
  };

  const handleTip = async (creator, amount) => {
    // Your tip logic
    await sendTip(creator.id, amount);
    
    // Track the conversion
    trackTip({
      creator_id: creator.id,
      creator_username: creator.username,
      amount: amount
    });
  };
}
```

### Manual Tracking

```tsx
import { visitorTracker } from '../helpers/visitorTrackingService';

// Track custom events
visitorTracker.trackConversion('custom_event', {
  event_data: 'your_data'
}, user?.id);
```

## 🔍 Analytics Functions

### Get Unique Visitors
```tsx
const uniqueVisitors = await visitorTracker.getUniqueVisitors(
  new Date('2024-01-01'), // start date
  new Date('2024-01-31')  // end date
);
```

### Get Page Views
```tsx
const pageViews = await visitorTracker.getPageViews(
  new Date('2024-01-01'), // start date
  new Date('2024-01-31')  // end date
);
```

### Get Conversion Funnel Data
```tsx
const funnelData = await visitorTracker.getConversionFunnelData();
```

## 🔒 Privacy & Security

- **Anonymous tracking**: Visitors are tracked by session ID, not personal data
- **Bot filtering**: Automatic detection and filtering of bot traffic
- **RLS policies**: Row-level security ensures data privacy
- **Admin access**: Only admins can view aggregated analytics data

## 📱 Features

- ✅ **Real-time tracking**: Automatic visitor and page view tracking
- ✅ **Bot detection**: Filters out search engine crawlers and bots
- ✅ **UTM tracking**: Captures marketing campaign data
- ✅ **Conversion tracking**: Tracks key user actions
- ✅ **Geographic data**: Ready for IP geolocation integration
- ✅ **Session management**: Tracks return visitors and session duration
- ✅ **Admin dashboard**: Real data in your conversion funnel

## 🚀 Next Steps

1. **Run the setup script** to create the database tables
2. **Add conversion tracking** to key user actions (subscriptions, tips, follows)
3. **Monitor the admin dashboard** to see real visitor data
4. **Optional**: Integrate with IP geolocation services for location data

## 🔧 Customization

### Adding New Conversion Events

1. Update the `ConversionEvent` type in `visitorTrackingService.ts`
2. Add tracking calls in your components
3. Update the admin dashboard to display new metrics

### Geographic Data Integration

The system is ready for IP geolocation services. You can integrate with:
- MaxMind GeoIP2
- IPinfo.io
- ipapi.co
- Or any other geolocation service

### Custom Analytics

Extend the system by adding new database functions and API endpoints for custom analytics queries.

---

**Note**: The system starts tracking immediately after setup. Your conversion funnel will show real visitor data instead of estimates!
