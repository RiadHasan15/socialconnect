-- User Security Features Schema

-- User blocking and reporting
CREATE TABLE IF NOT EXISTS public.user_blocks (
  id uuid primary key,
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  category text not null check (category in ('harassment', 'spam', 'inappropriate_content', 'fake_account', 'other')),
  evidence text[] default '{}',
  status text not null default 'active' check (status in ('active', 'appealed', 'overturned', 'expired')),
  created_at timestamptz not null default now(),
  UNIQUE(blocker_id, blocked_id)
);

CREATE TABLE IF NOT EXISTS public.user_reports (
  id uuid primary key,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_id uuid not null references public.profiles(id) on delete cascade,
  content_type text not null check (content_type in ('user', 'post', 'comment', 'message')),
  content_id text null,
  reason text not null,
  category text not null check (category in ('harassment', 'spam', 'inappropriate_content', 'fake_account', 'violence', 'hate_speech', 'other')),
  description text not null,
  evidence text[] default '{}',
  status text not null default 'pending' check (status in ('pending', 'under_review', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz null,
  reviewed_by uuid null references public.profiles(id),
  action text null,
  notes text null
);

-- Content moderation
CREATE TABLE IF NOT EXISTS public.content_moderation (
  id uuid primary key,
  content_id text not null,
  content_type text not null check (content_type in ('post', 'comment', 'message', 'profile')),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  moderation_score integer not null default 0,
  flagged_categories text[] default '{}',
  confidence decimal(3,2) not null default 0,
  action text not null check (action in ('approved', 'flagged', 'hidden', 'removed')),
  reason text null,
  moderated_at timestamptz not null default now(),
  moderated_by uuid null references public.profiles(id),
  appeal_status text not null default 'none' check (appeal_status in ('none', 'pending', 'approved', 'denied')),
  appeal_reason text null,
  appeal_submitted_at timestamptz null,
  appeal_submitted_by uuid null references public.profiles(id)
);

-- Privacy settings
CREATE TABLE IF NOT EXISTS public.privacy_settings (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade unique,
  profile_visibility text not null default 'public' check (profile_visibility in ('public', 'friends', 'private')),
  show_email boolean not null default false,
  show_phone boolean not null default false,
  show_location boolean not null default false,
  show_birthday boolean not null default false,
  allow_messages text not null default 'friends' check (allow_messages in ('everyone', 'friends', 'none')),
  allow_friend_requests boolean not null default true,
  show_online_status boolean not null default true,
  show_last_seen boolean not null default true,
  allow_tagging boolean not null default true,
  allow_comments text not null default 'everyone' check (allow_comments in ('everyone', 'friends', 'none')),
  allow_shares text not null default 'everyone' check (allow_shares in ('everyone', 'friends', 'none')),
  show_in_search boolean not null default true,
  allow_data_collection boolean not null default true,
  allow_analytics boolean not null default true,
  allow_marketing boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.content_privacy_settings (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade unique,
  default_post_visibility text not null default 'public' check (default_post_visibility in ('public', 'friends', 'private')),
  allow_comments boolean not null default true,
  allow_shares boolean not null default true,
  allow_reactions boolean not null default true,
  show_in_feed boolean not null default true,
  allow_tagging boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- User safety features
CREATE TABLE IF NOT EXISTS public.emergency_contacts (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  relationship text not null,
  phone text not null,
  email text null,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.safety_incidents (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  incident_type text not null check (incident_type in ('harassment', 'threat', 'stalking', 'cyberbullying', 'inappropriate_content', 'other')),
  description text not null,
  evidence text[] default '{}',
  reported_at timestamptz not null default now(),
  status text not null default 'reported' check (status in ('reported', 'investigating', 'resolved', 'dismissed')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  assigned_to uuid null references public.profiles(id),
  resolution text null,
  resolved_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.safety_checks (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  check_type text not null check (check_type in ('scheduled', 'emergency', 'manual')),
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed', 'cancelled')),
  scheduled_for timestamptz not null,
  completed_at timestamptz null,
  response text null,
  emergency_contact_notified boolean not null default false,
  created_at timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.safety_notifications (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  contact_id uuid not null references public.emergency_contacts(id) on delete cascade,
  incident_id uuid null references public.safety_incidents(id) on delete set null,
  notification_type text not null check (notification_type in ('emergency', 'safety_check', 'incident_update')),
  sent_at timestamptz not null default now(),
  status text not null default 'sent' check (status in ('sent', 'delivered', 'failed'))
);

-- User verification and trust scoring
CREATE TABLE IF NOT EXISTS public.verification_documents (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_type text not null check (document_type in ('id_card', 'passport', 'driver_license', 'utility_bill', 'bank_statement')),
  document_number text not null,
  document_image text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'expired')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz null,
  reviewed_by uuid null references public.profiles(id),
  rejection_reason text null,
  expires_at timestamptz null
);

CREATE TABLE IF NOT EXISTS public.trust_scores (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade unique,
  score integer not null default 0 check (score >= 0 and score <= 100),
  factors jsonb not null default '{}',
  level text not null default 'new' check (level in ('new', 'basic', 'verified', 'trusted', 'premium')),
  last_updated timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.verification_badges (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_type text not null check (badge_type in ('identity', 'phone', 'email', 'payment', 'social', 'premium')),
  badge_name text not null,
  description text not null,
  earned_at timestamptz not null default now(),
  expires_at timestamptz null,
  is_active boolean not null default true
);

-- User safety profiles
CREATE TABLE IF NOT EXISTS public.user_safety_profiles (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade unique,
  safety_score integer not null default 100 check (safety_score >= 0 and safety_score <= 100),
  risk_level text not null default 'low' check (risk_level in ('low', 'medium', 'high', 'critical')),
  last_safety_check timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

CREATE TABLE IF NOT EXISTS public.safety_score_logs (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  previous_score integer not null,
  new_score integer not null,
  change integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);

-- User warnings and suspensions
CREATE TABLE IF NOT EXISTS public.user_warnings (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  issued_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active', 'acknowledged', 'expired'))
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS user_blocks_blocker_idx ON public.user_blocks(blocker_id);
CREATE INDEX IF NOT EXISTS user_blocks_blocked_idx ON public.user_blocks(blocked_id);
CREATE INDEX IF NOT EXISTS user_reports_reporter_idx ON public.user_reports(reporter_id);
CREATE INDEX IF NOT EXISTS user_reports_reported_idx ON public.user_reports(reported_id);
CREATE INDEX IF NOT EXISTS user_reports_status_idx ON public.user_reports(status);
CREATE INDEX IF NOT EXISTS content_moderation_user_idx ON public.content_moderation(user_id);
CREATE INDEX IF NOT EXISTS content_moderation_content_idx ON public.content_moderation(content_id, content_type);
CREATE INDEX IF NOT EXISTS privacy_settings_user_idx ON public.privacy_settings(user_id);
CREATE INDEX IF NOT EXISTS emergency_contacts_user_idx ON public.emergency_contacts(user_id);
CREATE INDEX IF NOT EXISTS safety_incidents_user_idx ON public.safety_incidents(user_id);
CREATE INDEX IF NOT EXISTS safety_incidents_status_idx ON public.safety_incidents(status);
CREATE INDEX IF NOT EXISTS safety_checks_user_idx ON public.safety_checks(user_id);
CREATE INDEX IF NOT EXISTS safety_checks_status_idx ON public.safety_checks(status);
CREATE INDEX IF NOT EXISTS verification_documents_user_idx ON public.verification_documents(user_id);
CREATE INDEX IF NOT EXISTS verification_documents_status_idx ON public.verification_documents(status);
CREATE INDEX IF NOT EXISTS trust_scores_user_idx ON public.trust_scores(user_id);
CREATE INDEX IF NOT EXISTS verification_badges_user_idx ON public.verification_badges(user_id);
CREATE INDEX IF NOT EXISTS user_safety_profiles_user_idx ON public.user_safety_profiles(user_id);

-- RLS Policies
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_moderation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_privacy_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_safety_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_score_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_warnings ENABLE ROW LEVEL SECURITY;

-- Users can manage their own blocks
CREATE POLICY "Users can manage own blocks" ON public.user_blocks
FOR ALL USING (blocker_id = auth.uid());

-- Users can view reports they made or are about
CREATE POLICY "Users can view own reports" ON public.user_reports
FOR SELECT USING (reporter_id = auth.uid() OR reported_id = auth.uid());

-- Users can create reports
CREATE POLICY "Users can create reports" ON public.user_reports
FOR INSERT WITH CHECK (reporter_id = auth.uid());

-- Users can manage their own privacy settings
CREATE POLICY "Users can manage own privacy settings" ON public.privacy_settings
FOR ALL USING (user_id = auth.uid());

-- Users can manage their own content privacy settings
CREATE POLICY "Users can manage own content privacy" ON public.content_privacy_settings
FOR ALL USING (user_id = auth.uid());

-- Users can manage their own emergency contacts
CREATE POLICY "Users can manage own emergency contacts" ON public.emergency_contacts
FOR ALL USING (user_id = auth.uid());

-- Users can view their own safety incidents
CREATE POLICY "Users can view own safety incidents" ON public.safety_incidents
FOR SELECT USING (user_id = auth.uid());

-- Users can create safety incidents
CREATE POLICY "Users can create safety incidents" ON public.safety_incidents
FOR INSERT WITH CHECK (user_id = auth.uid());

-- Users can manage their own safety checks
CREATE POLICY "Users can manage own safety checks" ON public.safety_checks
FOR ALL USING (user_id = auth.uid());

-- Users can manage their own verification documents
CREATE POLICY "Users can manage own verification documents" ON public.verification_documents
FOR ALL USING (user_id = auth.uid());

-- Users can view their own trust scores
CREATE POLICY "Users can view own trust scores" ON public.trust_scores
FOR SELECT USING (user_id = auth.uid());

-- Users can view their own verification badges
CREATE POLICY "Users can view own verification badges" ON public.verification_badges
FOR SELECT USING (user_id = auth.uid());

-- Users can view their own safety profiles
CREATE POLICY "Users can view own safety profiles" ON public.user_safety_profiles
FOR SELECT USING (user_id = auth.uid());

-- Users can view their own warnings
CREATE POLICY "Users can view own warnings" ON public.user_warnings
FOR SELECT USING (user_id = auth.uid());

-- Admins can manage all user security data
CREATE POLICY "Admins can manage user blocks" ON public.user_blocks
FOR ALL USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

CREATE POLICY "Admins can manage user reports" ON public.user_reports
FOR ALL USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

CREATE POLICY "Admins can manage content moderation" ON public.content_moderation
FOR ALL USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

CREATE POLICY "Admins can manage safety incidents" ON public.safety_incidents
FOR ALL USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

CREATE POLICY "Admins can manage verification documents" ON public.verification_documents
FOR ALL USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

CREATE POLICY "Admins can manage trust scores" ON public.trust_scores
FOR ALL USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

CREATE POLICY "Admins can manage verification badges" ON public.verification_badges
FOR ALL USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

CREATE POLICY "Admins can manage user safety profiles" ON public.user_safety_profiles
FOR ALL USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

CREATE POLICY "Admins can manage user warnings" ON public.user_warnings
FOR ALL USING (
  EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND coalesce(is_admin, false) = true)
);

-- Revoke public access
REVOKE ALL ON public.user_blocks FROM PUBLIC;
REVOKE ALL ON public.user_reports FROM PUBLIC;
REVOKE ALL ON public.content_moderation FROM PUBLIC;
REVOKE ALL ON public.privacy_settings FROM PUBLIC;
REVOKE ALL ON public.content_privacy_settings FROM PUBLIC;
REVOKE ALL ON public.emergency_contacts FROM PUBLIC;
REVOKE ALL ON public.safety_incidents FROM PUBLIC;
REVOKE ALL ON public.safety_checks FROM PUBLIC;
REVOKE ALL ON public.safety_notifications FROM PUBLIC;
REVOKE ALL ON public.verification_documents FROM PUBLIC;
REVOKE ALL ON public.trust_scores FROM PUBLIC;
REVOKE ALL ON public.verification_badges FROM PUBLIC;
REVOKE ALL ON public.user_safety_profiles FROM PUBLIC;
REVOKE ALL ON public.safety_score_logs FROM PUBLIC;
REVOKE ALL ON public.user_warnings FROM PUBLIC;

-- Grant appropriate permissions
GRANT ALL ON public.user_blocks, public.user_reports, public.privacy_settings, public.content_privacy_settings TO authenticated;
GRANT ALL ON public.emergency_contacts, public.safety_incidents, public.safety_checks TO authenticated;
GRANT ALL ON public.verification_documents, public.trust_scores, public.verification_badges TO authenticated;
GRANT ALL ON public.user_safety_profiles, public.user_warnings TO authenticated;
GRANT SELECT ON public.content_moderation TO authenticated;
