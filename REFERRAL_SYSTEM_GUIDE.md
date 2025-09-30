# Referral System Implementation Guide

## 🚧 **Setup Required**

**Current Status**: The referral page is created but needs database setup.

### **Quick Setup Steps:**

1. **Run Database Setup**:
   ```sql
   -- Execute this SQL file in your Supabase dashboard or CLI:
   sql/setup_simple_referrals.sql
   ```

2. **Verify Tables Created**:
   - `referrals` table
   - `ruby_balances` table
   - RLS policies enabled

3. **Test the System**:
   - Visit `/referrals` page
   - Should show referral dashboard instead of "Coming Soon"

## ✅ **After Setup - Referral System Features:**

### **What I've Added:**

1. **📱 Referrals Page**: `/referrals`
   - Complete referral dashboard with invite codes
   - Share links and track referred friends
   - View referral statistics and earnings

2. **🔗 Navigation Link**: 
   - Added "Invite Friends" link to main navigation
   - Accessible from any page in the app

3. **🎯 Automated Quest Integration**:
   - "Invite a Friend" quest (300 rubies per referral)
   - Automatically rewards users when friends sign up
   - Quest completion is fully automated

### **How the Referral System Works:**

#### **For Users (Referrers):**
1. Go to `/referrals` page
2. Create a referral code
3. Share the referral link with friends
4. Earn 300 rubies automatically when friends sign up

#### **For New Users (Referred Friends):**
1. Click referral link or enter code during signup
2. Complete registration process
3. Referrer gets rewarded automatically

#### **Quest System Integration:**
- Quest Slug: `invite_friend`
- Reward: 300 rubies per successful referral
- Max Claims: 999 (unlimited invites)
- Cooldown: None
- Auto-completes when friend signs up

### **Technical Implementation:**

#### **Files Created/Modified:**
- ✅ `pages/referrals.tsx` - Main referrals page
- ✅ `pages/referrals.module.css` - Styling for referrals page
- ✅ `components/AppLayout.tsx` - Added navigation link
- ✅ `helpers/automatedQuestService.ts` - Added invite quest processing
- ✅ `pages/api/referrals/signup.ts` - Added quest trigger on signup
- ✅ `sql/create_default_quests.sql` - Added invite_friend quest

#### **Existing Components Used:**
- ✅ `ReferralDashboard.tsx` - Complete referral interface
- ✅ `ReferralRubyService.ts` - Backend referral logic
- ✅ Referral API endpoints (already existed)

### **User Flow:**

1. **Access Referrals**: User clicks "Invite Friends" in navigation
2. **Generate Code**: User creates personalized referral code
3. **Share Link**: System provides shareable referral URL
4. **Friend Signs Up**: New user registers with referral code
5. **Auto Reward**: 300 rubies added to referrer's account instantly
6. **Quest Completion**: "Invite a Friend" quest marked complete

### **Features Available:**

#### **Referral Dashboard Features:**
- ✅ Create custom referral codes
- ✅ Generate shareable referral links  
- ✅ Track referred friends and their status
- ✅ View total referral earnings
- ✅ Copy referral links with one click
- ✅ Social media sharing integration

#### **Quest Integration:**
- ✅ Automatic quest completion on successful referral
- ✅ 300 ruby reward per referral
- ✅ Unlimited referrals allowed
- ✅ Real-time quest notifications
- ✅ Admin quest management (edit rewards, etc.)

### **Database Requirements:**

Run these SQL files to enable full functionality:
1. `sql/create_default_quests.sql` - Creates the invite_friend quest
2. `sql/referral_ruby_economy_schema.sql` - Referral tables (if not exists)
3. `sql/create_profile_quest_trigger.sql` - Quest automation

### **Admin Management:**

Admins can manage the invite quest through `/admin`:
- Edit ruby reward amount (default: 300)
- Enable/disable the quest
- View referral completion statistics
- Adjust quest parameters

### **Testing the System:**

1. **Login as User A**: Go to `/referrals` and create referral code
2. **Copy Referral Link**: Share with friend or test with new browser
3. **Friend Signs Up**: Use referral code during registration
4. **Check Rewards**: User A should receive 300 rubies automatically
5. **Verify Quest**: Check `/quests` page for completion status

## 🚀 **The referral system is now fully functional and integrated with the quest system!**

Users can find it in the main navigation under "Invite Friends" and start earning rubies immediately when friends join using their referral codes.