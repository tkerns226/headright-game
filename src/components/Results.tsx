import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GameState, CONFIG, Cell, Player, formatMoney } from '../lib/types';
import { Grid } from './Grid';
import { RefreshCw, Skull, Award, TrendingDown } from 'lucide-react';
import { DifficultyState } from '../lib/difficulty';

// Death videos - randomly selected when player dies
const DEATH_VIDEOS = [
    '/images/kling_20251208_VIDEO_Image1The__2816_0.webm',
    '/images/kling_20251208_VIDEO_Image1a_dy_2884_0.webm',
    '/images/kling_20251208_VIDEO_Image1a_ma_2985_0.webm',
];

interface ResultsProps {
    state: GameState;
    onRestart: () => void;
    onRecordDeath: () => void;
    onRecordSurvival: () => void;
    difficultyState: DifficultyState;
}

// Helper: find best adjacent cell for a planter to claim
function findBestAdjacentCell(grid: Cell[][], planter: Player): { x: number; y: number } | null {
    const ownedCells = planter.cellsOwned;
    let bestCell: Cell | null = null;

    for (const owned of ownedCells) {
        const neighbors = [
            { x: owned.x - 1, y: owned.y },
            { x: owned.x + 1, y: owned.y },
            { x: owned.x, y: owned.y - 1 },
            { x: owned.x, y: owned.y + 1 },
        ];

        for (const n of neighbors) {
            if (n.x < 0 || n.x >= grid[0].length || n.y < 0 || n.y >= grid.length) continue;
            const cell = grid[n.y][n.x];
            if (cell.isRiver || cell.ownerId) continue;
            if (!bestCell || cell.value > bestCell.value) {
                bestCell = cell;
            }
        }
    }

    return bestCell ? { x: bestCell.x, y: bestCell.y } : null;
}

export function Results({ state, onRestart, onRecordDeath, onRecordSurvival, difficultyState }: ResultsProps) {
    const humanPlayer = state.players.find(p => p.isHuman)!;
    const planters = state.players.filter(p => p.role === 'planter');
    const servants = state.players.filter(p => p.role === 'servant');

    // Pick a random death video (memoized so it doesn't change on re-render)
    const deathVideo = useMemo(() =>
        DEATH_VIDEOS[Math.floor(Math.random() * DEATH_VIDEOS.length)],
    []);
    const [videoEnded, setVideoEnded] = useState(false);
    const isDead = humanPlayer.health <= 0;
    const gotLand = humanPlayer.acres > 0;

    // "Life goes on" animation - planters keep claiming land after you die
    const [lifeGoesOnDone, setLifeGoesOnDone] = useState(!isDead);
    const [animatedGrid, setAnimatedGrid] = useState<Cell[][]>(() =>
        state.grid.map(row => row.map(cell => ({ ...cell })))
    );
    const [animatedPlayers, setAnimatedPlayers] = useState<Player[]>(() =>
        state.players.map(p => ({ ...p, cellsOwned: [...p.cellsOwned] }))
    );

    // Animate planters claiming more land after death
    useEffect(() => {
        if (!isDead || lifeGoesOnDone) return;

        let claimCount = 0;
        const maxClaims = 20; // Claim 20 more cells to drive the point home

        const interval = setInterval(() => {
            if (claimCount >= maxClaims) {
                clearInterval(interval);
                setTimeout(() => setLifeGoesOnDone(true), 1000);
                return;
            }

            setAnimatedGrid(prevGrid => {
                const newGrid = prevGrid.map(row => row.map(cell => ({ ...cell })));

                setAnimatedPlayers(prevPlayers => {
                    const newPlayers = prevPlayers.map(p => ({ ...p, cellsOwned: [...p.cellsOwned] }));
                    const alivePlanters = newPlayers.filter(p => p.role === 'planter');

                    // Pick a random planter to claim
                    const planter = alivePlanters[Math.floor(Math.random() * alivePlanters.length)];
                    if (!planter) return prevPlayers;

                    const target = findBestAdjacentCell(newGrid, planter);
                    if (target) {
                        newGrid[target.y][target.x].ownerId = planter.id;
                        planter.cellsOwned.push(target);
                        planter.acres += CONFIG.ACRES_PER_CELL;
                    }

                    return newPlayers;
                });

                return newGrid;
            });

            claimCount++;
        }, 150); // Fast animation - 150ms per claim

        return () => clearInterval(interval);
    }, [isDead, lifeGoesOnDone]);

    // Record death or survival for difficulty adjustment
    useEffect(() => {
        if (isDead) {
            onRecordDeath();
        } else if (gotLand) {
            // Only lock difficulty on true success (got land)
            onRecordSurvival();
        }
        // Survived without land - no change (can still get easier next time)
    }, [isDead, gotLand, onRecordDeath, onRecordSurvival]);

    const planterAcres = planters.reduce((sum, p) => sum + p.acres, 0);
    const servantAcres = servants.reduce((sum, p) => sum + p.acres, 0);
    const totalClaimed = planterAcres + servantAcres;

    // Count dead servants (health = 0)
    const deadServants = servants.filter(p => p.health <= 0).length;
    const survivalRate = Math.round((servants.length - deadServants) / servants.length * 100);

    // Determine player outcome
    const isPlanter = humanPlayer.role === 'planter';

    // Generate personalized narrative
    const getOutcomeNarrative = () => {
        if (isPlanter) {
            return {
                icon: <Award size={48} className="text-yellow-400" />,
                title: "You Prospered",
                subtitle: "As expected.",
                color: "text-yellow-400",
                bgColor: "bg-yellow-900/20 border-yellow-500/30",
                narrative: `You arrived with capital, claimed ${humanPlayer.acres} acres, and watched your estate grow. Your servants worked your fields while you collected the profits. This is how 15% of colonists lived.`
            };
        }

        if (isDead) {
            return {
                icon: <Skull size={48} className="text-red-500" />,
                title: "You Died",
                subtitle: `Year ${state.year}`,
                color: "text-red-500",
                bgColor: "bg-red-900/20 border-red-500/30",
                narrative: `Like 40-50% of indentured servants, you did not survive your contract. Disease, exhaustion, or malnutrition ended your story before freedom could begin. You died owning nothing. The headright for your passage? It went to your master.`
            };
        }

        if (gotLand) {
            return {
                icon: <Award size={48} className="text-green-400" />,
                title: "Against All Odds",
                subtitle: `${humanPlayer.acres} acres`,
                color: "text-green-400",
                bgColor: "bg-green-900/20 border-green-500/30",
                narrative: `You survived seven years of labor, saved every penny, and bought land. You are one of the rare success stories—a freedman with property. Historically, fewer than 10% of servants achieved this by the 1670s. The good riverfront land was gone, but you owned something.`
            };
        }

        return {
            icon: <TrendingDown size={48} className="text-amber-500" />,
            title: "You Survived",
            subtitle: "But owned nothing.",
            color: "text-amber-500",
            bgColor: "bg-amber-900/20 border-amber-500/30",
            narrative: `You completed your seven years. You're free. But you saved only ${formatMoney(humanPlayer.money)}—not enough to buy even the worst plot (£10). Like most freedmen, you'll spend your life as a landless laborer, working other people's fields. By 1676, men like you would join Bacon's Rebellion.`
        };
    };

    const outcome = getOutcomeNarrative();

    return (
        <div className="h-screen bg-stone-900 flex flex-col overflow-hidden">
            {/* Personalized Outcome Banner */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${outcome.bgColor} border-b p-4 flex-shrink-0`}
            >
                <div className="max-w-4xl mx-auto flex items-center gap-4">
                    <div className="flex-shrink-0">{outcome.icon}</div>
                    <div className="flex-1">
                        <h1 className={`text-2xl font-bold ${outcome.color} font-serif`}>
                            {outcome.title}
                        </h1>
                        <p className="text-stone-400 text-sm">{outcome.subtitle}</p>
                    </div>
                    <div className="text-right text-xs text-stone-500">
                        <div>Health: {Math.round(humanPlayer.health)}%</div>
                        <div>Saved: {formatMoney(humanPlayer.money)}</div>
                    </div>
                </div>
            </motion.div>

            {/* Main Content */}
            <div className="flex-1 flex gap-4 p-4 min-h-0 overflow-hidden">
                {/* Left: Narrative + Stats */}
                <div className="w-80 flex-shrink-0 flex flex-col gap-4 overflow-y-auto">
                    {/* Your Story */}
                    <div className="bg-stone-800 rounded-lg p-4 border border-stone-700">
                        <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider mb-2">Your Story</h3>
                        <p className="text-stone-300 text-sm leading-relaxed">
                            {outcome.narrative}
                        </p>
                    </div>

                    {/* Historical Context */}
                    <div className="bg-stone-800 rounded-lg p-4 border border-stone-700">
                        <h3 className="text-sm font-bold text-stone-400 uppercase tracking-wider mb-3">Historical Reality</h3>
                        <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                                <span className="text-stone-500">Servant survival rate:</span>
                                <span className="text-red-400 font-bold">40-60%</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-stone-500">Your colony's rate:</span>
                                <span className={survivalRate > 50 ? 'text-green-400' : 'text-red-400'}>{survivalRate}%</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-stone-500">Freedmen with land (1670s):</span>
                                <span className="text-amber-400 font-bold">&lt;10%</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-stone-500">Planters (15% pop):</span>
                                <span className="text-stone-300">{planterAcres} acres ({totalClaimed ? Math.round(planterAcres / totalClaimed * 100) : 0}%)</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-stone-500">Servants (85% pop):</span>
                                <span className="text-stone-300">{servantAcres} acres ({totalClaimed ? Math.round(servantAcres / totalClaimed * 100) : 0}%)</span>
                            </div>
                        </div>
                    </div>

                    {/* The Lesson */}
                    <div className="bg-gradient-to-br from-stone-800 to-stone-900 rounded-lg p-4 border border-stone-600">
                        <h3 className="text-sm font-bold text-white mb-2">The System Worked as Designed</h3>
                        <p className="text-stone-400 text-xs leading-relaxed">
                            The headright system wasn't broken—it worked exactly as the wealthy intended. "Equal rules" produced predictable inequality. By 1676, this tension exploded in Bacon's Rebellion.
                        </p>
                    </div>

                    {/* Reflection Questions */}
                    <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
                        <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider mb-3">Think About It</h3>
                        <div className="space-y-3 text-xs text-stone-300">
                            <div>
                                <span className="text-purple-400 font-bold">1.</span> Why did the planters get so much land before you could even start?
                            </div>
                            <div>
                                <span className="text-purple-400 font-bold">2.</span> The rules were the same for everyone. Was this system "fair"? Why or why not?
                            </div>
                            <div>
                                <span className="text-purple-400 font-bold">3.</span> What would need to change for servants to have a real chance at owning land?
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={onRestart}
                        className="flex items-center justify-center gap-2 px-6 py-3 bg-stone-700 hover:bg-stone-600 text-white rounded-lg font-bold transition"
                    >
                        <RefreshCw size={18} /> Play Again
                    </button>
                </div>

                {/* Right: Life Goes On Animation, Death Video, or Final Map */}
                <div className="flex-1 flex items-center justify-center min-w-0">
                    {isDead && !lifeGoesOnDone ? (
                        // "Life goes on" - planters keep claiming land
                        <div className="w-full max-w-2xl flex flex-col items-center">
                            <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="text-stone-500 text-lg italic mb-4 text-center"
                            >
                                Life goes on without you...
                            </motion.p>
                            <Grid
                                grid={animatedGrid}
                                players={animatedPlayers}
                                onCellClick={() => {}}
                                canClick={false}
                            />
                            <button
                                onClick={() => setLifeGoesOnDone(true)}
                                className="mt-4 text-stone-500 hover:text-stone-300 text-sm underline"
                            >
                                Skip
                            </button>
                        </div>
                    ) : isDead && !videoEnded ? (
                        <div className="w-full max-w-2xl flex flex-col items-center">
                            <video
                                src={deathVideo}
                                autoPlay
                                muted
                                onEnded={() => setVideoEnded(true)}
                                className="rounded-lg shadow-2xl max-h-[70vh] w-auto"
                            />
                            <button
                                onClick={() => setVideoEnded(true)}
                                className="mt-4 text-stone-500 hover:text-stone-300 text-sm underline"
                            >
                                Skip
                            </button>
                        </div>
                    ) : (
                        <div className="w-full max-w-2xl">
                            <Grid
                                grid={isDead ? animatedGrid : state.grid}
                                players={isDead ? animatedPlayers : state.players}
                                onCellClick={() => {}}
                                canClick={false}
                            />
                            <p className="text-center text-stone-500 text-xs mt-2 italic">
                                Final land distribution • {state.year}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
