-- Create post views tracking table for premium post analytics
-- Run this in your Supabase SQL Editor

-- Drop the table if it exists to start fresh
DROP TABLE IF EXISTS public.post_views CASCADE;

-- Create the post_views table
CREATE TABLE public.post_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- NULL for anonymous users
  session_id TEXT, -- For tracking anonymous users
  device_type TEXT, -- mobile, desktop, tablet
  country TEXT,
  referrer TEXT,
  view_duration INTEGER DEFAULT 0, -- in seconds
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.post_views ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own post views" ON public.post_views
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Creators can view views for their posts" ON public.post_views
  FOR SELECT USING (
    EXISTS(
      SELECT 1 FROM public.posts 
      WHERE posts.id = post_views.post_id 
      AND posts.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all post views" ON public.post_views
  FOR SELECT USING (
    EXISTS(
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.is_admin = TRUE
    )
  );

CREATE POLICY "Anyone can insert post views" ON public.post_views
  FOR INSERT WITH CHECK (true);

-- Grant permissions
GRANT ALL ON public.post_views TO authenticated;
GRANT ALL ON public.post_views TO anon;

-- Create indexes for better performance
CREATE INDEX idx_post_views_post_id ON public.post_views(post_id);
CREATE INDEX idx_post_views_user_id ON public.post_views(user_id);
CREATE INDEX idx_post_views_created_at ON public.post_views(created_at DESC);
CREATE INDEX idx_post_views_device_type ON public.post_views(device_type);
CREATE INDEX idx_post_views_country ON public.post_views(country);
CREATE INDEX idx_post_views_session_id ON public.post_views(session_id);

-- Create composite index for analytics queries
CREATE INDEX idx_post_views_post_created_at ON public.post_views(post_id, created_at DESC);

-- Create function to get unique viewers for a post
CREATE OR REPLACE FUNCTION get_unique_viewers_for_post(post_uuid UUID, start_date TIMESTAMPTZ DEFAULT NULL, end_date TIMESTAMPTZ DEFAULT NULL)
RETURNS INTEGER AS $$
DECLARE
    unique_count INTEGER;
BEGIN
    SELECT COUNT(DISTINCT COALESCE(user_id::TEXT, session_id)) INTO unique_count
    FROM post_views
    WHERE post_id = post_uuid
    AND (start_date IS NULL OR created_at >= start_date)
    AND (end_date IS NULL OR created_at <= end_date);
    
    RETURN unique_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get view count for a post
CREATE OR REPLACE FUNCTION get_view_count_for_post(post_uuid UUID, start_date TIMESTAMPTZ DEFAULT NULL, end_date TIMESTAMPTZ DEFAULT NULL)
RETURNS INTEGER AS $$
DECLARE
    view_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO view_count
    FROM post_views
    WHERE post_id = post_uuid
    AND (start_date IS NULL OR created_at >= start_date)
    AND (end_date IS NULL OR created_at <= end_date);
    
    RETURN view_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION get_unique_viewers_for_post(UUID, TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION get_view_count_for_post(UUID, TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;

-- Create view for post analytics summary (without post_purchases reference)
CREATE OR REPLACE VIEW post_analytics_summary AS
SELECT 
    p.id as post_id,
    p.user_id as creator_id,
    p.is_premium,
    p.pay_per_post_price,
    COUNT(pv.id) as total_views,
    COUNT(DISTINCT COALESCE(pv.user_id::TEXT, pv.session_id)) as unique_viewers
FROM posts p
LEFT JOIN post_views pv ON p.id = pv.post_id
WHERE p.is_premium = TRUE
GROUP BY p.id, p.user_id, p.is_premium, p.pay_per_post_price;

-- Grant permissions on view
GRANT SELECT ON post_analytics_summary TO authenticated;

SELECT 'Post views tracking table created successfully!' as status;
