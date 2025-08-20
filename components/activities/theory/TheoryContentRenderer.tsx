'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BookOpen, 
  Lightbulb, 
  Target, 
  Beaker, 
  AlertTriangle, 
  TrendingUp,
  Key,
  MessageCircle,
  X,
  Send,
  Edit3,
  Save,
  ChevronDown,
  ChevronUp,
  HelpCircle
} from 'lucide-react';
import type { 
  TheoryContent, 
  GeneratedContentBlock, 
  ContentBlockType 
} from '../../../types/builder';
// 🆕 Import for correct content block ordering
import { CONTENT_BLOCK_DEFINITIONS } from '../../../lib/activities/content-blocks';
// 🆕 Import MarkdownRenderer for beautiful content formatting
import MarkdownRenderer from '../../ui/MarkdownRenderer';
// 🎨 Import color utilities
import { hexToRgba, getUIColors, getLuminance } from '../../../lib/color-utils';

interface TheoryContentRendererProps {
  theoryContent: TheoryContent;
  primaryColor?: string;
  // 🎨 REMOVED: secondaryColor - Pure Primary Simplicity
  textColor?: 'white' | 'black' | string;
  // 🆕 Feedback mode props
  feedbackMode?: boolean;
  onContentBlockFeedback?: (blockType: ContentBlockType, blockId: string, feedback: string) => void;
  // 🗑️ NEW: Delete mode props
  onContentBlockDelete?: (blockType: ContentBlockType) => void;
  // ✏️ NEW: Manual edit mode props
  onContentBlockEdit?: (blockType: ContentBlockType, newContent: string) => void;
  regeneratingBlocks?: Set<string>;
  deletingBlocks?: Set<string>;
  // 🌟 Smart container colors for visual hierarchy
  outerContainerColors?: { background: string; border: string; hover: string; solid: string; };
  middleContainerColors?: { background: string; border: string; hover: string; solid: string; };
  innerContainerColors?: { background: string; border: string; hover: string; solid: string; };
}

export default function TheoryContentRenderer({ 
  theoryContent, 
  primaryColor = '#7C3AED', 
  // 🎨 REMOVED: secondaryColor - Pure Primary Simplicity
  textColor = 'white',
  feedbackMode = false,
  onContentBlockFeedback,
  onContentBlockDelete,
  onContentBlockEdit,
  regeneratingBlocks = new Set(),
  deletingBlocks = new Set(),
  outerContainerColors,
  middleContainerColors,
  innerContainerColors
}: TheoryContentRendererProps) {
  const [activeFeedbackBlock, setActiveFeedbackBlock] = useState<string | null>(null);
  // 🗑️ Delete modal state
  const [activeDeleteBlock, setActiveDeleteBlock] = useState<string | null>(null);
  // ✏️ NEW: Manual edit mode state
  const [isManualEditMode, setIsManualEditMode] = useState(false);
  const [activeEditBlock, setActiveEditBlock] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState<{[blockType: string]: string}>({});

  // 🎨 Smart Contrast Detection: Get adaptive UI colors based on primaryColor
  const smartColors = getUIColors(textColor, primaryColor);
  
  // 🎯 SMART HEADER COLOR LOGIC: Use primary color for headers when primary is dark
  const isDarkPrimary = getLuminance(primaryColor) <= 0.5;
  const getSmartHeaderColor = () => {
    if (isDarkPrimary) {
      return primaryColor;
    }
    // Use textColor for light primary colors
    if (textColor === 'white') return '#ffffff';
    if (textColor === 'black') return '#000000';
    return textColor;
  };
  const smartHeaderColor = getSmartHeaderColor();
  
  // 🎯 HEX-AWARE DETECTIVE FIX: Handle both string keywords and hex colors
  const miniHeaderTextColor = (() => {
    const colorStr = String(textColor);
    if (textColor === 'white') return '#ffffff';
    if (textColor === 'black') return '#000000';
    if (colorStr.startsWith('#')) {
      return colorStr; // Direct hex color
    }
    return colorStr; // Fallback to whatever was passed
  })();
  
     console.log('🔍 HEX-AWARE DEBUG:', {
     textColor,
     textColorType: typeof textColor,
     colorStr: String(textColor),
     isHexColor: String(textColor).startsWith('#'),
     primaryColor,
     finalMiniHeaderColor: miniHeaderTextColor
   });
  
  // 🌟 Use Smart Container Colors if provided, otherwise fallback to existing logic
  const contentBlockBgColor = innerContainerColors?.solid || 'rgba(255, 255, 255, 0.95)';
  const contentBlockTextColor = '#000000'; // Always black text (readable)
  const contentBlockBorderColor = innerContainerColors?.solid || hexToRgba(primaryColor, 0.2);
  
  // 🆕 Smart Card Styling: Use smart container colors for perfect hierarchy
  const smartCardStyling = {
    backgroundColor: contentBlockBgColor,
    borderColor: contentBlockBorderColor,
    borderWidth: '1px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08), 0 2px 4px rgba(0, 0, 0, 0.06)'
  };

  // Get ordered content blocks based on CONTENT_BLOCK_DEFINITIONS
  const orderedBlocks = getOrderedContentBlocks(theoryContent.blocks);

  const openFeedbackModal = (blockType: ContentBlockType) => {
    console.log('🚀 DEBUG: openFeedbackModal called with blockType:', blockType);
    setActiveFeedbackBlock(blockType);
  };

  const closeFeedbackModal = () => {
    console.log('🚀 DEBUG: closeFeedbackModal called');
    setActiveFeedbackBlock(null);
  };

  // 🗑️ Delete modal functions
  const openDeleteModal = (blockType: ContentBlockType) => {
    console.log('🗑️ DEBUG: openDeleteModal called with blockType:', blockType);
    setActiveDeleteBlock(blockType);
  };

  const closeDeleteModal = () => {
    console.log('🗑️ DEBUG: closeDeleteModal called');
    setActiveDeleteBlock(null);
  };

  const confirmDelete = () => {
    if (activeDeleteBlock && onContentBlockDelete) {
      console.log('🗑️ DEBUG: Confirming delete for blockType:', activeDeleteBlock);
      onContentBlockDelete(activeDeleteBlock as ContentBlockType);
      closeDeleteModal();
    }
  };

  // ✏️ NEW: Manual edit modal functions
  const openEditModal = (blockType: ContentBlockType) => {
    console.log('✏️ DEBUG: openEditModal called with blockType:', blockType);
    setActiveEditBlock(blockType);
    // Initialize with current content if not already edited
    if (!editedContent[blockType]) {
      const currentBlock = theoryContent.blocks[blockType]; // 🔧 FIX: blocks is object, not array
      if (currentBlock) {
        setEditedContent(prev => ({
          ...prev,
          [blockType]: currentBlock.content?.text || ''
        }));
      }
    }
  };

  const closeEditModal = () => {
    console.log('✏️ DEBUG: closeEditModal called');
    setActiveEditBlock(null);
  };

  const saveEditedContent = () => {
    if (activeEditBlock && editedContent[activeEditBlock]) {
      console.log('✏️ DEBUG: Saving edited content for blockType:', activeEditBlock);
      
      // Call the parent callback to persist the changes
      if (onContentBlockEdit) {
        onContentBlockEdit(activeEditBlock as ContentBlockType, editedContent[activeEditBlock]);
      }
      
      closeEditModal();
    }
  };

  const submitFeedback = (submittedFeedback: string) => {
    console.log('🚀 DEBUG: submitFeedback called', { 
      activeFeedbackBlock, 
      submittedFeedback: submittedFeedback ? submittedFeedback.substring(0, 50) : 'undefined', 
      submittedFeedbackLength: submittedFeedback ? submittedFeedback.length : 0,
      submittedFeedbackTrimmed: submittedFeedback ? submittedFeedback.trim().length : 0,
      hasCallback: !!onContentBlockFeedback 
    });
    
    if (activeFeedbackBlock && submittedFeedback && submittedFeedback.trim() && onContentBlockFeedback) {
      console.log('🚀 DEBUG: Calling onContentBlockFeedback with:', activeFeedbackBlock);
      onContentBlockFeedback(activeFeedbackBlock as ContentBlockType, `${activeFeedbackBlock}-${Date.now()}`, submittedFeedback);
      closeFeedbackModal();
    } else {
      console.log('🚀 DEBUG: submitFeedback failed - missing requirements:', {
        hasActiveFeedbackBlock: !!activeFeedbackBlock,
        activeFeedbackBlock: activeFeedbackBlock,
        hasFeedbackText: !!(submittedFeedback && submittedFeedback.trim()),
        submittedFeedback: `"${submittedFeedback || 'undefined'}"`,
        submittedFeedbackLength: submittedFeedback ? submittedFeedback.length : 0,
        hasCallback: !!onContentBlockFeedback,
        callbackType: typeof onContentBlockFeedback
      });
    }
  };

  if (orderedBlocks.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">Geen contentblokken beschikbaar.</p>
      </div>
    );
  }

  return (
    <>
      <motion.div 
        className="space-y-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        {/* 🆕 Feedback Mode Indicator */}
        {feedbackMode && (
          <motion.div 
            className="bg-gradient-to-r from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-xl p-4"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center gap-3 text-purple-800">
              <MessageCircle className="w-5 h-5" />
              <span className="font-semibold">💭 Feedback Mode</span>
              <span className="text-sm">- Klik op &quot;Verbeter dit blok&quot; om specifieke feedback te geven per content block</span>
            </div>
          </motion.div>
        )}

        {/* Content Blocks Navigation (for longer content) */}
        {orderedBlocks.length > 2 && (
          <motion.div 
            className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h4 
              className="font-semibold mb-4 text-center"
              style={{ 
                color: `${miniHeaderTextColor} !important`, // 🎯 textColor (rood/roze)
                WebkitTextFillColor: `${miniHeaderTextColor} !important`,
                textShadow: 'none' // Remove shadows
              }}
            >
              Ga direct naar:
            </h4>
            <div className={`grid gap-3 text-sm justify-center mx-auto max-w-4xl ${orderedBlocks.length === 2 ? 'grid-cols-2' : orderedBlocks.length >= 3 ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3' : 'grid-cols-1'}`}>
              {orderedBlocks.map((block, index) => (
                <button
                  key={block.type}
                  onClick={() => {
                    const element = document.getElementById(`content-block-${block.type}`);
                    element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="group relative flex items-center justify-center p-4 rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-lg cursor-pointer transform !text-current"
                                    style={{
                    background: smartColors.navigationButton.background,
                    border: `2px solid ${smartColors.navigationButton.border}`,
                    color: `${miniHeaderTextColor} !important`, // 🎯 FORCE IMPORTANT: Override everything!
                    // 🚨 MULTI-BROWSER FORCE: Override any CSS conflicts
                    colorScheme: 'unset',
                    WebkitTextFillColor: `${miniHeaderTextColor} !important`, // Force text color for webkit
                    fill: miniHeaderTextColor, // Force SVG text color
                    // 🚨 CSS VARIABLE: Correct way to set custom property
                    '--mini-header-color': miniHeaderTextColor
                  } as React.CSSProperties}
                >
                  <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                       style={{ backgroundColor: smartColors.navigationButton.hover, opacity: 0.1 }}>
                  </div>
                  <span 
                    className="relative font-semibold text-sm tracking-wide"
                    style={{ 
                      color: `${miniHeaderTextColor} !important`, // 🚨 TRIPLE FORCE: Direct span styling with !important
                      WebkitTextFillColor: `${miniHeaderTextColor} !important`,
                      textShadow: 'none' // Remove any text shadows that might interfere
                    }}
                  >
                    {getContentBlockTitle(block.type)}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        )}



        {/* Render Each Content Block in Correct Order */}
        {orderedBlocks.map((block, index) => {
          const delayOffset = index * 0.2;
          const commonProps = {
            block,
            delayOffset,
            primaryColor,
            // 🎨 REMOVED: secondaryColor - Pure Primary Simplicity
            textColor,
            smartHeaderColor, // 🎯 NEW: Pass smart header color to renderer functions
            feedbackMode,
            onContentBlockFeedback,
            onContentBlockDelete, // 🗑️ Pass delete callback
            openFeedbackModal, // Pass the modal function
            openEditModal, // ✏️ NEW: Pass the edit modal function
            regeneratingBlocks,
            deletingBlocks, // 🗑️ Pass deleting blocks state
            // 🎨 Smart Dynamic Contrast System
            contentBlockBgColor,
            contentBlockTextColor,
            contentBlockBorderColor,
            smartColors,
            // 🆕 Smart Card Styling
            smartCardStyling,
            // 🌟 Full Container Hierarchy
            outerContainerColors,
            middleContainerColors,
            innerContainerColors
          };

          switch (block.type) {
            case 'kernconcept':
              return <KernconceptRenderer key={block.type} {...commonProps} openDeleteModal={openDeleteModal} openEditModal={openEditModal} />;
            case 'sleutelbegrippen':
              return <SleutelbegrippenRenderer key={block.type} {...commonProps} openDeleteModal={openDeleteModal} openEditModal={openEditModal} />;
            case 'praktijkvoorbeeld':
              return <PraktijkvoorbeedRenderer key={block.type} {...commonProps} openDeleteModal={openDeleteModal} openEditModal={openEditModal} />;
            case 'uitgewerkt-voorbeeld':
              return <UitgewerktVoorbeeldRenderer key={block.type} {...commonProps} openDeleteModal={openDeleteModal} openEditModal={openEditModal} />;
            case 'analogie':
              return <AnalogieRenderer key={block.type} {...commonProps} openDeleteModal={openDeleteModal} openEditModal={openEditModal} />;
            case 'misvattingen':
              return <MisvattingenRenderer key={block.type} {...commonProps} openDeleteModal={openDeleteModal} openEditModal={openEditModal} />;

            default:
              return <DefaultContentBlockRenderer key={block.type} {...commonProps} openDeleteModal={openDeleteModal} openEditModal={openEditModal} />;
          }
        })}


      </motion.div>

      {/* 🗑️ Content Block Delete Modal */}
      <ContentBlockDeleteModal
        isOpen={!!activeDeleteBlock}
        blockType={activeDeleteBlock as ContentBlockType}
        onConfirm={confirmDelete}
        onClose={closeDeleteModal}
      />

      {/* 🆕 Content Block Feedback Modal */}
      <ContentBlockFeedbackModal
        isOpen={!!activeFeedbackBlock}
        blockType={activeFeedbackBlock as ContentBlockType}
        onSubmit={submitFeedback}
        onClose={closeFeedbackModal}
      />

      {/* ✏️ NEW: Content Block Edit Modal */}
      <ContentBlockEditModal
        isOpen={!!activeEditBlock}
        blockType={activeEditBlock as ContentBlockType}
        currentContent={activeEditBlock ? (editedContent[activeEditBlock] || 
          ((theoryContent.blocks as any)[activeEditBlock] && 
           (theoryContent.blocks as any)[activeEditBlock].content && 
           typeof (theoryContent.blocks as any)[activeEditBlock].content.text === 'string' 
           ? (theoryContent.blocks as any)[activeEditBlock].content.text 
           : '')) : ''}
        onSave={saveEditedContent}
        onClose={closeEditModal}
        onContentChange={(content) => {
          if (activeEditBlock) {
            setEditedContent(prev => ({
              ...prev,
              [activeEditBlock]: content
            }));
          }
        }}
      />
    </>
  );
}

/**
 * Individual Content Block Renderer
 */
interface ContentBlockRendererProps {
  block: GeneratedContentBlock;
  delayOffset: number;
  primaryColor: string;
  // 🎨 REMOVED: secondaryColor - Pure Primary Simplicity
  textColor: 'white' | 'black' | string;
  smartHeaderColor: string; // 🎯 NEW: Smart header color based on primary color darkness
  feedbackMode?: boolean;
  onContentBlockFeedback?: (blockType: ContentBlockType) => void;
  openFeedbackModal?: (blockType: ContentBlockType) => void; // Add modal function prop
  regeneratingBlocks?: Set<string>;
}

// ContentBlockRenderer function removed - was unused legacy code

/**
 * SPECIFIC CONTENT BLOCK RENDERERS
 */

function KernconceptRenderer({ block, delayOffset, primaryColor, textColor, smartHeaderColor, feedbackMode, onContentBlockFeedback, onContentBlockDelete, openFeedbackModal, openDeleteModal, openEditModal, regeneratingBlocks, deletingBlocks, contentBlockBgColor, contentBlockTextColor, contentBlockBorderColor, smartColors, outerContainerColors, middleContainerColors, innerContainerColors }: any) {
  const isRegenerating = regeneratingBlocks?.has(block.type);

  // 🚨 CRITICAL DEBUG: Log all delete-related props
  console.log('🗑️ KERNCONCEPT DELETE DEBUG:', {
    blockType: block.type,
    feedbackMode,
    onContentBlockDelete: !!onContentBlockDelete,
    onContentBlockDeleteType: typeof onContentBlockDelete,
    openDeleteModal: !!openDeleteModal,
    openDeleteModalType: typeof openDeleteModal,
    deletingBlocks: deletingBlocks ? Array.from(deletingBlocks) : null,
    allProps: {
      feedbackMode,
      onContentBlockFeedback: !!onContentBlockFeedback,
      onContentBlockDelete: !!onContentBlockDelete,
      openDeleteModal: !!openDeleteModal
    }
  });

    // 🔍 DEBUG: Log container colors to find the problem
  console.log('🔍 KERNCONCEPT DETAILED DEBUG:', {
    primaryColor,
    outerContainerColors: {
      background: outerContainerColors?.solid,
      solid: outerContainerColors?.solid,
      border: outerContainerColors?.solid
    },
    middleContainerColors: {
      background: middleContainerColors?.solid,
      solid: middleContainerColors?.solid,
      border: middleContainerColors?.solid
    },
    innerContainerColors: {
      background: innerContainerColors?.solid,
      solid: innerContainerColors?.solid,
      border: innerContainerColors?.solid
    }
  });
  
  return (
    <motion.div
      id={`content-block-${block.type}`}
      className="rounded-2xl p-6 border shadow-lg relative"
      style={{
        backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.15)',
        borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.08)'
      }}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delayOffset, duration: 0.6 }}
    >
        {/* 🆕 Action Buttons Container - Feedback, Edit & Delete */}
        {feedbackMode && (
          <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
            {/* 🗑️ Delete Button */}
            {onContentBlockDelete && (
              <motion.button
                onClick={() => {
                  console.log('🗑️ DEBUG: Delete button clicked for blockType:', block.type);
                  const isDeleting = deletingBlocks?.has(block.type);
                  if (!isDeleting && !isRegenerating) {
                    openDeleteModal(block.type);
                  }
                }}
                disabled={isRegenerating || deletingBlocks?.has(block.type)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                  isRegenerating || deletingBlocks?.has(block.type)
                    ? 'bg-gray-400 cursor-not-allowed text-white' 
                    : 'bg-red-600 text-white hover:bg-red-700'
                }`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: delayOffset + 0.1, duration: 0.3 }}
                whileHover={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 1.05 } : {}}
                whileTap={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 0.95 } : {}}
              >
                {deletingBlocks?.has(block.type) ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verwijderen...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    🗑️
                  </>
                )}
              </motion.button>
            )}
            
            {/* ✏️ Manual Edit Button */}
            <motion.button
              onClick={() => {
                console.log('✏️ DEBUG: Manual edit button clicked for blockType:', block.type);
                if (!isRegenerating) {
                  openEditModal(block.type);
                }
              }}
              disabled={isRegenerating}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating 
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.15, duration: 0.3 }}
              whileHover={!isRegenerating ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating ? { scale: 0.95 } : {}}
            >
              {isRegenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Even geduld...</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-4 h-4" />
                  ✏️ Handmatig bewerken
                </>
              )}
            </motion.button>
            
            {/* 🤖 AI Feedback Button */}
            {openFeedbackModal && (
              <motion.button
                onClick={() => {
                  console.log('🚀 DEBUG: AI Feedback button clicked for blockType:', block.type);
                  if (!isRegenerating) {
                    openFeedbackModal(block.type);
                  }
                }}
                disabled={isRegenerating}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                  isRegenerating 
                    ? 'bg-gray-400 cursor-not-allowed text-white' 
                    : 'text-white hover:opacity-90'
                }`}
                style={!isRegenerating ? { backgroundColor: smartColors.feedbackButton.background, color: smartColors.feedbackButton.text } : {}}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: delayOffset + 0.2, duration: 0.3 }}
                whileHover={!isRegenerating ? { scale: 1.05 } : {}}
                whileTap={!isRegenerating ? { scale: 0.95 } : {}}
              >
                {isRegenerating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>AI is aan het toveren... 🪄</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    🤖 AI verbetermodus
                  </>
                )}
              </motion.button>
            )}
          </div>
        )}

        <div className="flex items-center gap-4 mb-6">
          <div 
            className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg"
            style={{ backgroundColor: smartColors.contentIcon.background }}
          >
            <Target className="w-8 h-8" style={{ color: smartColors.contentIcon.icon }} />
          </div>
          <div>
            <h3 
              className="text-3xl font-bold"
              style={{ 
                color: smartHeaderColor
              }}
            >
              Kernconcept
            </h3>
          </div>
        </div>
        
        {/* 🌟 INNER CONTAINER - Lightest layer (content) */}
        <motion.div
          className="relative z-10 backdrop-blur-sm rounded-xl p-8 border shadow-sm"
          style={{ 
            backgroundColor: innerContainerColors?.solid || contentBlockBgColor,
            borderColor: innerContainerColors?.solid || contentBlockBorderColor
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: delayOffset + 0.4, duration: 0.8 }}
        >
          {/* 🛡️ DEFENSIVE RENDERING: Extra safety check to prevent undefined errors */}
          {block && block.content && typeof block.content.text === 'string' ? (
            <MarkdownRenderer 
              content={block.content.text}
              textColor={textColor}
              primaryColor={primaryColor}
              variant="kernconcept"
              useSmartTextColor={true}
              className="enhanced-reading-experience"
            />
          ) : (
            <MarkdownRenderer 
              content="Nog geen inhoud..."
              textColor={textColor}
              primaryColor={primaryColor}
              variant="kernconcept"
              useSmartTextColor={true}
              className="enhanced-reading-experience"
            />
          )}
        </motion.div>
    </motion.div>
  );
}

function SleutelbegrippenRenderer({ block, delayOffset, primaryColor, textColor, smartHeaderColor, feedbackMode, onContentBlockFeedback, onContentBlockDelete, openFeedbackModal, openDeleteModal, openEditModal, regeneratingBlocks, deletingBlocks, contentBlockBgColor, contentBlockTextColor, contentBlockBorderColor, smartColors, smartCardStyling, outerContainerColors, middleContainerColors, innerContainerColors }: any) {
  const isRegenerating = regeneratingBlocks?.has(block.type);
  
  // 🎯 SMART CARD STYLING: Voor donkere primary colors special handling
  const isDarkPrimary = getLuminance(primaryColor) <= 0.5;
  
  // 🎨 Smart container en card styling
  const smartInnerContainerBg = isDarkPrimary ? textColor : (innerContainerColors?.solid || contentBlockBgColor);
  const smartCardTextColor = isDarkPrimary ? primaryColor : (textColor === 'white' ? '#ffffff' : textColor === 'black' ? '#000000' : textColor);
  
  // 🔍 DEBUG: Log smart card styling
  console.log('🎨 SLEUTELBEGRIPPEN SMART STYLING:', {
    primaryColor,
    textColor,
    isDarkPrimary,
    smartInnerContainerBg,
    smartCardTextColor,
    logic: isDarkPrimary ? 'Dark primary: container=textColor, cards=primaryColor' : 'Light primary: normal styling'
  });
  
  // 🔧 DEBUG: Log the actual content structure
  console.log('🔍 SLEUTELBEGRIPPEN DEBUG:', {
    blockType: block.type,
    contentKeys: Object.keys(block.content || {}),
    content: block.content,
    hasTerms: !!block.content?.terms,
    hasText: !!block.content?.text
  });
  
  // Parse terms from content - try multiple sources
  let terms = [];
  
  // 🆕 FIRST: Check if we already have parsed terms (new format)
  if (block.content?.terms && Array.isArray(block.content.terms)) {
    terms = block.content.terms;
    console.log('✅ Using parsed terms from content.terms:', terms.length);
  }
  // SECOND: Try to parse from text (legacy format)  
  else if (block.content?.text) {
    try {
              const parsedContent = JSON.parse(block.content?.text || '[]');
      terms = Array.isArray(parsedContent) ? parsedContent : [];
      console.log('✅ Parsed terms from content.text JSON:', terms.length);
    } catch {
      // Fallback: treat as plain text
              terms = [{ term: 'Inhoud', definition: block.content?.text || '' }];
      console.log('⚠️ Fallback: Using plain text as single term');
    }
  }
  // FINAL FALLBACK: Empty terms
  else {
    terms = [];
    console.log('❌ No terms found - empty array');
  }
  
  return (
    <motion.div
      id={`content-block-${block.type}`}
      className="rounded-2xl p-4 border shadow-lg relative"
      style={{ 
        backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.1)',
        borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.1)'
      }}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delayOffset, duration: 0.6 }}
    >
      {/* 🌟 MIDDLE CONTAINER - Medium layer */}
      <div
        className="rounded-xl p-4 border relative"
        style={{ 
          backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.15)',
          borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.08)'
                }}
        >
        {/* 🆕 Action Buttons Container - Feedback, Edit & Delete */}
        {feedbackMode && (
          <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
            {/* 🗑️ Delete Button */}
            {onContentBlockDelete && (
              <motion.button
                onClick={() => {
                  console.log('🗑️ DEBUG: Delete button clicked for blockType:', block.type);
                  const isDeleting = deletingBlocks?.has(block.type);
                  if (!isDeleting && !isRegenerating) {
                    openDeleteModal(block.type);
                  }
                }}
                disabled={isRegenerating || deletingBlocks?.has(block.type)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                  isRegenerating || deletingBlocks?.has(block.type)
                    ? 'bg-gray-400 cursor-not-allowed text-white' 
                    : 'bg-red-600 text-white hover:bg-red-700'
                }`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: delayOffset + 0.1, duration: 0.3 }}
                whileHover={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 1.05 } : {}}
                whileTap={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 0.95 } : {}}
              >
                {deletingBlocks?.has(block.type) ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verwijderen...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    🗑️
                  </>
                )}
              </motion.button>
            )}
            
            {/* ✏️ Manual Edit Button */}
            <motion.button
              onClick={() => {
                console.log('✏️ DEBUG: Manual edit button clicked for blockType:', block.type);
                if (!isRegenerating) {
                  openEditModal(block.type);
                }
              }}
              disabled={isRegenerating}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating 
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.15, duration: 0.3 }}
              whileHover={!isRegenerating ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating ? { scale: 0.95 } : {}}
            >
              {isRegenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Even geduld...</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-4 h-4" />
                  ✏️ Handmatig bewerken
                </>
              )}
            </motion.button>
            
            {/* 🤖 AI Feedback Button */}
            {openFeedbackModal && (
              <motion.button
                onClick={() => {
                  console.log('🚀 DEBUG: AI Feedback button clicked for blockType:', block.type);
                  if (!isRegenerating) {
                    openFeedbackModal(block.type);
                  }
                }}
                disabled={isRegenerating}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                  isRegenerating 
                    ? 'bg-gray-400 cursor-not-allowed text-white' 
                    : 'text-white hover:opacity-90'
                }`}
                style={!isRegenerating ? { backgroundColor: smartColors.feedbackButton.background, color: smartColors.feedbackButton.text } : {}}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: delayOffset + 0.2, duration: 0.3 }}
                whileHover={!isRegenerating ? { scale: 1.05 } : {}}
                whileTap={!isRegenerating ? { scale: 0.95 } : {}}
              >
                {isRegenerating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>AI is aan het toveren... 🪄</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    🤖 AI verbetermodus
                  </>
                )}
              </motion.button>
            )}
          </div>
        )}

        <div className="flex items-center gap-4 mb-6">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
            style={{ backgroundColor: smartColors.contentIcon.background }}
          >
            <Key className="w-6 h-6" style={{ color: smartColors.contentIcon.icon }} />
          </div>
          <div>
            <h3 
              className="text-2xl font-bold"
              style={{ 
                color: smartHeaderColor
              }}
            >
              Sleutelbegrippen
            </h3>
          </div>
        </div>

        {/* 🌟 INNER CONTAINER - Content area */}
        <div
          className="rounded-xl p-4 border"
          style={{ 
            backgroundColor: smartInnerContainerBg,
            borderColor: smartInnerContainerBg
          }}
        >
          <div className="grid gap-6 sm:grid-cols-2">
            {terms.map((term: any, index: number) => (
              <motion.div
                key={index}
                className="backdrop-blur-sm rounded-xl p-6 transition-all duration-300 hover:scale-[1.02] bg-white/90 border border-gray-200"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: delayOffset + (index * 0.1), duration: 0.4 }}
                whileHover={{ 
                  y: -4, 
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12), 0 4px 8px rgba(0, 0, 0, 0.08)',
                  transition: { duration: 0.2 } 
                }}
              >
                <h4 
                  className="font-bold text-lg mb-3 flex items-center gap-2"
                  style={{ 
                    color: smartCardTextColor
                  }}
                >
                  <div 
                    className="w-6 h-6 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: smartCardTextColor }}
                  >
                    <span 
                      className="text-xs font-bold"
                      style={{ color: isDarkPrimary ? '#ffffff' : '#000000' }}
                    >
                      {index + 1}
                    </span>
                  </div>
                  {term.term}
                </h4>
                <p 
                  className="leading-relaxed"
                  style={{ color: smartCardTextColor }}
                >
                  {term.definition}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function PraktijkvoorbeedRenderer({ block, delayOffset, primaryColor, textColor, smartHeaderColor, feedbackMode, onContentBlockFeedback, onContentBlockDelete, openFeedbackModal, openDeleteModal, openEditModal, regeneratingBlocks, deletingBlocks, contentBlockBgColor, contentBlockTextColor, contentBlockBorderColor, smartColors, outerContainerColors, middleContainerColors, innerContainerColors }: any) {
  const isRegenerating = regeneratingBlocks?.has(block.type);
  
  return (
    <motion.div
      id={`content-block-${block.type}`}
      className="rounded-2xl p-4 border shadow-lg relative"
      style={{ 
        backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.1)',
        borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.1)'
      }}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delayOffset, duration: 0.6 }}
    >
      {/* 🌟 MIDDLE CONTAINER - Medium layer */}
      <div
        className="rounded-xl p-4 border relative"
        style={{ 
          backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.15)',
          borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.08)'
        }}
      >
        {/* 🆕 Action Buttons Container - Feedback, Edit & Delete */}
        {feedbackMode && (
          <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
            {/* 🗑️ Delete Button */}
            {onContentBlockDelete && (
              <motion.button
                onClick={() => {
                  console.log('🗑️ DEBUG: Delete button clicked for blockType:', block.type);
                  const isDeleting = deletingBlocks?.has(block.type);
                  if (!isDeleting && !isRegenerating) {
                    openDeleteModal(block.type);
                  }
                }}
                disabled={isRegenerating || deletingBlocks?.has(block.type)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                  isRegenerating || deletingBlocks?.has(block.type)
                    ? 'bg-gray-400 cursor-not-allowed text-white' 
                    : 'bg-red-600 text-white hover:bg-red-700'
                }`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: delayOffset + 0.1, duration: 0.3 }}
                whileHover={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 1.05 } : {}}
                whileTap={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 0.95 } : {}}
              >
                {deletingBlocks?.has(block.type) ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verwijderen...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    🗑️
                  </>
                )}
              </motion.button>
            )}
            
            {/* ✏️ Manual Edit Button */}
            <motion.button
              onClick={() => {
                console.log('✏️ DEBUG: Manual edit button clicked for blockType:', block.type);
                if (!isRegenerating) {
                  openEditModal(block.type);
                }
              }}
              disabled={isRegenerating}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating 
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.15, duration: 0.3 }}
              whileHover={!isRegenerating ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating ? { scale: 0.95 } : {}}
            >
              {isRegenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Even geduld...</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-4 h-4" />
                  ✏️ Handmatig bewerken
                </>
              )}
            </motion.button>
            
            {/* 🤖 AI Feedback Button */}
            {openFeedbackModal && (
              <motion.button
                onClick={() => {
                  console.log('🚀 DEBUG: AI Feedback button clicked for blockType:', block.type);
                  if (!isRegenerating) {
                    openFeedbackModal(block.type);
                  }
                }}
                disabled={isRegenerating}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                  isRegenerating 
                    ? 'bg-gray-400 cursor-not-allowed text-white' 
                    : 'text-white hover:opacity-90'
                }`}
                style={!isRegenerating ? { backgroundColor: smartColors.feedbackButton.background, color: smartColors.feedbackButton.text } : {}}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: delayOffset + 0.2, duration: 0.3 }}
                whileHover={!isRegenerating ? { scale: 1.05 } : {}}
                whileTap={!isRegenerating ? { scale: 0.95 } : {}}
              >
                {isRegenerating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>AI is aan het toveren... 🪄</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    🤖 AI verbetermodus
                  </>
                )}
              </motion.button>
            )}
          </div>
        )}

        <div className="flex items-center gap-3 mb-6">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md"
            style={{ backgroundColor: smartColors.contentIcon.background }}
          >
            <Beaker className="w-6 h-6" style={{ color: smartColors.contentIcon.icon }} />
          </div>
          <h3 
            className="text-2xl font-bold"
            style={{ 
              color: smartHeaderColor
            }}
          >
            Praktijkvoorbeeld
          </h3>
        </div>
        
        {/* 🌟 INNER CONTAINER - Lightest layer (content) */}
        <motion.div
          className="relative z-10 backdrop-blur-sm rounded-xl p-8 border shadow-sm"
          style={{ 
            backgroundColor: innerContainerColors?.solid || contentBlockBgColor,
            borderColor: innerContainerColors?.solid || contentBlockBorderColor
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: delayOffset + 0.4, duration: 0.8 }}
        >
          {/* 🛡️ DEFENSIVE RENDERING: Extra safety check to prevent undefined errors */}
          {block && block.content && typeof block.content.text === 'string' ? (
            <MarkdownRenderer 
              content={block.content.text}
              textColor={textColor}
              primaryColor={primaryColor}
              variant="praktijkvoorbeeld"
              useSmartTextColor={true}
              className="enhanced-reading-experience"
            />
          ) : (
            <MarkdownRenderer 
              content="Nog geen inhoud..."
              textColor={textColor}
              primaryColor={primaryColor}
              variant="praktijkvoorbeeld"
              useSmartTextColor={true}
              className="enhanced-reading-experience"
            />
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

function UitgewerktVoorbeeldRenderer({ block, delayOffset, primaryColor, textColor, smartHeaderColor, feedbackMode, onContentBlockFeedback, onContentBlockDelete, openFeedbackModal, openDeleteModal, openEditModal, regeneratingBlocks, deletingBlocks, contentBlockBgColor, contentBlockTextColor, contentBlockBorderColor, smartColors, outerContainerColors, middleContainerColors, innerContainerColors }: any) {
  const isRegenerating = regeneratingBlocks?.has(block.type);
  
  return (
    <motion.div
      id={`content-block-${block.type}`}
      className="rounded-2xl p-4 border shadow-lg relative"
      style={{ 
        backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.1)',
        borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.1)'
      }}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delayOffset, duration: 0.6 }}
    >
      {/* 🌟 MIDDLE CONTAINER - Medium layer */}
      <div
        className="rounded-xl p-4 border relative"
        style={{ 
          backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.15)',
          borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.08)'
        }}
      >
      {/* 🆕 Action Buttons Container - Feedback, Edit & Delete */}
      {feedbackMode && (
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          {/* 🗑️ Delete Button */}
          {onContentBlockDelete && (
            <motion.button
              onClick={() => {
                console.log('🗑️ DEBUG: Delete button clicked for blockType:', block.type);
                const isDeleting = deletingBlocks?.has(block.type);
                if (!isDeleting && !isRegenerating) {
                  openDeleteModal(block.type);
                }
              }}
              disabled={isRegenerating || deletingBlocks?.has(block.type)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating || deletingBlocks?.has(block.type)
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'bg-red-600 text-white hover:bg-red-700'
              }`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.1, duration: 0.3 }}
              whileHover={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 0.95 } : {}}
            >
              {deletingBlocks?.has(block.type) ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verwijderen...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  🗑️
                </>
              )}
            </motion.button>
          )}
          
          {/* ✏️ Manual Edit Button */}
          <motion.button
            onClick={() => {
              console.log('✏️ DEBUG: Manual edit button clicked for blockType:', block.type);
              if (!isRegenerating) {
                openEditModal(block.type);
              }
            }}
            disabled={isRegenerating}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
              isRegenerating 
                ? 'bg-gray-400 cursor-not-allowed text-white' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: delayOffset + 0.15, duration: 0.3 }}
            whileHover={!isRegenerating ? { scale: 1.05 } : {}}
            whileTap={!isRegenerating ? { scale: 0.95 } : {}}
          >
            {isRegenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Even geduld...</span>
              </>
            ) : (
              <>
                <Edit3 className="w-4 h-4" />
                ✏️ Handmatig bewerken
              </>
            )}
          </motion.button>
          
          {/* 🤖 AI Feedback Button */}
          {openFeedbackModal && (
            <motion.button
              onClick={() => {
                console.log('🚀 DEBUG: AI Feedback button clicked for blockType:', block.type);
                if (!isRegenerating) {
                  openFeedbackModal(block.type);
                }
              }}
              disabled={isRegenerating}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating 
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'text-white hover:opacity-90'
              }`}
              style={!isRegenerating ? { backgroundColor: smartColors.feedbackButton.background, color: smartColors.feedbackButton.text } : {}}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.2, duration: 0.3 }}
              whileHover={!isRegenerating ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating ? { scale: 0.95 } : {}}
            >
              {isRegenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>AI is aan het toveren... 🪄</span>
                </>
              ) : (
                <>
                  <MessageCircle className="w-4 h-4" />
                  🤖 AI verbetermodus
                </>
              )}
            </motion.button>
          )}
        </div>
      )}

      <div className="flex items-center gap-3 mb-6">
        <div 
          className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md"
          style={{ backgroundColor: smartColors.contentIcon.background }}
        >
          <TrendingUp className="w-6 h-6" style={{ color: smartColors.contentIcon.icon }} />
        </div>
        <h3 
          className="text-2xl font-bold"
          style={{ 
            color: smartHeaderColor
          }}
        >
          Uitgewerkt Voorbeeld
        </h3>
      </div>
      
        {/* 🌟 INNER CONTAINER - Lightest layer (content) */}
        <motion.div
          className="relative z-10 backdrop-blur-sm rounded-xl p-8 border shadow-sm"
          style={{ 
            backgroundColor: innerContainerColors?.solid || contentBlockBgColor,
            borderColor: innerContainerColors?.solid || contentBlockBorderColor
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: delayOffset + 0.4, duration: 0.8 }}
        >
          {/* 🛡️ DEFENSIVE RENDERING: Extra safety check to prevent undefined errors */}
          {block && block.content && typeof block.content.text === 'string' ? (
            <MarkdownRenderer 
              content={block.content.text}
              textColor={textColor}
              primaryColor={primaryColor}
              variant="uitgewerkt-voorbeeld"
              useSmartTextColor={true}
              className="enhanced-reading-experience"
            />
          ) : (
            <MarkdownRenderer 
              content="Nog geen inhoud..."
              textColor={textColor}
              primaryColor={primaryColor}
              variant="uitgewerkt-voorbeeld"
              useSmartTextColor={true}
              className="enhanced-reading-experience"
            />
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

function AnalogieRenderer({ block, delayOffset, primaryColor, textColor, smartHeaderColor, feedbackMode, onContentBlockFeedback, onContentBlockDelete, openFeedbackModal, openDeleteModal, openEditModal, regeneratingBlocks, deletingBlocks, contentBlockBgColor, contentBlockTextColor, contentBlockBorderColor, smartColors, outerContainerColors, middleContainerColors, innerContainerColors }: any) {
  const isRegenerating = regeneratingBlocks?.has(block.type);
  
  return (
    <motion.div
      id={`content-block-${block.type}`}
      className="rounded-2xl p-4 border shadow-lg relative"
      style={{ 
        backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.1)',
        borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.1)'
      }}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delayOffset, duration: 0.6 }}
    >
      {/* 🌟 MIDDLE CONTAINER - Medium layer */}
      <div
        className="rounded-xl p-4 border relative"
        style={{ 
          backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.15)',
          borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.08)'
        }}
      >
      {/* 🆕 Action Buttons Container - Feedback, Edit & Delete */}
      {feedbackMode && (
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          {/* 🗑️ Delete Button */}
          {onContentBlockDelete && (
            <motion.button
              onClick={() => {
                console.log('🗑️ DEBUG: Delete button clicked for blockType:', block.type);
                const isDeleting = deletingBlocks?.has(block.type);
                if (!isDeleting && !isRegenerating) {
                  openDeleteModal(block.type);
                }
              }}
              disabled={isRegenerating || deletingBlocks?.has(block.type)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating || deletingBlocks?.has(block.type)
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'bg-red-600 text-white hover:bg-red-700'
              }`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.1, duration: 0.3 }}
              whileHover={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 0.95 } : {}}
            >
              {deletingBlocks?.has(block.type) ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verwijderen...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  🗑️
                </>
              )}
            </motion.button>
          )}
          
          {/* ✏️ Manual Edit Button */}
          <motion.button
            onClick={() => {
              console.log('✏️ DEBUG: Manual edit button clicked for blockType:', block.type);
              if (!isRegenerating) {
                openEditModal(block.type);
              }
            }}
            disabled={isRegenerating}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
              isRegenerating 
                ? 'bg-gray-400 cursor-not-allowed text-white' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: delayOffset + 0.15, duration: 0.3 }}
            whileHover={!isRegenerating ? { scale: 1.05 } : {}}
            whileTap={!isRegenerating ? { scale: 0.95 } : {}}
          >
            {isRegenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Even geduld...</span>
              </>
            ) : (
              <>
                <Edit3 className="w-4 h-4" />
                ✏️ Handmatig bewerken
              </>
            )}
          </motion.button>
          
          {/* 🤖 AI Feedback Button */}
          {openFeedbackModal && (
            <motion.button
              onClick={() => {
                console.log('🚀 DEBUG: AI Feedback button clicked for blockType:', block.type);
                if (!isRegenerating) {
                  openFeedbackModal(block.type);
                }
              }}
              disabled={isRegenerating}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating 
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'text-white hover:opacity-90'
              }`}
              style={!isRegenerating ? { backgroundColor: smartColors.feedbackButton.background, color: smartColors.feedbackButton.text } : {}}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.2, duration: 0.3 }}
              whileHover={!isRegenerating ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating ? { scale: 0.95 } : {}}
            >
              {isRegenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>AI is aan het toveren... 🪄</span>
                </>
              ) : (
                <>
                  <MessageCircle className="w-4 h-4" />
                  🤖 AI verbetermodus
                </>
              )}
            </motion.button>
          )}
        </div>
      )}

      <div className="flex items-center gap-3 mb-6">
        <div 
          className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md"
          style={{ backgroundColor: smartColors.contentIcon.background }}
        >
          <Lightbulb className="w-6 h-6" style={{ color: smartColors.contentIcon.icon }} />
        </div>
        <h3 
          className="text-2xl font-bold"
          style={{ 
            color: smartHeaderColor
          }}
        >
          Analogie
        </h3>
      </div>
      
        {/* 🌟 INNER CONTAINER - Lightest layer (content) */}
        <motion.div
          className="relative z-10 backdrop-blur-sm rounded-xl p-8 border shadow-sm"
          style={{ 
            backgroundColor: innerContainerColors?.solid || contentBlockBgColor,
            borderColor: innerContainerColors?.solid || contentBlockBorderColor
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: delayOffset + 0.4, duration: 0.8 }}
        >
          {/* 🛡️ DEFENSIVE RENDERING: Extra safety check to prevent undefined errors */}
          {block && block.content && typeof block.content.text === 'string' ? (
            <MarkdownRenderer 
              content={block.content.text}
              textColor={textColor}
              primaryColor={primaryColor}
              variant="analogie"
              useSmartTextColor={true}
              className="enhanced-reading-experience"
            />
          ) : (
            <MarkdownRenderer 
              content="Nog geen inhoud..."
              textColor={textColor}
              primaryColor={primaryColor}
              variant="analogie"
              useSmartTextColor={true}
              className="enhanced-reading-experience"
            />
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

function MisvattingenRenderer({ block, delayOffset, primaryColor, textColor, smartHeaderColor, feedbackMode, onContentBlockFeedback, onContentBlockDelete, openFeedbackModal, openDeleteModal, openEditModal, regeneratingBlocks, deletingBlocks, contentBlockBgColor, contentBlockTextColor, contentBlockBorderColor, smartColors, outerContainerColors, middleContainerColors, innerContainerColors }: any) {
  const isRegenerating = regeneratingBlocks?.has(block.type);
  
  return (
    <motion.div
      id={`content-block-${block.type}`}
      className="rounded-2xl p-4 border shadow-lg relative"
      style={{ 
        backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.1)',
        borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.1)'
      }}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delayOffset, duration: 0.6 }}
    >
      {/* 🌟 MIDDLE CONTAINER - Medium layer */}
      <div
        className="rounded-xl p-4 border relative"
        style={{ 
          backgroundColor: middleContainerColors?.solid || 'rgba(255, 255, 255, 0.15)',
          borderColor: middleContainerColors?.solid || 'rgba(0, 0, 0, 0.08)'
        }}
      >
      {/* 🆕 Action Buttons Container - Feedback, Edit & Delete */}
      {feedbackMode && (
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          {/* 🗑️ Delete Button */}
          {onContentBlockDelete && (
            <motion.button
              onClick={() => {
                console.log('🗑️ DEBUG: Delete button clicked for blockType:', block.type);
                const isDeleting = deletingBlocks?.has(block.type);
                if (!isDeleting && !isRegenerating) {
                  openDeleteModal(block.type);
                }
              }}
              disabled={isRegenerating || deletingBlocks?.has(block.type)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating || deletingBlocks?.has(block.type)
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'bg-red-600 text-white hover:bg-red-700'
              }`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.1, duration: 0.3 }}
              whileHover={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 0.95 } : {}}
            >
              {deletingBlocks?.has(block.type) ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verwijderen...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  🗑️
                </>
              )}
            </motion.button>
          )}
          
          {/* ✏️ Manual Edit Button */}
          <motion.button
            onClick={() => {
              console.log('✏️ DEBUG: Manual edit button clicked for blockType:', block.type);
              if (!isRegenerating) {
                openEditModal(block.type);
              }
            }}
            disabled={isRegenerating}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
              isRegenerating 
                ? 'bg-gray-400 cursor-not-allowed text-white' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: delayOffset + 0.15, duration: 0.3 }}
            whileHover={!isRegenerating ? { scale: 1.05 } : {}}
            whileTap={!isRegenerating ? { scale: 0.95 } : {}}
          >
            {isRegenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Even geduld...</span>
              </>
            ) : (
              <>
                <Edit3 className="w-4 h-4" />
                ✏️ Handmatig bewerken
              </>
            )}
          </motion.button>
          
          {/* 🤖 AI Feedback Button */}
          {openFeedbackModal && (
            <motion.button
              onClick={() => {
                console.log('🚀 DEBUG: AI Feedback button clicked for blockType:', block.type);
                if (!isRegenerating) {
                  openFeedbackModal(block.type);
                }
              }}
              disabled={isRegenerating}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating 
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'text-white hover:opacity-90'
              }`}
              style={!isRegenerating ? { backgroundColor: smartColors.feedbackButton.background, color: smartColors.feedbackButton.text } : {}}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.2, duration: 0.3 }}
              whileHover={!isRegenerating ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating ? { scale: 0.95 } : {}}
            >
              {isRegenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>AI is aan het toveren... 🪄</span>
                </>
              ) : (
                <>
                  <MessageCircle className="w-4 h-4" />
                  🤖 AI verbetermodus
                </>
              )}
            </motion.button>
          )}
        </div>
      )}

      <div className="flex items-center gap-3 mb-6">
        <div 
          className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md"
          style={{ backgroundColor: smartColors.contentIcon.background }}
        >
          <AlertTriangle className="w-6 h-6" style={{ color: smartColors.contentIcon.icon }} />
        </div>
        <h3 
          className="text-2xl font-bold"
          style={{ 
            color: smartHeaderColor
          }}
        >
          Misvattingen
        </h3>
      </div>
      
        {/* 🌟 INNER CONTAINER - Lightest layer (content) */}
        <motion.div
          className="relative z-10 backdrop-blur-sm rounded-xl p-8 border shadow-sm"
          style={{ 
            backgroundColor: innerContainerColors?.solid || contentBlockBgColor,
            borderColor: innerContainerColors?.solid || contentBlockBorderColor
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: delayOffset + 0.4, duration: 0.8 }}
        >
          {/* 🛡️ DEFENSIVE RENDERING: Extra safety check to prevent undefined errors */}
          {block && block.content && typeof block.content.text === 'string' ? (
            <MarkdownRenderer 
              content={block.content.text}
              textColor={textColor}
              primaryColor={primaryColor}
              variant="misvattingen"
              useSmartTextColor={true}
              className="enhanced-reading-experience"
            />
          ) : (
            <MarkdownRenderer 
              content="Nog geen inhoud..."
              textColor={textColor}
              primaryColor={primaryColor}
              variant="misvattingen"
              useSmartTextColor={true}
              className="enhanced-reading-experience"
            />
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}



function DefaultContentBlockRenderer({ block, delayOffset, primaryColor, textColor, smartHeaderColor, feedbackMode, onContentBlockFeedback, onContentBlockDelete, openFeedbackModal, openDeleteModal, openEditModal, regeneratingBlocks, deletingBlocks, contentBlockBgColor, contentBlockTextColor, contentBlockBorderColor, smartColors, outerContainerColors, middleContainerColors, innerContainerColors }: any) {
  const isRegenerating = regeneratingBlocks?.has(block.type);
  
  return (
    <motion.div
      className="bg-gray-50 rounded-2xl p-8 border border-gray-200 shadow-lg relative"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delayOffset, duration: 0.6 }}
    >
      {/* 🆕 Action Buttons Container - Feedback, Edit & Delete */}
      {feedbackMode && (
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          {/* 🗑️ Delete Button */}
          {onContentBlockDelete && (
            <motion.button
              onClick={() => {
                console.log('🗑️ DEBUG: Delete button clicked for blockType:', block.type);
                const isDeleting = deletingBlocks?.has(block.type);
                if (!isDeleting && !isRegenerating) {
                  openDeleteModal(block.type);
                }
              }}
              disabled={isRegenerating || deletingBlocks?.has(block.type)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating || deletingBlocks?.has(block.type)
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'bg-red-600 text-white hover:bg-red-700'
              }`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.1, duration: 0.3 }}
              whileHover={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating && !deletingBlocks?.has(block.type) ? { scale: 0.95 } : {}}
            >
              {deletingBlocks?.has(block.type) ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verwijderen...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  🗑️
                </>
              )}
            </motion.button>
          )}
          
          {/* ✏️ Manual Edit Button */}
          <motion.button
            onClick={() => {
              console.log('✏️ DEBUG: Manual edit button clicked for blockType:', block.type);
              if (!isRegenerating) {
                openEditModal(block.type);
              }
            }}
            disabled={isRegenerating}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
              isRegenerating 
                ? 'bg-gray-400 cursor-not-allowed text-white' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: delayOffset + 0.15, duration: 0.3 }}
            whileHover={!isRegenerating ? { scale: 1.05 } : {}}
            whileTap={!isRegenerating ? { scale: 0.95 } : {}}
          >
            {isRegenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Even geduld...</span>
              </>
            ) : (
              <>
                <Edit3 className="w-4 h-4" />
                ✏️ Handmatig bewerken
              </>
            )}
          </motion.button>
          
          {/* 🤖 AI Feedback Button */}
          {openFeedbackModal && (
            <motion.button
              onClick={() => {
                console.log('🚀 DEBUG: AI Feedback button clicked for blockType:', block.type);
                if (!isRegenerating) {
                  openFeedbackModal(block.type);
                }
              }}
              disabled={isRegenerating}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-sm font-semibold ${
                isRegenerating 
                  ? 'bg-gray-400 cursor-not-allowed text-white' 
                  : 'text-white hover:opacity-90'
              }`}
              style={!isRegenerating ? { backgroundColor: smartColors.feedbackButton.background, color: smartColors.feedbackButton.text } : {}}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: delayOffset + 0.2, duration: 0.3 }}
              whileHover={!isRegenerating ? { scale: 1.05 } : {}}
              whileTap={!isRegenerating ? { scale: 0.95 } : {}}
            >
              {isRegenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>AI is aan het toveren... 🪄</span>
                </>
              ) : (
                <>
                  <MessageCircle className="w-4 h-4" />
                  🤖 AI verbetermodus
                </>
              )}
            </motion.button>
          )}
        </div>
      )}

      <div className="flex items-center gap-3 mb-6">
        <div 
          className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md"
          style={{ backgroundColor: smartColors.contentIcon.background }}
        >
          <BookOpen className="w-6 h-6" style={{ color: smartColors.contentIcon.icon }} />
        </div>
                        <h3 
                          className="text-2xl font-bold"
                          style={{ 
                            color: smartHeaderColor
                          }}
                        >
                          {getContentBlockTitle(block.type)}
                        </h3>
      </div>
      
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: delayOffset + 0.2 }}
      >
        {/* 🛡️ DEFENSIVE RENDERING: Extra safety check to prevent undefined errors */}
        {block && block.content && typeof block.content.text === 'string' ? (
          <MarkdownRenderer 
            content={block.content.text}
            textColor={textColor}
            primaryColor={primaryColor}
            variant="default"
            useSmartTextColor={true}
            className="prose prose-lg max-w-none"
          />
        ) : (
          <MarkdownRenderer 
            content="Nog geen inhoud..."
            textColor={textColor}
            primaryColor={primaryColor}
            variant="default"
            useSmartTextColor={true}
            className="prose prose-lg max-w-none"
          />
        )}
      </motion.div>
    </motion.div>
  );
}

/**
 * UTILITY FUNCTIONS
 */

function getOrderedContentBlocks(blocks: { [key: string]: GeneratedContentBlock }) {
  // Get all content blocks in their defined order
  return CONTENT_BLOCK_DEFINITIONS
    .map(definition => blocks[definition.id])
    .filter(block => block !== undefined);
}

function getContentBlockIcon(type: ContentBlockType) {
  const iconMap: Record<ContentBlockType, React.ReactElement> = {
    'kernconcept': <Target className="w-4 h-4" />,
    'sleutelbegrippen': <Key className="w-4 h-4" />,
    'praktijkvoorbeeld': <Beaker className="w-4 h-4" />,
    'uitgewerkt-voorbeeld': <TrendingUp className="w-4 h-4" />,
    'analogie': <Lightbulb className="w-4 h-4" />,
    'misvattingen': <AlertTriangle className="w-4 h-4" />,

  };
  return iconMap[type] || <BookOpen className="w-4 h-4" />;
}

function getContentBlockTitle(type: ContentBlockType): string {
  const titleMap: Record<ContentBlockType, string> = {
    'kernconcept': 'Kernconcept',
    'sleutelbegrippen': 'Sleutelbegrippen',
    'praktijkvoorbeeld': 'Praktijkvoorbeeld',
    'uitgewerkt-voorbeeld': 'Uitgewerkt Voorbeeld',
    'analogie': 'Analogie',
    'misvattingen': 'Misvattingen',

  };
  return titleMap[type] || 'Contentblok';
} 

/**
 * 🗑️ Content Block Delete Modal Component
 */
interface ContentBlockDeleteModalProps {
  isOpen: boolean;
  blockType?: ContentBlockType;
  onConfirm: () => void;
  onClose: () => void;
}

function ContentBlockDeleteModal({ 
  isOpen, 
  blockType, 
  onConfirm, 
  onClose 
}: ContentBlockDeleteModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    setIsDeleting(true);
    try {
      onConfirm();
    } catch (error) {
      console.error('Delete error:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const getBlockTitle = (type?: ContentBlockType) => {
    if (!type) return 'Content Block';
    return getContentBlockTitle(type);
  };

  const getBlockIcon = (type?: ContentBlockType) => {
    if (!type) return '📝';
    const iconMap: Record<ContentBlockType, string> = {
      'kernconcept': '🎯',
      'sleutelbegrippen': '🔑',
      'praktijkvoorbeeld': '💡',
      'uitgewerkt-voorbeeld': '📝',
      'analogie': '🔗',
      'misvattingen': '⚠️',

    };
    return iconMap[type] || '📝';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl border-2 border-red-200"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center bg-red-100">
                <span className="text-2xl">{getBlockIcon(blockType)}</span>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                Content Block Verwijderen?
              </h3>
              <p className="text-gray-600">
                Weet je zeker dat je <strong>&quot;{getBlockTitle(blockType)}&quot;</strong> wil verwijderen? 
                Deze actie kan niet ongedaan gemaakt worden.
              </p>
            </div>

            {/* Buttons */}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
                disabled={isDeleting}
              >
                Annuleren
              </button>
              <button
                onClick={handleConfirm}
                disabled={isDeleting}
                className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Verwijderen...
                  </>
                ) : (
                  <>
                    🗑️ Ja, verwijderen
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * 🆕 Content Block Feedback Modal Component
 */
interface ContentBlockFeedbackModalProps {
  isOpen: boolean;
  blockType?: ContentBlockType;
  onSubmit: (feedback: string) => void;
  onClose: () => void;
}

function ContentBlockFeedbackModal({ 
  isOpen, 
  blockType, 
  onSubmit, 
  onClose 
}: ContentBlockFeedbackModalProps) {
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!feedback.trim()) return;
    
    setIsSubmitting(true);
    try {
      onSubmit(feedback);
      setFeedback('');
    } catch (error) {
      console.error('Feedback submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFeedback('');
    onClose();
  };

  const getBlockTitle = (type?: ContentBlockType) => {
    if (!type) return 'Content Block';
    return getContentBlockTitle(type);
  };

  const getBlockSuggestions = (type?: ContentBlockType) => {
    const suggestions: Record<ContentBlockType, string[]> = {
      'kernconcept': [
        'Maak de uitleg eenvoudiger',
        'Voeg meer voorbeelden toe',
        'Gebruik andere termen',
        'Maak het uitgebreider'
      ],
      'sleutelbegrippen': [
        'Voeg meer begrippen toe',
        'Maak definities korter',
        'Gebruik eenvoudigere taal',
        'Voeg voorbeelden toe per begrip'
      ],
      'praktijkvoorbeeld': [
        'Gebruik een ander voorbeeld',
        'Maak het voorbeeld realistischer',
        'Voeg meer detail toe',
        'Maak het voorbeeld korter'
      ],
      'uitgewerkt-voorbeeld': [
        'Voeg meer stappen toe',
        'Maak het voorbeeld praktischer',
        'Gebruik andere cijfers',
        'Verklaar de stappen beter'
      ],
      'analogie': [
        'Gebruik een andere vergelijking',
        'Maak de analogie eenvoudiger',
        'Leg de verbinding beter uit',
        'Voeg meer details toe'
      ],
      'misvattingen': [
        'Voeg meer misvattingen toe',
        'Leg beter uit waarom het fout is',
        'Gebruik andere voorbeelden',
        'Maak het meer relevant'
      ],

    };
    return type ? suggestions[type] || [] : [];
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            className="bg-white rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  💭 Verbeter: {getBlockTitle(blockType)}
                </h3>
                <p className="text-gray-600">
                  Geef specifieke feedback om dit content block te verbeteren
                </p>
              </div>
              <button
                onClick={handleClose}
                className="w-10 h-10 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            {/* Quick Suggestions */}
            <div className="mb-6">
              <h4 className="font-semibold text-gray-900 mb-3">💡 Snelle suggesties:</h4>
              <div className="flex flex-wrap gap-2">
                {getBlockSuggestions(blockType).map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => setFeedback(suggestion)}
                    className="px-3 py-2 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors text-sm border border-purple-200"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>

            {/* Feedback Input */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Jouw feedback:
              </label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Bijvoorbeeld: 'Maak de uitleg eenvoudiger', 'Gebruik andere voorbeelden', 'Voeg meer detail toe'..."
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none transition-all duration-200 text-gray-900 placeholder-gray-500"
                rows={4}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={handleClose}
                className="flex-1 px-6 py-3 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-semibold"
                disabled={isSubmitting}
              >
                Annuleren
              </button>
              <button
                onClick={handleSubmit}
                disabled={!feedback.trim() || isSubmitting}
                className="flex-1 px-6 py-3 text-white rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center justify-center gap-2"
                style={{ backgroundColor: '#7C3AED' }}
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Versturen...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    🚀 Verbeteren
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
} 

/**
 * ✏️ NEW: Content Block Edit Modal Component
 */
interface ContentBlockEditModalProps {
  isOpen: boolean;
  blockType?: ContentBlockType;
  currentContent: string;
  onSave: () => void;
  onClose: () => void;
  onContentChange: (content: string) => void;
}

function ContentBlockEditModal({ 
  isOpen, 
  blockType, 
  currentContent,
  onSave, 
  onClose,
  onContentChange
}: ContentBlockEditModalProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [showMarkdownHelp, setShowMarkdownHelp] = useState(false);

  const handleSave = async () => {
    if (!currentContent.trim()) return;
    
    setIsSaving(true);
    try {
      onSave();
    } catch (error) {
      console.error('Content save error:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const getBlockTitle = (type?: ContentBlockType) => {
    if (!type) return 'Content Block';
    return getContentBlockTitle(type);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="bg-white rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  ✏️ Bewerk: {getBlockTitle(blockType)}
                </h3>
                <p className="text-gray-600">
                  Pas de inhoud van dit content block handmatig aan
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            {/* Content Editor */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Content bewerken:
              </label>
              <textarea
                value={currentContent}
                onChange={(e) => onContentChange(e.target.value)}
                placeholder="Voer hier de nieuwe inhoud voor dit content block in..."
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none transition-all duration-200 text-gray-900 placeholder-gray-500 font-mono text-sm"
                rows={12}
              />
              {/* Enhanced Markdown Help Section */}
              <div className="mt-3 bg-blue-50 rounded-lg p-4 border border-blue-200">
                <button
                  onClick={() => setShowMarkdownHelp(!showMarkdownHelp)}
                  className="flex items-center gap-2 text-blue-700 hover:text-blue-800 transition-colors font-medium"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>📝 Markdown hulp & voorbeelden</span>
                  {showMarkdownHelp ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                
                <AnimatePresence>
                  {showMarkdownHelp && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-4 space-y-4"
                    >
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      {/* Basic Formatting */}
                      <div className="bg-white p-3 rounded border">
                        <h4 className="font-semibold text-black mb-2 flex items-center gap-1">
                          ✨ Basis opmaak
                        </h4>
                        <div className="space-y-2 font-mono text-xs text-black">
                          <div><span className="text-blue-600">**vet tekst**</span> → <strong>vet tekst</strong></div>
                          <div><span className="text-blue-600">*cursieve tekst*</span> → <em>cursieve tekst</em></div>
                          <div><span className="text-blue-600">`code`</span> → <code className="bg-gray-100 px-1 rounded">code</code></div>
                          <div><span className="text-blue-600">~~doorgestreept~~</span> → <del>doorgestreept</del></div>
                        </div>
                      </div>

                      {/* Headers */}
                      <div className="bg-white p-3 rounded border">
                        <h4 className="font-semibold text-black mb-2 flex items-center gap-1">
                          📋 Koppen
                        </h4>
                        <div className="space-y-2 font-mono text-xs text-black">
                          <div><span className="text-blue-600"># Hoofdkop</span></div>
                          <div><span className="text-blue-600">## Subkop</span></div>
                          <div><span className="text-blue-600">### Kleine kop</span></div>
                          <div><span className="text-blue-600">#### Extra kleine kop</span></div>
                        </div>
                      </div>

                      {/* Lists */}
                      <div className="bg-white p-3 rounded border">
                        <h4 className="font-semibold text-black mb-2 flex items-center gap-1">
                          📝 Lijsten
                        </h4>
                        <div className="space-y-2 font-mono text-xs text-black">
                          <div><span className="text-blue-600">- Item 1</span></div>
                          <div><span className="text-blue-600">- Item 2</span></div>
                          <div className="text-black">of</div>
                          <div><span className="text-blue-600">1. Eerste item</span></div>
                          <div><span className="text-blue-600">2. Tweede item</span></div>
                        </div>
                      </div>

                      {/* Links and Images */}
                      <div className="bg-white p-3 rounded border">
                        <h4 className="font-semibold text-black mb-2 flex items-center gap-1">
                          🔗 Links & media
                        </h4>
                        <div className="space-y-2 font-mono text-xs text-black">
                          <div><span className="text-blue-600">[link tekst](https://url.com)</span></div>
                          <div><span className="text-blue-600">![afbeelding](image.jpg)</span></div>
                        </div>
                      </div>

                      {/* Quotes and Code Blocks */}
                      <div className="bg-white p-3 rounded border">
                        <h4 className="font-semibold text-black mb-2 flex items-center gap-1">
                          💬 Citaten & codeblokken
                        </h4>
                        <div className="space-y-2 font-mono text-xs text-black">
                          <div><span className="text-blue-600">&gt; Citaat tekst</span></div>
                          <div><span className="text-blue-600">```</span></div>
                          <div><span className="text-blue-600">codeblok</span></div>
                          <div><span className="text-blue-600">```</span></div>
                        </div>
                      </div>

                      {/* Special Characters */}
                      <div className="bg-white p-3 rounded border">
                        <h4 className="font-semibold text-black mb-2 flex items-center gap-1">
                          ⭐ Speciale tekens
                        </h4>
                        <div className="space-y-2 font-mono text-xs text-black">
                          <div><span className="text-blue-600">---</span> → <hr className="border-gray-300 my-1" /></div>
                          <div><span className="text-blue-600">\*</span> → * (escape karakter)</div>
                          <div><span className="text-blue-600">\\</span> → \ (backslash)</div>
                        </div>
                      </div>
                    </div>

                    {/* Pro Tips */}
                    <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-3 rounded border border-purple-200">
                      <h4 className="font-semibold text-black mb-2 flex items-center gap-1">
                        🚀 Pro tips
                      </h4>
                      <ul className="text-sm text-black space-y-1">
                        <li>• Combineer verschillende opmaak: <span className="font-mono">**_vet en cursief_**</span></li>
                        <li>• Gebruik lege regels tussen paragrafen voor betere leesbaarheid</li>
                        <li>• Begin lijsten altijd op een nieuwe regel</li>
                        <li>• Voor codeblokken: gebruik ``` op eigen regels</li>
                      </ul>
                    </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={onClose}
                className="flex-1 px-6 py-3 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-semibold"
                disabled={isSaving}
              >
                Annuleren
              </button>
              <button
                onClick={handleSave}
                disabled={!currentContent.trim() || isSaving}
                className="flex-1 px-6 py-3 text-white rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700"
              >
                {isSaving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Opslaan...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    ✏️ Opslaan
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
