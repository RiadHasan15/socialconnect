# Supabase SQL Schema (Sectioned by Feature)

---

## 1. User Accounts & Profiles

Handles registration, login, profile info, creator status, and social links.

```sql
-- USERS TABLE
create table users (
  id bigserial primary key,
  username text unique not null,
  email text unique not null,
  password_hash text not null,
  display_name text not null,
  avatar_url text,
  banner_url text,
  bio text,
  location text,
  pronouns text,
  plan text not null default 'free', -- 'free', 'pro', 'elite'
  is_creator boolean not null default false,
  is_admin boolean not null default false,
  monthly_subscription_price numeric,
  subscription_revenue numeric default 0,
  coin_balance integer not null default 0,
  joined_at timestamptz not null default now(),
  last_seen timestamptz
);

-- SOCIAL LINKS (as a separate table for normalization)
create table user_social_links (
  id bigserial primary key,
  user_id bigint references users(id) on delete cascade,
  instagram text,
  tiktok text,
  youtube text,
  twitter text
);

-- USER INTERESTS (many-to-many)
create table user_interests (
  user_id bigint references users(id) on delete cascade,
  interest text,
  primary key (user_id, interest)
);

-- FOLLOWS TABLE (for follow/unfollow functionality)
create table follows (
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