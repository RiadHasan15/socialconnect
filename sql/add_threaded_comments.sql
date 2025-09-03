-- Add threaded replies support to post_comments table
-- Run this in your Supabase SQL Editor

-- Add parent_comment_id column for threaded replies
ALTER TABLE public.post_comments 
ADD COLUMN parent_comment_id uuid REFERENCES public.post_comments(id) ON DELETE CASCADE;

-- Add an index for better performance when fetching replies
CREATE INDEX idx_post_comments_parent_id ON public.post_comments(parent_comment_id);

-- Add a recursive view to get comment threads with reply counts
CREATE OR REPLACE VIEW post_comments_with_replies AS
SELECT 
  c.*,
  COUNT(r.id) as reply_count
FROM post_comments c
LEFT JOIN post_comments r ON c.id = r.parent_comment_id
GROUP BY c.id, c.post_id, c.user_id, c.content, c.created_at, c.parent_comment_id;

-- Grant permissions on the view
GRANT SELECT ON post_comments_with_replies TO authenticated;
GRANT SELECT ON post_comments_with_replies TO anon;
