// Tideledger data: three waters, twelve species, gear that changes the cast.
// Every name, fish and price here is original to this game.

export const VIEW = { w: 1280, h: 720, surface: 292 };

export const SPOTS = [
  {
    id: 'mangrove', name: 'Mangrove Shallows', key: '1', unlock: 0,
    blurb: 'Warm roots, quick bites, small bright fish.',
    sky: ['#ffd9a0', '#ff9e7a', '#7ec8c0'], water: ['#2e8f86', '#14555e', '#08303e'],
    sun: '#fff3c4', depth: 0.55, biteRate: 1.25,
  },
  {
    id: 'coral', name: 'Coral Drop', key: '2', unlock: 120,
    blurb: 'A reef shelf falling into blue. Bigger, warier fish.',
    sky: ['#bfeaff', '#6fc3e8', '#2f7fb8'], water: ['#1b7fae', '#0d4d78', '#062c4a'],
    sun: '#ffffff', depth: 0.8, biteRate: 0.95,
  },
  {
    id: 'abyss', name: 'The Glass Abyss', key: '3', unlock: 420,
    blurb: 'Dusk water over a trench. Slow bites, legendary weight.',
    sky: ['#3b2d63', '#7a3b69', '#e2703a'], water: ['#274b73', '#122f52', '#050f26'],
    sun: '#ffb37a', depth: 1.0, biteRate: 0.7,
  },
];

// shape: body plan for fish-art.js; pattern: markings; hours: [from,to] peak activity.
export const SPECIES = [
  { id: 'ember',   name: 'Ember Minnow',     spot: 0, rarity: 'Common',    kg: [0.1, 0.6],  coins: 6,   fight: 0.25, shape: 'slim',  pattern: 'stripe', body: '#ff9a3d', belly: '#ffe3b3', fin: '#e4572e', hours: [6, 20] },
  { id: 'jade',    name: 'Jade Perch',       spot: 0, rarity: 'Common',    kg: [0.4, 1.8],  coins: 14,  fight: 0.4,  shape: 'deep',  pattern: 'bars',   body: '#3fae7a', belly: '#d8f3c8', fin: '#1f6f4a', hours: [6, 14] },
  { id: 'mirror',  name: 'Mirror Carp',      spot: 0, rarity: 'Uncommon',  kg: [1.2, 4.5],  coins: 34,  fight: 0.55, shape: 'round', pattern: 'scales', body: '#d9b45b', belly: '#fff0c9', fin: '#a87c2a', hours: [9, 18] },
  { id: 'rootcat', name: 'Rootcat',          spot: 0, rarity: 'Rare',      kg: [2.0, 7.0],  coins: 78,  fight: 0.7,  shape: 'cat',   pattern: 'spots',  body: '#6b5a8a', belly: '#cfc3e8', fin: '#463a63', hours: [16, 20] },
  { id: 'azure',   name: 'Azure Runner',     spot: 1, rarity: 'Common',    kg: [0.8, 3.0],  coins: 30,  fight: 0.6,  shape: 'slim',  pattern: 'stripe', body: '#2f9be8', belly: '#dff4ff', fin: '#1668a8', hours: [6, 20] },
  { id: 'coral',   name: 'Coral Grouper',    spot: 1, rarity: 'Uncommon',  kg: [2.5, 9.0],  coins: 72,  fight: 0.75, shape: 'round', pattern: 'spots',  body: '#e86a5e', belly: '#ffd9c9', fin: '#b23a2e', hours: [8, 17] },
  { id: 'sail',    name: 'Sailfin Trevally', spot: 1, rarity: 'Rare',      kg: [4.0, 14.0], coins: 150, fight: 0.9,  shape: 'deep',  pattern: 'bars',   body: '#8fb8c9', belly: '#eef7fa', fin: '#3d6e86', hours: [10, 19] },
  { id: 'prism',   name: 'Prism Wrasse',     spot: 1, rarity: 'Epic',      kg: [1.5, 5.0],  coins: 260, fight: 0.85, shape: 'slim',  pattern: 'prism',  body: '#b45fe8', belly: '#ffe08a', fin: '#2fd4c4', hours: [11, 15] },
  { id: 'gloom',   name: 'Gloom Eel',        spot: 2, rarity: 'Uncommon',  kg: [1.0, 5.5],  coins: 95,  fight: 0.8,  shape: 'eel',   pattern: 'glow',   body: '#2c3e6e', belly: '#7a8fc9', fin: '#16224a', hours: [15, 20] },
  { id: 'lantern', name: 'Glass Lanternfish',spot: 2, rarity: 'Rare',      kg: [0.6, 2.4],  coins: 190, fight: 0.65, shape: 'deep',  pattern: 'glow',   body: '#9adbe8', belly: '#ffffff', fin: '#4a90a8', hours: [17, 20] },
  { id: 'tideking',name: 'Tideking',         spot: 2, rarity: 'Epic',      kg: [9.0, 26.0], coins: 520, fight: 1.15, shape: 'round', pattern: 'crown',  body: '#274b73', belly: '#cfe3f5', fin: '#e8b13d', hours: [6, 9] },
  { id: 'aurora',  name: 'Aurora Leviathan', spot: 2, rarity: 'Legendary', kg: [18.0, 48.0],coins: 1400,fight: 1.35, shape: 'eel',   pattern: 'prism',  body: '#3dd4a8', belly: '#eafff5', fin: '#b45fe8', hours: [18, 20] },
];

export const RARITY_COLOR = {
  Common: '#bfe3d0', Uncommon: '#7ad4ff', Rare: '#c99aff',
  Epic: '#ffb35c', Legendary: '#ffe95c',
};

// Gear: each tier changes a real number the fight/cast reads.
export const GEAR = [
  { id: 'rod',  name: 'Rod',  tiers: [
    { name: 'Bamboo Rod',    price: 0,   cast: 1.0,  note: 'casts to the near water' },
    { name: 'Cane Longrod',  price: 90,  cast: 1.25, note: '+25% cast distance' },
    { name: 'Glassfiber Rod',price: 260, cast: 1.5,  note: '+50% cast distance' },
    { name: 'Tideking Rod',  price: 700, cast: 1.8,  note: '+80% cast, deep water' },
  ]},
  { id: 'line', name: 'Line', tiers: [
    { name: 'Twine Line',    price: 0,   tension: 1.0,  note: 'snaps if you bully it' },
    { name: 'Braided Line',  price: 80,  tension: 1.3,  note: '+30% tension cap' },
    { name: 'Steel Leader',  price: 240, tension: 1.65, note: '+65% tension cap' },
    { name: 'Abyss Cable',   price: 650, tension: 2.1,  note: 'holds a leviathan' },
  ]},
  { id: 'lure', name: 'Lure', tiers: [
    { name: 'Bread Crumb',   price: 0,   rare: 1.0,  note: 'common fish notice it' },
    { name: 'Glow Shrimp', price: 110, rare: 1.8,  note: 'rare fish bite more' },
    { name: 'Prism Spoon',   price: 320, rare: 2.8,  note: 'epics come to look' },
    { name: 'Aurora Moth',   price: 850, rare: 4.2,  note: 'legends rise for it' },
  ]},
];

export const DAY_START = 6;   // 06:00
export const DAY_END = 20;    // 20:00, then the ledger closes the day

export function speciesAt(spotIndex, hour, rareBoost, rand) {
  const pool = SPECIES.filter((s) => s.spot === spotIndex);
  const weights = pool.map((s) => {
    const base = { Common: 100, Uncommon: 55, Rare: 26, Epic: 10, Legendary: 3 }[s.rarity];
    const awake = hour >= s.hours[0] && hour <= s.hours[1] ? 1 : 0.12;
    const rare = s.rarity === 'Common' ? 1 : rareBoost;
    return base * awake * rare;
  });
  let roll = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}

export function rollWeight(species, rand) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rand(), 1.6); // most fish modest, a few are monsters
  return Math.round((lo + (hi - lo) * t) * 10) / 10;
}

export function fishValue(species, kg) {
  const sizeBonus = 1 + (kg - species.kg[0]) / Math.max(0.1, species.kg[1] - species.kg[0]);
  return Math.round(species.coins * sizeBonus);
}
