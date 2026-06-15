import React, { useState, useEffect, useCallback } from 'react';
import { GameState, CONFIG, Player } from './lib/types';
import { createGrid, generatePlayers, getBestAdjacentCell, getCheapestAvailableCell, INITIAL_STATE, calculateIncome, assignInitialLand } from './lib/game';
import { Intro } from './components/Intro';
import { FateReveal } from './components/FateReveal';
import { GameBoard } from './components/GameBoard';
import { Results } from './components/Results';
import { Grid } from './components/Grid';
import { loadDifficultyState, getDifficultyModifiers, resetDifficulty, recordDeath, recordSurvival, DifficultyState } from './lib/difficulty';

export default function App() {
    const [state, setState] = useState<GameState>(INITIAL_STATE);

    // Adaptive difficulty - gets easier with each death, locks once survived
    const [difficultyState, setDifficultyState] = useState<DifficultyState>(() => loadDifficultyState());
    const difficultyModifiers = getDifficultyModifiers(difficultyState);

    // Year-end sickness notification (the "mystery" health loss)
    const [sicknessNotification, setSicknessNotification] = useState<{ amount: number; year: number } | null>(null);

    const startGame = (name: string) => {
        const players = generatePlayers(name);
        const grid = createGrid();

        // DON'T assign land yet - we'll animate it in startPlaying
        // assignInitialLand(grid, players);

        setState({
            ...INITIAL_STATE,
            phase: 'fate',
            players,
            grid,
            humanPlayerId: players.find(p => p.isHuman)!.id
        });
    };

    const startPlaying = () => {
        // Start in 'animating' phase - game loop won't run until animation completes
        setState(prev => ({ ...prev, phase: 'animating' }));

        // Animate the initial land grab - planters take TURNS (round-robin)
        const planters = state.players.filter(p => p.role === 'planter');
        let cellsClaimedSoFar = 0;
        const totalCellsToClaim = planters.length * CONFIG.PLANTER_STARTING_CELLS;

        // Track how many cells each planter has claimed
        const planterClaims: Record<string, number> = {};
        planters.forEach(p => planterClaims[p.id] = 0);

        const claimInterval = setInterval(() => {
            setState(prev => {
                const newGrid = prev.grid.map(row => [...row]);
                const newPlayers = [...prev.players];

                // Round-robin: cycle through planters (0, 1, 2, 0, 1, 2, ...)
                const planterIndex = cellsClaimedSoFar % planters.length;
                const planter = planters[planterIndex];

                // Check if this planter already has enough
                if (planterClaims[planter.id] >= CONFIG.PLANTER_STARTING_CELLS) {
                    // Skip to next planter who needs land
                    cellsClaimedSoFar++;
                    if (cellsClaimedSoFar >= totalCellsToClaim) {
                        clearInterval(claimInterval);
                        return { ...prev, phase: 'playing' };
                    }
                    return prev;
                }

                const playerInState = newPlayers.find(p => p.id === planter.id)!;

                // Find best cell - prefer distance from OTHER planters
                const cell = getBestAdjacentCell(newGrid, playerInState);

                if (cell) {
                    // Claim it
                    newGrid[cell.y][cell.x].ownerId = planter.id;
                    playerInState.cellsOwned.push({ x: cell.x, y: cell.y });
                    playerInState.acres += CONFIG.ACRES_PER_CELL;
                    planterClaims[planter.id]++;
                    cellsClaimedSoFar++;

                    if (cellsClaimedSoFar >= totalCellsToClaim) {
                        clearInterval(claimInterval);
                        return { ...prev, grid: newGrid, players: newPlayers, phase: 'playing' };
                    }

                    return { ...prev, grid: newGrid, players: newPlayers };
                }

                // No cell available for this planter, move on
                cellsClaimedSoFar++;
                if (cellsClaimedSoFar >= totalCellsToClaim) {
                    clearInterval(claimInterval);
                    return { ...prev, phase: 'playing' };
                }
                return prev;
            });
        }, 150); // Faster animation since they take turns
    };

    const restartGame = () => {
        setState(INITIAL_STATE);
    };

    // Main game loop
    useEffect(() => {
        if (state.phase !== 'playing') return;

        const currentPlayer = state.players[state.currentTurnIndex];
        const isHuman = currentPlayer?.isHuman;

        // Check game end conditions
        const yearsElapsed = state.year - CONFIG.START_YEAR;
        const humanPlayer = state.players.find(p => p.isHuman);

        // End if human died
        if (humanPlayer && humanPlayer.health <= 0) {
            setTimeout(() => setState(prev => ({ ...prev, phase: 'results' })), 500);
            return;
        }

        // End if time's up
        if (yearsElapsed >= CONFIG.INDENTURE_YEARS + 3) {
            setTimeout(() => setState(prev => ({ ...prev, phase: 'results' })), 1000);
            return;
        }

        // Check if player can act
        const isServant = currentPlayer.role === 'servant';
        const yearsSince1620 = state.year - CONFIG.START_YEAR;
        const isFree = yearsSince1620 >= CONFIG.INDENTURE_YEARS;
        const isWaiting = isServant && !isFree;

        if (isWaiting) {
            // Servants can't buy land yet, only click
            if (!isHuman) {
                // Bot servants auto-click (50-200 clicks)
                const clicks = Math.floor(Math.random() * 150) + 50;
                setTimeout(() => {
                    handleServantClick(currentPlayer.id, clicks);
                    advanceTurn();
                }, 100);
            }
            // Human servants stay on their turn to click
            return;
        }

        // Player can try to buy land
        if (!isHuman) {
            const timer = setTimeout(() => {
                botTakeTurn(currentPlayer);
            }, 800);
            return () => clearTimeout(timer);
        }

        // Human's turn - wait for them to buy or pass
    }, [state.phase, state.currentTurnIndex, state.year]);

    const botTakeTurn = (player: Player) => {
        const costPerCell = CONFIG.ACRES_PER_CELL * CONFIG.COST_PER_ACRE;

        if (player.money >= costPerCell) {
            let cell = null;
            if (player.role === 'planter') {
                cell = getBestAdjacentCell(state.grid, player);
            } else {
                // Servant - pick cheapest
                cell = getCheapestAvailableCell(state.grid);
            }

            if (cell) {
                handleBuyLand(cell.x, cell.y);
                return;
            }
        }

        // Can't afford or no land available
        advanceTurn();
    };

    const handleServantClick = useCallback((playerId: string, clicks: number = 1) => {
        setState(prev => {
            const newPlayers = [...prev.players];
            const pIndex = newPlayers.findIndex(p => p.id === playerId);
            if (pIndex === -1) return prev;

            const player = newPlayers[pIndex];

            // Calculate health cost (modified by difficulty)
            const healthCost = clicks * CONFIG.HEALTH_COST_PER_CLICK * difficultyModifiers.healthCostMultiplier;
            const newHealth = Math.max(0, player.health - healthCost);

            // Calculate earnings (modified by difficulty)
            const earnedMoney = clicks * CONFIG.PENNIES_PER_CLICK * difficultyModifiers.penniesMultiplier;

            newPlayers[pIndex] = {
                ...player,
                clickCount: (player.clickCount || 0) + clicks,
                money: player.money + earnedMoney,
                health: newHealth
            };

            // Check if human worked themselves to death
            if (player.isHuman && newHealth <= 0) {
                return {
                    ...prev,
                    players: newPlayers,
                    phase: 'results'
                };
            }

            return {
                ...prev,
                players: newPlayers
            };
        });
    }, [difficultyModifiers]);

    // Handle event effects (health/money changes from random events)
    const handleEventEffect = useCallback((playerId: string, healthChange: number, moneyChange: number) => {
        setState(prev => {
            const newPlayers = [...prev.players];
            const pIndex = newPlayers.findIndex(p => p.id === playerId);
            if (pIndex === -1) return prev;

            const player = newPlayers[pIndex];
            const newHealth = Math.max(0, player.health + healthChange);
            const newMoney = Math.max(0, player.money + (moneyChange / 100)); // moneyChange is in pennies

            newPlayers[pIndex] = {
                ...player,
                health: newHealth,
                money: newMoney
            };

            // Add to log
            const newLog = [...prev.log];
            if (healthChange !== 0) {
                newLog.push(`${player.name}: ${healthChange > 0 ? '+' : ''}${healthChange}% health`);
            }
            if (moneyChange !== 0) {
                newLog.push(`${player.name}: ${moneyChange > 0 ? '+' : ''}${moneyChange}p`);
            }

            // Check if human died from event
            if (player.isHuman && newHealth <= 0) {
                return {
                    ...prev,
                    players: newPlayers,
                    log: newLog,
                    phase: 'results'
                };
            }

            return {
                ...prev,
                players: newPlayers,
                log: newLog
            };
        });
    }, []);

    const handleBuyLand = useCallback((x: number, y: number) => {
        setState(prev => {
            const currentPlayer = prev.players[prev.currentTurnIndex];
            const cell = prev.grid[y][x];
            const cost = CONFIG.ACRES_PER_CELL * CONFIG.COST_PER_ACRE;

            if (cell.ownerId || cell.isRiver || currentPlayer.money < cost) {
                return prev;
            }

            const newGrid = prev.grid.map(row => [...row]);
            newGrid[y][x] = { ...cell, ownerId: currentPlayer.id };

            const newPlayers = [...prev.players];
            newPlayers[prev.currentTurnIndex] = {
                ...currentPlayer,
                money: currentPlayer.money - cost,
                acres: currentPlayer.acres + CONFIG.ACRES_PER_CELL,
                cellsOwned: [...currentPlayer.cellsOwned, { x, y }]
            };

            const log = [...prev.log, `${currentPlayer.name} bought ${CONFIG.ACRES_PER_CELL} acres for £${cost}`];

            // Check if human servant just bought their FIRST land - game ends!
            const humanPlayer = newPlayers.find(p => p.isHuman);
            const isHumanServantFirstLand = currentPlayer.isHuman &&
                                            currentPlayer.role === 'servant' &&
                                            currentPlayer.cellsOwned.length === 0; // Was 0 before this purchase

            if (isHumanServantFirstLand) {
                // End game immediately - they achieved the impossible!
                return {
                    ...prev,
                    grid: newGrid,
                    players: newPlayers,
                    log,
                    phase: 'results'
                };
            }

            return {
                ...prev,
                grid: newGrid,
                players: newPlayers,
                log
            };
        });

        setTimeout(() => advanceTurn(), 0);
    }, []);

    const advanceTurn = () => {
        setState(prev => {
            let nextIndex = prev.currentTurnIndex + 1;
            let nextYear = prev.year;

            if (nextIndex >= prev.players.length) {
                nextIndex = 0;
                nextYear++;

                // Year End Phase: Sickness + Income + Health Recovery
                let humanSicknessAmount = 0; // Track if human got sick
                const newPlayers = prev.players.map(p => {
                    let newHealth = p.health;

                    // 40% chance of sickness for servants (historically accurate mortality)
                    if (p.role === 'servant') {
                        if (Math.random() < 0.4) {
                            const sicknessHit = 15 + Math.floor(Math.random() * 20); // 15-35 health loss
                            newHealth = Math.max(0, newHealth - sicknessHit);
                            // Track human player sickness for notification
                            if (p.isHuman) {
                                humanSicknessAmount = sicknessHit;
                            }
                        }
                    }

                    // Health Recovery for all (if not dead)
                    if (newHealth > 0 && newHealth < 100) {
                        newHealth = Math.min(100, newHealth + CONFIG.HEALTH_RECOVERY_PER_YEAR);
                    }

                    if (p.role === 'planter' && p.cellsOwned.length > 0) {
                        const income = calculateIncome(p, prev.grid);
                        return { ...p, money: p.money + income, health: newHealth };
                    }

                    return { ...p, health: newHealth };
                });

                // Check if human died from sickness - end game immediately
                const humanPlayer = newPlayers.find(p => p.isHuman);
                if (humanPlayer && humanPlayer.health <= 0) {
                    return {
                        ...prev,
                        players: newPlayers,
                        year: nextYear,
                        log: [...prev.log, `--- ${nextYear} ---`, `${humanPlayer.name} succumbed to disease.`],
                        phase: 'results'
                    };
                }

                // Notify about sickness AFTER state update
                if (humanSicknessAmount > 0) {
                    setTimeout(() => setSicknessNotification({ amount: humanSicknessAmount, year: nextYear }), 100);
                }

                return {
                    ...prev,
                    currentTurnIndex: nextIndex,
                    year: nextYear,
                    players: newPlayers,
                    log: [...prev.log, `--- ${nextYear} ---`]
                };
            }

            return {
                ...prev,
                currentTurnIndex: nextIndex,
                year: nextYear
            };
        });
    };

    const handleEndYear = () => {
        advanceTurn();
    };

    // When player can't afford freedom dues and gives up
    const handleGiveUp = () => {
        setState(prev => {
            const humanPlayer = prev.players.find(p => p.isHuman)!;
            return {
                ...prev,
                phase: 'results',
                log: [...prev.log, `${humanPlayer.name} could not afford freedom dues and became a landless laborer.`]
            };
        });
    };

    return (
        <div className="font-sans text-stone-100 bg-stone-900 min-h-screen">
            {state.phase === 'intro' && (
                <Intro
                    onJoin={startGame}
                    difficultyState={difficultyState}
                    onResetDifficulty={() => setDifficultyState(resetDifficulty())}
                    onSetDifficulty={setDifficultyState}
                />
            )}

            {state.phase === 'fate' && state.players.length > 0 && (
                <FateReveal
                    player={state.players.find(p => p.isHuman)!}
                    onContinue={startPlaying}
                />
            )}

            {state.phase === 'animating' && (
                <div className="h-screen bg-stone-900 flex flex-col overflow-hidden">
                    {/* Compact header */}
                    <div className="bg-stone-800 border-b border-stone-700 py-3 px-4 text-center flex-shrink-0">
                        <h2 className="text-xl font-bold text-purple-400">
                            The Wealthy Claim Their Headrights
                        </h2>
                    </div>

                    {/* Two-column layout */}
                    <div className="flex-1 flex gap-4 p-4 min-h-0">
                        {/* Left: Planter Bios */}
                        <div className="w-64 flex-shrink-0 space-y-3 overflow-y-auto">
                            <div className="bg-red-900/30 border border-red-500/30 rounded-lg p-3">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-3 h-3 bg-red-600 rounded-sm"></div>
                                    <span className="font-bold text-red-300">John</span>
                                </div>
                                <p className="text-xs text-stone-400 leading-relaxed">
                                    Second son of a London merchant. Paid £6 each for 15 servants' passages. Now claims 800 acres of Virginia riverfront.
                                </p>
                            </div>
                            <div className="bg-blue-900/30 border border-blue-500/30 rounded-lg p-3">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-3 h-3 bg-blue-600 rounded-sm"></div>
                                    <span className="font-bold text-blue-300">William</span>
                                </div>
                                <p className="text-xs text-stone-400 leading-relaxed">
                                    Gentleman investor from Bristol. Never set foot in Virginia—his overseer manages the tobacco.
                                </p>
                            </div>
                            <div className="bg-yellow-900/30 border border-yellow-500/30 rounded-lg p-3">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-3 h-3 bg-yellow-400 rounded-sm"></div>
                                    <span className="font-bold text-yellow-300">James</span>
                                </div>
                                <p className="text-xs text-stone-400 leading-relaxed">
                                    Former ship captain. Recruited servants from English debtors' prisons with promises of "freedom and land."
                                </p>
                            </div>
                            <p className="text-xs text-stone-500 italic px-1">
                                Each planter claims 16 headrights: one for themselves, 15 for the servants they "sponsored."
                            </p>
                        </div>

                        {/* Right: Grid */}
                        <div className="flex-1 flex items-center justify-center min-w-0">
                            <div className="w-full max-w-3xl">
                                <Grid
                                    grid={state.grid}
                                    players={state.players}
                                    onCellClick={() => {}}
                                    canClick={false}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {state.phase === 'playing' && (
                <GameBoard
                    state={state}
                    onCellClick={handleBuyLand}
                    onServantClick={handleServantClick}
                    onEventEffect={handleEventEffect}
                    onEndYear={handleEndYear}
                    difficultyModifiers={difficultyModifiers}
                    onResetDifficulty={() => setDifficultyState(resetDifficulty())}
                    sicknessNotification={sicknessNotification}
                    onDismissSickness={() => setSicknessNotification(null)}
                    onGiveUp={handleGiveUp}
                />
            )}

            {state.phase === 'results' && (
                <Results
                    state={state}
                    onRestart={restartGame}
                    onRecordDeath={() => setDifficultyState(recordDeath())}
                    onRecordSurvival={() => setDifficultyState(recordSurvival())}
                    difficultyState={difficultyState}
                />
            )}
        </div>
    );
}
