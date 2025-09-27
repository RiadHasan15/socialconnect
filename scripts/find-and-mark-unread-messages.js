/**
 * Script to find and mark unread messages as read
 * Run this in the browser console to debug and fix unread messages
 */

console.log('🔍 Finding and Marking Unread Messages');
console.log('=====================================');

// Function to find unread messages for current user
async function findUnreadMessages() {
  try {
    // Get current user ID from the page
    const userElements = document.querySelectorAll('[data-user-id], [data-userid]');
    let userId = null;
    
    // Try to find user ID from various sources
    if (window.user || window.currentUser) {
      userId = (window.user || window.currentUser)?.id;
    }
    
    // Try to get from localStorage or sessionStorage
    const storedUser = localStorage.getItem('user') || sessionStorage.getItem('user');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        userId = parsed.id || parsed.user_id;
      } catch (e) {
        console.log('Could not parse stored user data');
      }
    }
    
    if (!userId) {
      console.log('❌ Could not find user ID. Please log in and try again.');
      return;
    }
    
    console.log('👤 User ID:', userId);
    
    // Check if supabase is available
    if (typeof supabase === 'undefined') {
      console.log('❌ Supabase not available in global scope');
      console.log('💡 Try running this from the messaging page or check if supabase is properly loaded');
      return;
    }
    
    // Get all conversations for the user
    console.log('📋 Getting conversations...');
    const { data: conversations, error: conversationsError } = await supabase
      .from('conversations')
      .select('id, participant1_id, participant2_id')
      .or(`participant1_id.eq.${userId},participant2_id.eq.${userId}`);
    
    if (conversationsError) {
      console.error('❌ Error fetching conversations:', conversationsError);
      return;
    }
    
    if (!conversations || conversations.length === 0) {
      console.log('✅ No conversations found');
      return;
    }
    
    console.log('📋 Found conversations:', conversations.length);
    const conversationIds = conversations.map(c => c.id);
    
    // Get all messages in these conversations that are not from the current user
    console.log('📨 Getting messages...');
    const { data: messages, error: messagesError } = await supabase
      .from('messages')
      .select(`
        id,
        sender_id,
        content,
        created_at,
        conversation_id,
        message_read_status!left (
          user_id,
          read_at
        )
      `)
      .in('conversation_id', conversationIds)
      .neq('sender_id', userId)
      .eq('is_spam', false);
    
    if (messagesError) {
      console.error('❌ Error fetching messages:', messagesError);
      return;
    }
    
    if (!messages || messages.length === 0) {
      console.log('✅ No messages found');
      return;
    }
    
    console.log('📨 Found messages (not from user):', messages.length);
    
    // Find unread messages
    const unreadMessages = messages.filter((message) => {
      const hasReadStatus = message.message_read_status &&
                           message.message_read_status.some((status) => status.user_id === userId);
      return !hasReadStatus;
    });
    
    console.log('🔍 Unread messages found:', unreadMessages.length);
    
    if (unreadMessages.length === 0) {
      console.log('✅ No unread messages found! The notification should disappear.');
      return;
    }
    
    // Display unread messages
    console.log('📋 Unread message details:');
    unreadMessages.forEach((msg, index) => {
      console.log(`  ${index + 1}. Message ID: ${msg.id}`);
      console.log(`     Content: ${msg.content || 'No content'}`);
      console.log(`     Sender: ${msg.sender_id}`);
      console.log(`     Created: ${new Date(msg.created_at).toLocaleString()}`);
      console.log(`     Conversation: ${msg.conversation_id}`);
      console.log(`     Read Status:`, msg.message_read_status);
      console.log('');
    });
    
    // Ask if user wants to mark them as read
    console.log('🔧 To mark these messages as read, run:');
    console.log('markMessagesAsRead([' + unreadMessages.map(m => `"${m.id}"`).join(', ') + '])');
    
    return unreadMessages;
    
  } catch (error) {
    console.error('❌ Error in findUnreadMessages:', error);
  }
}

// Function to mark specific messages as read
async function markMessagesAsRead(messageIds) {
  try {
    if (!Array.isArray(messageIds) || messageIds.length === 0) {
      console.log('❌ Please provide an array of message IDs');
      return;
    }
    
    // Get current user ID
    const userElements = document.querySelectorAll('[data-user-id], [data-userid]');
    let userId = null;
    
    if (window.user || window.currentUser) {
      userId = (window.user || window.currentUser)?.id;
    }
    
    const storedUser = localStorage.getItem('user') || sessionStorage.getItem('user');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        userId = parsed.id || parsed.user_id;
      } catch (e) {
        console.log('Could not parse stored user data');
      }
    }
    
    if (!userId) {
      console.log('❌ Could not find user ID');
      return;
    }
    
    console.log('👤 User ID:', userId);
    console.log('📝 Marking messages as read:', messageIds);
    
    // Mark each message as read
    for (const messageId of messageIds) {
      const { error } = await supabase
        .from('message_read_status')
        .upsert({
          message_id: messageId,
          user_id: userId,
          read_at: new Date().toISOString()
        });
      
      if (error) {
        console.error(`❌ Error marking message ${messageId} as read:`, error);
      } else {
        console.log(`✅ Marked message ${messageId} as read`);
      }
    }
    
    console.log('🎉 All messages marked as read! The notification badge should disappear.');
    console.log('💡 Refresh the page to see the changes.');
    
  } catch (error) {
    console.error('❌ Error in markMessagesAsRead:', error);
  }
}

// Function to mark all unread messages as read
async function markAllUnreadAsRead() {
  try {
    const unreadMessages = await findUnreadMessages();
    if (unreadMessages && unreadMessages.length > 0) {
      const messageIds = unreadMessages.map(msg => msg.id);
      await markMessagesAsRead(messageIds);
    }
  } catch (error) {
    console.error('❌ Error in markAllUnreadAsRead:', error);
  }
}

// Make functions available globally
window.findUnreadMessages = findUnreadMessages;
window.markMessagesAsRead = markMessagesAsRead;
window.markAllUnreadAsRead = markAllUnreadAsRead;

console.log('🚀 Functions available:');
console.log('  - findUnreadMessages() - Find all unread messages');
console.log('  - markMessagesAsRead([messageIds]) - Mark specific messages as read');
console.log('  - markAllUnreadAsRead() - Mark all unread messages as read');
console.log('');
console.log('💡 Start by running: findUnreadMessages()');
