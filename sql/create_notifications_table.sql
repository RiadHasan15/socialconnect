-- Ensure notifications table exists with follow notification support
-- Run this in Supabase SQL Editor

-- Create notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS notifications (
  id bigserial primary key,
  user_id bigint references users(id) on delete cascade,
  type text not null check (type in ('tip', 'subscription', 'like', 'comment', 'message', 'follow', 'admin')),
  title text not null,
  content text not null,
  data jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_read_at ON notifications(read_at);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- Enable Row Level Security
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON notifications;
DROP POLICY IF EXISTS "System can insert notifications" ON notifications;

-- Create RLS policies for notifications table

-- Policy: Users can only see their own notifications
CREATE POLICY "Users can view their own notifications" ON notifications
FOR SELECT USING (auth.uid()::text = user_id::text);

-- Policy: Users can only update their own notifications (mark as read)
CREATE POLICY "Users can update their own notifications" ON notifications
FOR UPDATE USING (auth.uid()::text = user_id::text);

-- Policy: System can insert notifications for any user
CREATE POLICY "System can insert notifications" ON notifications
FOR INSERT WITH CHECK (true);

-- Grant permissions
GRANT ALL ON notifications TO authenticated;
GRANT ALL ON notifications TO service_role;

-- Add sample follow notification data (optional - remove in production)
-- INSERT INTO notifications (user_id, type, title, content, data) VALUES 
-- (2, 'follow', '👥 New Follower', 'John Doe started following you', '{"followId": "1-2", "followerName": "John Doe"}'),
-- (3, 'follow', '👥 New Follower', 'Jane Smith started following you', '{"followId": "2-3", "followerName": "Jane Smith"}');
