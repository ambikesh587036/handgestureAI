export type StudioPage = 'dashboard' | 'guitar' | 'mouse' | 'settings' | 'tutorial';

export type HandSide = 'Left' | 'Right';

export interface NormalizedPoint {
  x: number;
  y: number;
  z: number;
}

export interface TrackedHand {
  handedness: HandSide;
  score: number;
  landmarks: NormalizedPoint[];
  worldLandmarks?: NormalizedPoint[];
}

export type GestureType =
  | 'IDLE'
  | 'MOVE'
  | 'LEFT_CLICK'
  | 'RIGHT_CLICK'
  | 'DOUBLE_CLICK'
  | 'DRAG'
  | 'SCROLL'
  | 'PAUSE_FIST'
  | 'RESUME_PALM'
  | 'OPEN_PALM'
  | 'FIST'
  | 'VICTORY'
  | 'POINT'
  | 'PINCH';

export interface GestureSnapshot {
  type: GestureType;
  label: string;
  confidence: number;
  hand: HandSide | null;
  pinchIndexDist: number;
  pinchMiddleDist: number;
  cursor: { x: number; y: number };
  scrollDelta: number;
  isPaused: boolean;
  isDragging: boolean;
  fistHoldProgress: number; // 0 to 1
  timestamp: number;
}

export interface CalibrationSettings {
  pinchThreshold: number; // normalized distance, default 0.048
  sensitivity: number; // cursor gain, 0.8 to 2.6
  smoothing: number; // 0.08 to 0.65 (lower = smoother)
  scrollSpeed: number; // 0.5 to 3.0
  fistHoldSeconds: number; // seconds to pause mouse control
  doubleClickWindowMs: number; // ms between quick pinches
  mirrorCamera: boolean;
  showSkeleton: boolean;
  showLandmarks: boolean;
  soundEffects: boolean;
  masterVolume: number; // 0 to 1
  companionUrl: string;
  enableCompanionBridge: boolean;
}

export type GuitarChordName = 'OPEN' | 'C' | 'G' | 'D' | 'Am' | 'Em';

export interface GuitarStringDef {
  index: number; // 0 = low E (6th), 5 = high e (1st)
  stringNumber: number; // 6 down to 1
  label: string;
  note: string;
  baseFreq: number;
  thickness: number;
  color: string;
}

export interface GuitarEvent {
  id: number;
  stringIndex: number;
  note: string;
  chord: GuitarChordName;
  velocity: number;
  freq: number;
  timestamp: number;
}

export const DEFAULT_SETTINGS: CalibrationSettings = {
  pinchThreshold: 0.048,
  sensitivity: 1.45,
  smoothing: 0.24,
  scrollSpeed: 1.4,
  fistHoldSeconds: 1.6,
  doubleClickWindowMs: 420,
  mirrorCamera: true,
  showSkeleton: true,
  showLandmarks: true,
  soundEffects: true,
  masterVolume: 0.78,
  companionUrl: 'ws://127.0.0.1:8765',
  enableCompanionBridge: false,
};

export const HAND_CONNECTIONS: Array<[number, number]> = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [0, 9], [9, 10], [10, 11], [11, 12],
  // Ring
  [0, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm bridge
  [5, 9], [9, 13], [13, 17],
];

export const GUITAR_STRINGS: GuitarStringDef[] = [
  { index: 0, stringNumber: 6, label: 'E2', note: 'E', baseFreq: 82.41, thickness: 4.4, color: '#a855f7' },
  { index: 1, stringNumber: 5, label: 'A2', note: 'A', baseFreq: 110.0, thickness: 3.7, color: '#818cf8' },
  { index: 2, stringNumber: 4, label: 'D3', note: 'D', baseFreq: 146.83, thickness: 3.1, color: '#60a5fa' },
  { index: 3, stringNumber: 3, label: 'G3', note: 'G', baseFreq: 196.0, thickness: 2.5, color: '#38bdf8' },
  { index: 4, stringNumber: 2, label: 'B3', note: 'B', baseFreq: 246.94, thickness: 2.0, color: '#22d3ee' },
  { index: 5, stringNumber: 1, label: 'E4', note: 'e', baseFreq: 329.63, thickness: 1.5, color: '#67e8f9' },
];

// Fret offsets per string (6th low E -> 1st high e). -1 means muted.
export const GUITAR_CHORDS: Record<
  GuitarChordName,
  { name: GuitarChordName; label: string; frets: number[]; description: string; color: string }
> = {
  OPEN: {
    name: 'OPEN',
    label: 'Standard E-A-D-G-B-E',
    frets: [0, 0, 0, 0, 0, 0],
    description: 'Open standard tuning across all 6 strings',
    color: '#06b6d4',
  },
  C: {
    name: 'C',
    label: 'C Major',
    frets: [-1, 3, 2, 0, 1, 0],
    description: 'Warm, bright classic major chord',
    color: '#a855f7',
  },
  G: {
    name: 'G',
    label: 'G Major',
    frets: [3, 2, 0, 0, 0, 3],
    description: 'Rich resonant open voicing',
    color: '#3b82f6',
  },
  D: {
    name: 'D',
    label: 'D Major',
    frets: [-1, -1, 0, 2, 3, 2],
    description: 'Crisp upper-register triad',
    color: '#22d3ee',
  },
  Am: {
    name: 'Am',
    label: 'A Minor',
    frets: [-1, 0, 2, 2, 1, 0],
    description: 'Expressive, soulful minor voicing',
    color: '#8b5cf6',
  },
  Em: {
    name: 'Em',
    label: 'E Minor',
    frets: [0, 2, 2, 0, 0, 0],
    description: 'Deep full 6-string minor chord',
    color: '#0ea5e9',
  },
};

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function freqToNoteName(freq: number): string {
  const midi = Math.round(12 * Math.log2(freq / 440) + 69);
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

export function getStringFrequency(stringIndex: number, chord: GuitarChordName): number | null {
  const base = GUITAR_STRINGS[stringIndex]?.baseFreq;
  if (!base) return null;
  const fret = GUITAR_CHORDS[chord].frets[stringIndex];
  if (fret === -1) return null;
  return base * Math.pow(2, fret / 12);
}
