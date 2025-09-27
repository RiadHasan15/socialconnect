// Debug script to check what getUnreadCount is actually returning
// Run this in the browser console

console.log('🔍 Debugging Unread Message Count');
console.log('==================================');

// First, let's check if we can access the MessagingService
console.log('\n1. Checking MessagingService access...');

// Try to access the MessagingService from the global scope or React context
let MessagingService = null;

// Check if it's available globally
if (typeof window !== 'undefined' && window.MessagingService) {
  MessagingService = window.MessagingService;
  console.log('✅ MessagingService found in global scope');
} else {
  console.log('⚠️ MessagingService not found in global scope');
  
  // Try to find it in React components
  const reactRoot = document.querySelector('#__next') || document.querySelector('#root') || document.body;
  if (reactRoot && reactRoot._reactInternalFiber) {
    console.log('🔍 React root found, but accessing internal state is complex');
  }
}

// Alternative approach: Check the actual DOM elements
console.log('\n2. Checking DOM elements for notification badges...');

// Look for any element with red background that might be a notification badge
const redElements = document.querySelectorAll('*');
let notificationElements = [];

redElements.forEach(element => {
  const style = window.getComputedStyle(element);
  const bgColor = style.backgroundColor;
  
  // Check for red background colors (various formats)
  if (bgColor.includes('rgb(239, 68, 68)') || // #ef4444
      bgColor.includes('rgb(255, 48, 64)') || // #ff3040
      bgColor.includes('239, 68, 68') ||
      bgColor.includes('255, 48, 64')) {
    
    const text = element.textContent?.trim();
    if (text && /^\d+$/.test(text)) { // Check if it's just a number
      notificationElements.push({
        element: element,
        text: text,
        backgroundColor: bgColor
      });
    }
  }
});

if (notificationElements.length > 0) {
  console.log('🔴 Found notification badges:');
  notificationElements.forEach((item, index) => {
    console.log(`  ${index + 1}. Text: "${item.text}", Color: ${item.backgroundColor}`);
    console.log(`     Element:`, item.element);
  });
} else {
  console.log('✅ No red notification badges found in DOM');
}

// Check for any elements with notification-related classes or IDs
console.log('\n3. Checking for notification-related elements...');

const notificationSelectors = [
  '[class*="notification"]',
  '[class*="badge"]',
  '[id*="notification"]',
  '[id*="badge"]',
  '[class*="unread"]',
  '[id*="unread"]'
];

let foundElements = [];
notificationSelectors.forEach(selector => {
  const elements = document.querySelectorAll(selector);
  elements.forEach(element => {
    const text = element.textContent?.trim();
    if (text && /^\d+$/.test(text)) {
      foundElements.push({
        selector: selector,
        element: element,
        text: text
      });
    }
  });
});

if (foundElements.length > 0) {
  console.log('🔍 Found elements with notification-related selectors:');
  foundElements.forEach((item, index) => {
    console.log(`  ${index + 1}. Selector: ${item.selector}, Text: "${item.text}"`);
    console.log(`     Element:`, item.element);
  });
} else {
  console.log('✅ No notification elements found with common selectors');
}

// Check the AppLayout component state
console.log('\n4. Checking for React component state...');

// Look for any React DevTools data
if (typeof window !== 'undefined' && window.__REACT_DEVTOOLS_GLOBAL_HOOK__) {
  console.log('🔍 React DevTools detected');
  
  // Try to find components with unread count state
  const hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  if (hook.renderers && hook.renderers.size > 0) {
    console.log('🔍 React renderers found, but accessing component state requires DevTools');
  }
} else {
  console.log('⚠️ React DevTools not available');
}

// Check for any console logs that might show the unread count
console.log('\n5. Checking for unread count in console logs...');
console.log('💡 Look for any previous console logs that show "Unread message count:" or similar');

// Final summary
console.log('\n📋 Summary:');
console.log('===========');
if (notificationElements.length > 0) {
  console.log('❌ Found notification badges in DOM - the "1" is still showing');
  console.log('💡 The issue is likely in the MessagingService.getUnreadCount() method');
  console.log('💡 Check if there are actual unread messages in the database');
} else {
  console.log('✅ No notification badges found in DOM');
  console.log('💡 The "1" might be cached or coming from a different source');
}

console.log('\n🔧 Next steps:');
console.log('1. Check the browser console for "Unread message count:" logs');
console.log('2. Look at the Network tab to see if there are API calls to get unread counts');
console.log('3. Check if there are actual messages in the database that are being counted as unread');
