// Historical Event Cards for The Headright Game
// Based on real conditions in 1620s Virginia

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  historicalNote: string;
  effect: {
    health?: number;      // Positive or negative
    money?: number;       // In pennies (100p = £1)
  };
  chance: number;         // 0-1, probability of occurring
}

// Events that can happen during indenture (while working)
export const SERVANT_EVENTS: GameEvent[] = [
  {
    id: 'malaria',
    title: 'Swamp Fever',
    description: 'The marshes breed sickness. You fall ill with fever and chills.',
    historicalNote: 'Malaria killed thousands in early Virginia. The swampy Jamestown site was particularly deadly.',
    effect: { health: -15 },
    chance: 0.15,
  },
  {
    id: 'bad_water',
    title: 'Bad Water',
    description: 'The river water makes you violently ill for days.',
    historicalNote: 'Jamestown\'s brackish water caused salt poisoning and dysentery. Many colonists died from contaminated water.',
    effect: { health: -10 },
    chance: 0.12,
  },
  {
    id: 'harsh_master',
    title: 'Master\'s Displeasure',
    description: 'Your master withholds your food ration as punishment.',
    historicalNote: 'Masters had near-total control over servants. Abuse was common and rarely punished.',
    effect: { health: -8 },
    chance: 0.10,
  },
  {
    id: 'starving_time',
    title: 'Short Rations',
    description: 'The harvest failed. Everyone eats less this season.',
    historicalNote: 'The "Starving Time" of 1609-1610 killed 80% of Jamestown. Food scarcity was constant.',
    effect: { health: -12 },
    chance: 0.08,
  },
  {
    id: 'accident',
    title: 'Work Accident',
    description: 'A tobacco hogshead falls on your leg. You can barely walk.',
    historicalNote: 'With no safety regulations and primitive medicine, injuries often proved fatal.',
    effect: { health: -10 },
    chance: 0.08,
  },
  {
    id: 'kind_neighbor',
    title: 'Neighbor\'s Kindness',
    description: 'A neighboring farmer shares extra food with you.',
    historicalNote: 'Community bonds sometimes formed between servants, though masters discouraged it.',
    effect: { health: 5 },
    chance: 0.06,
  },
  {
    id: 'good_harvest',
    title: 'Bountiful Harvest',
    description: 'The tobacco crop is excellent. Your master is pleased.',
    historicalNote: 'Good harvests meant better food and treatment - temporarily.',
    effect: { health: 3, money: 10 },
    chance: 0.05,
  },
  {
    id: 'theft',
    title: 'Robbed',
    description: 'Someone stole the coins you had hidden.',
    historicalNote: 'Theft was rampant in the colony. Servants had few legal protections.',
    effect: { money: -50 },
    chance: 0.06,
  },
  {
    id: 'extra_work',
    title: 'Extra Labor',
    description: 'Your master demands you work on the Sabbath.',
    historicalNote: 'Despite laws requiring Sunday rest, masters often forced servants to work every day.',
    effect: { health: -5, money: 15 },
    chance: 0.07,
  },
];

// Freedman's Barrier - costs when trying to buy land after freedom
export const FREEDOM_DUES = {
  tools: { cost: 150, description: 'Farming tools (hoe, axe, plow)' },
  seed: { cost: 100, description: 'Seed corn and tobacco starts' },
  fees: { cost: 50, description: 'Government surveying fees' },
};

export const FREEDOM_DUES_TOTAL = Object.values(FREEDOM_DUES).reduce((sum, item) => sum + item.cost, 0);

// Get a random event (or null if nothing happens)
// eventChanceMultiplier: 1.0 = normal, 0.5 = half as many events, etc.
export function rollForEvent(eventChanceMultiplier: number = 1.0): GameEvent | null {
  // Base 25% chance of any event per work click, modified by difficulty
  const baseChance = 0.25 * eventChanceMultiplier;
  if (Math.random() > baseChance) return null;

  // Pick a random event weighted by chance
  const roll = Math.random();
  let cumulative = 0;

  for (const event of SERVANT_EVENTS) {
    cumulative += event.chance;
    if (roll < cumulative) {
      return event;
    }
  }

  return null;
}
