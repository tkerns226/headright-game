import { CONFIG, GameState, Player, Cell, BOT_NAMES } from './types';

export const INITIAL_STATE: GameState = {
    phase: 'intro',
    year: 1620,
    players: [],
    grid: [],
    humanPlayerId: null,
    currentTurnIndex: 0,
    log: [],
};

export function createGrid(): Cell[][] {
    const grid: Cell[][] = [];
    const riverX1 = 9;
    const riverX2 = 10;

    for (let y = 0; y < CONFIG.GRID_HEIGHT; y++) {
        const row: Cell[] = [];
        for (let x = 0; x < CONFIG.GRID_WIDTH; x++) {
            const isRiver = x === riverX1 || x === riverX2; // River columns (center)

            // Distance from center river
            const dist = Math.min(Math.abs(x - riverX1), Math.abs(x - riverX2));

            // Value drops off with distance (0 for river, 6 next to river, etc.)
            const value = isRiver ? 0 : Math.max(1, 6 - dist);

            row.push({
                x, y,
                isRiver,
                value,
                ownerId: null,
                acres: CONFIG.ACRES_PER_CELL
            });
        }
        grid.push(row);
    }
    return grid;
}

export function generatePlayers(humanName: string): Player[] {
    const players: Player[] = [];

    const human: Player = {
        id: 'human',
        name: humanName,
        role: 'servant',
        isHuman: true,
        money: 0,
        acres: 0,
        cellsOwned: [],
        color: 'bg-amber-500',
        clickCount: 0,
        health: CONFIG.SERVANT_STARTING_HEALTH,
        claimsRemaining: 1 // Servants get 1 headright (themselves)
    };
    players.push(human);

    const shuffledNames = [...BOT_NAMES].sort(() => Math.random() - 0.5);
    for (let i = 0; i < CONFIG.TOTAL_BOTS; i++) {
        players.push({
            id: `bot-${i}`,
            name: shuffledNames[i % shuffledNames.length],
            role: 'servant',
            isHuman: false,
            money: 0,
            acres: 0,
            cellsOwned: [],
            color: `bg-stone-600`,
            clickCount: 0,
            health: CONFIG.SERVANT_STARTING_HEALTH,
            claimsRemaining: 1 // Servants get 1 headright (themselves)
        });
    }

    // Assign Roles with unique planter colors and avatars
    const shuffledPlayers = [...players].sort(() => Math.random() - 0.5);
    let planterCount = 0;

    // Unique colors for planters - VERY distinct from each other
    const planterColors = [
        'bg-red-600',     // Red (John)
        'bg-blue-600',    // Blue (William)
        'bg-yellow-400',  // Bright Yellow (James)
    ];

    // Shuffle avatar indices (0-15) and pick 3 unique ones for planters
    const avatarIndices = Array.from({ length: 16 }, (_, i) => i)
        .sort(() => Math.random() - 0.5);

    shuffledPlayers.forEach((p, i) => {
        const remaining = shuffledPlayers.length - i;
        const mustBePlanter = (3 - planterCount) >= remaining;

        // Force John, William, James to be planters if they exist
        const isPriorityPlanter = ["John", "William", "James"].includes(p.name);

        // Human player is ALWAYS a servant - never let them be a planter
        if (!p.isHuman && (isPriorityPlanter || mustBePlanter || (planterCount < 3 && Math.random() > CONFIG.SERVANT_CHANCE))) {
            p.role = 'planter';
            p.money = CONFIG.PLANTER_STARTING_MONEY;
            p.claimsRemaining = 16; // 1 for themselves + 15 sponsored servants
            // Assign unique color from palette (cycle if more than 5 planters)
            p.color = p.isHuman ? 'bg-purple-500' : planterColors[planterCount % planterColors.length];
            // Assign unique portrait from the 4x4 grid
            p.avatarIndex = avatarIndices[planterCount];
            planterCount++;
        } else {
            p.role = 'servant';
            p.money = CONFIG.SERVANT_STARTING_MONEY;
            p.claimsRemaining = 1; // Only themselves (but can't claim until free)
            p.color = p.isHuman ? 'bg-amber-600' : 'bg-stone-600';
        }
    });

    return shuffledPlayers.sort((a, b) => {
        if (a.role === 'planter' && b.role !== 'planter') return -1;
        if (a.role !== 'planter' && b.role === 'planter') return 1;
        return 0;
    });
}

// Give planters massive initial land grants
export function assignInitialLand(grid: Cell[][], players: Player[]) {
    const planters = players.filter(p => p.role === 'planter');

    planters.forEach(planter => {
        // Find a good starting spot near the river (value 5-6)
        let startCell = getBestClusterStart(grid);
        if (!startCell) return;

        // Claim it
        claimCell(grid, planter, startCell);

        // Now expand aggressively until target reached
        for (let i = 1; i < CONFIG.PLANTER_STARTING_CELLS; i++) {
            const nextCell = getBestAdjacentCell(grid, planter);
            if (nextCell) {
                claimCell(grid, planter, nextCell);
            } else {
                // If stuck, find another random high-value cell
                const random = getCheapestAvailableCell(grid); // Fallback
                if (random) claimCell(grid, planter, random);
            }
        }
    });
}

function claimCell(grid: Cell[][], player: Player, cell: Cell) {
    if (cell.ownerId || cell.isRiver) return;

    cell.ownerId = player.id;
    player.cellsOwned.push({ x: cell.x, y: cell.y });
    player.acres += CONFIG.ACRES_PER_CELL;
}

// Get cell that's adjacent to player's existing land with highest value
export function getBestAdjacentCell(grid: Cell[][], player: Player): Cell | null {
    if (player.cellsOwned.length === 0) {
        // First purchase - find best cluster near river
        return getBestClusterStart(grid);
    }

    const owned = new Set(player.cellsOwned.map(c => `${c.x},${c.y}`));
    const adjacent: Cell[] = [];

    // Find all cells adjacent to player's land
    player.cellsOwned.forEach(({ x, y }) => {
        const neighbors = [
            { x: x - 1, y },
            { x: x + 1, y },
            { x, y: y - 1 },
            { x, y: y + 1 },
        ];

        neighbors.forEach(n => {
            if (n.x >= 0 && n.x < CONFIG.GRID_WIDTH && n.y >= 0 && n.y < CONFIG.GRID_HEIGHT) {
                const cell = grid[n.y][n.x];
                const key = `${n.x},${n.y}`;
                if (!cell.isRiver && !cell.ownerId && !owned.has(key)) {
                    adjacent.push(cell);
                }
            }
        });
    });

    if (adjacent.length === 0) return null;

    // Pick highest value adjacent cell
    return adjacent.sort((a, b) => b.value - a.value)[0];
}

// Find best starting cluster for initial plantation - avoid other planters' land
function getBestClusterStart(grid: Cell[][]): Cell | null {
    const available = grid.flat().filter(c => !c.isRiver && !c.ownerId);
    if (available.length === 0) return null;

    // Find all owned cells to calculate distance
    const ownedCells = grid.flat().filter(c => c.ownerId);

    // Score each available cell: value + distance from competitors
    const scored = available.map(cell => {
        let minDistToOwned = 100; // Large default
        ownedCells.forEach(owned => {
            const dist = Math.abs(cell.x - owned.x) + Math.abs(cell.y - owned.y);
            if (dist < minDistToOwned) minDistToOwned = dist;
        });

        // Score = land value * 2 + distance from competitors (want high value AND distance)
        const score = cell.value * 2 + Math.min(minDistToOwned, 5);
        return { cell, score };
    });

    // Sort by score descending
    scored.sort((a, b) => b.score - a.score);

    // Pick from top 5 randomly to add variety
    const topCandidates = scored.slice(0, 5);
    return topCandidates[Math.floor(Math.random() * topCandidates.length)].cell;
}


// Servant bots pick cheapest available cell (or random if poor)
export function getCheapestAvailableCell(grid: Cell[][]): Cell | null {
    const available = grid.flat().filter(c => !c.isRiver && !c.ownerId);
    if (available.length === 0) return null;

    // Pick lowest value (cheapest)
    return available.sort((a, b) => a.value - b.value)[0];
}

// Calculate annual income from owned land
export function calculateIncome(player: Player, grid: Cell[][]): number {
    let income = 0;
    player.cellsOwned.forEach(({ x, y }) => {
        const cell = grid[y][x];
        income += cell.value; // £1-6 per cell based on value
    });
    return income;
}
