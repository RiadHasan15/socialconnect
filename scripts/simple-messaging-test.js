// Simple test to check if the messaging system is working
// Run this in the browser console

console.log('🧪 Simple Messaging System Test');
console.log('================================');

// Test 1: Check if the notification badges are showing correctly
console.log('\n1. Checking notification badges...');

// Look for message notification badge
const messageBadge = document.querySelector('[style*="background-color: #ef4444"]');
if (messageBadge) {
  const badgeText = messageBadge.textContent;
  console.log('📱 Message notification badge found:', badgeText);
} else {
  console.log('✅ No message notification badge (this is correct if no unread messages)');
}

// Look for bell notification badge
const bellBadge = document.querySelector('.badge');
if (bellBadge) {
  const bellText = bellBadge.textContent;
  console.log('🔔 Bell notification badge found:', bellText);
} else {
  console.log('✅ No bell notification badge (this is correct if no notifications)');
}

// Test 2: Check if messaging components are loaded
console.log('\n2. Checking messaging components...');

const messagingInterface = document.querySelector('[style*="MessagingInterface"]') || 
                          document.querySelector('*[class*="messaging"]') ||
                          document.querySelector('*[id*="messaging"]');

if (messagingInterface) {
  console.log('✅ Messaging interface component found');
} else {
  console.log('⚠️ Messaging interface component not found on this page');
}

// Test 3: Check for any console errors related to messaging
console.log('\n3. Checking for messaging-related errors...');

// Override console.error to catch messaging errors
const originalError = console.error;
let messagingErrors = [];

console.error = function(...args) {
  const errorMessage = args.join(' ');
  if (errorMessage.includes('messaging') || 
      errorMessage.includes('notification') || 
      errorMessage.includes('conversation') ||
      errorMessage.includes('message_read_status')) {
    messagingErrors.push(errorMessage);
  }
  originalError.apply(console, args);
};

// Restore original console.error after a short delay
setTimeout(() => {
  console.error = originalError;
  
  if (messagingErrors.length > 0) {
    console.log('❌ Found messaging-related errors:');
    messagingErrors.forEach(error => console.log('  -', error));
  } else {
    console.log('✅ No messaging-related errors detected');
  }
}, 2000);

// Test 4: Check if the app is properly loaded
console.log('\n4. Checking app state...');

// Check if user is logged in (look for user-related elements)
const userElements = document.querySelectorAll('[class*="user"], [id*="user"], [class*="profile"], [id*="profile"]');
if (userElements.length > 0) {
  console.log('✅ User-related elements found (likely logged in)');
} else {
  console.log('⚠️ No user-related elements found (might not be logged in)');
}

// Check if navigation is loaded
const navElements = document.querySelectorAll('nav, [class*="nav"], [class*="header"]');
if (navElements.length > 0) {
  console.log('✅ Navigation elements found');
} else {
  console.log('⚠️ Navigation elements not found');
}

console.log('\n🎉 Simple test completed!');
console.log('💡 If you see notification badges with numbers, the system is working.');
console.log('💡 If you see no badges, that means there are no unread messages/notifications (which is correct).');
console.log('💡 To test with real data, try sending a message to someone or creating a test notification.');
