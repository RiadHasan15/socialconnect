// Test Admin Notification System
// Run this in the browser console to test admin notifications

console.log('🧪 Admin Notification System Test');
console.log('=====================================');

// Test functions
window.testAdminNotifications = {
  // Send a test admin notification
  async sendTestNotification(userId, content, notificationType = 'general') {
    try {
      const response = await fetch('/api/admin/send-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: userId,
          content: content,
          adminData: {
            notification_type: notificationType
          }
        })
      });

      const result = await response.json();
      console.log('📨 Admin notification result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error sending admin notification:', error);
      return { error: error.message };
    }
  },

  // Send a test post rejection notification
  async sendPostRejection(userId, postId, rejectionReason, adminNotes) {
    try {
      const response = await fetch('/api/admin/reject-post', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: userId,
          postId: postId,
          rejectionReason: rejectionReason,
          adminNotes: adminNotes
        })
      });

      const result = await response.json();
      console.log('🚫 Post rejection result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error rejecting post:', error);
      return { error: error.message };
    }
  },

  // Get current user ID
  getCurrentUserId() {
    // Try to get user ID from various sources
    const userElements = document.querySelectorAll('[data-user-id]');
    if (userElements.length > 0) {
      return userElements[0].getAttribute('data-user-id');
    }

    // Try to get from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const user = JSON.parse(userData);
        return user.id;
      } catch (e) {
        console.log('Could not parse user data from localStorage');
      }
    }

    // Try to get from sessionStorage
    const sessionUserData = sessionStorage.getItem('user');
    if (sessionUserData) {
      try {
        const user = JSON.parse(sessionUserData);
        return user.id;
      } catch (e) {
        console.log('Could not parse user data from sessionStorage');
      }
    }

    console.log('❌ Could not find user ID. Please provide it manually.');
    return null;
  },

  // Run a complete test
  async runTest() {
    console.log('🚀 Running Admin Notification Test...');
    
    const userId = this.getCurrentUserId();
    if (!userId) {
      console.log('❌ Please provide a user ID: testAdminNotifications.runTest("your-user-id")');
      return;
    }

    console.log('👤 Testing with user ID:', userId);

    // Test 1: Send general admin notification
    console.log('\n📨 Test 1: General Admin Notification');
    await this.sendTestNotification(
      userId,
      'Welcome to the platform! This is a test admin message.',
      'info'
    );

    // Test 2: Send warning notification
    console.log('\n⚠️ Test 2: Warning Notification');
    await this.sendTestNotification(
      userId,
      'Please review our community guidelines. This is a warning message.',
      'warning'
    );

    // Test 3: Send post rejection notification
    console.log('\n🚫 Test 3: Post Rejection Notification');
    await this.sendPostRejection(
      userId,
      'test-post-123',
      'Content violates community guidelines',
      'Please ensure your content follows our posting rules before resubmitting.'
    );

    console.log('\n✅ Admin notification tests completed!');
    console.log('💡 Check your messages inbox to see the admin notifications.');
    console.log('💡 Admin messages should appear with special styling and badges.');
  }
};

// Usage instructions
console.log('\n📋 Usage Instructions:');
console.log('1. Run: testAdminNotifications.runTest()');
console.log('2. Or provide user ID: testAdminNotifications.runTest("user-id-here")');
console.log('3. Or send specific notification: testAdminNotifications.sendTestNotification("user-id", "message", "type")');
console.log('4. Or reject a post: testAdminNotifications.sendPostRejection("user-id", "post-id", "reason", "notes")');
console.log('\n🎯 Available notification types: general, info, warning, post_rejection');
console.log('🎯 Check your messages inbox to see the results!');
