import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, XCircle, Coins, Heart } from 'lucide-react';
import { Question, QUIZ_CONFIG } from '../lib/questions';

interface QuizModalProps {
  question: Question;
  onAnswer: (correct: boolean) => void;
  onClose: () => void;
  streak: number;
  correctRate: number; // 0-1, for adaptive difficulty display
}

export function QuizModal({ question, onAnswer, onClose, streak, correctRate }: QuizModalProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const handleSelect = (index: number) => {
    if (showResult) return; // Already answered

    setSelected(index);
    const correct = index === question.correct;
    setIsCorrect(correct);
    setShowResult(true);

    // Delay before closing to show result
    setTimeout(() => {
      onAnswer(correct);
    }, 1200);
  };

  // Calculate what they'll earn/lose
  const isStruggling = QUIZ_CONFIG.ADAPTIVE_MODE && correctRate < QUIZ_CONFIG.STRUGGLE_THRESHOLD;
  const healthCost = isCorrect
    ? QUIZ_CONFIG.CORRECT_HEALTH_COST
    : (isStruggling ? QUIZ_CONFIG.EASY_WRONG_COST : QUIZ_CONFIG.WRONG_HEALTH_COST);

  const penniesEarned = isCorrect
    ? QUIZ_CONFIG.CORRECT_PENNIES + (QUIZ_CONFIG.STREAK_BONUS && streak >= QUIZ_CONFIG.STREAK_THRESHOLD ? QUIZ_CONFIG.STREAK_BONUS_PENNIES : 0)
    : 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
        onClick={(e) => e.target === e.currentTarget && !showResult && onClose()}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-stone-800 rounded-xl border border-stone-600 max-w-lg w-full shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="bg-amber-900/50 px-4 py-3 border-b border-stone-600">
            <div className="flex items-center justify-between">
              <div className="text-amber-400 font-bold text-sm">Work Task</div>
              <div className="flex items-center gap-3 text-xs">
                {streak > 0 && (
                  <span className="text-green-400">
                    {streak} streak
                  </span>
                )}
                {!showResult && (
                  <button onClick={onClose} className="text-stone-400 hover:text-white">
                    <X size={18} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Question */}
          <div className="p-4">
            <p className="text-white text-base mb-4 leading-relaxed">{question.q}</p>

            {/* Options */}
            <div className="space-y-2">
              {question.options.map((option, index) => {
                let bgClass = 'bg-stone-700 hover:bg-stone-600 border-stone-600';
                let textClass = 'text-white';

                if (showResult) {
                  if (index === question.correct) {
                    bgClass = 'bg-green-900/50 border-green-500';
                    textClass = 'text-green-300';
                  } else if (index === selected && !isCorrect) {
                    bgClass = 'bg-red-900/50 border-red-500';
                    textClass = 'text-red-300';
                  } else {
                    bgClass = 'bg-stone-800 border-stone-700';
                    textClass = 'text-stone-500';
                  }
                }

                return (
                  <button
                    key={index}
                    onClick={() => handleSelect(index)}
                    disabled={showResult}
                    className={`w-full p-3 rounded-lg border text-left transition text-sm ${bgClass} ${textClass} ${
                      !showResult ? 'cursor-pointer active:scale-[0.98]' : 'cursor-default'
                    }`}
                  >
                    <span className="font-bold mr-2 text-stone-400">
                      {String.fromCharCode(65 + index)}.
                    </span>
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Result feedback */}
          {showResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`px-4 py-3 border-t ${
                isCorrect ? 'bg-green-900/30 border-green-800' : 'bg-red-900/30 border-red-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {isCorrect ? (
                    <>
                      <Check className="text-green-400" size={20} />
                      <span className="text-green-400 font-bold">Correct!</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="text-red-400" size={20} />
                      <span className="text-red-400 font-bold">Wrong</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {isCorrect && (
                    <span className="text-green-400 flex items-center gap-1">
                      <Coins size={14} /> +{penniesEarned}p
                    </span>
                  )}
                  <span className="text-red-400 flex items-center gap-1">
                    <Heart size={14} /> -{healthCost}%
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
