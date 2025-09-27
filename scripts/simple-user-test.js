// Simple script to find user and test conversations
console.log('🔍 Simple User Test...');

// Try different ways to get user ID
console.log('1. Checking window.user:', window.user);
console.log('2. Checking window.currentUser:', window.currentUser);
console.log('3. Checking localStorage user:', localStorage.getItem('user'));
console.log('4. Checking sessionStorage user:', sessionStorage.getItem('user'));

// Try to find user ID in the DOM
const userElements = document.querySelectorAll('[data-user-id], [data-userid], [data-user], [data-current-user]');
console.log('5. Found user elements in DOM:', userElements.length);
userElements.forEach((el, i) => {
  console.log(`   Element ${i + 1}:`, el.getAttribute('data-user-id') || el.getAttribute('data-userid') || el.getAttribute('data-user') || el.getAttribute('data-current-user'));
});

// Try to find user ID in React props or state
console.log('6. Checking for React DevTools...');
if (window.__REACT_DEVTOOLS_GLOBAL_HOOK__) {
  console.log('   React DevTools found');
} else {
  console.log('   React DevTools not found');
}

// Try to find user ID in the page content
const pageText = document.body.innerText;
const userIdMatch = pageText.match(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i);
if (userIdMatch) {
  console.log('7. Found UUID in page content:', userIdMatch[0]);
} else {
  console.log('7. No UUID found in page content');
}

// Try to get user ID from the auth context or any global variables
console.log('8. Checking global variables...');
const globalVars = Object.keys(window).filter(key => 
  key.toLowerCase().includes('user') || 
  key.toLowerCase().includes('auth') ||
  key.toLowerCase().includes('current')
);
console.log('   Global variables with user/auth:', globalVars);

// If we found a user ID, test the conversations
if (userIdMatch) {
  const userId = userIdMatch[0];
  console.log('🎯 Testing with found user ID:', userId);
  
  if (typeof supabase !== 'undefined') {
    console.log('✅ Supabase available, testing conversations...');
    
    // Quick test - just check if there are any conversations
    supabase
      .from('conversations')
      .select('id, participant1_id, participant2_id')
      .or(`participant1_id.eq.${userId},participant2_id.eq.${userId}`)
      .then(({ data, error }) => {
        if (error) {
          console.error('❌ Error fetching conversations:', error);
        } else {
          console.log('📋 Conversations found:', data?.length || 0);
          if (data && data.length > 0) {
            console.log('📋 Conversation details:', data);
          }
        }
      });
  } else {
    console.log('❌ Supabase not available');
  }
} else {
  console.log('❌ No user ID found to test with');
}

console.log('✅ Test complete!');
