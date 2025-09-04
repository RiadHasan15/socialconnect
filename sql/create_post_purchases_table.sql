-- Create post_purchases table to track premium post purchases
-- Run this in your Supabase SQL Editor

-- Drop the table if it exists to start fresh
DROP TABLE IF EXISTS public.post_purchases CASCADE;

-- Create the post_purchases table
CREATE TABLE public.post_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_paid NUMERIC NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'COINS',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.post_purchases ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own purchases" ON public.post_purchases
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view purchases for posts they own" ON public.post_purchases
  FOR SELECT USING (
    EXISTS(
      SELECT 1 FROM public.posts 
      WHERE posts.id = post_purchases.post_id 
      AND posts.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert purchases" ON public.post_purchases
  FOR INSERT WITH CHECK (true);

-- Grant permissions
GRANT ALL ON public.post_purchases TO authenticated;
GRANT SELECT ON public.post_purchases TO anon;

-- Create indexes for better performance
CREATE INDEX idx_post_purchases_post_id ON public.post_purchases(post_id);
CREATE INDEX idx_post_purchases_user_id ON public.post_purchases(user_id);
CREATE INDEX idx_post_purchases_created_at ON public.post_purchases(created_at DESC);

-- Create unique constraint to prevent duplicate purchases
CREATE UNIQUE INDEX idx_post_purchases_unique ON public.post_purchases(post_id, user_id);

SELECT 'Post purchases table created successfully!' as status;
