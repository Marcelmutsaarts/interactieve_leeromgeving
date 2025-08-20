/**
 * Script to replace console.log statements with logger utility
 * Run: node scripts/replace-console-logs.js
 */

const fs = require('fs');
const path = require('path');
const glob = require('glob');

// Patterns to match and replace
const replacements = [
  { from: /console\.log\(/g, to: 'logger.log(' },
  { from: /console\.info\(/g, to: 'logger.info(' },
  { from: /console\.warn\(/g, to: 'logger.warn(' },
  { from: /console\.debug\(/g, to: 'logger.debug(' },
  { from: /console\.table\(/g, to: 'logger.table(' },
  { from: /console\.time\(/g, to: 'logger.time(' },
  { from: /console\.timeEnd\(/g, to: 'logger.timeEnd(' },
  { from: /console\.group\(/g, to: 'logger.group(' },
  { from: /console\.groupEnd\(/g, to: 'logger.groupEnd(' },
];

// Files to process
const filePatterns = [
  'src/**/*.{ts,tsx}',
  'components/**/*.{ts,tsx}',
  'lib/**/*.{ts,tsx}',
  'app/**/*.{ts,tsx}',
];

// Files to exclude
const excludePatterns = [
  '**/node_modules/**',
  '**/dist/**',
  '**/build/**',
  '**/.next/**',
  '**/logger.ts', // Don't modify the logger file itself
];

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // Check if file contains console statements
  const hasConsole = replacements.some(r => r.from.test(content));
  
  if (!hasConsole) {
    return false;
  }
  
  // Apply replacements
  replacements.forEach(({ from, to }) => {
    if (from.test(content)) {
      content = content.replace(from, to);
      modified = true;
    }
  });
  
  if (modified) {
    // Add logger import if not present
    const hasLoggerImport = content.includes("from '@/utils/logger'") || 
                           content.includes('from "@/utils/logger"');
    
    if (!hasLoggerImport) {
      // Find the right place to add import
      const firstImportMatch = content.match(/^import .* from ['"].*/m);
      if (firstImportMatch) {
        const firstImportIndex = content.indexOf(firstImportMatch[0]);
        content = content.slice(0, firstImportIndex) + 
                 "import { logger } from '@/utils/logger';\n" +
                 content.slice(firstImportIndex);
      } else {
        // No imports found, add at the beginning
        content = "import { logger } from '@/utils/logger';\n\n" + content;
      }
    }
    
    fs.writeFileSync(filePath, content);
    console.log(`✅ Processed: ${filePath}`);
    return true;
  }
  
  return false;
}

function main() {
  console.log('🔍 Searching for files to process...\n');
  
  let totalFiles = 0;
  let processedFiles = 0;
  
  filePatterns.forEach(pattern => {
    const files = glob.sync(pattern, { 
      ignore: excludePatterns,
      nodir: true 
    });
    
    files.forEach(file => {
      totalFiles++;
      if (processFile(file)) {
        processedFiles++;
      }
    });
  });
  
  console.log(`\n📊 Summary:`);
  console.log(`   Total files scanned: ${totalFiles}`);
  console.log(`   Files modified: ${processedFiles}`);
  console.log(`\n✨ Console.log replacement complete!`);
}

// Check if glob is installed
try {
  require('glob');
  main();
} catch (e) {
  console.log('Installing required dependency...');
  require('child_process').execSync('npm install --save-dev glob', { stdio: 'inherit' });
  console.log('Dependency installed. Please run the script again.');
}