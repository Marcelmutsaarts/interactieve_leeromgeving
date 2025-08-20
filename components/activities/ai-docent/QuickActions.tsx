'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { BookOpenText, List, ClipboardCheck, ListChecks, Sparkles } from 'lucide-react'
import { getUIColors } from '../../../lib/color-utils'

const buildCapabilities = (topic?: string): Array<{ icon: React.ReactNode; label: string; prompt: string }> => ([
  {
    icon: <BookOpenText className="w-4 h-4" />, 
    label: 'Leg uit in 3 stappen',
    prompt: topic
      ? `Leg '${topic}' uit in 3 heldere stappen. Eindig met één korte controlevraag over de kern.`
      : 'Leg het uit in 3 heldere stappen. Eindig met één korte controlevraag over de kern.'
  },
  {
    icon: <List className="w-4 h-4" />, 
    label: 'Maak 3 MC‑vragen',
    prompt: topic
      ? `Stel mij 3 meerkeuzevragen over '${topic}', één‑voor‑één. Geef nog géén antwoorden. Wacht op mijn antwoord, zeg of het goed/fout is met een korte uitleg, en ga dan door naar de volgende vraag.`
      : 'Stel mij 3 meerkeuzevragen, één‑voor‑één. Geen antwoorden tonen; geef pas na mijn antwoord kort goed/fout + uitleg en ga door.'
  },
  {
    icon: <ClipboardCheck className="w-4 h-4" />, 
    label: 'Oefenopgave (hint eerst)',
    prompt: topic
      ? `Geef 1 oefenopgave over '${topic}' zónder modelantwoord. Vraag eerst of ik een hint wil. Wacht op mijn poging. Geef daarna korte feedback en pas daarna een modelantwoord + 2 tips om te verbeteren.`
      : 'Geef 1 oefenopgave zonder modelantwoord. Vraag eerst of ik een hint wil. Wacht op mijn poging. Geef daarna korte feedback en pas daarna een modelantwoord + 2 tips.'
  },
  {
    icon: <ListChecks className="w-4 h-4" />, 
    label: 'Mini‑quiz (waar/onwaar)',
    prompt: topic
      ? `Stel mij 5 waar/onwaar‑stellingen over '${topic}', één‑voor‑één. Toon nog géén antwoorden. Wacht op mijn antwoord, geef dan kort goed/fout met uitleg en ga verder.`
      : 'Stel mij 5 waar/onwaar‑stellingen, één‑voor‑één. Geen antwoorden tonen; na mijn antwoord kort goed/fout met uitleg en ga verder.'
  },
  {
    icon: <Sparkles className="w-4 h-4" />, 
    label: 'Voorbeeld',
    prompt: topic
      ? `Geef een concreet voorbeeld dat '${topic}' illustreert.`
      : 'Geef een concreet voorbeeld dat dit illustreert.'
  }
])

interface QuickActionsProps {
  primaryColor: string
  textColor: 'white' | 'black' | string
  resolvedTopicHint: string
  loading: boolean
  onSendMessage: (prompt: string) => void
}

const QuickActions = React.memo(function QuickActions({ 
  primaryColor, 
  textColor, 
  resolvedTopicHint, 
  loading, 
  onSendMessage 
}: QuickActionsProps) {
  const ui = getUIColors(textColor, primaryColor)
  const capabilities = buildCapabilities(resolvedTopicHint)

  return (
    <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
      {capabilities.map((c, idx) => (
        <motion.button
          key={idx}
          onClick={() => onSendMessage(c.prompt)}
          whileHover={{ y: -2, scale: 1.02 }} 
          whileTap={{ scale: 0.98 }}
          className="flex items-center gap-2 whitespace-nowrap px-3 py-2 rounded-xl border text-sm shadow-sm"
          style={{ borderColor: ui.text, color: ui.text, background: ui.background }}
          disabled={loading}
        >
          {c.icon}
          {c.label}
        </motion.button>
      ))}
    </div>
  )
})

export default QuickActions