import React from 'react';
import { motion } from 'framer-motion';
import { Player } from '../lib/types';
import { Coins, Shovel } from 'lucide-react';

interface FateRevealProps {
    player: Player;
    onContinue: () => void;
}

export function FateReveal({ player, onContinue }: FateRevealProps) {
    const isPlanter = player.role === 'planter';

    return (
        <div className="min-h-screen bg-stone-900 flex items-center justify-center p-4">
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="max-w-lg w-full bg-stone-800 rounded-2xl p-8 shadow-2xl border border-stone-700 text-center"
            >
                <motion.div
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mb-6 flex justify-center"
                >
                    {isPlanter ? (
                        <div className="w-24 h-24 bg-purple-900/50 rounded-full flex items-center justify-center text-purple-400">
                            <Coins size={48} />
                        </div>
                    ) : (
                        <div className="w-24 h-24 bg-amber-900/50 rounded-full flex items-center justify-center text-amber-500">
                            <Shovel size={48} />
                        </div>
                    )}
                </motion.div>

                <h2 className="text-3xl font-bold mb-2 text-white">
                    {player.name}, you are a
                </h2>
                <div className={`text-5xl font-bold mb-6 font-serif ${isPlanter ? 'text-purple-400' : 'text-amber-500'}`}>
                    {isPlanter ? 'Wealthy Planter' : 'Indentured Servant'}
                </div>

                <div className="bg-stone-900/50 rounded-xl p-6 mb-8 text-left">
                    <p className="text-stone-300 mb-4 text-lg">
                        {isPlanter
                            ? "You arrived with a chest full of gold. You paid for your own passage and sponsored 15 other souls."
                            : "You had nothing. To escape poverty in England, you signed a contract: 7 years of labor in exchange for passage."}
                    </p>

                    <div className="border-t border-stone-700 pt-4 mt-4">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-stone-400">Headrights (Claims):</span>
                            <span className={`font-bold text-xl ${isPlanter ? 'text-green-400' : 'text-stone-500'}`}>
                                {player.claimsRemaining}
                            </span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-stone-400">Status:</span>
                            <span className={isPlanter ? 'text-green-400' : 'text-red-400'}>
                                {isPlanter ? 'Can claim immediately' : 'Must wait 7 years'}
                            </span>
                        </div>
                    </div>
                </div>

                <button
                    onClick={onContinue}
                    className={`w-full py-4 rounded-xl font-bold text-xl transition shadow-lg ${isPlanter
                            ? 'bg-purple-600 hover:bg-purple-500 text-white'
                            : 'bg-amber-700 hover:bg-amber-600 text-white'
                        }`}
                >
                    Enter the Colony
                </button>
            </motion.div>
        </div>
    );
}
