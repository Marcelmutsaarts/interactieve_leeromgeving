'use client'

import React, { useMemo } from 'react'
import MarkdownRenderer from './MarkdownRenderer'

interface MemoizedMarkdownProps {
  content: string
  textColor: 'white' | 'black' | string
  primaryColor: string
}

// Cache for markdown rendering results
const markdownCache = new Map<string, React.ReactElement>()
const CACHE_SIZE_LIMIT = 100

const MemoizedMarkdown = React.memo(function MemoizedMarkdown({ 
  content, 
  textColor, 
  primaryColor 
}: MemoizedMarkdownProps) {
  const cacheKey = useMemo(() => 
    `${content}-${textColor}-${primaryColor}`.slice(0, 200), 
    [content, textColor, primaryColor]
  )
  
  const rendered = useMemo(() => {
    // Check cache first
    if (markdownCache.has(cacheKey)) {
      console.log('⚡ CACHE HIT: Using cached markdown render')
      return markdownCache.get(cacheKey)!
    }
    
    console.log('🔄 CACHE MISS: Rendering new markdown')
    const element = (
      <MarkdownRenderer 
        content={content} 
        textColor={textColor} 
        primaryColor={primaryColor} 
      />
    )
    
    // Cache the result
    markdownCache.set(cacheKey, element)
    
    // Limit cache size
    if (markdownCache.size > CACHE_SIZE_LIMIT) {
      const firstKey = markdownCache.keys().next().value
      markdownCache.delete(firstKey)
    }
    
    return element
  }, [cacheKey, content, textColor, primaryColor])
  
  return rendered
})

export default MemoizedMarkdown