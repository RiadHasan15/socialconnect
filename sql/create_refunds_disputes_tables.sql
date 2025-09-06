-- Create refunds and disputes tables for premium post refund processing
-- Run this in your Supabase SQL Editor

-- =============================================
-- 1. CREATE PREMIUM REFUNDS TABLE
-- =============================================

-- Drop the table if it exists to start fresh
DROP TABLE IF EXISTS public.premium_refunds CASCADE;

-- Create the premium_refunds table (without post_purchases reference for now)
CREATE TABLE public.premium_refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  refund_amount DECIMAL(10,2) NOT NULL CHECK (refund_amount > 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'COINS',
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'processed', 'cancelled')),
  processed_at TIMESTAMPTZ,
  processed_by UUID REFERENCES auth.users(id),
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.premium_refunds ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own refunds" ON public.premium_refunds
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Creators can view refunds for their posts" ON public.premium_refunds
  FOR SELECT USING (
    EXISTS(
      SELECT 1 FROM public.posts 
      WHERE posts.id = premium_refunds.post_id 
      AND posts.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all refunds" ON public.premium_refunds
  FOR SELECT USING (
    EXISTS(
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = TRUE
    )
  );

CREATE POLICY "Users can create refund requests" ON public.premium_refunds
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update refund status" ON public.premium_refunds
  FOR UPDATE USING (
    EXISTS(
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = TRUE
    )
  );

-- =============================================
-- 2. CREATE PREMIUM DISPUTES TABLE
-- =============================================

-- Drop the table if it exists to start fresh
DROP TABLE IF EXISTS public.premium_disputes CASCADE;

-- Create the premium_disputes table (without post_purchases reference for now)
CREATE TABLE public.premium_disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('unauthorized', 'fraud', 'not_delivered', 'defective', 'other')),
  evidence TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'resolved', 'rejected')),
  resolution TEXT,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.premium_disputes ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own disputes" ON public.premium_disputes
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Creators can view disputes for their posts" ON public.premium_disputes
  FOR SELECT USING (
    EXISTS(
      SELECT 1 FROM public.posts 
      WHERE posts.id = premium_disputes.post_id 
      AND posts.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all disputes" ON public.premium_disputes
  FOR SELECT USING (
    EXISTS(
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = TRUE
    )
  );

CREATE POLICY "Users can create disputes" ON public.premium_disputes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update dispute status" ON public.premium_disputes
  FOR UPDATE USING (
    EXISTS(
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = TRUE
    )
  );

-- =============================================
-- 3. ADD SUBSCRIPTION FIELDS TO POSTS TABLE
-- =============================================

-- Add subscription-related fields to posts table
ALTER TABLE public.posts 
ADD COLUMN IF NOT EXISTS include_in_subscription BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS subscription_tier TEXT CHECK (subscription_tier IN ('basic', 'premium', 'all')),
ADD COLUMN IF NOT EXISTS free_preview BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS preview_length INTEGER DEFAULT 150;

-- Add comments for new columns
COMMENT ON COLUMN public.posts.include_in_subscription IS 'Whether this premium post is included in creator subscriptions';
COMMENT ON COLUMN public.posts.subscription_tier IS 'Required subscription tier to access this post (basic, premium, all)';
COMMENT ON COLUMN public.posts.free_preview IS 'Whether to show a free preview of this premium post';
COMMENT ON COLUMN public.posts.preview_length IS 'Length of free preview in characters (for text) or seconds (for video)';

-- =============================================
-- 4. CREATE INDEXES FOR BETTER PERFORMANCE
-- =============================================

-- Indexes for premium_refunds table
CREATE INDEX idx_premium_refunds_user_id ON public.premium_refunds(user_id);
CREATE INDEX idx_premium_refunds_post_id ON public.premium_refunds(post_id);
CREATE INDEX idx_premium_refunds_status ON public.premium_refunds(status);
CREATE INDEX idx_premium_refunds_created_at ON public.premium_refunds(created_at DESC);

-- Indexes for premium_disputes table
CREATE INDEX idx_premium_disputes_user_id ON public.premium_disputes(user_id);
CREATE INDEX idx_premium_disputes_post_id ON public.premium_disputes(post_id);
CREATE INDEX idx_premium_disputes_status ON public.premium_disputes(status);
CREATE INDEX idx_premium_disputes_category ON public.premium_disputes(category);
CREATE INDEX idx_premium_disputes_created_at ON public.premium_disputes(created_at DESC);

-- Indexes for posts table subscription fields
CREATE INDEX idx_posts_include_in_subscription ON public.posts(include_in_subscription);
CREATE INDEX idx_posts_subscription_tier ON public.posts(subscription_tier);

-- =============================================
-- 5. CREATE TRIGGERS FOR UPDATED_AT TIMESTAMPS
-- =============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER premium_refunds_updated_at_trigger
    BEFORE UPDATE ON public.premium_refunds
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER premium_disputes_updated_at_trigger
    BEFORE UPDATE ON public.premium_disputes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- 6. CREATE FUNCTIONS FOR REFUND VALIDATION
-- =============================================

-- Note: Functions for purchase validation will be added later when post_purchases table is created

-- =============================================
-- 7. GRANT PERMISSIONS
-- =============================================

-- Grant permissions on new tables
GRANT ALL ON public.premium_refunds TO authenticated;
GRANT SELECT ON public.premium_refunds TO anon;

GRANT ALL ON public.premium_disputes TO authenticated;
GRANT SELECT ON public.premium_disputes TO anon;

-- Note: Function permissions will be added later when post_purchases table is created

-- =============================================
-- 8. CREATE VIEWS FOR ADMIN DASHBOARD
-- =============================================

-- View for pending refunds
CREATE OR REPLACE VIEW admin_pending_refunds AS
SELECT 
    pr.id,
    pr.user_id,
    pr.post_id,
    pr.refund_amount,
    pr.currency,
    pr.reason,
    pr.created_at,
    p.username,
    po.caption as post_caption
FROM premium_refunds pr
JOIN profiles p ON p.id = pr.user_id
JOIN posts po ON po.id = pr.post_id
WHERE pr.status = 'pending'
ORDER BY pr.created_at DESC;

-- View for pending disputes
CREATE OR REPLACE VIEW admin_pending_disputes AS
SELECT 
    pd.id,
    pd.user_id,
    pd.post_id,
    pd.reason,
    pd.category,
    pd.created_at,
    p.username,
    po.caption as post_caption
FROM premium_disputes pd
JOIN profiles p ON p.id = pd.user_id
JOIN posts po ON po.id = pd.post_id
WHERE pd.status = 'pending'
ORDER BY pd.created_at DESC;

-- Grant permissions on views
GRANT SELECT ON admin_pending_refunds TO authenticated;
GRANT SELECT ON admin_pending_disputes TO authenticated;

SELECT 'Refunds and disputes tables created successfully!' as status;
