'use client';

import { useState } from 'react';
import { Edit3 } from 'lucide-react';

// ✏️ Edit Card Modal Interface
interface EditCardModalProps {
  card: { front: string; back: string };
  cardIndex: number;
  primaryColor: string;
  textColor: string;
  onSave: (editedCard: { front: string; back: string }) => void;
  onCancel: () => void;
}

// ✏️ Edit Card Modal Component
export function EditCardModal({ card, cardIndex, primaryColor, textColor, onSave, onCancel }: EditCardModalProps) {
  const [front, setFront] = useState(card.front);
  const [back, setBack] = useState(card.back);

  const handleSubmit = () => {
    if (front.trim() && back.trim()) {
      onSave({ front: front.trim(), back: back.trim() });
    }
  };

  return (
    <>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: primaryColor }}>
          <Edit3 className="w-6 h-6" style={{ color: textColor }} />
        </div>
        <h3 className="text-2xl font-bold text-gray-800">Flashcard Bewerken</h3>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Voorkant (Term/Vraag)
          </label>
          <textarea
            value={front}
            onChange={(e) => setFront(e.target.value)}
            className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none resize-none text-gray-900"
            rows={3}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Achterkant (Definitie/Antwoord)
          </label>
          <textarea
            value={back}
            onChange={(e) => setBack(e.target.value)}
            className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none resize-none text-gray-900"
            rows={4}
          />
        </div>
      </div>

      <div className="flex gap-3 mt-8">
        <button
          onClick={onCancel}
          className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
        >
          Annuleren
        </button>
        <button
          onClick={handleSubmit}
          disabled={!front.trim() || !back.trim()}
          className="flex-1 px-6 py-3 rounded-xl font-semibold text-white transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg"
          style={{ 
            backgroundColor: front.trim() && back.trim() ? primaryColor : '#9CA3AF' 
          }}
        >
          ✏️ Wijzigingen opslaan
        </button>
      </div>
    </>
  );
}

export default EditCardModal; 