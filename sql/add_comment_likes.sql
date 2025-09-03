-- Create comment_likes table
CREATE TABLE IF NOT EXISTS comment_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  comment_id UUID NOT NULL REFERENCES post_comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(comment_id, user_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_comment_likes_comment_id ON comment_likes(comment_id);
CREATE INDEX IF NOT EXISTS idx_comment_likes_user_id ON comment_likes(user_id);

-- Add RLS policies
ALTER TABLE comment_likes ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view all comment likes
CREATE POLICY "comment_likes_select_policy" ON comment_likes
  FOR SELECT USING (true);

-- Policy: Authenticated users can insert their own likes
CREATE POLICY "comment_likes_insert_policy" ON comment_likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy: Users can delete their own likes
CREATE POLICY "comment_likes_delete_policy" ON comment_likes
  FOR DELETE USING (auth.uid() = user_id);

-- Create a view to get comment stats including like counts
CREATE OR REPLACE VIEW comment_stats AS
SELECT 
  c.id,
  c.user_id,
  c.post_id,
  c.content,
  c.created_at,
  c.parent_comment_id,
  COALESCE(cl.like_count, 0) as like_count,
  COALESCE(rc.reply_count, 0) as reply_count
FROM post_comments c
LEFT JOIN (
  SELECT comment_id, COUNT(*) as like_count
  FROM comment_likes
  GROUP BY comment_id
) cl ON c.id = cl.comment_id
LEFT JOIN (
  SELECT parent_comment_id, COUNT(*) as reply_count
  FROM post_comments
  WHERE parent_comment_id IS NOT NULL
  GROUP BY parent_comment_id
) rc ON c.id = rc.parent_comment_id;
