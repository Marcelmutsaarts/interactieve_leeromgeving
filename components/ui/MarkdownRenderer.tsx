'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import type { Components } from 'react-markdown';
// 🎨 Import smart contrast detection
import { getUIColors, getLuminance, normalizeTextColor, isLightColor, getContrastColor } from '../../lib/color-utils';

interface MarkdownRendererProps {
  content: string;
  className?: string;
  // 🎨 PURE PRIMARY SIMPLICITY: Only primary color and smart text contrast
  textColor?: 'white' | 'black' | string;
  primaryColor?: string;
  // Content block specific styling (simplified)
  variant?: 'kernconcept' | 'sleutelbegrippen' | 'praktijkvoorbeeld' | 'uitgewerkt-voorbeeld' | 'analogie' | 'misvattingen' | 'default';
  // 🎯 NEW: Control smart text color logic (only for theory activities)
  useSmartTextColor?: boolean;
}

export default function MarkdownRenderer({ 
  content, 
  className = '', 
  textColor = 'black',
  primaryColor = '#7C3AED',
  variant = 'default',
  useSmartTextColor = false
}: MarkdownRendererProps) {
  
  // 🎨 SMART CONTRAST DETECTION: Get adaptive colors for text elements
  const smartColors = getUIColors(textColor, primaryColor);
  
  // 🎯 SMART TEXT COLOR LOGIC: Use primary color for text when primary is dark (ONLY for theory)
  // Only use smart text color logic when explicitly enabled (for theory activities)
  const isDarkPrimary = getLuminance(primaryColor) <= 0.5;
  const contentStyleColor = useSmartTextColor && isDarkPrimary 
    ? primaryColor 
    : (textColor || '#000000');
  const smartAccentColor = contentStyleColor;
  
  // 🔍 DEBUG: Log accent color logic
  console.log('🎨 SMART TEXT COLOR DEBUG:', {
    primaryColor,
    textColor,
    contentStyleColor,
    isDarkPrimary,
    useSmartTextColor,
    smartAccentColor,
    logic: useSmartTextColor && isDarkPrimary 
      ? 'Using primaryColor for text (dark primary + smart enabled)' 
      : 'Using textColor for text (smart disabled or light primary)'
  });
  
  // 🆕 SMART BACKGROUND COLOR: Consistent with isDarkPrimary logic
  const smartBackgroundColor = isDarkPrimary 
    ? primaryColor + '15' // Donkere primary: lichte transparante versie van primary
    : 'rgba(0, 0, 0, 0.08)'; // Lichte primary: subtiele grijze achtergrond
  
  // 🎨 ACCENT HIGHLIGHT: Use textColor-based backgrounds for consistency
  const normalizedTextColor = normalizeTextColor(textColor);
  const isLightTextColor = isLightColor(normalizedTextColor);
  const accentHighlightColor = isLightTextColor 
    ? 'rgba(0, 0, 0, 0.08)' // Lichte textColor: subtiele donkere achtergrond
    : 'rgba(255, 255, 255, 0.15)'; // Donkere textColor: subtiele lichte achtergrond
  
  // 🎨 EXTRA STRONG HIGHLIGHT: Voor speciale markering zoals <mark>
  const strongHighlightColor = isLightTextColor
    ? 'rgba(0, 0, 0, 0.12)' // Lichte textColor: iets sterkere donkere achtergrond
    : 'rgba(255, 255, 255, 0.25)'; // Donkere textColor: iets sterkere lichte achtergrond
  
  // 🧠 TABLE HEADER COLORS: Always use primaryColor for header background
  const normalizedPrimaryColor = normalizeTextColor(primaryColor);
  const tableHeaderTextColor = getContrastColor(normalizedPrimaryColor);
  
  // Define components with PURE PRIMARY styling
  const components: Components = {
    // Headers with beautiful styling - PRIMARY ONLY
    h1: ({ children, ...props }: any) => (
      <h1 className={`text-3xl font-bold mb-6 border-b-2 pb-2`}
          style={{ 
            borderColor: smartAccentColor + '40',
            color: contentStyleColor
          }}>
        {children}
      </h1>
    ),
    h2: ({ children, ...props }: any) => (
      <h2 
        className={"text-2xl font-semibold mb-6 mt-10 flex items-center gap-3 leading-relaxed tracking-wide"}
        style={{ color: contentStyleColor }}
      >
        <div 
          className="w-1 h-8 rounded-full shadow-sm"
          style={{ backgroundColor: smartAccentColor }}
        />
        <span>{children}</span>
      </h2>
    ),
    h3: ({ children, ...props }: any) => (
      <h3 className={`text-xl font-semibold mb-3 mt-6`}
          style={{ 
            color: contentStyleColor
          }}>
        {children}
      </h3>
    ),
    h4: ({ children, ...props }: any) => (
      <h4 className={`text-lg font-medium mb-2 mt-4`} style={{ color: contentStyleColor }}>
        {children}
      </h4>
    ),
    h5: ({ children, ...props }: any) => (
      <h5 className={`text-base font-medium mb-2 mt-3`} style={{ color: contentStyleColor }}>
        {children}
      </h5>
    ),
    h6: ({ children, ...props }: any) => (
      <h6 className={`text-sm font-medium mb-2 mt-2`} style={{ color: contentStyleColor }}>
        {children}
      </h6>
    ),
    
    // Paragraphs with enhanced reading experience
    p: ({ children, ...props }: any) => (
      <p className={`mb-6 leading-8 text-lg tracking-wide font-light max-w-full`}
         style={{ lineHeight: '1.8', color: contentStyleColor }}>
        {children}
      </p>
    ),
    
    // Enhanced lists with professional spacing - PRIMARY ONLY
    ul: ({ children, ...props }: any) => (
      <ul className="mb-6 space-y-4">
        {children}
      </ul>
    ),
    ol: ({ children, ...props }: any) => (
      <ol className="mb-6 space-y-4 list-decimal list-inside">
        {children}
      </ol>
    ),
    li: ({ children, ...props }: any) => (
      <li className={`flex items-start gap-4 text-lg font-light`}
          style={{ lineHeight: '1.7', color: contentStyleColor }}>
        <div 
          className="w-2 h-2 rounded-full mt-3 flex-shrink-0 shadow-sm"
          style={{ backgroundColor: smartAccentColor }}
        />
        <span className="flex-1 leading-8">{children}</span>
      </li>
    ),
    
    // Strong and emphasis with SMART CONTRAST + Accent Highlights
    strong: ({ children, ...props }: any) => (
      <strong 
        className="font-bold tracking-wide px-2 py-1 rounded-md"
        style={{ 
          color: smartAccentColor,
          backgroundColor: accentHighlightColor
        }}>
        {children}
      </strong>
    ),
    em: ({ children, ...props }: any) => (
      <em 
        className="italic font-medium tracking-wide"
        style={{ 
          color: smartAccentColor
        }}>
        {children}
      </em>
    ),
    
    // Underlined text with personalisatie color
    u: ({ children, ...props }: any) => (
      <u 
        className="underline font-medium tracking-wide"
        style={{ 
          color: smartAccentColor, 
          textDecorationColor: smartAccentColor
        }}>
        {children}
      </u>
    ),
    
    // Highlighted text with EXTRA strong accent using personalisatie color
    mark: ({ children, ...props }: any) => (
      <mark 
        className="px-3 py-1 rounded-md font-bold"
        style={{ 
          backgroundColor: strongHighlightColor,
          color: smartAccentColor,
          border: `1px solid ${smartAccentColor}40`
        }}>
        {children}
      </mark>
    ),
    
    // Beautiful blockquotes with ACCENT HIGHLIGHTS
    blockquote: ({ children, ...props }: any) => (
      <blockquote 
        className="border-l-4 pl-6 py-4 my-6 rounded-r-lg"
        style={{ 
          borderColor: smartAccentColor,
          backgroundColor: accentHighlightColor
        }}
      >
        <div className={`italic`} style={{ color: contentStyleColor }}>
          {children}
        </div>
      </blockquote>
    ),
    
    // Code handling - inline code for technical terms, block code rendered as quotes for theory content
    code: ({ inline, children, ...props }: any) => {
      if (inline) {
        return (
          <code 
            className="rounded text-sm font-mono"
            style={{ 
              display: 'inline',                           // 🚀 EXPLICIT: Force inline display
              padding: '0.125rem 0.375rem',               // 🎨 REFINED: Smaller, cleaner padding  
              margin: '0',                                 // 🚀 RESET: No margins for inline elements
              backgroundColor: smartBackgroundColor,
              color: smartAccentColor,
              fontSize: '0.9em',                          // 🎨 SUBTLE: Slightly smaller than text
              verticalAlign: 'baseline',                  // 🎯 ALIGNMENT: Proper baseline alignment
              lineHeight: '1',                            // 🎨 TIGHT: No extra line height
              whiteSpace: 'nowrap',                       // 🚀 INLINE: Prevent line breaks
              border: `1px solid ${smartAccentColor}20`,  // 🎨 SUBTLE: Light border for definition
              borderRadius: '0.25rem'                     // 🎨 CLEAN: Consistent rounded corners
            }}
          >
            {children}
          </code>
        );
      }
      // 🎨 IMPROVED: Better styled code blocks that don't cause hydration errors
      return (
        <code 
          className="inline-block px-4 py-3 my-2 rounded-lg font-medium text-sm border max-w-full"
          style={{ 
            backgroundColor: accentHighlightColor,
            color: smartAccentColor,
            borderColor: smartAccentColor + '40',
            display: 'inline-block',
            wordBreak: 'break-word',
            fontFamily: 'inherit', // Use same font as rest of content, not monospace
            lineHeight: '1.5'
          }}
        >
          {children}
        </code>
      );
    },
    
    // Tables with beautiful styling - PRIMARY ONLY
    table: ({ children, ...props }: any) => (
      <div className="overflow-x-auto my-6">
        <table className="w-full border-collapse rounded-lg overflow-hidden shadow-sm">
          {children}
        </table>
      </div>
    ),
    thead: ({ children, ...props }: any) => (
      <thead style={{ backgroundColor: normalizedPrimaryColor }}>
        {children}
      </thead>
    ),
    th: ({ children, ...props }: any) => (
      <th 
        className="px-4 py-3 text-left font-semibold"
        style={{ 
          // Contrast text color against the primary-colored header background
          color: tableHeaderTextColor
        }}
      >
        {children}
      </th>
    ),
    td: ({ children, ...props }: any) => (
      <td 
        className={"px-4 py-3 border-b"}
        style={{ borderColor: smartAccentColor + '20', color: contentStyleColor }}
      >
        {children}
      </td>
    ),
    tr: ({ children, ...props }: any) => (
      <tr className="hover:bg-opacity-5" style={{ backgroundColor: smartBackgroundColor }}>
        {children}
      </tr>
    ),
    
    // Horizontal rules - SMART CONTRAST
    hr: ({ ...props }: any) => (
      <hr 
        className="my-8 border-t-2 rounded"
        style={{ borderColor: smartAccentColor + '30' }}
      />
    ),
    
    // Links with SMART CONTRAST
    a: ({ href, children, ...props }: any) => (
      <a 
        href={href}
        className="underline hover:no-underline transition-colors duration-200 font-medium"
        style={{ 
          color: smartAccentColor
        }}
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
      </a>
    ),
  };

  return (
    <div className={`markdown-content ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkMath, remarkGfm]}
        rehypePlugins={[rehypeKatex]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

/**
 * 🎨 SMART CONTRAST DETECTION: Adaptive colors for optimal readability
 * - Light primary colors → dark accent text for visibility
 * - Dark primary colors → primary color accent text
 * - Backgrounds still use primary color for consistency
 */
function getVariantColors(variant: string, primaryColor: string) {
  return {
    primary: primaryColor,      // One true color
    secondary: primaryColor,    // Same as primary  
    accent: primaryColor        // Same as primary
  };
} 