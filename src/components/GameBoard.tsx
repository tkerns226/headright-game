import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GameState, CONFIG, formatMoney } from '../lib/types';
import { Grid } from './Grid';
import { FRETHORNE_QUOTES } from '../lib/content';
import { Clock, Hammer, Coins, Info, Users, Heart, AlertCircle, RotateCcw } from 'lucide-react';
import { EventModal } from './EventModal';
import { FreedomDuesModal } from './FreedomDuesModal';
import { GameEvent, rollForEvent, FREEDOM_DUES_TOTAL } from '../lib/events';
import { DifficultyModifiers } from '../lib/difficulty';

// Health videos - play when crossing tier thresholds
const HEALTH_TIERS = [
    { minHealth: 76, maxHealth: 100, video: '/images/10076.webm' },  // 100-76%
    { minHealth: 50, maxHealth: 75, video: '/images/7550.webm' },    // 75-50%
    { minHealth: 25, maxHealth: 49, video: '/images/4925.webm' },    // 49-25%
    { minHealth: 0, maxHealth: 24, video: '/images/240.webm' },      // 24-0%
];

// Get which tier a health value falls into (0-3, where 0 is healthiest)
function getHealthTier(health: number): number {
    const h = Math.max(0, Math.min(100, health));
    if (h >= 76) return 0;
    if (h >= 50) return 1;
    if (h >= 25) return 2;
    return 3;
}

interface GameBoardProps {
    state: GameState;
    onCellClick: (x: number, y: number) => void;
    onServantClick: (playerId: string, clicks: number) => void;
    onEventEffect: (playerId: string, healthChange: number, moneyChange: number) => void;
    onEndYear: () => void;
    difficultyModifiers: DifficultyModifiers;
    onResetDifficulty: () => void;
    sicknessNotification: { amount: number; year: number } | null;
    onDismissSickness: () => void;
    onGiveUp: () => void;
}

export function GameBoard({ state, onCellClick, onServantClick, onEventEffect, onEndYear, difficultyModifiers, onResetDifficulty, sicknessNotification, onDismissSickness, onGiveUp }: GameBoardProps) {
    const currentPlayer = state.players[state.currentTurnIndex];
    const humanPlayer = state.players.find(p => p.isHuman)!;
    const isHumanTurn = currentPlayer?.id === humanPlayer.id;

    const isServant = humanPlayer.role === 'servant';
    const yearsServed = state.year - CONFIG.START_YEAR;
    const isFree = yearsServed >= CONFIG.INDENTURE_YEARS;
    const isWaiting = isServant && !isFree;

    const [clicksThisYear, setClicksThisYear] = useState(0);
    const logRef = useRef<HTMLDivElement>(null);
    const healthVideoRef = useRef<HTMLVideoElement>(null);

    // Anti-spam: track last click time and pending health to prevent exploit
    const lastClickTime = useRef<number>(0);
    const pendingHealthLoss = useRef<number>(0);
    const CLICK_COOLDOWN_MS = 200; // Minimum 200ms between clicks

    // Track health tier to detect transitions and play videos
    const [currentTier, setCurrentTier] = useState(() => getHealthTier(humanPlayer.health));
    const [currentVideoSrc, setCurrentVideoSrc] = useState<string>(HEALTH_TIERS[getHealthTier(humanPlayer.health)].video);
    const [isPlaying, setIsPlaying] = useState(false);

    // Event system state
    const [currentEvent, setCurrentEvent] = useState<GameEvent | null>(null);
    const [pendingEventEffect, setPendingEventEffect] = useState<{ health?: number; money?: number } | null>(null);

    // Floating notification for health loss from working
    const [healthLossNotif, setHealthLossNotif] = useState<{ amount: number; key: number } | null>(null);

    // Freedom dues state (barrier to buying land)
    const [hasPaidFreedomDues, setHasPaidFreedomDues] = useState(false);
    const [showFreedomDuesModal, setShowFreedomDuesModal] = useState(false);

    // Reset pending health loss when state catches up
    useEffect(() => {
        pendingHealthLoss.current = 0;
    }, [humanPlayer.health]);

    // Detect tier changes and play transition videos
    useEffect(() => {
        const newTier = getHealthTier(humanPlayer.health);

        if (newTier !== currentTier) {
            // Health crossed into a new tier - play that tier's video
            setCurrentVideoSrc(HEALTH_TIERS[newTier].video);
            setCurrentTier(newTier);
            setIsPlaying(true);
        }
    }, [humanPlayer.health, currentTier]);

    // Play video from start when tier changes
    const handleCanPlay = () => {
        if (healthVideoRef.current && isPlaying) {
            healthVideoRef.current.currentTime = 0;
            healthVideoRef.current.play().catch(() => {});
        }
    };

    // When video ends, pause on last frame
    const handleVideoEnded = () => {
        setIsPlaying(false);
        // Video will naturally pause on last frame
    };

    useEffect(() => {
        if (logRef.current) {
            logRef.current.scrollTop = logRef.current.scrollHeight;
        }
    }, [state.log]);

    const handleClick = () => {
        if (!isWaiting || !isHumanTurn || humanPlayer.health <= 0) return;

        // Anti-spam: enforce cooldown between clicks
        const now = Date.now();
        if (now - lastClickTime.current < CLICK_COOLDOWN_MS) {
            return; // Too fast, ignore click
        }
        lastClickTime.current = now;

        // Calculate health cost for notification
        const healthCost = CONFIG.HEALTH_COST_PER_CLICK * difficultyModifiers.healthCostMultiplier;

        // Track pending health loss that may not be reflected in state yet
        // This prevents spam-clicking when health should be depleted
        pendingHealthLoss.current += healthCost;
        if (humanPlayer.health - pendingHealthLoss.current + healthCost <= 0) {
            // Would die from this work - don't allow
            return;
        }

        // Show floating notification
        setHealthLossNotif({ amount: healthCost, key: Date.now() });

        // Do the work
        onServantClick(humanPlayer.id, 1);
        setClicksThisYear(prev => prev + 1);

        // Roll for random event (chance modified by difficulty)
        const event = rollForEvent(difficultyModifiers.eventChanceMultiplier);
        if (event) {
            setCurrentEvent(event);
            setPendingEventEffect(event.effect);
        }
    };

    const handleEventClose = () => {
        // Apply event effects via the parent callback
        if (pendingEventEffect && currentEvent) {
            const healthChange = pendingEventEffect.health || 0;
            const moneyChange = pendingEventEffect.money || 0;
            onEventEffect(humanPlayer.id, healthChange, moneyChange);
        }
        setCurrentEvent(null);
        setPendingEventEffect(null);
    };

    const handleEndYearClick = () => {
        setClicksThisYear(0);
        onEndYear();
    };

    // Check if servant is free but hasn't paid dues yet
    const needsFreedomDues = isServant && isFree && !hasPaidFreedomDues;
    const playerMoneyInPennies = Math.round(humanPlayer.money * 100);

    const handlePayFreedomDues = () => {
        // Deduct freedom dues cost - parent needs to handle this
        // For now, mark as paid and let the cost be handled
        setHasPaidFreedomDues(true);
        setShowFreedomDuesModal(false);
    };

    const costPerCell = CONFIG.ACRES_PER_CELL * CONFIG.COST_PER_ACRE;
    const canAfford = humanPlayer.money >= costPerCell;
    const healthPercent = Math.max(0, Math.min(100, humanPlayer.health));
    const isExhausted = humanPlayer.health <= 20;

    return (
        <div className="min-h-screen bg-stone-900 flex flex-col">
            {/* Top Bar - Compact for Chromebook */}
            <div className="bg-stone-800 border-b border-stone-700 p-2 shadow-lg">
                <div className="max-w-6xl mx-auto">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-3 flex-wrap">
                            <div className="text-2xl font-bold text-stone-100 font-serif">{state.year}</div>
                            <div className="h-6 w-px bg-stone-600 hidden sm:block"></div>
                            <div className="flex items-center gap-1">
                                <span className="text-green-400 font-bold text-lg">{formatMoney(humanPlayer.money)}</span>
                                <span className="text-xs text-stone-500">saved</span>
                            </div>
                            <div className="h-6 w-px bg-stone-600 hidden sm:block"></div>
                            <div className="flex items-center gap-1">
                                <span className="text-white font-bold">{humanPlayer.acres}</span>
                                <span className="text-xs text-stone-500">acres</span>
                            </div>
                            <div className="h-6 w-px bg-stone-600 hidden sm:block"></div>
                            <div className={`flex items-center gap-1 ${humanPlayer.health < 30 ? 'text-red-500' : 'text-red-400'}`}>
                                <motion.div
                                    animate={{ scale: [1, 1.3, 1] }}
                                    transition={{
                                        duration: 0.3 + (humanPlayer.health / 100) * 1.2,
                                        repeat: Infinity,
                                        ease: "easeInOut"
                                    }}
                                >
                                    <Heart size={14} fill="currentColor" />
                                </motion.div>
                                <span className="font-bold">{Math.round(humanPlayer.health)}%</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className={`text-sm font-bold ${isServant ? 'text-amber-500' : 'text-purple-400'}`}>
                                {isServant ? 'Servant' : 'Planter'}
                            </div>
                            {/* Difficulty indicator */}
                            {difficultyModifiers.label !== 'Historical' && (
                                <div className="flex items-center gap-1">
                                    <span className="text-xs text-green-400 bg-green-900/30 px-2 py-0.5 rounded">
                                        {difficultyModifiers.label}
                                    </span>
                                    <button
                                        onClick={onResetDifficulty}
                                        className="text-stone-500 hover:text-stone-300 p-1 transition"
                                        title="Reset to Historical difficulty"
                                    >
                                        <RotateCcw size={12} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-1 max-w-6xl mx-auto w-full p-2 lg:p-4 flex flex-col gap-2">

                {/* Top Row: Log | Menial Labor | Avatar */}
                <div className="flex flex-col lg:flex-row gap-2 lg:max-h-[200px]">

                    {/* Transaction Log - Left */}
                    <div className="lg:w-1/5 bg-stone-800 rounded-lg p-2 border border-stone-700 flex flex-col min-h-[120px] lg:min-h-0">
                        <div className="text-xs text-stone-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                            Transaction Log
                        </div>
                        <div
                            ref={logRef}
                            className="flex-1 overflow-y-auto space-y-2 pr-2"
                        >
                            {state.log.slice(-15).map((entry, i) => (
                                <div key={i} className="text-xs text-stone-400 border-l-2 border-stone-600 pl-2">
                                    {entry}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Action Card - Middle */}
                    <div className="lg:flex-1 bg-stone-800 rounded-lg p-3 border border-stone-700 shadow-xl relative overflow-hidden overflow-y-auto">
                        {isWaiting ? (
                            <>
                                {/* Servant Clicking Interface */}
                                <div className="absolute top-0 left-0 w-full h-1 bg-stone-700">
                                    <motion.div
                                        className="h-full bg-amber-600"
                                        animate={{ width: `${(yearsServed / CONFIG.INDENTURE_YEARS) * 100}%` }}
                                    />
                                </div>

                                <div className="flex items-center gap-2 mb-2 text-amber-500">
                                    <Hammer size={18} />
                                    <h2 className="text-base font-bold">Menial Labor</h2>
                                    <span className="text-xs text-stone-500 ml-auto">{yearsServed}/{CONFIG.INDENTURE_YEARS} yrs</span>
                                </div>

                                <div className="bg-black/30 rounded p-2 mb-2 text-xs">
                                    <div className="flex gap-4 mb-1">
                                        <div className="flex-1">
                                            <div className="flex justify-between text-stone-400">
                                                <span>Health</span>
                                                <span className={humanPlayer.health < 30 ? 'text-red-500 font-bold' : ''}>
                                                    {Math.round(humanPlayer.health)}%
                                                </span>
                                            </div>
                                            <div className="w-full bg-stone-700 rounded-full h-1.5 mt-1">
                                                <div
                                                    className={`h-1.5 rounded-full ${humanPlayer.health < 30 ? 'bg-red-600' : 'bg-green-600'}`}
                                                    style={{ width: `${healthPercent}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-stone-400">Earned</div>
                                            <div className="text-green-400 font-bold">{Math.round(clicksThisYear * CONFIG.PENNIES_PER_CLICK * 100)}p</div>
                                        </div>
                                    </div>
                                </div>

                                {isHumanTurn ? (
                                    <div className="flex gap-2 relative">
                                        {/* Floating health loss notification */}
                                        <AnimatePresence>
                                            {healthLossNotif && (
                                                <motion.div
                                                    key={healthLossNotif.key}
                                                    initial={{ opacity: 1, y: 0 }}
                                                    animate={{ opacity: 0, y: -30 }}
                                                    exit={{ opacity: 0 }}
                                                    transition={{ duration: 0.8 }}
                                                    onAnimationComplete={() => setHealthLossNotif(null)}
                                                    className="absolute -top-6 left-1/4 text-red-400 font-bold text-sm pointer-events-none"
                                                >
                                                    -{healthLossNotif.amount.toFixed(1)}% health
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                        <button
                                            onClick={handleClick}
                                            disabled={humanPlayer.health <= 0}
                                            className={`flex-1 py-2 text-white rounded-lg font-bold flex items-center justify-center gap-1 text-sm transition active:scale-95
                        ${humanPlayer.health > 0 ? 'bg-amber-700 hover:bg-amber-600' : 'bg-stone-600 cursor-not-allowed opacity-50'}
                      `}
                                        >
                                            <Hammer size={16} />
                                            Work
                                        </button>
                                        <button
                                            onClick={handleEndYearClick}
                                            className="py-2 px-3 bg-stone-700 hover:bg-stone-600 text-white rounded-lg font-semibold transition text-xs"
                                        >
                                            End Year
                                        </button>
                                    </div>
                                ) : (
                                    <div className="py-2 text-stone-500 text-center text-sm">
                                        <Clock size={16} className="animate-spin inline mr-1" />
                                        Waiting...
                                    </div>
                                )}
                            </>
                        ) : (
                            <>
                                {/* Buying Interface */}
                                <div className="flex items-center gap-2 mb-2 text-green-400">
                                    <Coins size={18} />
                                    <h2 className="text-base font-bold">Buy Land</h2>
                                </div>

                                {/* Freedom Dues Barrier */}
                                {needsFreedomDues ? (
                                    <>
                                        <div className="bg-amber-900/30 border border-amber-600 rounded p-3 mb-2">
                                            <div className="flex items-center gap-2 text-amber-400 mb-2">
                                                <AlertCircle size={16} />
                                                <span className="font-bold text-sm">Freedom Dues Required</span>
                                            </div>
                                            <p className="text-stone-400 text-xs mb-2">
                                                Before buying land, you must purchase supplies and pay fees.
                                            </p>
                                            <div className="flex justify-between text-xs">
                                                <span className="text-stone-400">Cost:</span>
                                                <span className="text-amber-400 font-bold">{FREEDOM_DUES_TOTAL}p</span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setShowFreedomDuesModal(true)}
                                            className="w-full py-2 bg-amber-700 hover:bg-amber-600 text-white rounded-lg font-semibold transition text-sm"
                                        >
                                            View Requirements
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <div className="bg-black/30 rounded p-2 mb-2 text-xs">
                                            <div className="flex justify-between mb-1">
                                                <span className="text-stone-400">Cost:</span>
                                                <span className="text-white font-bold">£10</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-stone-400">You have:</span>
                                                <span className={`font-bold ${canAfford ? 'text-green-400' : 'text-red-400'}`}>
                                                    {formatMoney(humanPlayer.money)}
                                                </span>
                                            </div>
                                        </div>

                                        {isHumanTurn ? (
                                            canAfford ? (
                                                <div className="p-2 bg-green-900/20 border border-green-500/30 rounded text-green-300 text-center text-xs animate-pulse">
                                                    Click a cell to buy!
                                                </div>
                                            ) : (
                                                <div className="space-y-2">
                                                    <div className="p-2 bg-red-900/20 border border-red-500/30 rounded text-red-300 text-center text-xs">
                                                        Not enough money
                                                    </div>
                                                    <button
                                                        onClick={onEndYear}
                                                        className="w-full py-2 bg-stone-700 hover:bg-stone-600 text-white rounded-lg font-semibold transition text-xs"
                                                    >
                                                        Pass Turn
                                                    </button>
                                                </div>
                                            )
                                        ) : (
                                            <div className="text-stone-500 text-center text-xs">Waiting...</div>
                                        )}
                                    </>
                                )}
                            </>
                        )}
                    </div>

                    {/* Health Avatar Video - Right */}
                    {isWaiting && (
                        <div className="lg:w-1/5 bg-stone-800 rounded-lg border border-stone-700 overflow-hidden flex flex-col">
                            <video
                                ref={healthVideoRef}
                                key={currentVideoSrc}
                                src={currentVideoSrc}
                                autoPlay
                                muted
                                playsInline
                                preload="auto"
                                onCanPlay={handleCanPlay}
                                onEnded={handleVideoEnded}
                                className="w-full h-auto max-h-[160px] object-cover"
                            />
                            <div className="px-2 py-1 bg-black/30 text-center">
                                <span className={`text-xs font-bold ${humanPlayer.health < 30 ? 'text-red-500' : 'text-stone-400'}`}>
                                    {humanPlayer.health < 30 ? 'Weakening...' : 'You'}
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Grid - Full Width Below */}
                <div className="w-full">
                    <Grid
                        grid={state.grid}
                        players={state.players}
                        onCellClick={onCellClick}
                        canClick={isHumanTurn && !isWaiting && canAfford && !needsFreedomDues}
                    />
                </div>
            </div>

            {/* Event Modal */}
            {currentEvent && (
                <EventModal
                    event={currentEvent}
                    onClose={handleEventClose}
                />
            )}

            {/* Freedom Dues Modal */}
            {showFreedomDuesModal && (
                <FreedomDuesModal
                    playerMoneyPounds={humanPlayer.money}
                    onPay={handlePayFreedomDues}
                    onClose={() => setShowFreedomDuesModal(false)}
                    onGiveUp={onGiveUp}
                />
            )}

            {/* Year-End Sickness Modal */}
            {sicknessNotification && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="bg-stone-800 rounded-xl p-6 max-w-md w-full border-2 border-red-600 shadow-2xl"
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-12 h-12 rounded-full bg-red-900/50 flex items-center justify-center">
                                <Heart className="text-red-500" size={24} fill="currentColor" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-red-400">Winter Sickness</h3>
                                <p className="text-stone-500 text-sm">Year {sicknessNotification.year}</p>
                            </div>
                        </div>
                        <p className="text-stone-300 mb-4 leading-relaxed">
                            The harsh Virginia winter has taken its toll. You've fallen ill with fever and chills.
                            Many servants don't survive their first years in the colony.
                        </p>
                        <div className="bg-red-900/30 rounded-lg p-3 mb-4 flex items-center justify-between">
                            <span className="text-stone-400">Health Lost:</span>
                            <span className="text-red-400 font-bold text-lg">-{sicknessNotification.amount}%</span>
                        </div>
                        <button
                            onClick={onDismissSickness}
                            className="w-full py-3 bg-stone-700 hover:bg-stone-600 text-white rounded-lg font-semibold transition"
                        >
                            Continue
                        </button>
                    </motion.div>
                </div>
            )}
        </div>
    );
}
