// Simple script to find unread messages
console.log('🔍 Finding Unread Messages...');

async function findUnread() {
  try {
    // Get user ID from various sources
    let userId = null;
    
    if (window.user) userId = window.user.id;
    if (window.currentUser) userId = window.currentUser.id;
    
    // Try localStorage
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
    
    // Get conversations
    const { data: conversations } = await supabase
      .from('conversations')
      .select('id')
      .or(`participant1_id.eq.${userId},participant2_id.eq.${userId}`);
    
    if (!conversations || conversations.length === 0) {
      console.log('✅ No conversations found');
      return;
    }
    
    console.log('📋 Conversations:', conversations.length);
    
    // Get messages
    const { data: messages } = await supabase
      .from('messages')
      .select(`
        id,
        sender_id,
        content,
        created_at,
        message_read_status!left (
          user_id,
          read_at
        )
      `)
      .in('conversation_id', conversations.map(c => c.id))
      .neq('sender_id', userId)
      .eq('is_spam', false);
    
    if (!messages || messages.length === 0) {
      console.log('✅ No messages found');
      return;
    }
    
    console.log('📨 Messages found:', messages.length);
    
    // Find unread
    const unread = messages.filter(msg => {
      const hasRead = msg.message_read_status && 
                     msg.message_read_status.some(status => status.user_id === userId);
      return !hasRead;
    });
    
    console.log('🔍 Unread messages:', unread.length);
    
    if (unread.length > 0) {
      console.log('📋 Unread message details:');
      unread.forEach((msg, i) => {
        console.log(`${i + 1}. ID: ${msg.id}`);
        console.log(`   Content: ${msg.content || 'No content'}`);
        console.log(`   Sender: ${msg.sender_id}`);
        console.log(`   Date: ${new Date(msg.created_at).toLocaleString()}`);
        console.log('');
      });
      
      // Mark as read
      console.log('🔧 Marking as read...');
      for (const msg of unread) {
        await supabase
          .from('message_read_status')
          .upsert({
            message_id: msg.id,
            user_id: userId,
            read_at: new Date().toISOString()
          });
        console.log(`✅ Marked ${msg.id} as read`);
      }
      
      console.log('🎉 All messages marked as read!');
      console.log('💡 Refresh the page to see the notification disappear.');
    } else {
      console.log('✅ No unread messages found!');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Run the function
findUnread();
