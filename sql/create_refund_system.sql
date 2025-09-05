-- Create refund system tables
-- Run this in your Supabase SQL Editor

-- Create refund_requests table
-- Drop existing table if it exists to avoid conflicts
DROP TABLE IF EXISTS public.refund_requests CASCADE;

CREATE TABLE public.refund_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
  amount_paid NUMERIC NOT NULL,
  reason TEXT NOT NULL,
  screenshot_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'processing')),
  admin_notes TEXT,
  processed_by UUID REFERENCES auth.users(id),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create admin_messages table for communication
-- Drop existing table if it exists to avoid conflicts
DROP TABLE IF EXISTS public.admin_messages CASCADE;

CREATE TABLE public.admin_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('refund_request', 'content_report', 'user_report', 'general')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  refund_request_id UUID REFERENCES public.refund_requests(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'resolved')),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  admin_response TEXT,
  responded_by UUID REFERENCES auth.users(id),
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create content_reports table
-- Drop existing table if it exists to avoid conflicts
DROP TABLE IF EXISTS public.content_reports CASCADE;

CREATE TABLE public.content_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (reason IN ('inappropriate', 'spam', 'harassment', 'violence', 'nudity', 'copyright', 'fake', 'other')),
  description TEXT,
  screenshot_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  admin_notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.refund_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for refund_requests
CREATE POLICY "Users can view their own refund requests" ON public.refund_requests
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create refund requests" ON public.refund_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all refund requests" ON public.refund_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (plan = 'admin' OR is_admin = true)
    )
  );

CREATE POLICY "Admins can update refund requests" ON public.refund_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (plan = 'admin' OR is_admin = true)
    )
  );

-- RLS Policies for admin_messages
CREATE POLICY "Admins can view all admin messages" ON public.admin_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (plan = 'admin' OR is_admin = true)
    )
  );

CREATE POLICY "Admins can create admin messages" ON public.admin_messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (plan = 'admin' OR is_admin = true)
    )
  );

CREATE POLICY "Admins can update admin messages" ON public.admin_messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (plan = 'admin' OR is_admin = true)
    )
  );

-- RLS Policies for content_reports
CREATE POLICY "Users can create content reports" ON public.content_reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users can view their own reports" ON public.content_reports
  FOR SELECT USING (auth.uid() = reporter_id);

CREATE POLICY "Admins can view all content reports" ON public.content_reports
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (plan = 'admin' OR is_admin = true)
    )
  );

CREATE POLICY "Admins can update content reports" ON public.content_reports
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (plan = 'admin' OR is_admin = true)
    )
  );

-- Grant permissions
GRANT ALL ON public.refund_requests TO authenticated;
GRANT ALL ON public.admin_messages TO authenticated;
GRANT ALL ON public.content_reports TO authenticated;

-- Create indexes for better performance
CREATE INDEX idx_refund_requests_user_id ON public.refund_requests(user_id);
CREATE INDEX idx_refund_requests_post_id ON public.refund_requests(post_id);
CREATE INDEX idx_refund_requests_status ON public.refund_requests(status);
CREATE INDEX idx_refund_requests_created_at ON public.refund_requests(created_at DESC);

CREATE INDEX idx_admin_messages_type ON public.admin_messages(type);
CREATE INDEX idx_admin_messages_status ON public.admin_messages(status);
CREATE INDEX idx_admin_messages_created_at ON public.admin_messages(created_at DESC);

CREATE INDEX idx_content_reports_reporter_id ON public.content_reports(reporter_id);
CREATE INDEX idx_content_reports_post_id ON public.content_reports(post_id);
CREATE INDEX idx_content_reports_status ON public.content_reports(status);
CREATE INDEX idx_content_reports_created_at ON public.content_reports(created_at DESC);

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_refund_requests_updated_at BEFORE UPDATE ON public.refund_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admin_messages_updated_at BEFORE UPDATE ON public.admin_messages
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_content_reports_updated_at BEFORE UPDATE ON public.content_reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
