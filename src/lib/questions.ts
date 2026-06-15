// Quiz questions placeholder - to be implemented differently
// See QuizModal.tsx for the modal component (currently unused)

export interface Question {
  q: string;           // The question
  options: string[];   // 4 answer choices
  correct: number;     // Index of correct answer (0-3)
}

export const QUIZ_CONFIG = {
  CORRECT_PENNIES: 5,
  CORRECT_HEALTH_COST: 1,
  WRONG_HEALTH_COST: 3,
  ADAPTIVE_MODE: true,
  STRUGGLE_THRESHOLD: 0.4,
  EASY_WRONG_COST: 1,
  STREAK_BONUS: true,
  STREAK_THRESHOLD: 3,
  STREAK_BONUS_PENNIES: 2,
};

export const QUESTIONS: Question[] = [];
