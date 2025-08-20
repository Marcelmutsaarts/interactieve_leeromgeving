"use client";

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Lock, CheckCircle, Target, PenTool } from 'lucide-react';
import type { QuizGridContent, QuizGridProgress } from '../../../../types/builder';
import { hexToRgba, normalizeTextColor } from '../../../../lib/color-utils';

interface GridInterfaceProps {
  gridContent: QuizGridContent;
  progress: QuizGridProgress | null;
  onVariantSelect: (level: number, variant: 'A' | 'B') => void;
  isLevelUnlocked: (level: number) => boolean;
  primaryColor: string;
  textColor: string;
  uiColors: any;
}

const CATEGORY_BY_LEVEL: Record<number, string> = {
  1: 'Reproductie',
  2: 'Reproductie',
  3: 'Toepassing',
  4: 'Toepassing',
  5: 'Inzicht',
  6: 'Inzicht',
};

// Motiverende, niveau-specifieke taglines (NL)
const LEVEL_TAGLINE: Record<number, string> = {
  1: 'Kun jij de kernfeiten spotten? Bewijs je basiskennis in korte, heldere vragen.',
  2: 'Schrijf het helder op: leg in je eigen woorden uit wat echt belangrijk is.',
  3: 'Pas je kennis toe in herkenbare situaties. Kies, redeneer en onderbouw je keuze.',
  4: 'Vertel waarom jouw aanpak werkt. Schrijf kort, concreet en overtuigend.',
  5: 'Analyseer slimme valkuilen. Doorzie verbanden en kies het beste antwoord.',
  6: 'Schrijf als een expert: weeg opties af, trek een conclusie en verdedig je standpunt.',
};

export function GridInterface({
  gridContent,
  progress,
  onVariantSelect,
  isLevelUnlocked,
  primaryColor,
  textColor,
}: GridInterfaceProps) {
  const textHex = normalizeTextColor(textColor);
  const primaryHex = normalizeTextColor(primaryColor);
  const focusRingColor = hexToRgba(primaryHex, 0.60);

  // Flat color system (no gradients): derive surfaces from primary opacity only
  const colors = useMemo(
    () => ({
      // EXTREME TEST: sterke lichtheid binnen de pilaren en cards
      surfaceLeft: hexToRgba(textHex, 0.24),
      surfaceRight: hexToRgba(textHex, 0.24),
      cardBg: hexToRgba(textHex, 0.36),
      cardHover: hexToRgba(textHex, 0.42),
      cardBorder: hexToRgba(textHex, 0.35),
      railTrack: hexToRgba(textHex, 0.30),
      railFill: hexToRgba(primaryHex, 0.95),
      disabled: hexToRgba(textHex, 0.18),
      headerBorder: hexToRgba(textHex, 0.28),
    }),
    [primaryHex, textHex]
  );

  const getLevelStatus = (level: number): 'locked' | 'unlocked' | 'completed' => {
    if (!progress) return isLevelUnlocked(level) ? 'unlocked' : 'locked';
    const levelData = (progress.levels as any)[`level${level}`];
    if (!levelData) return isLevelUnlocked(level) ? 'unlocked' : 'locked';
    if (levelData.completed) return 'completed';
    if (levelData.unlocked || isLevelUnlocked(level)) return 'unlocked';
    return 'locked';
  };
  
  const getBestScore = (level: number): number =>
    (progress?.levels as any)?.[`level${level}`]?.highestScore || 0;

  const overallCompleted = progress
    ? Object.values(progress.levels).filter((l: any) => (l as any).completed).length
    : 0;

  const renderLevelCard = (level: number) => {
    const status = getLevelStatus(level);
    const best = getBestScore(level);
    const levelKey = `level${level}` as keyof typeof gridContent.gridLevels;
    const levelData: any = (gridContent.gridLevels as any)[levelKey as any];
    const isLocked = status === 'locked' || !levelData;

    // Variant stats
    const countA = levelData?.quizA?.questions?.length || 0;
    const countB = levelData?.quizB?.questions?.length || 0;
    const timeA = levelData?.quizA?.estimatedDuration || 0;
    const timeB = levelData?.quizB?.estimatedDuration || 0;

    return (
      <div
        key={level}
        className="rounded-2xl border p-5 transition-all"
        style={{ backgroundColor: colors.cardBg, borderColor: colors.cardBorder }}
      >
        {/* Top accent bar for quick status read */}
        <div
          style={{
            height: 3,
            backgroundColor:
              status === 'completed'
                ? hexToRgba(primaryHex, 0.80)
              : status === 'unlocked' 
                  ? hexToRgba(primaryHex, 1)
                  : hexToRgba(primaryHex, 0.35),
          }}
          className="-mt-5 -mx-5 mb-4 rounded-t-2xl"
        />
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center border-2"
              style={{ borderColor: textHex, color: textHex, backgroundColor: 'transparent' }}
            >
              {level}
          </div>
            <div>
              <div className="text-sm font-extrabold tracking-wide" style={{ color: textHex }}>
                Level {level} – {CATEGORY_BY_LEVEL[level]}
          </div>
                  </div>
                </div>
          <div className="flex items-center gap-2">
            {status === 'completed' ? (
              <CheckCircle className="w-5 h-5" style={{ color: hexToRgba(primaryHex, 0.9) }} />
            ) : isLocked ? (
              <Lock className="w-5 h-5" style={{ color: hexToRgba(textHex, 0.5) }} />
            ) : null}
                      </div>
                    </div>
        
        <div className="text-xs leading-5 mb-5" style={{ color: hexToRgba(textHex, 0.85) }}>
          {LEVEL_TAGLINE[level]}
        </div>
        
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            disabled={isLocked}
                    onClick={() => onVariantSelect(level, 'A')}
            className="btn-quiz rounded-lg border px-3 py-2 text-sm font-semibold transition-all"
                    style={{
              borderColor: isLocked ? hexToRgba(textHex, 0.18) : colors.cardBorder,
              backgroundColor: isLocked ? colors.disabled : primaryHex,
              color: isLocked ? hexToRgba(textHex, 0.60) : textHex,
            }}
                      >
                        Quiz A
            {!isLocked && (
              <span className="ml-2 text-[10px] font-bold uppercase tracking-wider" style={{color: hexToRgba(textHex,0.75)}}>
                Makkelijk
                      </span>
            )}
          </button>
          <button
            disabled={isLocked}
                    onClick={() => onVariantSelect(level, 'B')}
            className="btn-quiz rounded-lg border px-3 py-2 text-sm font-semibold transition-all"
                    style={{
              borderColor: isLocked ? hexToRgba(textHex, 0.18) : colors.cardBorder,
              backgroundColor: isLocked ? colors.disabled : primaryHex,
              color: isLocked ? hexToRgba(textHex, 0.60) : textHex,
            }}
                      >
                        Quiz B
            {!isLocked && (
              <span className="ml-2 text-[10px] font-bold uppercase tracking-wider" style={{color: hexToRgba(textHex,0.75)}}>
                Moeilijk
                      </span>
          )}
          </button>
        </div>
        
        <div className="flex items-center justify-between text-xs mb-2" style={{ color: hexToRgba(textHex, 0.75) }}>
          <span>Beste score</span>
          <span>{best}%</span>
        </div>
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: colors.railTrack }}>
            <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${best}%` }}
            transition={{ duration: 0.8 }}
            className="h-full"
            style={{ backgroundColor: colors.railFill }}
            />
          </div>
      </div>
    );
  };

  const renderPillar = (title: string, Icon: any, levels: number[], surface: string) => (
    <div className="rounded-3xl p-5" style={{ backgroundColor: surface }}>
      <div
        className="sticky top-0 z-10 -mx-5 px-5 py-4 mb-5 backdrop-blur-sm"
        style={{ borderBottom: `1px solid ${colors.headerBorder}` }}
      >
        <div className="flex flex-col items-center text-center gap-2">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: hexToRgba(primaryHex, 0.15), color: textHex }}
          >
            <Icon className="w-5 h-5" />
              </div>
          <div className="text-base font-extrabold" style={{ color: textHex }}>
            {title}
              </div>
            </div>
          </div>
      <div className="grid gap-5 xl:gap-6 px-1">{levels.map(renderLevelCard)}</div>
                      </div>
  );

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Hero header */}
      <div
        className="rounded-2xl border p-4"
        style={{ backgroundColor: hexToRgba(primaryHex, 0.06), borderColor: colors.cardBorder }}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xl font-black" style={{ color: textHex }}>
              Jouw Leertraject
                      </div>
            <div className="text-sm" style={{ color: hexToRgba(textHex, 0.85) }}>
              Ontdek alle niveaus van de RTTI Learning Matrix
                    </div>
                </div>
          <div className="text-xs font-semibold" style={{ color: hexToRgba(textHex, 0.85) }}>
            Voltooid: {overallCompleted}/6
              </div>
            </div>
        <div className="mt-3 w-full h-3 rounded-full overflow-hidden" style={{ backgroundColor: colors.railTrack }}>
      <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${(overallCompleted / 6) * 100}%` }}
            transition={{ duration: 1 }}
            className="h-full"
            style={{ backgroundColor: colors.railFill, boxShadow: `0 2px 10px ${hexToRgba(primaryHex, 0.25)}` }}
          />
        </div>
        </div>

      {/* Dual pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {renderPillar('Multiple Choice', Target, [1, 3, 5], colors.surfaceLeft)}
        {renderPillar('Schrijven', PenTool, [2, 4, 6], colors.surfaceRight)}
                   </div>
      {/* accessibility + polish */}
      <style jsx>{`
        :global(.btn-quiz){transition: box-shadow 0.2s ease, transform 0.05s ease;}
        :global(.btn-quiz:hover){box-shadow: 0 6px 14px rgba(0,0,0,0.08);}
        :global(.btn-quiz:active){transform: translateY(1px);}
        :global(.btn-quiz:focus-visible){outline: 3px solid ${focusRingColor}; outline-offset: 2px;}
      `}</style>
    </div>
  );
}