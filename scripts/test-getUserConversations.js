// Test script to check what getUserConversations returns
console.log('🔍 Testing getUserConversations...');

async function testGetUserConversations() {
  try {
    // Get user ID
    let userId = null;
    
    if (window.user) userId = window.user.id;
    if (window.currentUser) userId = window.currentUser.id;
    
    const stored = localStorage.getItem('user');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        userId = parsed.id || parsed.user_id;
      } catch (e) {}
    }
    
    if (!userId) {
      console.log('❌ No user ID found');
      return;
    }
    
    console.log('👤 User ID:', userId);
    
    if (typeof supabase === 'undefined') {
      console.log('❌ Supabase not available');
      return;
    }
    
    // Test the getUserConversations method directly
    console.log('📋 Testing getUserConversations...');
    
    // Get conversations
    const { data: conversations, error: conversationsError } = await supabase
      .from('conversations')
      .select(`
        *,
        last_message:messages!conversations_last_message_id_fkey (
          *,
          sender:profiles!messages_sender_id_fkey (
            id,
            username,
            display_name,
            avatar_url
          )
        )
      `)
      .or(`participant1_id.eq.${userId},participant2_id.eq.${userId}`)
      .order('updated_at', { ascending: false });
    
    if (conversationsError) {
      console.error('❌ Error fetching conversations:', conversationsError);
      return;
    }
    
    console.log('📋 Raw conversations from DB:', conversations);
    
    if (!conversations || conversations.length === 0) {
      console.log('✅ No conversations found in database');
      return;
    }
    
    // Process conversations like the getUserConversations method does
    const conversationsWithDetails = await Promise.all(
      conversations.map(async (conv) => {
        const otherParticipantId = conv.participant1_id === userId 
          ? conv.participant2_id 
          : conv.participant1_id;
        
        console.log(`🔍 Processing conversation ${conv.id}, other participant: ${otherParticipantId}`);
        
        // Get other participant info
        const { data: otherParticipant } = await supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url')
          .eq('id', otherParticipantId)
          .single();
        
        console.log(`👤 Other participant data:`, otherParticipant);
        
        // Get unread count - messages that don't have read status for this user
        const { data: unreadMessages } = await supabase
          .from('messages')
          .select(`
            id,
            message_read_status!left (
              user_id,
              read_at
            )
          `)
          .eq('conversation_id', conv.id)
          .eq('sender_id', otherParticipantId)
          .eq('is_spam', false);
        
        console.log(`📨 Messages from other participant:`, unreadMessages);
        
        const unreadCount = unreadMessages?.filter((message) => {
          const hasReadStatus = message.message_read_status &&
                               message.message_read_status.some((status) => status.user_id === userId);
          return !hasReadStatus;
        }).length || 0;
        
        console.log(`🔍 Unread count for conversation ${conv.id}:`, unreadCount);
        
        return {
          ...conv,
          other_participant: otherParticipant,
          unread_count: unreadCount
        };
      })
    );
    
    console.log('📋 Final processed conversations:', conversationsWithDetails);
    
    const totalUnread = conversationsWithDetails.reduce((total, conv) => total + (conv.unread_count || 0), 0);
    console.log('🔢 Total unread count:', totalUnread);
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Run the test
testGetUserConversations();
