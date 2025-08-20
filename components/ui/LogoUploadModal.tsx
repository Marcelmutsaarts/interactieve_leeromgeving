'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Image, ExternalLink } from 'lucide-react';

interface LogoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (url: string) => void;
  textColor: string;
  primaryColor: string;
}

export default function LogoUploadModal({ 
  isOpen, 
  onClose, 
  onSubmit, 
  textColor, 
  primaryColor 
}: LogoUploadModalProps) {
  const [logoUrl, setLogoUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  // Reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setLogoUrl('');
      setIsProcessing(false);
      setError('');
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  const validateImageUrl = (url: string): boolean => {
    // Check if URL has valid image extension
    const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.bmp'];
    const urlLower = url.toLowerCase();
    
    // Check for direct image extensions
    if (imageExtensions.some(ext => urlLower.includes(ext))) {
      return true;
    }
    
    // Allow common image hosting domains even without extensions
    const imageHosts = [
      'imgur.com', 'i.imgur.com', 
      'ibb.co', 'i.ibb.co',  // ImgBB support
      'images.unsplash.com', 
      'via.placeholder.com', 
      'picsum.photos',
      'postimg.cc', 'i.postimg.cc',  // PostImage support
      'imageban.ru',
      'cdn.', 'img.', 'image.', 'logo.',
      'githubusercontent.com',  // GitHub hosted images
      'cloudinary.com',  // Cloudinary
      'amazonaws.com'  // AWS S3
    ];
    
    if (imageHosts.some(host => urlLower.includes(host))) {
      return true;
    }
    
    // Allow Wikipedia image URLs (often without clear extensions)
    if (urlLower.includes('wikipedia.org') && urlLower.includes('file:')) {
      return true;
    }
    
    return false;
  };

  const handleSubmit = async () => {
    if (!logoUrl.trim()) return;
    
    setIsProcessing(true);
    setError('');
    
    let processedUrl = logoUrl.trim();
    
    // 🔗 Enhanced Google redirect URL processing
    try {
      if (processedUrl.includes('google.com/url?')) {
        // Find the start of query parameters after google.com/url?
        const googleUrlIndex = processedUrl.indexOf('google.com/url?');
        const queryStart = processedUrl.indexOf('?', googleUrlIndex);
        
        if (queryStart !== -1) {
          const queryString = processedUrl.substring(queryStart + 1);
          const urlParams = new URLSearchParams(queryString);
          const realUrl = urlParams.get('url');
          
          if (realUrl) {
            processedUrl = decodeURIComponent(realUrl);
            console.log('Extracted URL from Google redirect:', processedUrl);
          }
        }
      }
    } catch (error) {
      console.error('Error extracting URL from Google redirect:', error);
      setError('Fout bij verwerken van Google URL. Probeer de directe image link.');
      setIsProcessing(false);
      return;
    }
    
    // 🔍 Validate if it's likely an image URL
    if (!validateImageUrl(processedUrl)) {
      setError('Deze URL lijkt geen geldige afbeelding te zijn. Gebruik een directe link naar een afbeelding (.png, .jpg, .gif, .svg, etc.)');
      setIsProcessing(false);
      return;
    }
    
    // ✅ URL is valid, submit it
    onSubmit(processedUrl);
    setIsProcessing(false);
    onClose();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLogoUrl(e.target.value);
    // Clear error when user starts typing
    if (error) {
      setError('');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          
          {/* Modal */}
          <motion.div
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl border-4 max-w-md w-full"
              style={{ borderColor: primaryColor }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div 
                className="px-6 py-4 rounded-t-xl"
                style={{ backgroundColor: `${primaryColor}15` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: primaryColor }}
                    >
                      <Image className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-xl font-bold" style={{ color: primaryColor }}>
                      Logo Toevoegen
                    </h3>
                  </div>
                  
                  <button
                    onClick={onClose}
                    className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Logo URL
                  </label>
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={handleInputChange}
                    onKeyPress={handleKeyPress}
                    placeholder="https://example.com/logo.png"
                    className="w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 transition-all text-black"
                    style={{ 
                      borderColor: error ? '#ef4444' : (logoUrl ? primaryColor : '#e5e7eb'),
                      backgroundColor: 'white'
                    }}
                    autoFocus
                  />
                  
                  {/* Error Message */}
                  {error && (
                    <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-start gap-2">
                        <span className="text-red-500 text-sm font-medium">❌</span>
                        <span className="text-red-700 text-sm">{error}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Tips */}
                <div className="mb-6 space-y-4">
                  {/* Google Images instructies */}
                  <div className="p-4 bg-green-50 rounded-xl border-2 border-green-200">
                    <div className="flex items-start gap-2">
                      <span className="text-2xl">🖼️</span>
                                             <div className="text-sm">
                         <div className="font-bold text-green-800 mb-2">Google Images:</div>
                         <div className="grid grid-cols-2 gap-3">
                           <div className="bg-white p-3 rounded-lg border border-green-200">
                             <div className="font-semibold text-green-800 mb-1">✅ GOED:</div>
                             <div className="text-green-700 text-xs">Rechtsklik → <span className="font-bold">"Afbeeldingslink kopiëren"</span></div>
                           </div>
                           <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                             <div className="font-semibold text-red-800 mb-1">❌ FOUT:</div>
                             <div className="text-red-700 text-xs">Rechtsklik → "Koppeling kopiëren" (dit werkt NIET!)</div>
                           </div>
                         </div>
                       </div>
                    </div>
                  </div>

                  {/* Eigen afbeeldingen */}
                  <div className="p-4 bg-purple-50 rounded-xl border-2 border-purple-200">
                    <div className="flex items-start gap-2">
                      <span className="text-2xl">📤</span>
                      <div className="text-sm">
                        <div className="font-bold text-purple-800 mb-1">Eigen afbeeldingen uploaden:</div>
                                                 <div className="text-purple-700 text-xs space-y-1">
                           <div>• Ga naar <a href="https://ibb.co" target="_blank" rel="noopener noreferrer" className="font-semibold text-purple-600 hover:text-purple-800 underline">ibb.co</a> (gratis image hosting)</div>
                           <div>• Upload je logo → kopieer de link</div>
                           <div>• Plak hier de link (bijv. ibb.co/xyz123)</div>
                         </div>
                      </div>
                    </div>
                  </div>

                  
                </div>

                {/* Buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={onClose}
                    className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
                  >
                    Annuleren
                  </button>
                  
                  <button
                    onClick={handleSubmit}
                    disabled={!logoUrl.trim() || isProcessing || !!error}
                    className="flex-1 px-4 py-3 rounded-xl font-medium text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ 
                      backgroundColor: (logoUrl.trim() && !error) ? primaryColor : '#9ca3af'
                    }}
                  >
                    {isProcessing ? '⏳ Verwerken...' : '✅ Logo Toevoegen'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
} 