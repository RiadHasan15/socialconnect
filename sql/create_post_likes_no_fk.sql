-- Create post_likes table without foreign key constraints
-- This will work even if posts table doesn't exist yet

-- Drop existing table if any
DROP TABLE IF EXISTS public.post_likes;

-- Create the table without foreign key reference
CREATE TABLE public.post_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,  -- No foreign key constraint
  user_id uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, user_id)
);

-- Enable RLS
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view likes" ON public.post_likes
  FOR SELECT USING (true);

CREATE POLICY "Users can like posts" ON public.post_likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike posts" ON public.post_likes
  FOR DELETE USING (auth.uid() = user_id);

-- Grant permissions
GRANT ALL ON public.post_likes TO authenticated;
GRANT SELECT ON public.post_likes TO anon;

-- Test the table
INSERT INTO public.post_likes (post_id, user_id) 
VALUES ('00000000-0000-0000-0000-000000000001', auth.uid());

-- Clean up test
DELETE FROM public.post_likes 
WHERE post_id = '00000000-0000-0000-0000-000000000001';
