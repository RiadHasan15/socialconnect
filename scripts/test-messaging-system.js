// Test script to verify the messaging system works
// Run this in the browser console to test

async function testMessagingSystem() {
  try {
    console.log('🧪 Testing Messaging System...');
    
    // Get supabase client from window or import it
    let supabaseClient;
    if (typeof window !== 'undefined' && window.supabase) {
      supabaseClient = window.supabase;
    } else {
      // Try to get it from the app's context
      console.log('⚠️ Supabase client not found in global scope. Trying to access from app context...');
      
      // Check if we can access it from React DevTools or app context
      if (typeof window !== 'undefined' && window.__REACT_DEVTOOLS_GLOBAL_HOOK__) {
        console.log('React DevTools detected, but supabase access may be limited');
      }
      
      // For now, let's create a simple test that doesn't require supabase
      console.log('❌ Cannot access Supabase client. Please run this test from within the app context.');
      console.log('💡 Try running this test from the browser console while on a page that has loaded the messaging system.');
      return;
    }
    
    // Get current user
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
      console.log('❌ No user logged in');
      return;
    }
    
    console.log('✅ User logged in:', user.id);
    
    // Test 1: Check if tables exist
    console.log('\n📋 Testing table existence...');
    
    const { data: conversations, error: convError } = await supabaseClient
      .from('conversations')
      .select('id')
      .limit(1);
    
    if (convError) {
      console.log('❌ Conversations table error:', convError.message);
    } else {
      console.log('✅ Conversations table exists');
    }
    
    const { data: messages, error: msgError } = await supabaseClient
      .from('messages')
      .select('id')
      .limit(1);
    
    if (msgError) {
      console.log('❌ Messages table error:', msgError.message);
    } else {
      console.log('✅ Messages table exists');
    }
    
    const { data: readStatus, error: readError } = await supabaseClient
      .from('message_read_status')
      .select('id')
      .limit(1);
    
    if (readError) {
      console.log('❌ Message_read_status table error:', readError.message);
    } else {
      console.log('✅ Message_read_status table exists');
    }
    
    const { data: notifications, error: notifError } = await supabaseClient
      .from('notifications')
      .select('id')
      .limit(1);
    
    if (notifError) {
      console.log('❌ Notifications table error:', notifError.message);
    } else {
      console.log('✅ Notifications table exists');
    }
    
    // Test 2: Check unread message count
    console.log('\n📊 Testing unread message count...');
    
    // Get user's conversations
    const { data: userConversations, error: userConvError } = await supabaseClient
      .from('conversations')
      .select('id')
      .or(`participant1_id.eq.${user.id},participant2_id.eq.${user.id}`);
    
    if (userConvError) {
      console.log('❌ Error fetching user conversations:', userConvError.message);
    } else {
      console.log('✅ User conversations found:', userConversations?.length || 0);
      
      if (userConversations && userConversations.length > 0) {
        const conversationIds = userConversations.map(c => c.id);
        
        // Get unread messages
        const { data: unreadMessages, error: unreadError } = await supabaseClient
          .from('messages')
          .select(`
            id,
            sender_id,
            message_read_status!left (
              user_id,
              read_at
            )
          `)
          .in('conversation_id', conversationIds)
          .neq('sender_id', user.id)
          .eq('is_spam', false);
        
        if (unreadError) {
          console.log('❌ Error fetching unread messages:', unreadError.message);
        } else {
          const unreadCount = unreadMessages?.filter((message) => {
            return !message.message_read_status || 
                   !message.message_read_status.some((status) => status.user_id === user.id);
          }).length || 0;
          
          console.log('✅ Unread messages count:', unreadCount);
          console.log('📝 Total messages (not from user):', unreadMessages?.length || 0);
        }
      }
    }
    
    // Test 3: Check notifications
    console.log('\n🔔 Testing notifications...');
    
    const { data: userNotifications, error: userNotifError } = await supabaseClient
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .is('read_at', null);
    
    if (userNotifError) {
      console.log('❌ Error fetching notifications:', userNotifError.message);
    } else {
      console.log('✅ Unread notifications count:', userNotifications?.length || 0);
    }
    
    console.log('\n🎉 Messaging system test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testMessagingSystem();
