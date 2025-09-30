-- Create default automated quests

-- Daily Login Quest
INSERT INTO public.quests (
  slug,
  title,
  description,
  ruby_reward,
  active,
  max_claims_per_user,
  cooldown_seconds,
  created_at,
  updated_at
) VALUES (
  'daily_login',
  'Daily Login',
  'Log in to the platform every day to earn rubies!',
  25,
  true,
  999, -- Allow many claims
  86400, -- 24 hour cooldown
  now(),
  now()
) ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  ruby_reward = EXCLUDED.ruby_reward,
  active = EXCLUDED.active,
  max_claims_per_user = EXCLUDED.max_claims_per_user,
  cooldown_seconds = EXCLUDED.cooldown_seconds,
  updated_at = now();

-- First Post Quest
INSERT INTO public.quests (
  slug,
  title,
  description,
  ruby_reward,
  active,
  max_claims_per_user,
  cooldown_seconds,
  created_at,
  updated_at
) VALUES (
  'first_post',
  'First Post',
  'Create your first post and share it with the community!',
  100,
  true,
  1, -- One time only
  0, -- No cooldown
  now(),
  now()
) ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  ruby_reward = EXCLUDED.ruby_reward,
  active = EXCLUDED.active,
  max_claims_per_user = EXCLUDED.max_claims_per_user,
  cooldown_seconds = EXCLUDED.cooldown_seconds,
  updated_at = now();

-- Profile Complete Quest
INSERT INTO public.quests (
  slug,
  title,
  description,
  ruby_reward,
  active,
  max_claims_per_user,
  cooldown_seconds,
  created_at,
  updated_at
) VALUES (
  'profile_complete',
  'Complete Your Profile',
  'Fill out your profile with display name, bio, avatar, and profession!',
  75,
  true,
  1, -- One time only
  0, -- No cooldown
  now(),
  now()
) ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  ruby_reward = EXCLUDED.ruby_reward,
  active = EXCLUDED.active,
  max_claims_per_user = EXCLUDED.max_claims_per_user,
  cooldown_seconds = EXCLUDED.cooldown_seconds,
  updated_at = now();

-- First Tip Quest
INSERT INTO public.quests (
  slug,
  title,
  description,
  ruby_reward,
  active,
  max_claims_per_user,
  cooldown_seconds,
  created_at,
  updated_at
) VALUES (
  'first_tip',
  'Send Your First Tip',
  'Support a creator by sending your first tip of 10+ coins!',
  50,
  true,
  1, -- One time only
  0, -- No cooldown
  now(),
  now()
) ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  ruby_reward = EXCLUDED.ruby_reward,
  active = EXCLUDED.active,
  max_claims_per_user = EXCLUDED.max_claims_per_user,
  cooldown_seconds = EXCLUDED.cooldown_seconds,
  updated_at = now();

-- First Subscription Quest
INSERT INTO public.quests (
  slug,
  title,
  description,
  ruby_reward,
  active,
  max_claims_per_user,
  cooldown_seconds,
  created_at,
  updated_at
) VALUES (
  'first_subscription',
  'First Subscription',
  'Subscribe to your first creator to unlock exclusive content!',
  60,
  true,
  1, -- One time only
  0, -- No cooldown
  now(),
  now()
) ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  ruby_reward = EXCLUDED.ruby_reward,
  active = EXCLUDED.active,
  max_claims_per_user = EXCLUDED.max_claims_per_user,
  cooldown_seconds = EXCLUDED.cooldown_seconds,
  updated_at = now();

-- Weekly Posts Quest
INSERT INTO public.quests (
  slug,
  title,
  description,
  ruby_reward,
  active,
  max_claims_per_user,
  cooldown_seconds,
  created_at,
  updated_at
) VALUES (
  'weekly_posts',
  'Weekly Creator',
  'Create 5 posts in a single week to earn bonus rubies!',
  150,
  true,
  999, -- Allow multiple completions
  604800, -- 7 day cooldown
  now(),
  now()
) ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  ruby_reward = EXCLUDED.ruby_reward,
  active = EXCLUDED.active,
  max_claims_per_user = EXCLUDED.max_claims_per_user,
  cooldown_seconds = EXCLUDED.cooldown_seconds,
  updated_at = now();

-- Invite Friend Quest
INSERT INTO public.quests (
  slug,
  title,
  description,
  ruby_reward,
  active,
  max_claims_per_user,
  cooldown_seconds,
  created_at,
  updated_at
) VALUES (
  'invite_friend',
  'Invite a Friend',
  'Refer a friend to join the platform and earn bonus rubies when they sign up!',
  300,
  true,
  999, -- Allow multiple invites
  0, -- No cooldown
  now(),
  now()
) ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  ruby_reward = EXCLUDED.ruby_reward,
  active = EXCLUDED.active,
  max_claims_per_user = EXCLUDED.max_claims_per_user,
  cooldown_seconds = EXCLUDED.cooldown_seconds,
  updated_at = now();