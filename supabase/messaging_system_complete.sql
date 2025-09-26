-- =============================================
-- COMPREHENSIVE MESSAGING SYSTEM SETUP
-- =============================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 1. ENHANCED CONVERSATIONS TABLE
-- =============================================

-- Add missing columns to existing conversations table
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT FALSE;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS required_plan TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS unlock_price NUMERIC;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS reason TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS conversation_type TEXT DEFAULT 'direct' CHECK (conversation_type IN ('direct', 'group', 'admin'));
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT FALSE;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT FALSE;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_conversations_participant1 ON conversations(participant1_id);
CREATE INDEX IF NOT EXISTS idx_conversations_participant2 ON conversations(participant2_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_is_archived ON conversations(is_archived);

-- =============================================
-- 2. ENHANCED MESSAGES TABLE  
-- =============================================

-- Add missing columns to existing messages table
ALTER TABLE messages ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'text' CHECK (type IN ('text', 'image', 'video', 'audio', 'file', 'system'));
ALTER TABLE messages ADD COLUMN IF NOT EXISTS media_url TEXT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS media_type TEXT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_size BIGINT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read', 'failed'));
ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_message_id UUID REFERENCES messages(id) ON DELETE SET NULL;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_status ON messages(status);
CREATE INDEX IF NOT EXISTS idx_messages_reply_to ON messages(reply_to_message_id);

-- =============================================
-- 3. MESSAGE READ RECEIPTS TABLE
-- =============================================

CREATE TABLE IF NOT EXISTS message_read_receipts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    read_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(message_id, user_id)
);

-- Message read receipts RLS
ALTER TABLE message_read_receipts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view read receipts for their conversations" ON message_read_receipts
    FOR SELECT USING (
        EXISTS(
            SELECT 1 FROM messages m
            JOIN conversations c ON m.conversation_id = c.id
            WHERE m.id = message_read_receipts.message_id
            AND (c.participant1_id = auth.uid() OR c.participant2_id = auth.uid())
        )
    );

CREATE POLICY "Users can create read receipts" ON message_read_receipts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_message_read_receipts_message_id ON message_read_receipts(message_id);
CREATE INDEX IF NOT EXISTS idx_message_read_receipts_user_id ON message_read_receipts(user_id);

-- =============================================
-- 4. TYPING INDICATORS TABLE
-- =============================================

CREATE TABLE IF NOT EXISTS typing_indicators (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    is_typing BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(conversation_id, user_id)
);

-- Typing indicators RLS
ALTER TABLE typing_indicators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view typing indicators for their conversations" ON typing_indicators
    FOR SELECT USING (
        EXISTS(
            SELECT 1 FROM conversations c
            WHERE c.id = typing_indicators.conversation_id
            AND (c.participant1_id = auth.uid() OR c.participant2_id = auth.uid())
        )
    );

CREATE POLICY "Users can manage their own typing indicators" ON typing_indicators
    FOR ALL USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_typing_indicators_conversation_id ON typing_indicators(conversation_id);
CREATE INDEX IF NOT EXISTS idx_typing_indicators_updated_at ON typing_indicators(updated_at);

-- =============================================
-- 5. MESSAGE REACTIONS TABLE
-- =============================================

CREATE TABLE IF NOT EXISTS message_reactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    emoji VARCHAR(10) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(message_id, user_id, emoji)
);

-- Message reactions RLS
ALTER TABLE message_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view reactions for their conversations" ON message_reactions
    FOR SELECT USING (
        EXISTS(
            SELECT 1 FROM messages m
            JOIN conversations c ON m.conversation_id = c.id
            WHERE m.id = message_reactions.message_id
            AND (c.participant1_id = auth.uid() OR c.participant2_id = auth.uid())
        )
    );

CREATE POLICY "Users can manage their own reactions" ON message_reactions
    FOR ALL USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_message_reactions_message_id ON message_reactions(message_id);
CREATE INDEX IF NOT EXISTS idx_message_reactions_user_id ON message_reactions(user_id);

-- =============================================
-- 6. DATABASE FUNCTIONS
-- =============================================

-- Function to get or create a conversation between two users
CREATE OR REPLACE FUNCTION get_or_create_conversation(
    p_participant1_id UUID,
    p_participant2_id UUID
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    conversation_uuid UUID;
    ordered_p1 UUID;
    ordered_p2 UUID;
BEGIN
    -- Ensure consistent ordering to avoid duplicate conversations
    IF p_participant1_id < p_participant2_id THEN
        ordered_p1 := p_participant1_id;
        ordered_p2 := p_participant2_id;
    ELSE
        ordered_p1 := p_participant2_id;
        ordered_p2 := p_participant1_id;
    END IF;

    -- Try to find existing conversation
    SELECT id INTO conversation_uuid
    FROM conversations 
    WHERE (participant1_id = ordered_p1 AND participant2_id = ordered_p2)
       OR (participant1_id = ordered_p2 AND participant2_id = ordered_p1);

    -- Create new conversation if not found
    IF conversation_uuid IS NULL THEN
        INSERT INTO conversations (participant1_id, participant2_id)
        VALUES (ordered_p1, ordered_p2)
        RETURNING id INTO conversation_uuid;
    END IF;

    RETURN conversation_uuid;
END;
$$;

-- Function to mark messages as read
CREATE OR REPLACE FUNCTION mark_messages_as_read(
    p_conversation_id UUID,
    p_user_id UUID
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Update message status
    UPDATE messages 
    SET status = 'read',
        read_at = NOW()
    WHERE conversation_id = p_conversation_id
    AND sender_id != p_user_id
    AND status != 'read';

    -- Insert read receipts
    INSERT INTO message_read_receipts (message_id, user_id)
    SELECT id, p_user_id
    FROM messages
    WHERE conversation_id = p_conversation_id
    AND sender_id != p_user_id
    ON CONFLICT (message_id, user_id) DO NOTHING;
END;
$$;

-- Function to send a message
CREATE OR REPLACE FUNCTION send_message(
    p_conversation_id UUID,
    p_sender_id UUID,
    p_content TEXT,
    p_type TEXT DEFAULT 'text',
    p_media_url TEXT DEFAULT NULL,
    p_reply_to_message_id UUID DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    message_uuid UUID;
BEGIN
    -- Insert the message
    INSERT INTO messages (
        conversation_id,
        sender_id,
        content,
        type,
        media_url,
        reply_to_message_id
    ) VALUES (
        p_conversation_id,
        p_sender_id,
        p_content,
        p_type,
        p_media_url,
        p_reply_to_message_id
    ) RETURNING id INTO message_uuid;

    -- Update conversation's last_message_id and updated_at
    UPDATE conversations
    SET last_message_id = message_uuid,
        updated_at = NOW()
    WHERE id = p_conversation_id;

    -- Mark as delivered immediately
    UPDATE messages
    SET status = 'delivered',
        delivered_at = NOW()
    WHERE id = message_uuid;

    RETURN message_uuid;
END;
$$;

-- Function to update typing indicator
CREATE OR REPLACE FUNCTION update_typing_indicator(
    p_conversation_id UUID,
    p_user_id UUID,
    p_is_typing BOOLEAN
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Remove old typing indicators (older than 30 seconds)
    DELETE FROM typing_indicators 
    WHERE updated_at < NOW() - INTERVAL '30 seconds';

    IF p_is_typing THEN
        -- Insert or update typing indicator
        INSERT INTO typing_indicators (conversation_id, user_id, is_typing)
        VALUES (p_conversation_id, p_user_id, p_is_typing)
        ON CONFLICT (conversation_id, user_id)
        DO UPDATE SET 
            is_typing = p_is_typing,
            updated_at = NOW();
    ELSE
        -- Remove typing indicator
        DELETE FROM typing_indicators
        WHERE conversation_id = p_conversation_id 
        AND user_id = p_user_id;
    END IF;
END;
$$;

-- =============================================
-- 7. TRIGGERS FOR AUTOMATIC UPDATES
-- =============================================

-- Trigger to update conversation's updated_at when a message is inserted
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE conversations 
    SET updated_at = NOW()
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_conversation_timestamp
    AFTER INSERT ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_conversation_timestamp();

-- =============================================
-- 8. VIEWS FOR EASIER QUERYING
-- =============================================

-- View for conversation summaries with participant details
CREATE OR REPLACE VIEW conversation_summaries AS
SELECT 
    c.id,
    c.participant1_id,
    c.participant2_id,
    c.created_at,
    c.updated_at,
    c.is_archived,
    c.is_pinned,
    p1.username as participant1_username,
    p1.display_name as participant1_display_name,
    p1.avatar_url as participant1_avatar_url,
    p2.username as participant2_username,
    p2.display_name as participant2_display_name,
    p2.avatar_url as participant2_avatar_url,
    lm.content as last_message_content,
    lm.created_at as last_message_time,
    lm.sender_id as last_message_sender_id,
    (
        SELECT COUNT(*)
        FROM messages m
        WHERE m.conversation_id = c.id
        AND m.status != 'read'
        AND m.sender_id != auth.uid()
    ) as unread_count
FROM conversations c
LEFT JOIN profiles p1 ON c.participant1_id = p1.id
LEFT JOIN profiles p2 ON c.participant2_id = p2.id
LEFT JOIN messages lm ON c.last_message_id = lm.id;

-- =============================================
-- 9. REAL-TIME SUBSCRIPTIONS SETUP
-- =============================================

-- Enable real-time for messaging tables
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE typing_indicators;
ALTER PUBLICATION supabase_realtime ADD TABLE message_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE message_read_receipts;

-- =============================================
-- 10. SAMPLE DATA (OPTIONAL - FOR TESTING)
-- =============================================

-- This section adds sample conversations for testing
-- Comment out if you don't want sample data

DO $$
DECLARE
    user1_id UUID;
    user2_id UUID;
    user3_id UUID;
    conv1_id UUID;
    conv2_id UUID;
    msg1_id UUID;
    msg2_id UUID;
BEGIN
    -- Get some existing user IDs (you may need to adjust this)
    SELECT id INTO user1_id FROM profiles ORDER BY created_at LIMIT 1;
    SELECT id INTO user2_id FROM profiles ORDER BY created_at LIMIT 1 OFFSET 1;
    SELECT id INTO user3_id FROM profiles ORDER BY created_at LIMIT 1 OFFSET 2;
    
    -- Only create sample data if we have users
    IF user1_id IS NOT NULL AND user2_id IS NOT NULL THEN
        -- Create sample conversations
        conv1_id := get_or_create_conversation(user1_id, user2_id);
        
        IF user3_id IS NOT NULL THEN
            conv2_id := get_or_create_conversation(user1_id, user3_id);
        END IF;
        
        -- Create sample messages
        msg1_id := send_message(conv1_id, user1_id, 'Hey! How are you doing?', 'text');
        msg2_id := send_message(conv1_id, user2_id, 'I''m doing great! Thanks for asking 😊', 'text');
        
        IF conv2_id IS NOT NULL THEN
            PERFORM send_message(conv2_id, user1_id, 'Welcome to the platform!', 'text');
        END IF;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        -- Ignore errors in sample data creation
        RAISE NOTICE 'Sample data creation skipped or failed: %', SQLERRM;
END $$;

-- =============================================
-- COMPLETION MESSAGE
-- =============================================

DO $$
BEGIN
    RAISE NOTICE '✅ Comprehensive messaging system setup complete!';
    RAISE NOTICE '📋 Features included:';
    RAISE NOTICE '   - Enhanced conversations and messages tables';
    RAISE NOTICE '   - Read receipts and typing indicators';
    RAISE NOTICE '   - Message reactions and replies';
    RAISE NOTICE '   - Real-time subscriptions enabled';
    RAISE NOTICE '   - Database functions for messaging operations';
    RAISE NOTICE '   - Performance indexes and triggers';
    RAISE NOTICE '   - RLS policies for security';
    RAISE NOTICE '🚀 Ready to implement React components!';
END $$;