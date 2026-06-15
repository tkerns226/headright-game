import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Heart, Coins, BookOpen, X } from 'lucide-react';
import { GameEvent } from '../lib/events';

interface EventModalProps {
  event: GameEvent;
  onClose: () => void;
}

export function EventModal({ event, onClose }: EventModalProps) {
  const isNegative = (event.effect.health ?? 0) < 0 || (event.effect.money ?? 0) < 0;
  const isPositive = (event.effect.health ?? 0) > 0 || (event.effect.money ?? 0) > 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-stone-800 rounded-xl border border-stone-600 max-w-md w-full shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className={`px-4 py-3 border-b border-stone-600 ${
            isNegative ? 'bg-red-900/50' : isPositive ? 'bg-green-900/50' : 'bg-amber-900/50'
          }`}>
            <div className="flex items-center gap-2">
              <AlertTriangle size={20} className={isNegative ? 'text-red-400' : 'text-amber-400'} />
              <h2 className="text-lg font-bold text-white">{event.title}</h2>
            </div>
          </div>

          {/* Content */}
          <div className="p-4">
            <p className="text-stone-300 mb-4">{event.description}</p>

            {/* Effects */}
            <div className="flex gap-4 mb-4">
              {event.effect.health !== undefined && event.effect.health !== 0 && (
                <div className={`flex items-center gap-1 ${event.effect.health < 0 ? 'text-red-400' : 'text-green-400'}`}>
                  <Heart size={16} fill="currentColor" />
                  <span className="font-bold">
                    {event.effect.health > 0 ? '+' : ''}{event.effect.health}%
                  </span>
                </div>
              )}
              {event.effect.money !== undefined && event.effect.money !== 0 && (
                <div className={`flex items-center gap-1 ${event.effect.money < 0 ? 'text-red-400' : 'text-green-400'}`}>
                  <Coins size={16} />
                  <span className="font-bold">
                    {event.effect.money > 0 ? '+' : ''}{event.effect.money}p
                  </span>
                </div>
              )}
            </div>

            {/* Historical Note */}
            <div className="bg-black/30 rounded-lg p-3 border-l-2 border-amber-600">
              <div className="flex items-center gap-2 text-amber-500 text-xs uppercase tracking-wide mb-1">
                <BookOpen size={12} />
                Historical Note
              </div>
              <p className="text-stone-400 text-sm italic">{event.historicalNote}</p>
            </div>
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-stone-700">
            <button
              onClick={onClose}
              className="w-full py-2 bg-stone-700 hover:bg-stone-600 text-white rounded-lg font-semibold transition"
            >
              Continue
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
