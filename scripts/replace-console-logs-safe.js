/**
 * Safe script to replace console.log statements with logger utility
 * Only processes specific files to avoid breaking existing functionality
 */

const fs = require('fs');
const path = require('path');

// Specific files to process (safe list)
const filesToProcess = [
  'src/app/builder/page.tsx',
  'src/app/builder/page-old.tsx',
  'src/hooks/use-builder.ts',
  'src/store/builder-store.ts',
];

// Patterns to match and replace
const replacements = [
  { from: /console\.log\(/g, to: 'logger.log(' },
  { from: /console\.info\(/g, to: 'logger.info(' },
  { from: /console\.warn\(/g, to: 'logger.warn(' },
  { from: /console\.debug\(/g, to: 'logger.debug(' },
];

function processFile(filePath) {
  if (!fs.existsSync(filePath)) {
    console.log(`⚠️  File not found: ${filePath}`);
    return false;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // Check if file contains console statements
  const hasConsole = replacements.some(r => r.from.test(content));
  
  if (!hasConsole) {
    console.log(`ℹ️  No console statements found in: ${filePath}`);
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
                           content.includes('from "@/utils/logger"') ||
                           content.includes("import { logger }");
    
    if (!hasLoggerImport) {
      // Find the right place to add import
      const firstImportMatch = content.match(/^import .* from ['"].*/m);
      if (firstImportMatch) {
        const firstImportIndex = content.indexOf(firstImportMatch[0]);
        content = content.slice(0, firstImportIndex) + 
                 "import { logger } from '@/utils/logger';\n" +
                 content.slice(firstImportIndex);
      } else {
        // No imports found, add at the beginning after 'use client'
        const useClientMatch = content.match(/^'use client'/m);
        if (useClientMatch) {
          const useClientEnd = content.indexOf('\n', content.indexOf(useClientMatch[0])) + 1;
          content = content.slice(0, useClientEnd) + 
                   "\nimport { logger } from '@/utils/logger';\n" +
                   content.slice(useClientEnd);
        } else {
          content = "import { logger } from '@/utils/logger';\n\n" + content;
        }
      }
    }
    
    fs.writeFileSync(filePath, content);
    console.log(`✅ Processed: ${filePath}`);
    return true;
  }
  
  return false;
}

function main() {
  console.log('🔍 Processing safe file list for console.log replacement...\n');
  
  let processedFiles = 0;
  
  filesToProcess.forEach(file => {
    if (processFile(file)) {
      processedFiles++;
    }
  });
  
  console.log(`\n📊 Summary:`);
  console.log(`   Files processed: ${processedFiles}/${filesToProcess.length}`);
  console.log(`\n✨ Safe console.log replacement complete!`);
}

main();