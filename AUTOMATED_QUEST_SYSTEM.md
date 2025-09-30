# Automated Quest System Setup Instructions

## Overview
The quest system is now fully automated and will reward users with rubies when they complete various actions on the platform.

## Database Setup

### 1. Create Default Quests
Run the following SQL file to create the default quests:
```sql
-- File: sql/create_default_quests.sql
```
This creates 6 default quests:
- Daily Login (25 rubies, daily cooldown)
- First Post (100 rubies, one-time)
- Complete Your Profile (75 rubies, one-time) 
- Send Your First Tip (50 rubies, one-time)
- First Subscription (60 rubies, one-time)
- Weekly Creator (150 rubies, weekly for 5 posts)

### 2. Create Profile Quest Trigger
Run the following SQL file to set up automatic profile completion quest detection:
```sql
-- File: sql/create_profile_quest_trigger.sql
```
This creates a database trigger that detects profile updates and queues quest checks.

## Automated Quest Triggers

### Quest Processing Locations
The AutomatedQuestService is integrated into the following APIs:

1. **Login Quest**: `pages/auth/callback.tsx`
   - Triggers when user successfully logs in
   - Checks daily login quest completion

2. **Post Creation Quest**: `pages/api/posts/drafts/[id].ts`
   - Triggers when user publishes a draft
   - Checks first post and weekly post quests

3. **Subscription Quest**: `pages/api/webhooks/stripe.ts`
   - Triggers when subscription payment succeeds
   - Checks first subscription quest

4. **Tip Quest**: `pages/api/webhooks/stripe.ts`
   - Triggers when user purchases coins (potential tip activity)
   - Checks first tip quest based on purchase amount

5. **Profile Completion**: Database trigger + `pages/api/process-quest-triggers.ts`
   - Database trigger detects profile updates
   - Background processor checks profile completion quest

## Quest Service Methods

### AutomatedQuestService Methods:
- `processLoginQuest(userId)`: Daily login quest
- `processPostCreationQuest(userId)`: First post and weekly post quests  
- `processProfileCompletionQuest(userId)`: Profile completion quest
- `processTipQuest(userId, amount)`: First tip quest
- `processSubscriptionQuest(userId)`: First subscription quest

### Key Features:
- **Non-blocking**: All quest processing is wrapped in try-catch blocks
- **Cooldown Respect**: Checks quest cooldowns before awarding
- **Progress Tracking**: Tracks quest progress and completion history
- **Ruby Distribution**: Automatically adds rubies to user profiles
- **Notifications**: Creates notifications for quest completions

## Background Processing

### Profile Quest Processing
To ensure profile completion quests are processed, you can either:

1. **Manual Processing**: Call the `/api/process-quest-triggers` endpoint periodically
2. **Cron Job**: Set up a cron job to call the endpoint every few minutes
3. **Vercel Cron**: Add to vercel.json:
```json
{
  "crons": [
    {
      "path": "/api/process-quest-triggers",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

## Admin Management

The quest system includes a full admin interface at `/admin` with:
- View all quests with filtering and search
- Create new quests with custom rewards and cooldowns
- Edit existing quest details and rewards
- Delete quests (with confirmation)
- Toggle quest active/inactive status
- Real-time quest statistics

## Testing

### Test Quest Completion:
1. **Login Quest**: Simply log in daily
2. **Post Quest**: Create and publish a post
3. **Profile Quest**: Update profile with display name, bio, avatar, profession
4. **Tip Quest**: Purchase coins (simulates tip activity)
5. **Subscription Quest**: Subscribe to a creator

### Verify Quest Awards:
- Check user's ruby balance in profile
- Look for quest completion notifications
- Verify quest completion history in admin panel

## Monitoring

### Quest System Health:
- Monitor quest completion rates in admin dashboard
- Check for failed quest processing in server logs
- Verify ruby balance updates are working correctly
- Test cooldown mechanisms are functioning

### Troubleshooting:
- Quest not completing: Check quest conditions in AutomatedQuestService
- Ruby not awarded: Verify database quest completion functions
- Cooldown issues: Check quest_user_progress table for timing
- Profile trigger not firing: Verify database trigger is installed

## Security Notes

- All quest processing is server-side to prevent manipulation
- Quest rewards are validated against quest definitions
- Cooldowns are enforced at the database level
- Ruby balances are updated atomically to prevent double-spending

The quest system is now fully operational and will automatically reward users for platform engagement!