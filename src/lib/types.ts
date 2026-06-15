export type Role = 'planter' | 'servant';

export interface Player {
    id: string;
    name: string;
    role: Role;
    isHuman: boolean;
    money: number; // Pounds sterling
    acres: number; // Total land owned
    cellsOwned: { x: number; y: number }[]; // Track which cells they own
    color: string;
    clickCount?: number; // For servants tracking labor
    health: number; // 0-100%
    claimsRemaining: number; // Headrights: 16 for planters (self + 15 sponsored), 1 for servants
    avatarIndex?: number; // Index into the 4x4 portrait grid (0-15) for planters
}

export interface Cell {
    x: number;
    y: number;
    isRiver: boolean;
    value: number; // 1-6, determines income
    ownerId: string | null;
    acres: number; // Always 10
}

export type GamePhase = 'intro' | 'fate' | 'animating' | 'playing' | 'results';

export interface GameState {
    phase: GamePhase;
    year: number;
    players: Player[];
    grid: Cell[][];
    humanPlayerId: string | null;
    currentTurnIndex: number;
    log: string[];
}

export const CONFIG = {
    GRID_WIDTH: 20,
    GRID_HEIGHT: 12,
    ACRES_PER_CELL: 10,
    SERVANT_CHANCE: 0.82,
    PLANTER_STARTING_CELLS: 15, // Reduced from 40 to prevent full map wipe
    SERVANT_STARTING_MONEY: 0,
    SERVANT_STARTING_HEALTH: 90,
    PLANTER_STARTING_MONEY: 100, // To buy initial land
    TOTAL_BOTS: 19,
    START_YEAR: 1620,
    INDENTURE_YEARS: 7,
    CLICKS_PER_YEAR_TARGET: 100, // Still target for "good" work
    PENNIES_PER_CLICK: 0.05, // £0.05 per click - makes 1 cell possible with perfect play
    HEALTH_COST_PER_CLICK: 0.5,
    HEALTH_RECOVERY_PER_YEAR: 5,
    COST_PER_ACRE: 1, // £1 per acre = £10 per cell
};

export const BOT_NAMES = [
    "John", "William", "James", "Thomas", "George", "Richard", "Henry", "Robert", "Edward", "Elizabeth",
    "Anne", "Sarah", "Jane", "Margaret", "Alice", "Francis", "Walter", "Humphrey", "Giles", "Peter"
];

// Format money for display - converts from pounds to readable format
// Shows pence for small amounts, pounds for larger amounts
export function formatMoney(pounds: number): string {
    const pence = Math.round(pounds * 100);

    if (pence < 100) {
        // Less than £1, show pence only
        return `${pence}p`;
    } else if (pence % 100 === 0) {
        // Exact pounds, no pence remainder
        return `£${pence / 100}`;
    } else {
        // Pounds and pence
        const wholePounds = Math.floor(pence / 100);
        const remainingPence = pence % 100;
        return `£${wholePounds}.${remainingPence.toString().padStart(2, '0')}`;
    }
}
