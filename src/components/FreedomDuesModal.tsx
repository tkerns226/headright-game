import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Check, AlertCircle } from 'lucide-react';
import { FREEDOM_DUES, FREEDOM_DUES_TOTAL } from '../lib/events';
import { formatMoney } from '../lib/types';

interface FreedomDuesModalProps {
  playerMoneyPounds: number;  // in pounds (will be converted for display)
  onPay: () => void;
  onClose: () => void;
  onGiveUp: () => void;  // When player can't afford dues and gives up
}

export function FreedomDuesModal({ playerMoneyPounds, onPay, onClose, onGiveUp }: FreedomDuesModalProps) {
  const playerMoneyPennies = Math.round(playerMoneyPounds * 100);
  const canAfford = playerMoneyPennies >= FREEDOM_DUES_TOTAL;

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
          <div className="bg-amber-900/50 px-4 py-3 border-b border-stone-600">
            <div className="flex items-center gap-2">
              <AlertCircle size={20} className="text-amber-400" />
              <h2 className="text-lg font-bold text-white">Freedom Dues Required</h2>
            </div>
          </div>

          {/* Content */}
          <div className="p-4">
            <p className="text-stone-300 mb-4">
              You are free! But before you can buy land, you must purchase basic supplies
              and pay government fees.
            </p>

            {/* Itemized Costs */}
            <div className="bg-black/30 rounded-lg p-3 mb-4 space-y-2">
              {Object.entries(FREEDOM_DUES).map(([key, item]) => (
                <div key={key} className="flex justify-between text-sm">
                  <span className="text-stone-400">{item.description}</span>
                  <span className="text-white font-mono">{formatMoney(item.cost / 100)}</span>
                </div>
              ))}
              <div className="border-t border-stone-600 pt-2 flex justify-between font-bold">
                <span className="text-stone-300">Total Required</span>
                <span className="text-amber-400">{formatMoney(FREEDOM_DUES_TOTAL / 100)}</span>
              </div>
            </div>

            {/* Player's Money */}
            <div className="flex justify-between items-center mb-4 p-2 bg-stone-700/50 rounded">
              <span className="text-stone-400">You have:</span>
              <span className={`font-bold ${canAfford ? 'text-green-400' : 'text-red-400'}`}>
                {formatMoney(playerMoneyPounds)}
              </span>
            </div>

            {/* Historical Note */}
            <div className="bg-black/30 rounded-lg p-3 border-l-2 border-amber-600 mb-4">
              <div className="flex items-center gap-2 text-amber-500 text-xs uppercase tracking-wide mb-1">
                <BookOpen size={12} />
                Historical Note
              </div>
              <p className="text-stone-400 text-sm italic">
                "Freedom dues" were legally required payments servants received upon freedom -
                typically corn, clothes, and a small sum. In reality, many masters cheated
                servants or the dues were too meager to establish a farm.
              </p>
            </div>

            {!canAfford && (
              <div className="p-2 bg-red-900/30 border border-red-700 rounded text-red-300 text-sm text-center mb-4">
                You need {formatMoney((FREEDOM_DUES_TOTAL - playerMoneyPennies) / 100)} more to afford these supplies.
                <p className="mt-2 text-stone-400 text-xs">
                  Without tools or seed, you cannot farm. Many freed servants became landless laborers.
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-stone-700 flex gap-2">
            {canAfford ? (
              <>
                <button
                  onClick={onClose}
                  className="flex-1 py-2 bg-stone-700 hover:bg-stone-600 text-white rounded-lg font-semibold transition"
                >
                  Go Back
                </button>
                <button
                  onClick={onPay}
                  className="flex-1 py-2 bg-amber-700 hover:bg-amber-600 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                >
                  <Check size={16} />
                  Pay {formatMoney(FREEDOM_DUES_TOTAL / 100)}
                </button>
              </>
            ) : (
              <button
                onClick={onGiveUp}
                className="w-full py-2 bg-red-800 hover:bg-red-700 text-white rounded-lg font-semibold transition"
              >
                Accept Your Fate
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
