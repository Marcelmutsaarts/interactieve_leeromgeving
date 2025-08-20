'use client'

import React, { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getUIColors, getSmartContainerColors } from '../../../lib/color-utils'
import MemoizedMarkdown from '../../ui/MemoizedMarkdown'

type ChatMessage = { role: 'user' | 'assistant', content: string }

interface MessageListProps {
  messages: ChatMessage[]
  loading: boolean
  error: string | null
  primaryColor: string
  textColor: 'white' | 'black' | string
  onSendMessage: (prompt: string) => void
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

const LoadingIndicator = React.memo(function LoadingIndicator({ ui, bubbleAI }: { ui: any, bubbleAI: any }) {
  return (
    <div 
      className="flex items-center gap-2 px-3 py-2 w-max rounded-xl border" 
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

const MessageList = React.memo(function MessageList({ 
  messages, 
  loading, 
  error, 
  primaryColor, 
  textColor, 
  onSendMessage 
}: MessageListProps) {
  const ui = useMemo(() => getUIColors(textColor, primaryColor), [textColor, primaryColor])
  const bubbleAI = useMemo(() => getSmartContainerColors(primaryColor, 'middle'), [primaryColor])

  return (
    <div className="space-y-4">
      <AnimatePresence>
        {messages.map((m, i) => (
          <motion.div 
            key={i} 
            initial={{ opacity: 0, y: 8 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -8 }} 
            className="flex"
          >
            <div
              className={`max-w-[900px] rounded-2xl px-5 py-4 border ${m.role === 'assistant' ? '' : 'ml-auto'}`}
              style={m.role === 'assistant'
                ? { background: primaryColor, borderColor: ui.text, color: ui.text }
                : { background: primaryColor, borderColor: ui.text, color: ui.text }}
            >
              {m.role === 'assistant' ? (
                <div className="flex items-start gap-3" style={{ color: ui.text }}>
                  <div className="text-2xl leading-none">🤖</div>
                  <div className="flex-1">
                    <MemoizedMarkdown 
                      content={m.content} 
                      textColor={textColor} 
                      primaryColor={primaryColor} 
                    />
                  </div>
                </div>
              ) : (
                <div className="whitespace-pre-wrap break-words text-sm leading-6" style={{ color: ui.text }}>
                  {m.content}
                </div>
              )}
              <MessageActions message={m} ui={ui} onSendMessage={onSendMessage} />
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {loading && <LoadingIndicator ui={ui} bubbleAI={bubbleAI} />}

      {error && (
        <div className="text-sm" style={{ color: '#ef4444' }}>{error}</div>
      )}
    </div>
  )
})

export default MessageList