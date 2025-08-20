/**
 * Audio System Exports
 * Main entry point for LeerLab audio feedback system
 */

export { audioManager, type SoundType, type AudioConfig } from './AudioManager';
export { useAudioFeedback, type AudioFeedback } from './useAudioFeedback';

// Convenience re-exports for easy importing
export type { AudioFeedback as AudioHook } from './useAudioFeedback'; 