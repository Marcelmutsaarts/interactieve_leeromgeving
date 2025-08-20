'use client';

import React from 'react';
import { Palette } from 'lucide-react';
import { motion } from 'framer-motion';

interface ColorPaletteButtonProps {
  currentColor: string;
  textColor: string;
  onClick: () => void;
}

export default function ColorPaletteButton({ 
  currentColor, 
  textColor, 
  onClick 
}: ColorPaletteButtonProps) {
  return (
    <motion.button
      onClick={onClick}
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
      title="Kleuren aanpassen"
    >
      {/* Palette Icon */}
      <Palette 
        className="w-6 h-6" 
        style={{ color: textColor }}
      />
      
      {/* Label */}
      <span 
        className="text-sm font-medium hidden sm:inline"
        style={{ color: textColor }}
      >
        Kleuren aanpassen
      </span>
    </motion.button>
  );
} 