'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Plus, ChevronDown, Tag, Image, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface AddSectionButtonProps {
  textColor: string;
  onAddBadge: () => void;
  onAddLogo: () => void;
  onAddTextBlock: () => void;
  onOpenLogoModal: () => void; // NEW: Open logo modal instead of auto-add
  // NEW: Current counts for limits
  badgeCount?: number;
  logoCount?: number;
  textBlockCount?: number;
  maxItems?: number;
}

export default function AddSectionButton({ 
  textColor, 
  onAddBadge, 
  onAddLogo, 
  onAddTextBlock,
  onOpenLogoModal,
  badgeCount = 0,
  logoCount = 0,
  textBlockCount = 0,
  maxItems = 2
}: AddSectionButtonProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isDropdownOpen]);

  const sectionOptions = [
    {
      id: 'badge',
      label: 'Badge toevoegen',
      description: `Doelgroep, docent of school (${badgeCount}/${maxItems})`,
      icon: Tag,
      disabled: badgeCount >= maxItems,
      onClick: () => {
        if (badgeCount < maxItems) {
          onAddBadge();
          setIsDropdownOpen(false);
        }
      }
    },
    {
      id: 'logo',
      label: 'Logo toevoegen',
      description: `School of organisatie logo (${logoCount}/${maxItems})`,
      icon: Image,
      disabled: logoCount >= maxItems,
      onClick: () => {
        if (logoCount < maxItems) {
          onOpenLogoModal();
          setIsDropdownOpen(false);
        }
      }
    },
    {
      id: 'textblock',
      label: 'Tekstblok toevoegen',
      description: `Welkomst of context sectie (${textBlockCount}/${maxItems})`,
      icon: FileText,
      disabled: textBlockCount >= maxItems,
      onClick: () => {
        if (textBlockCount < maxItems) {
          onAddTextBlock();
          setIsDropdownOpen(false);
        }
      }
    }
  ];

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Main Button */}
      <motion.button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center gap-2 px-5 py-2 rounded-xl backdrop-blur-md shadow-lg border-2 transition-all duration-300 hover:scale-105 min-h-[40px]"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.15)',
          borderColor: textColor,
          backdropFilter: 'blur(8px)'
        }}
        whileHover={{ 
          scale: 1.05,
          backgroundColor: 'rgba(255, 255, 255, 0.25)'
        }}
        whileTap={{ scale: 0.95 }}
        title="Sectie toevoegen"
      >
        {/* Plus Icon */}
        <Plus 
          className="w-4 h-4" 
          style={{ color: textColor }}
        />
        
        {/* Label */}
        <span 
          className="text-sm font-medium hidden sm:inline"
          style={{ color: textColor }}
        >
          Sectie toevoegen
        </span>

        {/* Dropdown Arrow */}
        <motion.div
          animate={{ rotate: isDropdownOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown 
            className="w-4 h-4" 
            style={{ color: textColor }}
          />
        </motion.div>
      </motion.button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isDropdownOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute top-full left-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden z-50"
          >
            {sectionOptions.map((option, index) => {
              const IconComponent = option.icon;
              return (
                <motion.button
                  key={option.id}
                  onClick={option.onClick}
                  disabled={option.disabled}
                  className={`w-full px-4 py-3 text-left transition-colors flex items-center gap-3 border-b border-gray-100 last:border-b-0 ${
                    option.disabled 
                      ? 'opacity-50 cursor-not-allowed bg-gray-50' 
                      : 'hover:bg-gray-50 cursor-pointer'
                  }`}
                  whileHover={!option.disabled ? { backgroundColor: 'rgba(0, 0, 0, 0.02)' } : {}}
                  whileTap={!option.disabled ? { scale: 0.98 } : {}}
                >
                  {/* Icon */}
                  <div className={`p-2 rounded-xl ${
                    option.disabled ? 'bg-gray-200' : 'bg-purple-100'
                  }`}>
                    <IconComponent className={`w-4 h-4 ${
                      option.disabled ? 'text-gray-400' : 'text-purple-600'
                    }`} />
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1">
                    <div className={`font-semibold text-sm ${
                      option.disabled ? 'text-gray-400' : 'text-gray-900'
                    }`}>
                      {option.label}
                    </div>
                    <div className={`text-xs ${
                      option.disabled ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {option.description}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
} 