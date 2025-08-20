'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getLuminance } from '../../../lib/color-utils';

// 🆕 Add New Card Component Interface
interface AddNewCardComponentProps {
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  cardBackground: string;
  cardTextColor: string;
  onAddCard: (newCard: { front: string; back: string }) => void;
}

// 📋 Bulk Add Modal Interface
interface BulkAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCards: (newCard: { front: string; back: string }) => void;
  primaryColor: string;
  textColor: string;
}

// 📋 Bulk Add Modal Component
function BulkAddModal({ isOpen, onClose, onAddCards, primaryColor, textColor }: BulkAddModalProps) {
  const [bulkData, setBulkData] = useState<Array<{ front: string; back: string }>>([
    { front: '', back: '' },
    { front: '', back: '' },
    { front: '', back: '' }
  ]);

  // 🎨 Smart color logic for light/dark themes
  const isLightPrimary = getLuminance(primaryColor) > 0.5;

  const addRow = () => {
    setBulkData(prev => [...prev, { front: '', back: '' }]);
  };

  const removeRow = (index: number) => {
    if (bulkData.length > 1) {
      setBulkData(prev => prev.filter((_, i) => i !== index));
    }
  };

  const updateRow = (index: number, field: 'front' | 'back', value: string) => {
    setBulkData(prev => prev.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    ));
  };

  const handleBulkSubmit = () => {
    const validCards = bulkData.filter(card => card.front.trim() && card.back.trim());
    
    if (validCards.length > 0) {
      // Add each valid card one by one
      validCards.forEach(card => {
        onAddCards({ front: card.front.trim(), back: card.back.trim() });
      });
      
      // Reset and close
      setBulkData([{ front: '', back: '' }, { front: '', back: '' }, { front: '', back: '' }]);
      onClose();
    }
  };

  const validCardCount = bulkData.filter(card => card.front.trim() && card.back.trim()).length;

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: primaryColor }}>
                <svg className="w-6 h-6" style={{ color: textColor }} fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Bulk Flashcards Toevoegen</h3>
                <p className="text-gray-600">Voeg meerdere kaartjes tegelijk toe door de tabel in te vullen</p>
              </div>
            </div>
          </div>

          <div className="p-6 max-h-[60vh] overflow-y-auto">
            <div className="space-y-4">
              {/* Header */}
              <div className="grid grid-cols-12 gap-4 pb-2 border-b-2 border-gray-200">
                <div className="col-span-5 font-semibold text-gray-700">Voorkant (Term/Vraag)</div>
                <div className="col-span-5 font-semibold text-gray-700">Achterkant (Definitie/Antwoord)</div>
                <div className="col-span-2 font-semibold text-gray-700 text-center">Acties</div>
              </div>

              {/* Rows */}
              {bulkData.map((card, index) => (
                <div key={index} className="grid grid-cols-12 gap-4 items-center">
                  <div className="col-span-5">
                    <textarea
                      value={card.front}
                      onChange={(e) => updateRow(index, 'front', e.target.value)}
                      placeholder={`Voorkant kaart ${index + 1}`}
                      className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:outline-none resize-none text-gray-900"
                      rows={2}
                    />
                  </div>
                  <div className="col-span-5">
                    <textarea
                      value={card.back}
                      onChange={(e) => updateRow(index, 'back', e.target.value)}
                      placeholder={`Achterkant kaart ${index + 1}`}
                      className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:outline-none resize-none text-gray-900"
                      rows={2}
                    />
                  </div>
                  <div className="col-span-2 flex justify-center gap-2">
                    <button
                      onClick={addRow}
                      className="w-8 h-8 bg-green-500 hover:bg-green-600 text-white rounded-full flex items-center justify-center transition-colors"
                      title="Rij toevoegen"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                      </svg>
                    </button>
                    {bulkData.length > 1 && (
                      <button
                        onClick={() => removeRow(index)}
                        className="w-8 h-8 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors"
                        title="Rij verwijderen"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 border-t border-gray-200 bg-gray-50">
            <div className="flex justify-between items-center mb-4">
              <p className="text-sm text-gray-600">
                {validCardCount} van {bulkData.length} kaartjes zijn geldig ingevuld
              </p>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-100 transition-colors"
              >
                Annuleren
              </button>
              <button
                onClick={handleBulkSubmit}
                disabled={validCardCount === 0}
                className="flex-1 px-6 py-3 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg"
                style={{ 
                  backgroundColor: validCardCount > 0 
                    ? (isLightPrimary ? textColor : primaryColor)
                    : '#9CA3AF',
                  color: validCardCount > 0
                    ? (isLightPrimary ? primaryColor : textColor)
                    : '#FFFFFF'
                }}
              >
                📋 {validCardCount} Kaartjes Toevoegen
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// 🆕 Add New Card Component
export function AddNewCardComponent({ 
  primaryColor, 
  secondaryColor, 
  textColor, 
  cardBackground, 
  cardTextColor, 
  onAddCard 
}: AddNewCardComponentProps) {
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  // 🎮 ESC key functionality for both modals
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showModal) {
          setShowModal(false)
        } else if (showBulkModal) {
          setShowBulkModal(false)
        }
      }
    }

    if (showModal || showBulkModal) {
      document.addEventListener('keydown', handleEscapeKey)
    }

    return () => {
      document.removeEventListener('keydown', handleEscapeKey)
    }
  }, [showModal, showBulkModal])

  // 🎨 Use the same smart card colors as normal flashcards
  const isLightPrimary = getLuminance(primaryColor) > 0.5;
  const addCardBackground = isLightPrimary ? primaryColor : textColor;
  const addCardTextColor = isLightPrimary ? textColor : primaryColor;
  const addCardBorder = isLightPrimary 
    ? 'rgba(0, 0, 0, 0.15)' 
    : 'rgba(255, 255, 255, 0.2)';
  
  // 🎨 Smart icon colors - CORRECT logic for light/dark themes
  const iconCircleBackground = isLightPrimary ? textColor : primaryColor;
  const iconPlusColor = isLightPrimary ? primaryColor : textColor;

  const handleSubmit = () => {
    if (front.trim() && back.trim()) {
      const newCard = { front: front.trim(), back: back.trim() };
      console.log('🆕 AddNewCardComponent: Creating new card:', newCard);
      onAddCard(newCard);
      setFront('');
      setBack('');
      setShowModal(false);
    } else {
      console.log('❌ AddNewCardComponent: Cannot submit - missing data:', { front: front.trim(), back: back.trim() });
    }
  };

  return (
    <>
      <motion.div
        className="perspective-1000"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          className="relative w-full cursor-pointer border-2 rounded-2xl shadow-lg flex items-center justify-center p-6 transition-all duration-300 hover:shadow-xl"
          onClick={() => setShowModal(true)}
          whileHover={{ scale: 1.02 }}
          style={{
            aspectRatio: '4/3',
            backgroundColor: addCardBackground,
            borderColor: addCardTextColor
          }}
        >
          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center" 
                 style={{ 
                   backgroundColor: iconCircleBackground,
                   border: `2px solid ${iconCircleBackground}`
                 }}>
              <svg className="w-10 h-10" style={{ color: iconPlusColor }} fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
            </div>
            <h4 className="font-bold text-xl mb-2" style={{ color: addCardTextColor }}>
              <span style={{ color: iconPlusColor }}>➕</span> Voeg kaartje toe
            </h4>
            <p className="text-sm opacity-90" style={{ color: addCardTextColor }}>
              Klik om een nieuwe flashcard te maken
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* Add Card Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowModal(false)}
          >
            <motion.div
              className="bg-white rounded-2xl p-8 max-w-lg w-full shadow-2xl"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: primaryColor }}>
                  <svg className="w-6 h-6" style={{ color: textColor }} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">Nieuwe Flashcard</h3>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Voorkant (Term/Vraag)
                  </label>
                  <textarea
                    value={front}
                    onChange={(e) => setFront(e.target.value)}
                    placeholder="Bijv: Tensor Chip"
                    className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none resize-none text-gray-900"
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
                    placeholder="Bijv: Google's eigen ontworpen processor voor Pixel telefoons"
                    className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none resize-none text-gray-900"
                    rows={4}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 mt-8">
                {/* First row: Bulk Add button */}
                <button
                  onClick={() => {
                    setShowModal(false);
                    setShowBulkModal(true);
                  }}
                  className="w-full px-6 py-3 rounded-xl font-semibold transition-all duration-200 hover:shadow-lg"
                  style={{ 
                    backgroundColor: isLightPrimary ? textColor : primaryColor,
                    color: isLightPrimary ? primaryColor : textColor
                  }}
                >
                  📋 Voeg meerdere kaartjes in één keer toe
                </button>
                
                {/* Second row: Cancel and Single Add */}
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowModal(false)}
                    className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                  >
                    Annuleren
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={!front.trim() || !back.trim()}
                    className="flex-1 px-6 py-3 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg"
                    style={{ 
                      backgroundColor: front.trim() && back.trim() 
                        ? (isLightPrimary ? textColor : primaryColor)
                        : '#9CA3AF',
                      color: front.trim() && back.trim()
                        ? (isLightPrimary ? primaryColor : textColor)
                        : '#FFFFFF'
                    }}
                  >
                    Kaartje toevoegen
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Add Modal */}
      <BulkAddModal 
        isOpen={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        onAddCards={onAddCard}
        primaryColor={primaryColor}
        textColor={textColor}
      />
    </>
  );
}

export default AddNewCardComponent; 