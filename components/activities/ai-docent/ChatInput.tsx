'use client'

import React, { useRef, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Send } from 'lucide-react'
import { getUIColors } from '../../../lib/color-utils'

interface ChatInputProps {
  primaryColor: string
  textColor: 'white' | 'black' | string
  loading: boolean
  onSendMessage: (message: string) => void
}

const resolveSlashCommand = (text: string): string | null => {
  const t = text.trim()
  if (!t.startsWith('/')) return null
  const cmd = t.slice(1).toLowerCase()
  if (cmd.startsWith('uitleg')) return 'Leg het uit in 3 heldere stappen en eindig met één korte controlevraag over de kern.'
  if (cmd.startsWith('analogie')) return 'Geef één concrete analogie die dit begrijpelijk maakt. Houd het kort en praktisch.'
  if (cmd.startsWith('mc3')) return 'Stel mij 3 meerkeuzevragen, één‑voor‑één. Geen antwoorden tonen; geef pas na mijn antwoord kort goed/fout + uitleg en ga door.'
  if (cmd.startsWith('oefenopgave')) return 'Geef 1 oefenopgave zonder modelantwoord. Vraag eerst of ik een hint wil. Wacht op mijn poging. Geef daarna korte feedback en pas daarna een modelantwoord + 2 tips.'
  if (cmd.startsWith('quiz')) return 'Stel mij 5 waar/onwaar‑stellingen, één‑voor‑één. Geen antwoorden tonen; na mijn antwoord kort goed/fout met uitleg en ga verder.'
  if (cmd.startsWith('voorbeeld')) return 'Geef een concreet voorbeeld dat dit illustreert.'
  if (cmd.startsWith('check')) return 'Ik plak zo mijn antwoord. Beoordeel op kernpunten, geef 2 verbeterpunten en 1 voorbeeldzin hoe het beter kan. Wacht eerst op mijn antwoord.'
  if (cmd.startsWith('korter')) return 'Kun je dit korter uitleggen?'
  if (cmd.startsWith('verduidelijk')) return 'Kun je dit verduidelijken en stap‑voor‑stap uitleggen?'
  return null
}

const ChatInput = React.memo(function ChatInput({ 
  primaryColor, 
  textColor, 
  loading, 
  onSendMessage 
}: ChatInputProps) {
  const ui = getUIColors(textColor, primaryColor)
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

  // Rotating placeholder
  const placeholders = [
    'Stel je vraag…',
    'Laat me 3 MC‑vragen maken (/mc3)…',
    'Vraag een oefenopgave (hint eerst) (/oefenopgave)…',
    'Vraag een mini‑quiz waar/onwaar (/quiz)…',
    'Vraag uitleg in 3 stappen (/uitleg)…'
  ]
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  
  useEffect(() => {
    const id = setInterval(() => setPlaceholderIndex(i => (i + 1) % placeholders.length), 5000)
    return () => clearInterval(id)
  }, [])

  const handleSendMessage = (rawText: string) => {
    const mapped = resolveSlashCommand(rawText)
    const content = (mapped || rawText).trim()
    if (!content || loading) return
    
    onSendMessage(content)
    setInput('')
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim()) handleSendMessage(input)
  }

  return (
    <div className="space-y-2">
      <form onSubmit={onSubmit} className="flex items-end gap-2">
        <textarea
          ref={inputRef}
          rows={1}
          className="flex-1 px-4 py-3 rounded-2xl border outline-none resize-none"
          style={{ 
            borderColor: ui.text, 
            color: ui.text, 
            background: 'transparent', 
            caretColor: ui.text as any 
          }}
          value={input}
          placeholder={placeholders[placeholderIndex]}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) { 
              e.preventDefault()
              if (input.trim()) handleSendMessage(input)
            }
          }}
        />
        <motion.button 
          type="submit" 
          disabled={loading || !input.trim()} 
          className="px-5 py-3 rounded-2xl flex items-center gap-2 shadow border" 
          whileHover={{ scale: 1.03 }} 
          whileTap={{ scale: 0.98 }}
          style={{ 
            backgroundColor: primaryColor, 
            color: ui.text, 
            borderColor: ui.text 
          }}
        >
          <Send className="w-4 h-4" />
          Verstuur
        </motion.button>
      </form>
    </div>
  )
})

export default ChatInput