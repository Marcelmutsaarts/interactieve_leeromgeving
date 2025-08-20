'use client'

import React, { useEffect, useMemo, useState } from 'react'
import type { GeneratedActivity } from '../../../types/builder'
import useLocalStorage from '../../../hooks/useLocalStorage'
import usePromptCache from '../../../hooks/usePromptCache'
import ChatHeader from './ChatHeader'
import QuickActions from './QuickActions'
import VirtualizedMessageList from './VirtualizedMessageList'
import ChatInput from './ChatInput'
import SettingsModal from './SettingsModal'

interface AIDocentActivityProps {
  activity: GeneratedActivity
  shareUrl: string
  primaryColor?: string
  textColor?: 'white' | 'black' | string
  previewContextText?: string
  teacherName?: string
  educationLevel?: string
  // Hints coming from the environment (fallbacks when activity.content.topicHint is missing)
  topicHint?: string
  targetAudience?: string
  // External chat state to prevent loss on tab switching
  messages?: ChatMessage[]
  onMessagesChange?: (messages: ChatMessage[]) => void
  loading?: boolean
  onLoadingChange?: (loading: boolean) => void
  error?: string | null
  onErrorChange?: (error: string | null) => void
}

type ChatMessage = { role: 'user' | 'assistant', content: string }


const AIDocentActivity = React.memo(function AIDocentActivity({ 
  activity, 
  shareUrl, 
  primaryColor = '#7C3AED', 
  textColor = 'white', 
  previewContextText, 
  teacherName, 
  educationLevel, 
  topicHint, 
  targetAudience,
  // External state props
  messages: externalMessages,
  onMessagesChange,
  loading: externalLoading,
  onLoadingChange,
  error: externalError,
  onErrorChange
}: AIDocentActivityProps) {

  // Use external state if provided, otherwise fall back to local state for backwards compatibility
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([])
  const [localLoading, setLocalLoading] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  
  const messages = externalMessages ?? localMessages
  const loading = externalLoading ?? localLoading
  const error = externalError ?? localError
  
  const setMessages = onMessagesChange ?? setLocalMessages
  const setLoading = onLoadingChange ?? setLocalLoading
  const setError = onErrorChange ?? setLocalError

  // Debounced localStorage for messages (only if no external state)
  const storageKey = useMemo(() => `ai_docent_chat_${shareUrl}`, [shareUrl])
  const [storedMessages, setStoredMessages] = useLocalStorage<{ messages: ChatMessage[] }>(
    storageKey,
    { messages: [] },
    500 // 500ms debounce
  )

  // Load initial messages from localStorage
  useEffect(() => {
    if (!externalMessages && storedMessages.messages.length > 0) {
      setLocalMessages(storedMessages.messages)
    }
  }, [externalMessages, storedMessages.messages])

  // Save messages to localStorage (debounced)
  useEffect(() => {
    if (!externalMessages) {
      setStoredMessages({ messages })
    }
  }, [messages, externalMessages, setStoredMessages])


  // Settings with localStorage
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useLocalStorage(
    'ai_docent_settings',
    { 
      answerLength: 'normaal' as const, 
      temperature: 0.4, 
      persona: 'professor' as const,
      customPersonaText: ''
    },
    1000 // 1 second debounce for settings
  )

  // Resolve topic and audience hints from props with robust fallbacks
  const resolvedTopicHint = useMemo(() => {
    const activityTopic = (activity?.content as any)?.topicHint
    return (topicHint && String(topicHint).trim()) || (activityTopic && String(activityTopic).trim()) || ''
  }, [topicHint, activity])

  const resolvedTargetAudience = useMemo(() => {
    const activityAudience = (activity?.content as any)?.targetAudience
    return (targetAudience && String(targetAudience).trim()) || (activityAudience && String(activityAudience).trim()) || ''
  }, [targetAudience, activity])


  // Cached system prompt
  const personaPrompt = settings.persona === 'custom' 
    ? (settings.customPersonaText || '') 
    : settings.persona === 'pirate' 
    ? 'Spreek als een vriendelijke, grappige piraat; korte zeemansuitdrukkingen, bemoedigend en duidelijk.' 
    : settings.persona === 'rapper' 
    ? 'Spreek ritmisch en speels als een rapper; gebruik alledaagse taal, blijf duidelijk en respectvol.' 
    : settings.persona === 'storyteller' 
    ? 'Vertel als een enthousiaste verhalenverteller; veel beeldspraak, korte alinea\'s, en eindig met een mini cliffhanger-vraag.' 
    : 'Leg uit als een geduldige professor; rustig tempo, duidelijke definities en korte samenvattingen.'

  const cachedSystemPrompt = usePromptCache(
    previewContextText,
    teacherName,
    educationLevel,
    resolvedTopicHint,
    resolvedTargetAudience,
    personaPrompt,
    settings.answerLength,
    settings.temperature
  )

  const sendMessage = async (content: string) => {
    if (!content || loading) return
    setError(null)
    setLoading(true)
    
    const newMessagesWithUser = [...messages, { role: 'user' as const, content }]
    setMessages(newMessagesWithUser)
    
    try {
      const res = await fetch('/api/ai-docent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shareUrl,
          message: content,
          previewContextText,
          teacherName,
          educationLevel,
          topicHint: resolvedTopicHint,
          targetAudience: resolvedTargetAudience,
          history: messages.map(m => ({ role: m.role, content: m.content })).slice(-12),
          personaPrompt,
          config: {
            answerLength: settings.answerLength,
            temperature: settings.temperature,
            includeSource: 'all'
          }
        })
      })
      const raw = await res.text()
      let data: any
      try {
        data = JSON.parse(raw)
      } catch {
        // Non‑JSON response (e.g., Internal Server Error HTML)
        throw new Error(raw || `Serverfout (${res.status})`)
      }
      if (!data?.success) throw new Error(data?.error || `Serverfout (${res.status})`)
      setMessages([...newMessagesWithUser, { role: 'assistant', content: data.answer }])
    } catch (e: any) {
      setError(e?.message || 'Er ging iets mis')
    } finally {
      setLoading(false)
    }
  }

  const resetChat = () => {
    setMessages([])
    setError(null)
    // Only clear localStorage if using local state
    if (!externalMessages) {
      setStoredMessages({ messages: [] })
    }
  }

  return (
    <div className="space-y-4">
      <ChatHeader
        primaryColor={primaryColor}
        textColor={textColor}
        onReset={resetChat}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      
      <QuickActions
        primaryColor={primaryColor}
        textColor={textColor}
        resolvedTopicHint={resolvedTopicHint}
        loading={loading}
        onSendMessage={sendMessage}
      />

      <VirtualizedMessageList
        messages={messages}
        loading={loading}
        error={error}
        primaryColor={primaryColor}
        textColor={textColor}
        onSendMessage={sendMessage}
      />

      <ChatInput
        primaryColor={primaryColor}
        textColor={textColor}
        loading={loading}
        onSendMessage={sendMessage}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSettingsChange={setSettings}
        primaryColor={primaryColor}
        textColor={textColor}
      />
    </div>
  )
})

export default AIDocentActivity

