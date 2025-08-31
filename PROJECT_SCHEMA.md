# Supabase SQL Schema (Actual Database Structure)

---

## 1. User Accounts & Profiles

Based on the actual `profiles` table in the database with real column names.

```sql
-- PROFILES TABLE (actual structure from database)
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  username text,
  display_name text,
  avatar_url text,
  date_of_birth date,
  profession text,
  is_18_content_creator boolean default false,
  created_at timestamptz default now(),
  plan text default 'free', -- 'free', 'pro', 'elite'
  bio text,
  location text,
  banner_url text,
  is_creator boolean default false,
  is_admin boolean default false,
  monthly_subscription_price numeric,
  subscription_revenue numeric default 0,
  coin_balance integer default 0,
  creator_mode_status text default 'off',
  social_links jsonb, -- stores Instagram, TikTok, etc. as JSON object
  interests text[], -- array of user interests
  joined_date timestamptz default now()
);
```

---

## 2. Posts & Content

The `posts` table exists but is currently empty. Structure needs to be determined when posts are created.

```sql
-- POSTS TABLE (exists, structure to be confirmed)
create table posts (
  id bigserial primary key
  -- Additional columns structure TBD based on actual usage
);
```

---

## 3. Messaging System

The `messages` and `conversations` tables exist but are currently empty.

```sql
-- CONVERSATIONS TABLE (exists, structure to be confirmed)
create table conversations (
  id bigserial primary key
  -- Additional columns structure TBD
);

-- MESSAGES TABLE (exists, structure to be confirmed)  
create table messages (
  id bigserial primary key
  -- Additional columns structure TBD
);
```

---

## 4. Financial System

The `transactions` and `subscriptions` tables exist but are currently empty.

```sql
-- TRANSACTIONS TABLE (exists, structure to be confirmed)
create table transactions (
  id bigserial primary key
  -- Additional columns structure TBD
);

-- SUBSCRIPTIONS TABLE (exists, structure to be confirmed)
create table subscriptions (
  id bigserial primary key
  -- Additional columns structure TBD  
);
```

---

## Notes

- The main table is `profiles` (not `users` as originally documented)
- User ID is `uuid` type that references Supabase auth.users
- Social links are stored as JSONB instead of separate table
- Interests are stored as text array instead of separate table
- Other tables exist but are empty, so their exact structure is TBD
- This reflects the ACTUAL database schema as of the current inspection
  id bigserial primary key,
  follower_id bigint references users(id) on delete cascade,
  following_id bigint references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(follower_id, following_id),
  constraint no_self_follow check (follower_id != following_id)
);

-- Create index for better performance on follow queries
create index idx_follows_follower_id on follows(follower_id);
create index idx_follows_following_id on follows(following_id);
```

---

## 2. Posts & Content

Covers all user-generated posts, including free, subscription, and pay-per-post content.

```sql
-- POSTS TABLE
create table posts (
  id bigserial primary key,
  creator_id bigint references users(id) on delete cascade,
  caption text not null,
  media_url text,
  embed_url text,
  content_type text not null, -- 'free', 'subscription', 'pay-per-post'
  pay_per_post_price numeric,
  location text,
  created_at timestamptz not null default now(),
  likes integer not null default 0,
  comments integer not null default 0
);

-- (Optional) POST INTERESTS (for tagging/search)
create table post_interests (
  post_id bigint references posts(id) on delete cascade,
  interest text,
  primary key (post_id, interest)
);
```

---

## 3. Subscriptions

Tracks which users are subscribed to which creators, with pricing and expiry.

```sql
-- SUBSCRIPTIONS TABLE
create table subscriptions (
  id bigserial primary key,
  user_id bigint references users(id) on delete cascade, -- the subscriber
  creator_id bigint references users(id) on delete cascade, -- the creator
  monthly_price numeric not null,
  subscription_date timestamptz not null default now(),
  expiry_date timestamptz,
  status text not null default 'active' -- 'active', 'cancelled', 'expired'
);
```

---

## 4. Transactions & Wallet

Logs all coin and money movements: tips, subscriptions, coin purchases, payouts, etc.

```sql
-- TRANSACTIONS TABLE
create table transactions (
  id bigserial primary key,
  type text not null, -- 'tip', 'subscription', 'coin_purchase', 'creator_payout', 'subscription_revenue', 'refund', 'spend', 'add'
  amount numeric not null,
  fee numeric,
  net_amount numeric,
  user_id bigint references users(id) on delete set null, -- initiator
  username text, -- denormalized for logs
  creator_id bigint references users(id) on delete set null, -- if applicable
  creator_username text,
  description text,
  timestamp timestamptz not null default now(),
  status text not null default 'completed' -- 'completed', 'pending', 'failed', 'refunded'
);

-- TIPS TABLE (for analytics, optional)
create table tips (
  id bigserial primary key,
  sender_id bigint references users(id) on delete cascade,
  receiver_id bigint references users(id) on delete cascade,
  amount numeric not null,
  message text,
  timestamp timestamptz not null default now()
);
```

---

## 5. Messaging & Conversations

Supports direct messages, group chats, and paywalled conversations.

```sql
-- CONVERSATIONS TABLE
create table conversations (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  is_locked boolean not null default false,
  required_plan text, -- for paywall: 'free', 'pro', 'elite'
  unlock_price numeric,
  reason text -- 'creator_settings', 'plan_required', 'subscription_required'
);

-- CONVERSATION PARTICIPANTS
create table conversation_participants (
  conversation_id bigint references conversations(id) on delete cascade,
  user_id bigint references users(id) on delete cascade,
  is_online boolean default false,
  last_seen timestamptz,
  primary key (conversation_id, user_id)
);

-- MESSAGES TABLE
create table messages (
  id bigserial primary key,
  conversation_id bigint references conversations(id) on delete cascade,
  sender_id bigint references users(id) on delete set null,
  type text not null, -- 'text', 'image', 'video', 'tip'
  content text not null,
  media_url text,
  timestamp timestamptz not null default now(),
  status text not null default 'sent', -- 'sent', 'delivered', 'read'
  is_edited boolean default false,
  reply_to_message_id bigint references messages(id) on delete set null,
  tip_amount numeric
);
```

---

## 6. Admin & Analytics

For admin dashboards, transaction logs, and platform analytics.

```sql
-- (No extra tables needed; use transactions, users, posts, subscriptions for analytics)
-- Example: SELECT COUNT(*) FROM users WHERE is_creator = true;
-- Example: SELECT SUM(amount) FROM transactions WHERE type = 'tip';
```

---

## 7. Other Features

- **Comments**: If you want post comments, add a `comments` table.
- **Notifications**: For user notifications, add a `notifications` table.
- **Pay-per-post Purchases**: Track which users have purchased which posts.

```sql
-- PAY-PER-POST PURCHASES
create table post_purchases (
  id bigserial primary key,
  user_id bigint references users(id) on delete cascade,
  post_id bigint references posts(id) on delete cascade,
  amount numeric not null,
  purchased_at timestamptz not null default now()
);
```

---

## How to Use

- **Start with users, posts, and subscriptions** for core social/creator features.
- **Add transactions and tips** for monetization and wallet.
- **Add conversations and messages** for DMs and chat.
- **Expand with comments, notifications, analytics** as needed. 