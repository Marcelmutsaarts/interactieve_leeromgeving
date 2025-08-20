'use client';

import { useState } from 'react';
import type { JSX } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, CheckCircle, BookOpen, Brain, FileText, Play, RotateCcw } from 'lucide-react';
import { type BuilderFormData } from '../../types/builder';
import { normalizeTextColor, getUIColors, getLuminance } from '../../lib/color-utils';

interface BuilderPreviewProps {
  formData: BuilderFormData;
}

// Mock data for preview
const mockActivities = [
  {
    id: 'mock-theory',
    type: 'theory',
    title: 'Theorie',
    description: 'Leer de belangrijkste concepten'
  },
  {
    id: 'mock-quiz',
    type: 'quiz', 
    title: 'Quiz',
    description: 'Test je kennis met vragen'
  },
  {
    id: 'mock-flashcards',
    type: 'flashcards',
    title: 'Flashcards',
    description: 'Oefen begrippen en definities'
  }
];

export default function BuilderPreview({ formData }: BuilderPreviewProps) {
  const [currentTab, setCurrentTab] = useState<'home' | number>('home');
  const [completedActivities] = useState<Set<number>>(new Set()); // No completed activities in preview

  // Get colors with fallbacks - default to preset 1 (purple)
  const primaryColor = formData.customization.primaryColor || formData.customization.brandColor || '#7C3AED';
  const textColor = formData.customization.textColor || 'white';
  
  // 🎨 Get normalized color values and UI colors for custom color support
  const normalizedTextColor = normalizeTextColor(textColor);
  const uiColors = getUIColors(textColor);
  
  // 🎯 FIXED: Use primaryColor as background, not textColor-based logic!
  // User chooses primaryColor = that should be the background
  // User chooses textColor = that should be the text color
  const backgroundColor = primaryColor;
  const backgroundSecondary = primaryColor + '20'; // 20% opacity variation
  
  // Get display title (use environmentTitle if available, otherwise empty)
  const displayTitle = formData.customization.environmentTitle?.trim() || '';

  return (
    <div className="relative">
      {/* PREVIEW Overlay Badge */}
      <div className="absolute top-4 left-4 z-50">
        <div className="bg-orange-500 text-white px-4 py-2 rounded-xl shadow-xl font-bold text-sm border-2 border-orange-400 animate-pulse">
          🔍 PREVIEW - MOCK DATA
        </div>
      </div>

      <div 
        className="min-h-[650px] relative rounded-2xl overflow-hidden border-4 border-white/20 shadow-2xl"
        style={{
          backgroundColor: backgroundColor,
          // 🎯 FIXED: primaryColor gradient with subtle variations (no more textColor-based logic)
          backgroundImage: `linear-gradient(135deg, ${backgroundColor}, ${backgroundColor}dd), 
                           radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1) 0%, transparent 50%), 
                           radial-gradient(circle at 80% 20%, rgba(255,255,255,0.05) 0%, transparent 50%)`
        }}
      >
        {/* Background Effects with Primary Color */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div 
            className="absolute -top-40 -right-40 w-96 h-96 rounded-full opacity-10 animate-pulse"
            style={{ backgroundColor: primaryColor }}
          />
          <div 
            className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full opacity-5 animate-pulse"
            style={{ backgroundColor: primaryColor }}
          />
        </div>

        {/* Header with Navigation */}
        <motion.div 
          className="bg-white/10 backdrop-blur-xl border-b border-white/20 sticky top-0 z-40 shadow-xl"
          style={{ 
            borderBottomColor: 'rgba(255,255,255,0.2)',
            boxShadow: `0 8px 32px rgba(0,0,0,0.1)`
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Header Title */}
            <motion.div 
              className="text-center py-6"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <div className="flex items-center justify-center gap-4 mb-2">
                {formData.customization.logoUrl?.trim() && (
                  <div className="flex items-center justify-center">
                    <img 
                      src={formData.customization.logoUrl.trim()}
                      alt="School Logo"
                      className="max-h-12 max-w-32 h-auto w-auto rounded-lg shadow-lg object-contain bg-white/10 backdrop-blur-sm px-2 py-1"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                <h1 className="text-2xl lg:text-4xl font-bold px-6 py-3 rounded-2xl border-2" style={{ 
                  color: uiColors.text,
                  borderColor: getLuminance(primaryColor) > 0.5 ? textColor : 'transparent'
                }}>
                  LeerLab: <span style={{ color: uiColors.textSecondary }}>{displayTitle}</span>
                </h1>
              </div>
            </motion.div>

            {/* Navigation Tabs */}
            <motion.div 
              className="flex items-center justify-center gap-3 pb-4"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              {/* Home Tab */}
              <motion.button
                onClick={() => setCurrentTab('home')}
                className="flex items-center px-4 py-2 rounded-xl font-medium text-sm transition-all duration-300"
                style={{
                  ...(currentTab === 'home' ? {
                    backgroundColor: primaryColor,
                    color: uiColors.text,
                    boxShadow: `0 4px 12px ${primaryColor}40`
                  } : {
                    backgroundColor: uiColors.background,
                    color: uiColors.text,
                    border: `1px solid ${uiColors.border}`
                  })
                }}
                whileHover={{ scale: currentTab === 'home' ? 1.02 : 1.05 }}
                whileTap={{ scale: 0.98 }}
              >
                <Home className="w-4 h-4 mr-1" />
                Overzicht
              </motion.button>

              {/* Mock Activity Tabs */}
              {mockActivities.map((activity, index) => {
                const isCompleted = completedActivities.has(index);
                const isActive = currentTab === index;
                
                return (
                  <motion.button
                    key={activity.id}
                    onClick={() => setCurrentTab(index)}
                    className="flex items-center px-4 py-2 rounded-xl font-medium text-sm transition-all duration-300 max-w-xs"
                    style={{
                      ...(isActive ? {
                        backgroundColor: primaryColor,
                        color: uiColors.text,
                        boxShadow: `0 4px 12px ${primaryColor}40`
                      } : isCompleted ? {
                        backgroundColor: primaryColor,
                        opacity: 0.8,
                        color: uiColors.text,
                        boxShadow: `0 4px 12px ${primaryColor}40`
                      } : {
                        backgroundColor: uiColors.background,
                        color: uiColors.text,
                        border: `1px solid ${uiColors.border}`
                      })
                    }}
                    whileHover={{ scale: isActive ? 1.02 : 1.05 }}
                    whileTap={{ scale: 0.98 }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + index * 0.1 }}
                  >
                    <span className="mr-1">
                      {isCompleted ? <CheckCircle className="w-4 h-4" /> : getActivityIconSmall(activity.type)}
                    </span>
                    <span className="truncate text-xs lg:text-sm">
                      {activity.title}
                    </span>
                  </motion.button>
                );
              })}
            </motion.div>
          </div>
        </motion.div>

        {/* Main Content - Home Tab Only */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <AnimatePresence mode="wait">
            {currentTab === 'home' ? (
              <motion.div 
                key="home"
                className="p-4 lg:p-6 relative"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                <HomeTabContent 
                  formData={formData}
                  primaryColor={primaryColor}
                  textColor={textColor}
                  displayTitle={displayTitle}
                />
              </motion.div>
            ) : (
              <motion.div 
                key="activity"
                className="p-8 lg:p-12 relative"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                <div className="text-center py-16">
                  <div className="text-6xl mb-4">🎯</div>
                  <h3 className="text-2xl font-bold mb-4" style={{ color: uiColors.text }}>
                    Activiteit Preview
                  </h3>
                  <p className="text-lg" style={{ color: uiColors.textTertiary }}>
                    Dit is mock data voor preview doeleinden
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// Home Tab Content Component
function HomeTabContent({ 
  formData,
  primaryColor, 
  textColor,
  displayTitle
}: {
  formData: BuilderFormData;
  primaryColor: string;
  textColor: string;
  displayTitle: string;
}) {
  // 🎨 Get UI colors for this component scope
  const uiColors = getUIColors(textColor);
  
  // 🎯 VOORBEELDDATA - Altijd tonen ongeacht formData voor consistent preview
  const previewData = {
    title: "Titel van de leeromgeving",
    targetAudience: "HAVO 3",
    teacherName: "Mevrouw Jansen",
    schoolName: "Het Erasmus College",
    logoUrl: "https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=100&h=100&fit=crop&crop=center", // School building icon
    welcomeMessage: "Welkom bij deze interactieve leeromgeving! Hier leer je alles wat je nodig hebt op een leuke en effectieve manier.",
    contextInfo: "Deze leeromgeving hoort bij hoofdstuk 4 van je studieboek. Neem de tijd om alles goed door te nemen en oefen veel!"
  };
  
  return (
    <div className="space-y-8">
      {/* Main Title */}
      <motion.div
        className="flex justify-center mb-8"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <motion.div
          className="backdrop-blur-lg rounded-3xl p-8 shadow-2xl border-2 inline-block"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderColor: textColor,
            backdropFilter: 'blur(8px)'
          }}
          whileHover={{ 
            scale: 1.02, 
            y: -5
          }}
        >
          <h1 
            className="text-4xl lg:text-6xl font-bold text-center leading-tight"
            style={{ color: textColor }}
          >
            {previewData.title}
          </h1>
        </motion.div>
      </motion.div>

      {/* Info Badges Section - ALTIJD ZICHTBAAR */}
      <motion.div 
        className="flex items-center justify-center gap-6 mb-12 flex-wrap"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.6 }}
      >
        {/* Doelgroep Badge */}
        <motion.div 
          className="text-center"
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 0.2 }}
        >
          <div className="text-sm font-medium mb-2" style={{ color: uiColors.textMuted }}>Doelgroep</div>
          <div className="px-6 py-3 rounded-2xl bg-white/20 backdrop-blur-sm border-2 font-semibold shadow-lg" style={{ color: textColor, borderColor: textColor }}>
            {previewData.targetAudience}
          </div>
        </motion.div>

        {/* Gemaakt door Badge */}
        <motion.div 
          className="text-center"
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 0.2 }}
        >
          <div className="text-sm font-medium mb-2" style={{ color: uiColors.textMuted }}>Gemaakt door</div>
          <div className="px-6 py-3 rounded-2xl bg-white/20 backdrop-blur-sm border-2 font-semibold shadow-lg" style={{ color: textColor, borderColor: textColor }}>
            {previewData.teacherName}
          </div>
        </motion.div>

        {/* School Badge */}
        <motion.div 
          className="text-center"
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 0.2 }}
        >
          <div className="text-sm font-medium mb-2" style={{ color: uiColors.textMuted }}>School</div>
          <div className="px-6 py-3 rounded-2xl bg-white/20 backdrop-blur-sm border-2 font-semibold shadow-lg" style={{ color: textColor, borderColor: textColor }}>
            {previewData.schoolName}
          </div>
        </motion.div>
      </motion.div>

      {/* Logo - ALTIJD ZICHTBAAR */}
      <motion.div 
        className="flex justify-center mb-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6 }}
        whileHover={{ scale: 1.05, rotate: 2 }}
      >
        <img 
          src={previewData.logoUrl}
          alt="School Logo"
          className="max-h-24 max-w-48 h-auto w-auto rounded-2xl shadow-2xl object-contain bg-white/10 backdrop-blur-sm px-4 py-3 border-2"
          style={{ borderColor: textColor }}
          onError={(e) => {
            // Fallback to a emoji if image fails
            e.currentTarget.style.display = 'none';
            const fallback = document.createElement('div');
            fallback.className = 'max-h-24 max-w-48 h-24 w-24 rounded-2xl shadow-2xl bg-white/10 backdrop-blur-sm border-2 flex items-center justify-center text-4xl';
            fallback.style.borderColor = textColor;
            fallback.innerHTML = '🏫';
            e.currentTarget.parentNode?.appendChild(fallback);
          }}
        />
      </motion.div>

      {/* Two Column Content - ALTIJD ZICHTBAAR */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        {/* Welcome Message Column */}
        <motion.div 
          className="backdrop-blur-lg rounded-3xl p-8 shadow-2xl border-2"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderColor: textColor,
            backdropFilter: 'blur(8px)'
          }}
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          whileHover={{ 
            scale: 1.02, 
            y: -5,
            backgroundColor: 'rgba(255, 255, 255, 0.25)'
          }}
        >
          <div className="mb-6">
            <h3 className="text-2xl font-bold" style={{ color: textColor }}>Welkomstwoord</h3>
          </div>
          <p className="leading-relaxed text-lg" style={{ color: textColor }}>
            {previewData.welcomeMessage}
          </p>
        </motion.div>

        {/* Context Info Column */}
        <motion.div 
          className="backdrop-blur-lg rounded-3xl p-8 shadow-2xl border-2"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderColor: textColor,
            backdropFilter: 'blur(8px)'
          }}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
          whileHover={{ 
            scale: 1.02, 
            y: -5,
            backgroundColor: 'rgba(255, 255, 255, 0.25)'
          }}
        >
          <div className="mb-6">
            <h3 className="text-2xl font-bold" style={{ color: textColor }}>Over deze leeromgeving</h3>
          </div>
          <p className="leading-relaxed text-lg" style={{ color: textColor }}>
            {previewData.contextInfo}
          </p>
        </motion.div>
      </div>

      {/* Mock Learning Activities */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0, duration: 0.6 }}
      >
        <h2 className="text-3xl lg:text-4xl font-bold text-center mb-12" style={{ color: uiColors.text }}>
          Jouw leeractiviteiten
        </h2>
        
        <div className={`gap-6 ${
          mockActivities.length === 1 
            ? 'flex justify-center' 
            : mockActivities.length === 2 
              ? 'grid grid-cols-1 md:grid-cols-2' 
              : 'grid grid-cols-1 md:grid-cols-3'
        }`}>
          {mockActivities.map((activity, index) => {
            const isCompleted = false; // No completed activities in preview
            
            return (
              <motion.div
                key={activity.id}
                className="group bg-white/15 backdrop-blur-lg rounded-2xl p-6 border border-white/20 shadow-xl transition-all duration-300"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 + index * 0.1, duration: 0.5 }}
                whileHover={{ 
                  scale: 1.05, 
                  y: -10,
                  boxShadow: "0 20px 40px rgba(0,0,0,0.2)"
                }}
              >
                {/* Activity Icon */}
                <div className="flex items-center justify-center mb-4">
                  <div 
                    className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 border-2"
                    style={{ 
                      background: isCompleted 
                        ? 'linear-gradient(135deg, #10B981, #059669)' 
                        : 'linear-gradient(135deg, rgba(255,255,255,0.3), rgba(255,255,255,0.1))',
                      color: isCompleted ? 'white' : uiColors.text,
                      borderColor: !isCompleted 
                        ? (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor)
                        : 'transparent'
                    }}
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-8 h-8" />
                    ) : (
                      <div className="w-8 h-8" style={{ color: uiColors.text }}>
                        {getActivityIconComponent(activity.type)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Activity Content */}
                <div className="text-center">
                  <h3 className="text-xl font-bold mb-3" style={{ color: uiColors.text }}>
                    {activity.title}
                  </h3>
                  <p className="text-sm mb-6 leading-relaxed" style={{ color: uiColors.textTertiary }}>
                    {activity.description}
                  </p>

                  {/* CTA Button */}
                  <motion.button
                    className="w-full px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-300 shadow-lg hover:shadow-xl border-2"
                    style={{
                      background: isCompleted 
                        ? 'linear-gradient(135deg, #10B981, #059669)' 
                        : uiColors.background,
                      color: isCompleted ? 'white' : uiColors.text,
                      borderColor: !isCompleted 
                        ? (getLuminance(primaryColor) > 0.5 ? textColor : primaryColor)
                        : 'transparent'
                    }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {isCompleted ? (
                      <div className="flex items-center justify-center gap-2">
                        <RotateCcw className="w-4 h-4" />
                        Opnieuw
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        <Play className="w-4 h-4" />
                        Start
                      </div>
                    )}
                  </motion.button>

                  {/* Completion Badge */}
                  {isCompleted && (
                    <motion.div
                      className="mt-3 px-3 py-1 bg-green-500/20 text-green-300 text-xs font-bold rounded-full text-center border border-green-400/30"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 1.5 + index * 0.1 }}
                    >
                      ✓ Voltooid
                    </motion.div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

// Helper functions for activity icons
function getActivityIconSmall(activityType: string): JSX.Element {
  const iconMap: { [key: string]: JSX.Element } = {
    'theory': <BookOpen className="w-4 h-4" />,
    'quiz': <Brain className="w-4 h-4" />,
    'flashcards': <FileText className="w-4 h-4" />,
  };
  return iconMap[activityType] || <FileText className="w-4 h-4" />;
}

function getActivityIconComponent(activityType: string): JSX.Element {
  const iconMap: { [key: string]: JSX.Element } = {
    'theory': <BookOpen className="w-full h-full" />,
    'quiz': <Brain className="w-full h-full" />,
    'flashcards': <FileText className="w-full h-full" />,
  };
  return iconMap[activityType] || <FileText className="w-full h-full" />;
} 