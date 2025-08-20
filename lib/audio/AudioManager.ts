/**
 * AudioManager - Core audio management system for LeerLab
 * Handles loading, caching, and playing audio files with error handling
 */

export type SoundType = 'card-flip' | 'success' | 'error' | 'victory' | 'countdown' | 'failure' | 'start';

export interface AudioConfig {
  'card-flip': string;
  'success': string; 
  'error': string;
  'victory': string;
  'countdown': string;
  'failure': string;
  'start': string;
}

class AudioManager {
  private audioCache: Map<SoundType, HTMLAudioElement> = new Map();
  private isInitialized = false;
  private lastPlayTime: Map<SoundType, number> = new Map();
  private readonly THROTTLE_MS = 100; // Prevent audio spam

  private readonly soundConfig: AudioConfig = {
    'card-flip': '/sounds/card-flip.mp3',
    'success': '/sounds/success.wav', 
    'error': '/sounds/error.wav',
    'victory': '/sounds/victory.mp3',
    'countdown': '/sounds/Countdown.wav',
    'failure': '/sounds/Failure.wav',
    'start': '/sounds/start.wav'
  };

  /**
   * Initialize audio system - preload all sounds
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      const loadPromises = Object.entries(this.soundConfig).map(
        ([soundType, url]) => this.loadSound(soundType as SoundType, url)
      );

      await Promise.allSettled(loadPromises);
      this.isInitialized = true;
      
      console.log('🎵 AudioManager initialized successfully');
    } catch (error) {
      console.warn('⚠️ AudioManager initialization failed:', error);
    }
  }

  /**
   * Load and cache a single sound file
   */
  private async loadSound(soundType: SoundType, url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const audio = new Audio(url);
      
      audio.addEventListener('canplaythrough', () => {
        this.audioCache.set(soundType, audio);
        resolve();
      });

      audio.addEventListener('error', () => {
        console.warn(`Failed to load sound: ${soundType} from ${url}`);
        reject(new Error(`Failed to load ${soundType}`));
      });

      // Preload the audio
      audio.load();
    });
  }

  /**
   * Play a sound with throttling to prevent spam
   */
  async playSound(soundType: SoundType): Promise<void> {
    // Initialize if needed
    if (!this.isInitialized) {
      await this.initialize();
    }

    // Throttle rapid successive calls
    const now = Date.now();
    const lastPlay = this.lastPlayTime.get(soundType) || 0;
    
    if (now - lastPlay < this.THROTTLE_MS) {
      return; // Too soon, skip this play
    }

    const audio = this.audioCache.get(soundType);
    if (!audio) {
      console.warn(`Sound not found: ${soundType}`);
      return;
    }

    try {
      // Reset to beginning and play
      audio.currentTime = 0;
      await audio.play();
      this.lastPlayTime.set(soundType, now);
    } catch (error) {
      // Gracefully handle autoplay restrictions
      console.warn(`Could not play sound ${soundType}:`, error);
    }
  }

  /**
   * Check if audio is available and enabled
   */
  isAvailable(): boolean {
    return this.isInitialized && this.audioCache.size > 0;
  }

  /**
   * Get debug info about loaded sounds
   */
  getDebugInfo(): { soundType: SoundType; loaded: boolean }[] {
    return Object.keys(this.soundConfig).map(soundType => ({
      soundType: soundType as SoundType,
      loaded: this.audioCache.has(soundType as SoundType)
    }));
  }
}

// Export singleton instance
export const audioManager = new AudioManager();

// Auto-initialize on first import (browser only)
if (typeof window !== 'undefined') {
  audioManager.initialize().catch(console.warn);
} 