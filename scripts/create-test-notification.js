// Script to create a test notification
// Run this in the browser console to test the notification system

async function createTestNotification() {
  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.log('No user logged in');
      return;
    }

    // Create a test notification
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: user.id,
        type: 'message',
        title: 'Test Notification',
        content: 'This is a test notification to verify the system works!',
        data: { test: true }
      });

    if (error) {
      console.error('Error creating test notification:', error);
    } else {
      console.log('Test notification created successfully!');
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run the function
createTestNotification();
