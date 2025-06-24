# SocialConnect - Tip Project TODO List

## 🎯 Project Analysis & Completion Roadmap

### Current Status
- ✅ Login/Register pages created with stunning Gen Z design
- ✅ Basic mock authentication (login/logout/user state)
- ✅ AppLayout with conditional nav (shows login/signup when not authenticated)
- ✅ Admin credentials: admin@tip.com / admin123
- ✅ Demo credentials: demo@tip.com / password123
- ⚠️ Many components missing auth functions causing errors

---

## 🎨 Phase 0.5: Frontend Cleanup & UI Fixes (PRIORITY)

### 0.5.1 UI Components Audit & Fixes
- [ ] Review all existing components for visual consistency
- [ ] Fix any broken layouts or styling issues
- [ ] Ensure all components properly use CSS modules
- [ ] Fix typography hierarchy and spacing
- [ ] Remove any placeholder content or "Lorem ipsum"

### 0.5.2 Design System Consistency
- [ ] Audit color usage across all components
- [ ] Ensure consistent button styles and states
- [ ] Standardize form field appearances
- [ ] Fix any misaligned elements or spacing issues
- [ ] Ensure proper dark mode implementation

### 0.5.3 Responsive Design Fixes
- [ ] Test mobile responsiveness on all existing components
- [ ] Fix any mobile layout breaking issues
- [ ] Ensure touch targets are properly sized
- [ ] Test tablet breakpoints
- [ ] Fix any overflow or scrolling issues

### 0.5.4 Animation & Interaction Polish
- [ ] Review and fix any broken animations
- [ ] Ensure smooth transitions between states
- [ ] Fix hover effects and focus states
- [ ] Test loading states and spinners
- [ ] Polish micro-interactions

### 0.5.5 CSS Cleanup
- [ ] Remove unused CSS classes
- [ ] Consolidate duplicate styles
- [ ] Optimize CSS custom properties usage
- [ ] Fix any CSS specificity issues
- [ ] Ensure consistent naming conventions

---

## 🔧 Phase 1: Fix Authentication & Core Functionality

### 1.1 Complete Mock Authentication System
- [ ] Add missing auth functions to prevent component errors:
  - [ ] `subscribeToCreator()`
  - [ ] `unsubscribeFromCreator()`
  - [ ] `spendCoins()`
  - [ ] `addCoins()`
  - [ ] `updateCreatorPricing()`
  - [ ] `isAuthenticated` boolean
  - [ ] `isLoading` state
- [ ] Add mock user data structure with all required fields
- [ ] Integrate Google authentication
- [ ] Integrate Facebook authentication
- [ ] Connect authentication to Supabase
- [ ] Test all existing components work without errors
- [ ] Integrate real verification upload and admin review with Supabase (replace mock logic)

### 1.2 Fix Register Page Functionality
- [ ] Connect register form to auth system
- [ ] Add mock registration logic
- [ ] Add age validation (under 18 handling)
- [ ] Test form validation and submission

---

## 🏠 Phase 2: Core Pages & Navigation

### 2.1 Landing Page (/) 
- ✅ CTA buttons link to register page
- [ ] Ensure all sections display correctly
- [ ] Add smooth scrolling between sections
- [ ] Test responsive design

### 2.2 Feed Page (/feed)
- [ ] Check if page loads correctly
- [ ] Ensure PostCard components work
- [ ] Add mock posts data if missing
- [ ] Test infinite scroll or pagination

### 2.3 Essential Pages Audit
- [ ] `/explore` - Test functionality
- [ ] `/premium` - Test page loads
- [ ] `/shop` - Check coin system integration
- [ ] `/messages` - Test chat functionality
- [ ] `/profile/[username]` - Test profile views
- [ ] `/settings` - Test user settings
- [ ] `/admin` - Test admin dashboard (admin only)

### 2.5.1 Follow/Unfollow UI & Logic
- [ ] Design and implement the Follow/Unfollow button on user profile pages
- [ ] Show follower/following counts on profile
- [ ] Add optimistic UI updates for follow/unfollow actions

### 2.5.2 Backend & Supabase Integration
- [ ] Design Supabase table for follows (id, follower_id, following_id, created_at)
- [ ] Integrate follow/unfollow API endpoints with Supabase
- [ ] Fetch and display follower/following counts from Supabase
- [ ] Add real-time updates for follow status (optional)

### 2.5.3 Testing & Polish
- [ ] Test follow/unfollow flow across users
- [ ] Ensure correct state for own profile (no follow button)
- [ ] Add notifications for new followers (optional)

---

## 💎 Phase 3: Premium Features & UI Polish

### 3.1 Subscription System
- [ ] Mock subscription logic for creators
- [ ] Premium content locks/unlocks
- [ ] Subscription pricing display
- [ ] Payment flow simulation

### 3.2 Tipping System
- [ ] TipModal functionality
- [ ] Coin balance management
- [ ] Tip transaction history
- [ ] Creator earnings display

### 3.3 Creator Features
- [ ] Creator dashboard
- [ ] Content creation flow (/post/new)
- [ ] Revenue analytics
- [ ] Subscriber management

### 3.3.1 Enhanced Post Creation System
- [ ] Create comprehensive post creation modal/page
- [ ] Rich text editor with formatting options (bold, italic, links)
- [ ] Caption/description field with character limit
- [ ] Media upload functionality (images AND videos)
- [ ] Support multiple file formats (JPG, PNG, WebP, MP4, MOV, AVI)
- [ ] Drag & drop media upload with preview
- [ ] Video thumbnail generation and preview
- [ ] Image/video editing tools (crop, filter, resize)
- [ ] Media arrangement and reordering
- [ ] Post privacy settings (Free vs Premium content)
- [ ] Hashtag suggestions and trending tags
- [ ] Location tagging (optional)
- [ ] Post scheduling for future publication
- [ ] Draft saving functionality
- [ ] Preview post before publishing
- [ ] Integration with profile images (embed existing profile images)
- [ ] Cross-posting options to social media platforms

### 3.8 TipSnaps (Vertical Video Feature)
- [ ] Create TipSnaps upload page/modal for vertical videos
- [ ] Support direct video file uploads (MP4, MOV, etc.)
- [ ] Add URL import from TikTok, Instagram Reels, YouTube Shorts
- [ ] Video processing and format validation (vertical aspect ratio)
- [ ] TipSnaps feed page with infinite scroll
- [ ] Video player with touch controls (pause/play, swipe navigation)
- [ ] Share TipSnaps to other platforms
- [ ] Creator attribution and profile links on TipSnaps

### 3.8.1 TipSnaps Interaction Features
- [ ] Implement like functionality on TipSnaps (toggle like/unlike)
- [ ] Add like counter with real-time updates
- [ ] Create comment system for TipSnaps
- [ ] Comment threading and replies support
- [ ] Real-time comment updates and notifications
- [ ] Implement tip functionality on TipSnaps
- [ ] Tip amount selection (predefined amounts + custom)
- [ ] Tip confirmation modal with message option
- [ ] Display tip counter and recent tippers
- [ ] Tip notification system for creators
- [ ] Comment moderation tools for creators
- [ ] Report inappropriate comments/content
- [ ] Like/comment/tip history tracking for users

### 3.9 TipSnaps Feed Prioritization System
- [ ] Implement tier-based content prioritization algorithm
- [ ] Elite tier TipSnaps appear first in feed
- [ ] Pro tier TipSnaps appear second in feed
- [ ] Free user TipSnaps appear only if no Elite/Pro content available
- [ ] Add "Boost TipSnap" feature for paid promotion
- [ ] Display tier badges on TipSnaps (Elite/Pro indicators)
- [ ] Analytics for TipSnap performance by tier
- [ ] Notification system for TipSnap engagement

### 3.10 TipHighlights (Profile Video Feature - Pro/Elite Only)
- [ ] Create TipHighlights section on user profile pages
- [ ] Restrict TipHighlights to Pro and Elite members only
- [ ] Horizontal scrolling layout similar to TipSnaps
- [ ] Video upload functionality for profile highlights
- [ ] Support direct video file uploads (MP4, MOV, etc.)
- [ ] Add URL import from TikTok, Instagram Reels, YouTube Shorts
- [ ] Video processing and format validation (vertical aspect ratio)
- [ ] Highlight categories/collections (e.g., "Best Moments", "Behind the Scenes")
- [ ] Pin/unpin highlights functionality
- [ ] Reorder highlights with drag and drop
- [ ] Highlight analytics (views, engagement)
- [ ] Modal video player for highlights
- [ ] Share highlights to social media

### 3.10.1 TipHighlights Interaction Features
- [ ] Implement like functionality on TipHighlights
- [ ] Add comment system for TipHighlights
- [ ] Implement tip functionality on TipHighlights
- [ ] View counter and engagement stats
- [ ] Creator-only highlight management tools
- [ ] Hide/show highlights from profile visitors
- [ ] Highlight expiration dates (optional)
- [ ] Cross-promote highlights in TipSnaps feed

### 3.11 Profile Images Gallery (Tier-Based Limits)
- [ ] Create profile images section above TipHighlights
- [ ] Circular image layout similar to highlights design
- [ ] Implement tier-based image limits (Free: 5, Pro/Elite: unlimited)
- [ ] Add image upload functionality for profile gallery
- [ ] Support direct image file uploads (JPG, PNG, WebP)
- [ ] Image processing and optimization (compression, resizing)
- [ ] Add "Create Post" button integration from profile images
- [ ] Implement drag and drop image reordering
- [ ] Add image deletion and management tools
- [ ] Modal image viewer with navigation
- [ ] Image analytics (views, engagement)
- [ ] Bulk image operations (select multiple, delete)

### 3.11.1 Profile Image Upload & Highlight Toggle (Pro/Elite)
- [ ] Create dedicated image upload modal for profile images section
- [ ] File picker with drag & drop support (JPG, PNG, WebP only)
- [ ] Image preview before upload with cropping tools
- [ ] Automatic resize to optimal dimensions for circular display
- [ ] Image compression and optimization on upload
- [ ] Upload progress indicator and error handling
- [ ] Pro/Elite members get toggle option: "Add to Highlights"
- [ ] When toggled, uploaded image automatically creates a TipHighlight
- [ ] Highlight categorization options (Best Moments, Behind Scenes, etc.)
- [ ] Option to pin new highlight immediately
- [ ] Validation: ensure user hasn't exceeded tier limits
- [ ] Success message with options to view or create post

### 3.12 Last Seen & Activity Status
- [ ] Add real-time last seen tracking
- [ ] Implement smart time formatting ("just now", "5m ago", "2h ago", "yesterday")
- [ ] Display last seen on profile pages
- [ ] Add online status indicators (green dot for active)
- [ ] Privacy settings for last seen visibility
- [ ] Activity status in messaging interface
- [ ] Last seen in conversation lists
- [ ] Timezone-aware last seen calculations

### 3.13 Profile Images vs Posts: User Flow Clarification
- [ ] **Profile Images Section**: Dedicated for profile gallery images only
  - [ ] "Add Photo" button → Opens image upload modal (images only)
  - [ ] Circular thumbnail display in profile images section
  - [ ] Pro/Elite: Toggle "Add to Highlights" during upload
  - [ ] Images appear immediately in profile images gallery
  - [ ] View counter and featured star system
- [ ] **Create Post Button**: Comprehensive content creation
  - [ ] "Create Post" button → Opens full post creation interface
  - [ ] Rich text caption + multiple media upload (images & videos)
  - [ ] Posts appear in Free/Premium posts tabs
  - [ ] Full social media style posting with engagement features
- [ ] **Clear User Experience**:
  - [ ] Profile images = Personal photo gallery (Instagram profile grid style)
  - [ ] Posts = Social media content with captions (Instagram feed style)
  - [ ] Separate workflows prevent user confusion
  - [ ] Different storage and display systems

### 3.4 Subscription Sales & Discounts
- [ ] Add subscription sale settings in creator settings page
- [ ] Allow creators to set monthly discounts on their subscriptions
- [ ] Display sale prices with original price crossed out
- [ ] Add sale countdown timers for limited-time offers
- [ ] Show sale badges on creator profiles
- [ ] Add sale notifications to subscribers/followers

### 3.5 Profile Customization System
- [ ] Add banner upload functionality for creators
- [ ] Create banner template gallery for free users
- [ ] Add "Tip" watermark overlay for free user banners
- [ ] Premium users can upload custom banners without watermark
- [ ] Add banner cropping/resizing tools
- [ ] Profile theme color customization
- [ ] Custom bio formatting options

### 3.5.1 Paywall System
- [ ] Implement paywall logic for premium/locked content
- [ ] UI for locked content (blur, overlay, CTA)
- [ ] Unlock flow for subscribers/tippers
- [ ] Test paywall on posts, media, and profile sections
- [ ] Analytics for paywall conversion

### 3.6 Stripe Connect Payment Processing
- [ ] Set up Stripe Connect for creator payouts
- [ ] Integrate Stripe Connect onboarding flow for creators
- [ ] Add creator payout dashboard and settings
- [ ] Implement automatic payout scheduling (weekly/monthly)
- [ ] Add manual payout requests for creators
- [ ] Handle Stripe Connect webhooks for payment events
- [ ] Add payment processing for subscriptions via Stripe
- [ ] Implement coin purchase system with Stripe payments
- [ ] Add transaction fees and platform commission handling
- [ ] Tax documentation and 1099 generation for creators
- [ ] Payment dispute and refund handling
- [ ] Multi-currency support for international creators

### 3.7 Withdrawal Limitations by User Tier
- [ ] Implement withdrawal limits for free users (e.g., $50/month, weekly limits)
- [ ] Add minimum withdrawal thresholds for free users
- [ ] Pro tier gets unlimited withdrawals with lower fees
- [ ] Elite tier gets unlimited withdrawals with no fees
- [ ] Display withdrawal limits and remaining quota in creator dashboard
- [ ] Add upgrade prompts when free users hit withdrawal limits
- [ ] Track withdrawal history and enforce limits via database
- [ ] Add notifications when approaching withdrawal limits

---

## 🎨 Phase 4: UI/UX Enhancements

### 4.1 Design System Consistency
- [ ] Ensure all components use theme variables
- [ ] Dark mode compatibility across all pages
- [ ] Mobile responsiveness testing
- [ ] Loading states and animations

### 4.2 Form Improvements
- [ ] Add form loading states
- [ ] Improve error handling UI
- [ ] Add success messages
- [ ] Form auto-save for long forms

### 4.3 Mobile App-Like Experience
- [ ] Implement native app-like navigation with bottom tab bar
- [ ] Add touch gestures (swipe, pull-to-refresh, etc.)
- [ ] Implement haptic feedback for interactions
- [ ] Add smooth page transitions and animations
- [ ] Design full-screen mobile layouts (no browser chrome feeling)
- [ ] Implement mobile-first responsive breakpoints
- [ ] Add mobile-specific UI patterns (cards, sheets, modals)
- [ ] Optimize touch targets for finger navigation
- [ ] Add loading skeletons and micro-interactions
- [ ] Implement native-like scrolling behavior
- [ ] Add mobile status bar styling and PWA capabilities
- [ ] Design thumb-friendly button placement
- [ ] Add swipe gestures for navigation and actions
- [ ] Implement mobile keyboard optimizations
- [ ] Add mobile-specific error states and empty states

---

## 🔍 Phase 5: Testing & Bug Fixes

### 5.1 Authentication Flow Testing
- [ ] Test login/logout flow
- [ ] Test registration flow
- [ ] Test admin vs regular user experience
- [ ] Test persistence across browser refreshes

### 5.2 Navigation Testing
- [ ] Test all nav links work
- [ ] Test protected routes (admin only)
- [ ] Test breadcrumbs and back navigation
- [ ] Test mobile menu functionality

### 5.3 Component Integration Testing
- [ ] Test all major components render
- [ ] Test inter-component communication
- [ ] Test error boundaries
- [ ] Performance testing

---

## 🚀 Phase 6: Final Polish & Deployment Prep

### 6.1 Performance Optimization
- [ ] Image optimization
- [ ] Code splitting
- [ ] Bundle size optimization
- [ ] Loading performance

### 6.2 SEO & Accessibility
- [ ] Meta tags and descriptions
- [ ] Alt texts for images
- [ ] Keyboard navigation
- [ ] Screen reader compatibility

### 6.3 Documentation
- [ ] Update README.md
- [ ] Document authentication flow
- [ ] Component usage guide
- [ ] Deployment instructions

---

## 🎯 Immediate Next Steps (Priority Order)
1. **Frontend UI Cleanup** - Fix visual issues and ensure consistency (Phase 0.5)
2. **Fix authentication errors** - Add missing functions to prevent crashes
3. **Test register page** - Make sure sign-up flow works
4. **Audit core pages** - Ensure /feed, /explore, etc. load without errors
5. **Complete tipping system** - Core feature of the app
6. **Polish user experience** - Smooth flows and good UX

---

## 📝 Notes
- Focus on getting basic functionality working before advanced features
- Test each phase thoroughly before moving to the next
- Keep the Gen Z aesthetic and modern design throughout
- Prioritize user experience and smooth flows

---

## 🗄️ Supabase Integration (Database & Realtime)

### Messaging System
- [ ] Design Supabase tables for:
  - [ ] `users` (if not already present)
  - [ ] `conversations` (tracks conversation between two users)
    - Fields: id, participant1_id, participant2_id, last_message_id, created_at, updated_at
  - [ ] `messages`
    - Fields: id, conversation_id, sender_id, content, created_at, read_at, attachments (optional)
- [ ] Integrate message sending with Supabase (store messages in DB)
- [ ] Integrate conversation listing with Supabase (fetch user's conversations)
- [ ] Integrate conversation fetching (fetch all messages in a conversation)
- [ ] Add real-time updates for new messages (Supabase subscriptions)
- [ ] Add push notification support for new messages (optional/phase 2)

### Enhanced Messaging UI/UX (BBM/Instagram DMs Style)
- [ ] Redesign conversation list with modern chat interface
- [ ] Add user avatars and online status indicators
- [ ] Implement message bubbles with rounded corners and colors
- [ ] Add message status indicators (sent, delivered, read)
- [ ] Design typing indicators with animated dots
- [ ] Add message timestamps with smart formatting
- [ ] Implement swipe gestures for message actions
- [ ] Add photo/video sharing with preview thumbnails
- [ ] Design message reactions with emoji picker
- [ ] Add voice message recording and playback
- [ ] Implement message search and filtering
- [ ] Add conversation pinning and archiving
- [ ] Design group chat capabilities
- [ ] Add message forwarding and reply features
- [ ] Implement message encryption indicators
- [ ] Add dark mode support for messaging
- [ ] Design chat backgrounds and themes
- [ ] Add GIF and sticker support
- [ ] Implement message scheduling
- [ ] Add chat export functionality

### Other Core Features to Add to Supabase
- [ ] User profiles (if not already in Supabase)
  - Fields: id, username, displayName, avatarUrl, bio, profession, is18ContentCreator, badges, etc.
- [ ] Creator subscriptions
  - Fields: id, user_id, creator_id, status, started_at, ended_at, plan, etc.
- [ ] Tipping/coin transactions
  - Fields: id, sender_id, recipient_id, amount, message_id (optional), created_at
- [ ] Posts/content
  - Fields: id, user_id, content, media_url, created_at, is_premium, etc.
- [ ] Admin/creator verification requests
  - Fields: id, user_id, status (pending/approved/denied), submitted_at, reviewed_at, reviewer_id, etc.
- [ ] Creator pricing/plans
  - Fields: id, creator_id, price, tier, description, etc.
- [ ] Subscription sales/discounts
  - Fields: id, creator_id, original_price, sale_price, discount_percentage, start_date, end_date, active, created_at
- [ ] Profile customizations
  - Fields: id, user_id, banner_url, banner_template_id, theme_color, custom_bio_html, created_at, updated_at
- [ ] Banner templates (for free users)
  - Fields: id, name, preview_url, template_data, category, is_active
- [ ] Creator payouts (Stripe Connect)
  - Fields: id, creator_id, stripe_account_id, amount, status, payout_date, stripe_payout_id, created_at
- [ ] Payment transactions
  - Fields: id, payer_id, recipient_id, amount, type (tip/subscription/coin_purchase), stripe_payment_intent_id, platform_fee, status, created_at
- [ ] Withdrawal limits tracking
  - Fields: id, creator_id, period_start, period_end, total_withdrawn, limit_amount, tier (free/pro/elite), created_at
- [ ] TipSnaps videos
  - Fields: id, creator_id, title, description, video_url, thumbnail_url, source_platform, source_url, duration, aspect_ratio, views, likes, tips_received, created_at
- [ ] TipSnaps interactions
  - Fields: id, tipsnap_id, user_id, type (like/comment/tip), content, amount (for tips), created_at
- [ ] TipSnap comments
  - Fields: id, tipsnap_id, user_id, content, parent_comment_id (for replies), likes, created_at, updated_at
- [ ] TipSnap likes
  - Fields: id, tipsnap_id, user_id, created_at
- [ ] TipSnap tips
  - Fields: id, tipsnap_id, sender_id, recipient_id, amount, message, stripe_payment_intent_id, created_at
- [ ] TipHighlights videos (Pro/Elite only)
  - Fields: id, creator_id, title, description, video_url, thumbnail_url, source_platform, source_url, duration, aspect_ratio, views, likes, tips_received, category, is_pinned, display_order, expires_at, created_at
- [ ] TipHighlight comments
  - Fields: id, tiphighlight_id, user_id, content, parent_comment_id, likes, created_at, updated_at
- [ ] TipHighlight likes
  - Fields: id, tiphighlight_id, user_id, created_at
- [ ] TipHighlight tips
  - Fields: id, tiphighlight_id, sender_id, recipient_id, amount, message, stripe_payment_intent_id, created_at
- [ ] Profile images gallery
  - Fields: id, user_id, image_url, display_order, uploaded_at, views, is_featured, is_highlight
- [ ] User activity tracking
  - Fields: id, user_id, last_seen, is_online, activity_type, created_at
- [ ] Posts with multimedia content
  - Fields: id, user_id, caption, content_text, media_urls, media_types, is_premium, location, hashtags, scheduled_at, created_at, updated_at
- [ ] Post media attachments
  - Fields: id, post_id, media_url, media_type (image/video), file_size, dimensions, duration (for videos), display_order
- [ ] Post drafts
  - Fields: id, user_id, draft_content, media_urls, is_scheduled, scheduled_for, created_at, updated_at
- [ ] Notifications (for tips, messages, approvals, etc.)
  - Fields: id, user_id, type, content, read_at, created_at

### General
- [ ] Set up Supabase Row Level Security (RLS) for privacy and access control
- [ ] Add Supabase triggers/functions for notifications, analytics, etc.
- [ ] Migrate all mock logic to Supabase-backed logic (auth, registration, messaging, tipping, etc.) 