// Debug script to check conversations data
console.log('🔍 Debugging Conversations Data...');

// Check if we can access the messaging hook data
if (typeof window !== 'undefined') {
  // Try to find React components in the DOM
  const messagingElements = document.querySelectorAll('[data-testid*="messaging"], [class*="messaging"], [class*="conversation"]');
  console.log('📋 Found messaging elements:', messagingElements.length);
  
  // Check for any hardcoded values in the DOM
  const badgeElements = document.querySelectorAll('[style*="background-color: #ef4444"], [class*="badge"], [class*="notification"]');
  console.log('🔴 Found badge elements:', badgeElements.length);
  
  badgeElements.forEach((el, i) => {
    console.log(`Badge ${i + 1}:`, el.textContent, el);
  });
  
  // Check for any elements with "1" in them
  const elementsWithOne = document.querySelectorAll('*');
  let foundOnes = [];
  
  elementsWithOne.forEach(el => {
    if (el.textContent && el.textContent.trim() === '1' && el.style && el.style.backgroundColor === 'rgb(239, 68, 68)') {
      foundOnes.push(el);
    }
  });
  
  console.log('🔍 Found elements with "1" and red background:', foundOnes.length);
  foundOnes.forEach((el, i) => {
    console.log(`Element ${i + 1}:`, el, el.parentElement);
  });
  
  // Check localStorage for any cached data
  console.log('💾 Checking localStorage...');
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key.includes('message') || key.includes('conversation') || key.includes('unread'))) {
      console.log(`Found: ${key} =`, localStorage.getItem(key));
    }
  }
  
  // Check sessionStorage
  console.log('💾 Checking sessionStorage...');
  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    if (key && (key.includes('message') || key.includes('conversation') || key.includes('unread'))) {
      console.log(`Found: ${key} =`, sessionStorage.getItem(key));
    }
  }
  
  console.log('✅ Debug complete!');
} else {
  console.log('❌ Not in browser environment');
}
