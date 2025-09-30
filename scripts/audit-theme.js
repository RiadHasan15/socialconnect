#!/usr/bin/env node

/**
 * Theme Variables Audit Tool
 * Checks for hardcoded colors and ensures all components use theme variables
 */

const fs = require('fs');
const path = require('path');

// CSS variables that should be used instead of hardcoded colors
const themeVariables = {
  '--background': 'hsl(0 0% 100%)',
  '--foreground': 'hsl(222.2 84% 4.9%)',
  '--card': 'hsl(0 0% 100%)',
  '--card-foreground': 'hsl(222.2 84% 4.9%)',
  '--popover': 'hsl(0 0% 100%)',
  '--popover-foreground': 'hsl(222.2 84% 4.9%)',
  '--primary': 'hsl(221.2 83.2% 53.3%)',
  '--primary-foreground': 'hsl(210 40% 98%)',
  '--secondary': 'hsl(210 40% 96%)',
  '--secondary-foreground': 'hsl(222.2 84% 4.9%)',
  '--muted': 'hsl(210 40% 96%)',
  '--muted-foreground': 'hsl(215.4 16.3% 46.9%)',
  '--accent': 'hsl(210 40% 96%)',
  '--accent-foreground': 'hsl(222.2 84% 4.9%)',
  '--destructive': 'hsl(0 84.2% 60.2%)',
  '--destructive-foreground': 'hsl(210 40% 98%)',
  '--border': 'hsl(214.3 31.8% 91.4%)',
  '--input': 'hsl(214.3 31.8% 91.4%)',
  '--ring': 'hsl(221.2 83.2% 53.3%)',
  '--radius': '0.5rem',
};

// Common hardcoded colors to flag
const hardcodedPatterns = [
  /#[0-9a-fA-F]{3,6}/g, // Hex colors
  /rgb\([^)]+\)/g,      // RGB colors
  /rgba\([^)]+\)/g,     // RGBA colors  
  /hsl\([^)]+\)/g,      // HSL colors (except theme variables)
  /hsla\([^)]+\)/g,     // HSLA colors
];

function scanFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const issues = [];
    
    hardcodedPatterns.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) {
        matches.forEach(match => {
          // Skip theme variable definitions and CSS custom properties
          if (!match.includes('--') && !content.includes(':root')) {
            issues.push({
              type: 'hardcoded-color',
              value: match,
              suggestion: 'Use CSS custom property from theme system'
            });
          }
        });
      }
    });
    
    return issues;
  } catch (error) {
    return [{ type: 'error', value: error.message }];
  }
}

function scanDirectory(dirPath, extensions = ['.css', '.module.css', '.tsx', '.ts']) {
  const results = {};
  
  function walk(currentPath) {
    const items = fs.readdirSync(currentPath);
    
    items.forEach(item => {
      const itemPath = path.join(currentPath, item);
      const stat = fs.statSync(itemPath);
      
      if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
        walk(itemPath);
      } else if (stat.isFile()) {
        const ext = path.extname(item);
        if (extensions.includes(ext)) {
          const issues = scanFile(itemPath);
          if (issues.length > 0) {
            results[itemPath] = issues;
          }
        }
      }
    });
  }
  
  walk(dirPath);
  return results;
}

// Usage example
console.log('🎨 Theme Variables Audit Tool');
console.log('=============================');

const componentsPath = './components';
const results = scanDirectory(componentsPath);

if (Object.keys(results).length === 0) {
  console.log('✅ No hardcoded colors found! All components are using theme variables properly.');
} else {
  console.log('⚠️  Found potential theme consistency issues:\n');
  
  Object.entries(results).forEach(([filePath, issues]) => {
    console.log(`📁 ${filePath}`);
    issues.forEach(issue => {
      console.log(`   ${issue.type}: ${issue.value}`);
      if (issue.suggestion) {
        console.log(`   💡 ${issue.suggestion}`);
      }
    });
    console.log('');
  });
}

module.exports = { scanDirectory, scanFile };