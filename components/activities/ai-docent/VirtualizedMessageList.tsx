'use client'

import React, { useMemo, useRef, useEffect } from 'react'
import { FixedSizeList as List, ListChildComponentProps } from 'react-window'
import { motion, AnimatePresence } from 'framer-motion'
import { getUIColors, getSmartContainerColors } from '../../../lib/color-utils'
import MemoizedMarkdown from '../../ui/MemoizedMarkdown'

type ChatMessage = { role: 'user' | 'assistant', content: string }

interface MessageRowProps extends ListChildComponentProps {
  data: {
    messages: ChatMessage[]
    primaryColor: string
    textColor: 'white' | 'black' | string
    ui: any
    onSendMessage: (prompt: string) => void
  }
}

const MessageActions = React.memo(function MessageActions({ 
  message, 
  ui, 
  onSendMessage 
}: { 
  message: ChatMessage, 
  ui: any, 
  onSendMessage: (prompt: string) => void 
}) {
  const sendSuggestion = (type: 'korter' | 'verduidelijk' | 'voorbeeld') => {
    const prompt = type === 'korter'
      ? 'Kun je dit korter uitleggen?'
      : type === 'verduidelijk'
      ? 'Kun je dit verduidelijken en het stap‑voor‑stap maken?'
      : 'Geef een concreet voorbeeld dat dit verduidelijkt.'
    onSendMessage(prompt)
  }

  const getContextualSuggestions = (): Array<{ label: string; prompt: string }> => [
    { 
      label: '3 MC‑vragen', 
      prompt: 'Stel mij 3 meerkeuzevragen over de bovenstaande uitleg, één‑voor‑één. Geef nog géén antwoorden. Wacht op mijn antwoord, geef daarna kort goed/fout met uitleg en ga verder met de volgende vraag.' 
    },
    { 
      label: 'Oefenopgave', 
      prompt: 'Geef 1 oefenopgave op basis van de bovenstaande uitleg zónder modelantwoord. Vraag eerst of ik een hint wil. Wacht op mijn poging. Geef daarna korte feedback en dán pas een modelantwoord + 2 tips.' 
    },
    { 
      label: 'Vat samen', 
      prompt: 'Vat de bovenstaande uitleg samen in maximaal 5 bullets en sluit af met één korte controlevraag.' 
    }
  ]

  if (message.role !== 'assistant') return null

  return (
    <div className="mt-3 flex items-center gap-2 flex-wrap opacity-90">
      <button 
        onClick={() => navigator.clipboard.writeText(message.content)} 
        className="px-2 py-1 rounded-lg border text-xs" 
        style={{ borderColor: ui.text, color: ui.text }}
      >
        Kopieer
      </button>
      <button 
        onClick={() => sendSuggestion('korter')} 
        className="px-2 py-1 rounded-lg border text-xs" 
        style={{ borderColor: ui.text, color: ui.text }}
      >
        Korter
      </button>
      <button 
        onClick={() => sendSuggestion('verduidelijk')} 
        className="px-2 py-1 rounded-lg border text-xs" 
        style={{ borderColor: ui.text, color: ui.text }}
      >
        Verduidelijk
      </button>
      <button 
        onClick={() => sendSuggestion('voorbeeld')} 
        className="px-2 py-1 rounded-lg border text-xs" 
        style={{ borderColor: ui.text, color: ui.text }}
      >
        Voorbeeld
      </button>
      {getContextualSuggestions().map((s, i) => (
        <button 
          key={i} 
          onClick={() => onSendMessage(s.prompt)} 
          className="px-2 py-1 rounded-lg border text-xs" 
          style={{ borderColor: ui.text, color: ui.text }}
        >
          {s.label}
        </button>
      ))}
    </div>
  )
})

const MessageRow = React.memo(function MessageRow({ index, style, data }: MessageRowProps) {
  const { messages, primaryColor, textColor, ui, onSendMessage } = data
  const message = messages[index]

  if (!message) return null

  return (
    <div style={style}>
      <motion.div 
        initial={{ opacity: 0, y: 8 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="flex mb-4"
      >
        <div
          className={`max-w-[900px] rounded-2xl px-5 py-4 border ${message.role === 'assistant' ? '' : 'ml-auto'}`}
          style={message.role === 'assistant'
            ? { background: primaryColor, borderColor: ui.text, color: ui.text }
            : { background: primaryColor, borderColor: ui.text, color: ui.text }}
        >
          {message.role === 'assistant' ? (
            <div className="flex items-start gap-3" style={{ color: ui.text }}>
              <div className="text-2xl leading-none">🤖</div>
              <div className="flex-1">
                <MemoizedMarkdown 
                  content={message.content} 
                  textColor={textColor} 
                  primaryColor={primaryColor} 
                />
              </div>
            </div>
          ) : (
            <div className="whitespace-pre-wrap break-words text-sm leading-6" style={{ color: ui.text }}>
              {message.content}
            </div>
          )}
          <MessageActions message={message} ui={ui} onSendMessage={onSendMessage} />
        </div>
      </motion.div>
    </div>
  )
})

interface VirtualizedMessageListProps {
  messages: ChatMessage[]
  loading: boolean
  error: string | null
  primaryColor: string
  textColor: 'white' | 'black' | string
  onSendMessage: (prompt: string) => void
}

const LoadingIndicator = React.memo(function LoadingIndicator({ ui, bubbleAI }: { ui: any, bubbleAI: any }) {
  return (
    <div 
      className="flex items-center gap-2 px-3 py-2 w-max rounded-xl border mb-4" 
      style={{ background: bubbleAI.background, borderColor: ui.text, color: ui.text }} 
      aria-live="polite"
    >
      <div className="flex items-center gap-1">
        <motion.span 
          animate={{ opacity: [0.2, 1, 0.2] }} 
          transition={{ repeat: Infinity, duration: 1.2 }} 
          className="w-2 h-2 rounded-full" 
          style={{ backgroundColor: ui.text }} 
        />
        <motion.span 
          animate={{ opacity: [0.2, 1, 0.2] }} 
          transition={{ repeat: Infinity, duration: 1.2, delay: 0.2 }} 
          className="w-2 h-2 rounded-full" 
          style={{ backgroundColor: ui.text }} 
        />
        <motion.span 
          animate={{ opacity: [0.2, 1, 0.2] }} 
          transition={{ repeat: Infinity, duration: 1.2, delay: 0.4 }} 
          className="w-2 h-2 rounded-full" 
          style={{ backgroundColor: ui.text }} 
        />
      </div>
      <span className="text-xs">AI is aan het nadenken…</span>
    </div>
  )
})

const VirtualizedMessageList = React.memo(function VirtualizedMessageList({ 
  messages, 
  loading, 
  error, 
  primaryColor, 
  textColor, 
  onSendMessage 
}: VirtualizedMessageListProps) {
  const ui = useMemo(() => getUIColors(textColor, primaryColor), [textColor, primaryColor])
  const bubbleAI = useMemo(() => getSmartContainerColors(primaryColor, 'middle'), [primaryColor])
  const listRef = useRef<List>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (listRef.current && messages.length > 0) {
      listRef.current.scrollToItem(messages.length - 1, 'end')
    }
  }, [messages.length])

  const itemData = useMemo(() => ({
    messages,
    primaryColor,
    textColor,
    ui,
    onSendMessage
  }), [messages, primaryColor, textColor, ui, onSendMessage])

  // Only virtualize if we have many messages (>10)
  const shouldVirtualize = messages.length > 10

  if (!shouldVirtualize) {
    // For small message lists, use regular rendering for better UX
    return (
      <div className="space-y-4">
        {messages.map((m, i) => (
          <MessageRow
            key={i}
            index={i}
            style={{}}
            data={itemData}
          />
        ))}
        {loading && <LoadingIndicator ui={ui} bubbleAI={bubbleAI} />}
        {error && (
          <div className="text-sm" style={{ color: '#ef4444' }}>{error}</div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div style={{ height: Math.min(600, messages.length * 150) }}>
        <List
          ref={listRef}
          height={Math.min(600, messages.length * 150)}
          itemCount={messages.length}
          itemSize={150}
          itemData={itemData}
          overscanCount={2}
        >
          {MessageRow}
        </List>
      </div>
      
      {loading && <LoadingIndicator ui={ui} bubbleAI={bubbleAI} />}
      {error && (
        <div className="text-sm" style={{ color: '#ef4444' }}>{error}</div>
      )}
    </div>
  )
})

export default VirtualizedMessageList