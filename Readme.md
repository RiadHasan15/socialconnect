# Social Media Creator Monetization Platform
        
Project Name: Tip — Social Media + Creator Monetization Web App
Tech Stack:

Framework: Next.js (latest, App Router)

Styling: Tailwind CSS

Auth (placeholder): Dummy user session logic

Payment: Stripe (future-ready), dummy paywall logic for now

Data Layer: Use dummy JSON (no real DB)

Backend Ready: API routes using /app/api, ready for Supabase/Stripe

🔧 FUNCTIONAL STRUCTURE OVERVIEW
✅ Pages & Routes:
bash
Copy
Edit
/
├── Home (Feed)
├── /profile/[username]
├── /login
├── /signup
├── /messages
├── /leaderboard
├── /premium
├── /settings
├── /post/new
├── /api/* (placeholder endpoints)
🌍 HOMEPAGE (/)
Goal: Discover creators, posts, and locked features.
UI Sections:

Header/Navbar (Sticky)

Tip logo (top left)

Search bar

Links: Explore, Premium, Leaderboard, Messages

CTA Button: “+ Post”

User Avatar (dropdown: Profile, Settings, Logout)

Hero Feed (centered layout)

Cards of embedded or uploaded posts (videos or images)

Post types: uploaded video, uploaded image, embedded TikTok/YouTube/IG

Each post card includes:

Avatar + username + location

Tag: PRO or ELITE badge

Embed or media preview

Caption

💸 Tip Button (opens modal)

Emoji Reactions

If paywalled: overlay with “Unlock with PRO” or “Unlock with ELITE” message

Paywall Logic (dummy):

If currentUser.plan === 'free', show blur + lock icon

Button: “Upgrade to PRO” or “Upgrade to ELITE”

Filters

Buttons: All | Nearby 🌍 | Premium Only 🔒 | PRO Creators | ELITE Creators

PRO / ELITE Strip (Horizontal Carousel)

Scrollable row showing top PRO and ELITE creators

Badges over avatars

“Tip Now” or “View Profile” CTA

👤 PROFILE PAGE (/profile/[username])
Top Part: “Linktree-style header section”

Profile Banner + Avatar

Display name and @username

Location

“About Me” bio

Pronouns, interests

Row of social media links: Instagram, TikTok, YouTube, Twitter (open in new tab)

Optional: “Looking for” tag (Dating, Friends, Fans, etc.)

Follow / Message / Tip buttons

PRO or ELITE badge display

Main Profile Layout (Tabs):

Tabs: Posts | Photos | Premium | About

Post Grid:

Display uploaded & embedded content

Premium items blurred unless viewer is PRO/ELITE

About Tab:

Location

Joined date

Interests

Last seen (dummy)

💬 MESSAGES PAGE (/messages)
Dummy inbox UI

Chat bubbles per conversation

Lock icon if chatting is PRO/ELITE only (e.g., “Upgrade to PRO to message this user”)

Allow basic message sending if allowed

Dummy data (simulated conversation)

🏆 LEADERBOARD PAGE (/leaderboard)
Top earners this week

Table/List format:

Rank

Username

Tips Earned

Badge: PRO / ELITE

Dummy data in JSON

💎 PREMIUM PAGE (/premium)
Comparison grid:

Free vs PRO vs ELITE

Features:

Unlock premium content

Message anyone

Boost posts

Appear in “Top Creators” section

Get location-based discovery

Stripe Checkout placeholder buttons:

[Upgrade to PRO]

[Upgrade to ELITE]

🧾 POST PAGE (/post/new)
Upload:

Image

Video

Or paste TikTok, YouTube, Instagram embed link

Fields:

Title / Caption

Public or Premium toggle

Category tags (Music, Comedy, Fashion, etc.)

Submit = push to local JSON or simulated post list

🔒 PAYWALLS & ROLES
Plan Logic (Dummy User):
js
Copy
Edit
{
  username: "jackthecreator",
  plan: "free" | "pro" | "elite"
}
Lock Features Behind Plans:
Feature	Free	PRO	ELITE
View content	✅	✅	✅
View premium posts	🔒	✅	✅
Message creators	🔒	✅	✅
Appear in location search	🔒	✅	✅
Create premium content	🔒	✅	✅
Appear on homepage carousel	🔒	🔒	✅

🧪 DUMMY DATA STRUCTURE
users.json
json
Copy
Edit
[
  {
    "id": 1,
    "username": "creatorqueen",
    "displayName": "Creator Queen",
    "location": "Los Angeles, CA",
    "bio": "Artist | Dreamer | Hustler",
    "plan": "elite",
    "socialLinks": {
      "instagram": "https://instagram.com/creatorqueen",
      "tiktok": "https://tiktok.com/@creatorqueen",
      "youtube": "https://youtube.com/@creatorqueen"
    },
    "avatarUrl": "/avatars/queen.jpg"
  }
]
posts.json
json
Copy
Edit
[
  {
    "id": "p1",
    "userId": 1,
    "type": "upload", // or "embed"
    "mediaUrl": "/uploads/vid1.mp4", // or TikTok embed URL
    "isPremium": true,
    "caption": "Behind the scenes of my shoot",
    "timestamp": "2025-06-23T12:00:00Z"
  }
]
🛠 FILES & STRUCTURE (MINIMAL MVP VERSION)
bash
Copy
Edit
/app
  /api (placeholder)
  /profile/[username]/page.tsx
  /messages/page.tsx
  /leaderboard/page.tsx
  /premium/page.tsx
  /post/new/page.tsx
  /page.tsx (homepage)
  /layout.tsx (global layout)

public/
  /uploads
  /avatars
  /icons

utils/
  auth.ts (dummy currentUser)
  plans.ts (paywall utils)

data/
  users.json
  posts.json
⚡ KEY UX NOTES
All content is available to browse — premium requires unlock.

Guest tipping = possible via modal (simulate for now).

Linktree-style layout only in profile header — not the full page.

Stripe / Supabase to be integrated later, but files and logic should be modular for swap-in.

for the layout think yubo

Built with Combini.

# How to use

1. Import global.css to set up the css variables and basic styles.
2. Import the components into your react codebase.
