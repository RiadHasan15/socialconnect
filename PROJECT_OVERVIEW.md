# Project Overview

## What is This Project?
A Next.js-based social media and creator monetization platform prototype, using dummy data and placeholder logic for rapid prototyping and UI/UX demonstration.

## Tech Stack
- **Framework:** Next.js (App Router)
- **Styling:** Tailwind CSS, custom CSS modules, Combini
- **Auth:** Dummy session logic (no real authentication)
- **Payments:** Stripe-ready, but dummy paywall logic for now
- **Data:** Dummy JSON files (no real database)
- **API:** Placeholder endpoints, ready for future backend integration

---

# Directory Structure

## 1. Pages (`/pages`)
- **Home:** Feed of posts, discover creators
- **Profile:** `/profile/[username]` — Linktree-style header, tabs for posts, about, premium, etc.
- **Messages:** Dummy inbox and chat UI
- **Leaderboard:** Top earners, dummy data
- **Premium:** Feature comparison, dummy upgrade buttons
- **Settings, Shop, Wallet, Explore, Admin:** Various user and admin pages, mostly UI with dummy logic
- **Post New:** Upload or embed content, dummy submit

## 2. Components (`/components`)
- **UI Components:** Buttons, Modals, Carousels, Cards, Tables, etc.
- **Profile & Post Components:** ProfileHeader, ProfileTabs, PostCard, CreatorCarousel, etc.
- **Admin Components:** Admin tables, stats cards, transaction logs
- **Utility Components:** ChatWindow, MessageList, TipModal, etc.

## 3. Helpers (`/helpers`)
- **Hooks:** useAuth, useProfile, useMessages, useDebounce, useIsMobile, useMediaQuery
- **Utils:** UserPlanUtils (paywall logic), profileApi (dummy API logic)
- **Types:** TypeScript types for users, posts, etc.

## 4. Endpoints (`/endpoints`)
- **Messages:** Dummy GET/POST endpoints for conversations and message lists
- **Profile:** Dummy GET endpoint for user profile data

## 5. Styles
- **global.css:** Global styles and CSS variables
- **Component-level CSS modules:** Each component/page has its own `.module.css`

---

# Dummy Data

## User Data Example (`users.json`)
```json
[
  {
    "id": 1,
    "username": "creatorqueen",
    "displayName": "Creator Queen",
    "location": "Los Angeles, CA",
    "bio": "Artist | Dreamer | Hustler",
    "plan": "elite",
    "socialLinks": {
      "instagram": "...",
      "tiktok": "...",
      "youtube": "..."
    },
    "avatarUrl": "/avatars/queen.jpg"
  }
]
```

## Post Data Example (`posts.json`)
```json
[
  {
    "id": "p1",
    "userId": 1,
    "type": "upload",
    "mediaUrl": "/uploads/vid1.mp4",
    "isPremium": true,
    "caption": "Behind the scenes of my shoot",
    "timestamp": "2025-06-23T12:00:00Z"
  }
]
```

---

# Dummy Logic

- **Auth:** Hardcoded user session, no real login/signup
- **Paywalls:** UI checks user's plan (`free`, `pro`, `elite`) and blurs/locks content accordingly
- **Messaging:** Simulated conversations, no real-time or backend
- **Payments:** Stripe logic is stubbed, no real transactions
- **APIs:** Endpoints return static/dummy data

---

# How to Use

1. Import `global.css` for base styles.
2. Use components in your React codebase.
3. All data is dummy — nothing is persisted or real.

---

# For Developers

- **To add new features:** Follow the modular structure, use dummy data for now.
- **To swap in real backend:** Replace dummy endpoints and JSON with real API/database logic.
- **To style:** Use Tailwind, CSS modules, or Combini as needed. 