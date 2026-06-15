// Adaptive Difficulty System
// Game gets easier with each death, resets if you survive

const STORAGE_KEY = 'headright_difficulty';

export interface DifficultyState {
  attempts: number;      // How many times they've died
  hasSurvived: boolean;  // True once they survive - no more easier mode
}

export interface DifficultyModifiers {
  healthCostMultiplier: number;   // Lower = less health lost per work
  penniesMultiplier: number;      // Higher = more money earned
  eventChanceMultiplier: number;  // Lower = fewer bad events
  label: string;                  // Display label
}

// Load difficulty state from localStorage
export function loadDifficultyState(): DifficultyState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to load difficulty state:', e);
  }
  return { attempts: 0, hasSurvived: false };
}

// Save difficulty state to localStorage
export function saveDifficultyState(state: DifficultyState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save difficulty state:', e);
  }
}

// Record a death - makes next game easier (unless already survived)
export function recordDeath(): DifficultyState {
  const state = loadDifficultyState();
  if (!state.hasSurvived) {
    state.attempts += 1;
    saveDifficultyState(state);
  }
  return state;
}

// Record survival - locks difficulty (no more easier mode)
export function recordSurvival(): DifficultyState {
  const state = loadDifficultyState();
  state.hasSurvived = true;
  saveDifficultyState(state);
  return state;
}

// Reset to hardest difficulty
export function resetDifficulty(): DifficultyState {
  const state = { attempts: 0, hasSurvived: false };
  saveDifficultyState(state);
  return state;
}

// Set difficulty to a specific level (0-6)
export function setDifficultyLevel(level: number): DifficultyState {
  const state = { attempts: Math.max(0, Math.min(6, level)), hasSurvived: false };
  saveDifficultyState(state);
  return state;
}

// All difficulty levels for the selector UI
export const DIFFICULTY_LEVELS = [
  { level: 0, label: 'Historical', description: 'The real experience - most servants died', color: 'text-red-400' },
  { level: 1, label: 'Slightly Easier', description: 'A bit more forgiving', color: 'text-orange-400' },
  { level: 2, label: 'Easier', description: 'Balanced challenge', color: 'text-amber-400' },
  { level: 3, label: 'Much Easier', description: 'Good for learning', color: 'text-yellow-400' },
  { level: 4, label: 'Forgiving', description: 'Focus on the story', color: 'text-lime-400' },
  { level: 5, label: 'Merciful', description: 'Hard to lose', color: 'text-green-400' },
  { level: 6, label: 'Story Mode', description: 'Just experience the history', color: 'text-emerald-400' },
] as const;

// Difficulty modifier presets - index matches level number (0-6)
const DIFFICULTY_MODIFIERS: DifficultyModifiers[] = [
  // Level 0: Historical
  {
    healthCostMultiplier: 1.0,
    penniesMultiplier: 1.0,
    eventChanceMultiplier: 1.0,
    label: 'Historical',
  },
  // Level 1: Slightly Easier
  {
    healthCostMultiplier: 0.85,
    penniesMultiplier: 1.1,
    eventChanceMultiplier: 0.9,
    label: 'Slightly Easier',
  },
  // Level 2: Easier
  {
    healthCostMultiplier: 0.7,
    penniesMultiplier: 1.2,
    eventChanceMultiplier: 0.8,
    label: 'Easier',
  },
  // Level 3: Much Easier
  {
    healthCostMultiplier: 0.6,
    penniesMultiplier: 1.4,
    eventChanceMultiplier: 0.6,
    label: 'Much Easier',
  },
  // Level 4: Forgiving
  {
    healthCostMultiplier: 0.45,
    penniesMultiplier: 1.6,
    eventChanceMultiplier: 0.4,
    label: 'Forgiving',
  },
  // Level 5: Merciful
  {
    healthCostMultiplier: 0.3,
    penniesMultiplier: 2.0,
    eventChanceMultiplier: 0.2,
    label: 'Merciful',
  },
  // Level 6: Story Mode
  {
    healthCostMultiplier: 0.2,
    penniesMultiplier: 2.5,
    eventChanceMultiplier: 0.1,
    label: 'Story Mode',
  },
];

// Get difficulty modifiers based on state
export function getDifficultyModifiers(state: DifficultyState): DifficultyModifiers {
  // Clamp attempts to valid range (0-6)
  const level = Math.max(0, Math.min(6, state.attempts));
  const modifiers = DIFFICULTY_MODIFIERS[level];

  // If player has survived, append indicator but keep their chosen difficulty
  if (state.hasSurvived && level === 0) {
    return {
      ...modifiers,
      label: 'Historical (Survived!)',
    };
  }

  return modifiers;
}
