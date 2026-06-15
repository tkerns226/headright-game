import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Scroll, ArrowRight, ChevronDown, ChevronUp, HelpCircle, Heart, Coins, Clock, X, Skull, Award, AlertTriangle, Map } from 'lucide-react';
import { isCleanName } from '../lib/profanity';
import { DifficultyState, getDifficultyModifiers, setDifficultyLevel, DIFFICULTY_LEVELS } from '../lib/difficulty';

interface IntroProps {
    onJoin: (name: string) => void;
    difficultyState: DifficultyState;
    onResetDifficulty: () => void;
    onSetDifficulty: (state: DifficultyState) => void;
}

export function Intro({ onJoin, difficultyState, onResetDifficulty, onSetDifficulty }: IntroProps) {
    const modifiers = getDifficultyModifiers(difficultyState);
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [showHowToPlay, setShowHowToPlay] = useState(false);
    const [showInstructionsModal, setShowInstructionsModal] = useState(false);
    const [showDifficulty, setShowDifficulty] = useState(false);

    const handleJoin = () => {
        if (!name.trim()) return;

        if (!isCleanName(name)) {
            setError("Please use an appropriate name for the colony.");
            return;
        }

        onJoin(name);
    };

    const handleDifficultyChange = (level: number) => {
        console.log('[Intro] Setting difficulty to level:', level);
        const newState = setDifficultyLevel(level);
        console.log('[Intro] New state after setDifficultyLevel:', newState);
        onSetDifficulty(newState);
    };

    const currentLevel = DIFFICULTY_LEVELS.find(d => d.level === difficultyState.attempts) || DIFFICULTY_LEVELS[0];

    return (
        <div className="min-h-screen bg-stone-900 flex flex-col items-center justify-center p-4 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-10 pointer-events-none">
                <div className="absolute top-0 left-0 w-64 h-64 bg-amber-600 rounded-full blur-3xl transform -translate-x-1/2 -translate-y-1/2"></div>
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-900 rounded-full blur-3xl transform translate-x-1/2 translate-y-1/2"></div>
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="max-w-2xl z-10"
            >
                <div className="mb-6 flex justify-center">
                    <Scroll className="w-16 h-16 text-amber-500" />
                </div>

                <h1 className="text-5xl font-bold text-stone-100 mb-4 font-serif">
                    The Headright Game
                </h1>
                <p className="text-xl text-amber-500 italic mb-8 font-serif">
                    Virginia, 1620
                </p>

                <div className="bg-stone-800/50 backdrop-blur-sm p-8 rounded-2xl border border-stone-700 shadow-2xl mb-4">
                    <p className="text-lg text-stone-300 leading-relaxed mb-6">
                        The Virginia Company has a promise for you: <br />
                        <span className="text-white font-semibold">"Come to America, and 50 acres of land shall be yours."</span>
                    </p>
                    <p className="text-stone-400 mb-6">
                        But in this new world, the rules are written by the wealthy.
                        Will you arrive as a <span className="text-purple-400">Master</span> or a <span className="text-amber-600">Servant</span>?
                    </p>

                    <div className="flex flex-col gap-3">
                        <div className="flex gap-3">
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    setError('');
                                }}
                                placeholder="Enter your name"
                                className={`flex-1 bg-stone-900 border ${error ? 'border-red-500 focus:ring-red-500' : 'border-stone-600 focus:ring-amber-500'} rounded-lg px-4 py-3 text-white focus:ring-2 focus:border-transparent outline-none transition`}
                                onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                            />
                            <button
                                onClick={handleJoin}
                                disabled={!name}
                                className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-semibold transition flex items-center gap-2"
                            >
                                Join Colony <ArrowRight size={20} />
                            </button>
                        </div>
                        {error && (
                            <motion.p
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="text-red-400 text-sm text-left pl-1"
                            >
                                {error}
                            </motion.p>
                        )}
                    </div>
                </div>

                {/* How to Play Button - Opens Full Instructions Modal */}
                <button
                    onClick={() => setShowInstructionsModal(true)}
                    className="w-full bg-stone-800/30 backdrop-blur-sm rounded-xl border border-stone-700 mb-4 px-4 py-3 flex items-center justify-center gap-2 text-stone-300 hover:bg-stone-700/30 transition"
                >
                    <HelpCircle size={18} className="text-amber-500" />
                    <span className="font-semibold">How to Play</span>
                </button>

                {/* Difficulty Selector */}
                <div className="bg-stone-800/30 backdrop-blur-sm rounded-xl border border-stone-700 overflow-hidden">
                    <button
                        onClick={() => setShowDifficulty(!showDifficulty)}
                        className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-stone-700/30 transition"
                    >
                        <div className="flex items-center gap-3">
                            <span className="text-stone-400 text-sm">Difficulty:</span>
                            <span className={`font-bold ${currentLevel.color}`}>
                                {currentLevel.label}
                            </span>
                        </div>
                        {showDifficulty ? <ChevronUp size={18} className="text-stone-500" /> : <ChevronDown size={18} className="text-stone-500" />}
                    </button>

                    <AnimatePresence>
                        {showDifficulty && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                            >
                                <div className="px-4 pb-4 space-y-2">
                                    <p className="text-xs text-stone-500 mb-3">
                                        Choose how challenging you want the game to be. Higher difficulties reflect historical reality.
                                    </p>
                                    {DIFFICULTY_LEVELS.map((diff) => (
                                        <button
                                            key={diff.level}
                                            onClick={() => handleDifficultyChange(diff.level)}
                                            className={`w-full text-left px-3 py-2 rounded-lg border transition flex items-center justify-between ${
                                                difficultyState.attempts === diff.level
                                                    ? 'bg-stone-700 border-stone-500'
                                                    : 'bg-stone-900/50 border-stone-700 hover:bg-stone-800'
                                            }`}
                                        >
                                            <div>
                                                <span className={`font-bold text-sm ${diff.color}`}>{diff.label}</span>
                                                <span className="text-xs text-stone-500 ml-2">- {diff.description}</span>
                                            </div>
                                            {difficultyState.attempts === diff.level && (
                                                <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                                            )}
                                        </button>
                                    ))}

                                    {/* Show what the difficulty actually changes */}
                                    <div className="mt-3 pt-3 border-t border-stone-700 text-xs text-stone-500">
                                        <div className="grid grid-cols-3 gap-2">
                                            <div>
                                                <span className="block text-stone-400">Health Cost</span>
                                                <span className={modifiers.healthCostMultiplier < 1 ? 'text-green-400' : 'text-stone-300'}>
                                                    {Math.round(modifiers.healthCostMultiplier * 100)}%
                                                </span>
                                            </div>
                                            <div>
                                                <span className="block text-stone-400">Money Earned</span>
                                                <span className={modifiers.penniesMultiplier > 1 ? 'text-green-400' : 'text-stone-300'}>
                                                    {Math.round(modifiers.penniesMultiplier * 100)}%
                                                </span>
                                            </div>
                                            <div>
                                                <span className="block text-stone-400">Bad Events</span>
                                                <span className={modifiers.eventChanceMultiplier < 1 ? 'text-green-400' : 'text-stone-300'}>
                                                    {Math.round(modifiers.eventChanceMultiplier * 100)}%
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.div>

            {/* Full Instructions Modal */}
            <AnimatePresence>
                {showInstructionsModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
                        onClick={() => setShowInstructionsModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-stone-800 rounded-xl border border-stone-600 max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Header */}
                            <div className="bg-amber-900/50 px-4 py-3 border-b border-stone-600 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <HelpCircle size={20} className="text-amber-400" />
                                    <h2 className="text-lg font-bold text-white">How to Play</h2>
                                </div>
                                <button
                                    onClick={() => setShowInstructionsModal(false)}
                                    className="text-stone-400 hover:text-white transition"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Scrollable Content */}
                            <div className="p-4 overflow-y-auto max-h-[calc(90vh-60px)] space-y-4">
                                {/* Overview */}
                                <div className="bg-stone-900/50 rounded-lg p-4 border border-stone-700">
                                    <h3 className="font-bold text-amber-400 mb-2">Overview</h3>
                                    <p className="text-stone-300 text-sm">
                                        You are a colonist arriving in Virginia in 1620. The game simulates the real
                                        economic conditions that made land ownership nearly impossible for indentured
                                        servants while wealthy planters accumulated vast estates.
                                    </p>
                                </div>

                                {/* Your Role */}
                                <div className="bg-stone-900/50 rounded-lg p-4 border border-stone-700">
                                    <h3 className="font-bold text-amber-400 mb-2">Your Role: Indentured Servant</h3>
                                    <p className="text-stone-300 text-sm mb-3">
                                        You signed a 7-year contract for passage to America. During this time, you work
                                        for a master and cannot buy land.
                                    </p>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <div className="bg-black/30 rounded p-2">
                                            <div className="flex items-center gap-2 mb-1">
                                                <Heart size={14} className="text-red-400" />
                                                <span className="font-bold text-stone-200 text-xs">Health</span>
                                            </div>
                                            <p className="text-xs text-stone-400">
                                                Start at 90%. Working costs ~0.5% per click.
                                                40% chance of winter sickness each year. Die at 0%.
                                            </p>
                                        </div>
                                        <div className="bg-black/30 rounded p-2">
                                            <div className="flex items-center gap-2 mb-1">
                                                <Coins size={14} className="text-green-400" />
                                                <span className="font-bold text-stone-200 text-xs">Money</span>
                                            </div>
                                            <p className="text-xs text-stone-400">
                                                Earn ~5 pennies per click. Need 300p for freedom dues + 1000p for land = 1300p minimum.
                                            </p>
                                        </div>
                                        <div className="bg-black/30 rounded p-2">
                                            <div className="flex items-center gap-2 mb-1">
                                                <Clock size={14} className="text-amber-400" />
                                                <span className="font-bold text-stone-200 text-xs">Time</span>
                                            </div>
                                            <p className="text-xs text-stone-400">
                                                Serve 7 years (1620-1627). Recover 5% health per year. Planters claim land immediately.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Controls */}
                                <div className="bg-stone-900/50 rounded-lg p-4 border border-stone-700">
                                    <h3 className="font-bold text-amber-400 mb-2">Controls</h3>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex items-start gap-2">
                                            <span className="bg-amber-700 text-white px-2 py-0.5 rounded text-xs font-bold">Work</span>
                                            <span className="text-stone-300">Click to labor. Earns money but costs health.</span>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="bg-stone-700 text-white px-2 py-0.5 rounded text-xs font-bold">End Year</span>
                                            <span className="text-stone-300">Skip remaining work and advance to next year.</span>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="bg-green-700 text-white px-2 py-0.5 rounded text-xs font-bold">Buy Land</span>
                                            <span className="text-stone-300">After year 7, click an empty cell to purchase (if you have enough money).</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Random Events */}
                                <div className="bg-stone-900/50 rounded-lg p-4 border border-stone-700">
                                    <h3 className="font-bold text-amber-400 mb-2 flex items-center gap-2">
                                        <AlertTriangle size={16} />
                                        Random Events
                                    </h3>
                                    <p className="text-stone-300 text-sm mb-2">
                                        While working, events may occur - mostly bad:
                                    </p>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div className="text-red-400">Swamp Fever: -15% health</div>
                                        <div className="text-red-400">Bad Water: -10% health</div>
                                        <div className="text-red-400">Robbed: -50 pennies</div>
                                        <div className="text-red-400">Work Accident: -10% health</div>
                                        <div className="text-green-400">Neighbor's Kindness: +5% health</div>
                                        <div className="text-green-400">Good Harvest: +3% health, +10p</div>
                                    </div>
                                </div>

                                {/* The Map */}
                                <div className="bg-stone-900/50 rounded-lg p-4 border border-stone-700">
                                    <h3 className="font-bold text-amber-400 mb-2 flex items-center gap-2">
                                        <Map size={16} />
                                        The Land Grid
                                    </h3>
                                    <div className="space-y-2 text-sm text-stone-300">
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 bg-blue-600 rounded"></div>
                                            <span>River (cannot be owned - best adjacent land)</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 bg-red-600 rounded"></div>
                                            <div className="w-4 h-4 bg-blue-500 rounded"></div>
                                            <div className="w-4 h-4 bg-yellow-400 rounded"></div>
                                            <span>Planter land (John, William, James)</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 bg-amber-500 rounded"></div>
                                            <span>Your land (if you buy any)</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 bg-stone-600 rounded"></div>
                                            <span>Unclaimed land (costs £10 per cell)</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Winning & Losing */}
                                <div className="bg-stone-900/50 rounded-lg p-4 border border-stone-700">
                                    <h3 className="font-bold text-amber-400 mb-2">Winning & Losing</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div className="bg-green-900/30 border border-green-700/50 rounded p-2">
                                            <div className="flex items-center gap-2 mb-1">
                                                <Award size={14} className="text-green-400" />
                                                <span className="font-bold text-green-300 text-sm">Win</span>
                                            </div>
                                            <p className="text-xs text-stone-400">
                                                Survive 7 years AND buy at least one plot of land.
                                                Historically, fewer than 10% achieved this.
                                            </p>
                                        </div>
                                        <div className="bg-red-900/30 border border-red-700/50 rounded p-2">
                                            <div className="flex items-center gap-2 mb-1">
                                                <Skull size={14} className="text-red-400" />
                                                <span className="font-bold text-red-300 text-sm">Lose</span>
                                            </div>
                                            <p className="text-xs text-stone-400">
                                                Health drops to 0 (death), can't afford freedom dues,
                                                or time runs out without buying land.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Strategy Tips */}
                                <div className="bg-amber-900/20 border border-amber-600/30 rounded-lg p-4">
                                    <h3 className="font-bold text-amber-300 mb-2">Strategy Tips</h3>
                                    <ul className="text-xs text-stone-300 space-y-1 list-disc list-inside">
                                        <li><strong>Balance work and health</strong> - don't work yourself to death</li>
                                        <li><strong>Watch for winter sickness</strong> - 40% chance is brutal</li>
                                        <li><strong>Save everything</strong> - you need 1,300p minimum total</li>
                                        <li><strong>Luck matters</strong> - random events can make or break you (historically accurate)</li>
                                    </ul>
                                </div>

                                {/* Historical Context */}
                                <div className="bg-purple-900/20 border border-purple-600/30 rounded-lg p-4">
                                    <h3 className="font-bold text-purple-300 mb-2">Historical Context</h3>
                                    <p className="text-xs text-stone-300 leading-relaxed">
                                        The headright system (1618-1699) promised 50 acres to anyone who paid for passage
                                        to Virginia. In practice, <strong>planters</strong> paid for servants' passages and claimed
                                        their headrights (50 acres per servant). <strong>Servants</strong> signed 4-7 year contracts
                                        for passage but couldn't claim land until free.
                                    </p>
                                    <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-center">
                                        <div className="bg-black/30 rounded p-2">
                                            <div className="text-red-400 font-bold">40-50%</div>
                                            <div className="text-stone-500">died before freedom</div>
                                        </div>
                                        <div className="bg-black/30 rounded p-2">
                                            <div className="text-amber-400 font-bold">&lt;10%</div>
                                            <div className="text-stone-500">ever got land</div>
                                        </div>
                                        <div className="bg-black/30 rounded p-2">
                                            <div className="text-purple-400 font-bold">1676</div>
                                            <div className="text-stone-500">Bacon's Rebellion</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
