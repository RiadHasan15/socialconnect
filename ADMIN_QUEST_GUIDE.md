# How to Add New Quests in Admin Panel

## Step-by-Step Guide

### 1. Access Quest Management
1. Go to your admin panel at `/admin`
2. Click on the **"Quest Management"** tab (with the 💎 gem icon)

### 2. Create a New Quest
1. Click the **"+ Add New Quest"** button
2. Fill out the quest form with these fields:

#### Required Fields:
- **Slug**: Unique identifier (e.g., `daily_comment`, `weekly_likes`)
  - Use lowercase, no spaces, underscores or hyphens only
  - Must be unique across all quests
  
- **Title**: Display name (e.g., "Daily Comment", "Weekly Likes Master")
  - This is what users see on the quest page
  
- **Description**: What the user needs to do (e.g., "Leave a comment on any post today")
  - Clear instructions for users
  
- **Ruby Reward**: Number of rubies to award (e.g., 25, 100, 500)
  - Whole numbers only

#### Settings:
- **Active**: Toggle to enable/disable the quest
  - Only active quests appear to users
  
- **Max Claims**: How many times a user can complete this quest (e.g., 1 for one-time, 999 for unlimited)
  - Use 1 for one-time quests like "First Comment"
  - Use 999+ for repeatable quests
  
- **Cooldown (seconds)**: Time between completions
  - 0 = No cooldown
  - 86400 = 24 hours (daily)
  - 604800 = 7 days (weekly)
  - 2592000 = 30 days (monthly)

#### Optional:
- **Start Date/Time**: When quest becomes available
- **End Date/Time**: When quest expires (leave blank for permanent)

### 3. Quest Types You Can Create

#### Manual Quests (Users click "Complete Quest" button):
- **Social Media Follow**: "Follow us on Instagram"
- **Profile Setup**: "Add a profile banner"
- **Community Join**: "Join our Discord server"
- **Survey/Feedback**: "Complete the user feedback survey"

#### Automatic Quests (Trigger automatically):
For automatic quests, you need to add code triggers. The system already supports:
- **Login quests**: Trigger on user login
- **Post quests**: Trigger when user creates posts  
- **Profile quests**: Trigger when user updates profile
- **Tip quests**: Trigger when user sends tips
- **Subscription quests**: Trigger when user subscribes

### 4. Save and Test
1. Click **"Create Quest"** to save
2. The quest will appear in the quest list
3. Test by visiting `/quests` page as a regular user

### 5. Managing Existing Quests
- **Edit**: Click the edit (✏️) button to modify quest details
- **Toggle Active**: Click the eye (👁️) button to enable/disable
- **Delete**: Click the trash (🗑️) button to permanently remove
- **View Stats**: See completion rates and user engagement

## Common Quest Ideas

### One-Time Quests:
```
Slug: welcome_bonus
Title: Welcome Bonus
Description: Welcome to SocialConnect! Claim your starter rubies!
Reward: 100 rubies
Max Claims: 1
Cooldown: 0
```

### Daily Quests:
```
Slug: daily_visit
Title: Daily Visitor
Description: Visit the platform every day to stay engaged!
Reward: 25 rubies
Max Claims: 999
Cooldown: 86400 (24 hours)
```

### Weekly Quests:
```
Slug: weekly_engagement
Title: Weekly Engagement Master
Description: Be active on the platform for 7 days this week!
Reward: 200 rubies
Max Claims: 999
Cooldown: 604800 (7 days)
```

### Social Media Quests:
```
Slug: follow_instagram
Title: Follow Our Instagram
Description: Follow @socialconnect on Instagram for platform updates!
Reward: 50 rubies
Max Claims: 1
Cooldown: 0
```

## Important Notes

### Automatic vs Manual Quests:
- **Manual quests**: Users click "Complete Quest" button (good for external actions)
- **Automatic quests**: Trigger on platform actions (good for engagement)

### Slug Best Practices:
- Keep them descriptive but short
- Use underscores instead of spaces
- Examples: `first_post`, `daily_login`, `profile_complete`, `follow_twitter`

### Ruby Reward Guidelines:
- Small daily tasks: 10-50 rubies
- Weekly tasks: 100-200 rubies  
- One-time achievements: 50-500 rubies
- Major milestones: 500+ rubies

### Testing New Quests:
1. Create quest with small ruby reward first
2. Test completion as regular user
3. Verify rubies are awarded correctly
4. Adjust reward amount if needed

The quest system is fully functional through the admin panel - no coding required for basic quest creation!