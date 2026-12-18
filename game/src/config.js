// Ember & Tide — shared constants: the table geometry (a fixed 1280x800 stage the
// renderer scales to the window), the palette, and the animation timings every
// module agrees on. Nothing here depends on the DOM.

export const STAGE = { width: 1280, height: 800 };

export const HERO_LIFE = 30;
export const MAX_MANA = 10;
export const MAX_HAND = 7;
export const MAX_BOARD = 5;
export const OPENING_HAND = 4;

// Card sizes on the stage. Hand cards are the big readable ones; board cards sit
// a little smaller so two rows of five fit between the heroes.
export const HAND_CARD = { w: 124, h: 172 };
export const BOARD_CARD = { w: 106, h: 146 };
export const BACK_CARD = { w: 62, h: 86 };

// Where things live on the felt.
export const LAYOUT = {
  foeHero: { x: 640, y: 78, r: 42 },
  youHero: { x: 104, y: 684, r: 46 },
  foeBoardY: 268,
  youBoardY: 464,
  handY: 684,
  foeHandY: 44,
  endTurn: { x: 1128, y: 688, w: 196, h: 62 },
  foeDeck: { x: 1186, y: 78 },
  youDeck: { x: 1186, y: 556 },
  bannerY: 366,
};

export const PALETTE = {
  feltDark: '#0a1626',
  felt: '#10283e',
  feltLight: '#1a3d5c',
  gold: '#e8b84b',
  goldBright: '#ffd97a',
  ink: '#f4ecd8',
  inkDim: '#b9c4d4',
  heart: '#e8455a',
  heartDark: '#a82338',
  mana: '#3fa9f5',
  manaSpent: '#274b66',
  good: '#5fd068',
  bad: '#ff5a5a',
  panel: 'rgba(8, 18, 32, 0.82)',
};

// The four suits. Each has a colour and a shape, so a card's family reads at
// thumbnail size without relying on its text.
export const SUITS = {
  ember: { name: 'Ember', glyph: 'flame', color: '#ff8a3c', deep: '#8a3a12', sky: ['#3a1408', '#7a2c0e'] },
  tide: { name: 'Tide', glyph: 'wave', color: '#37c8e8', deep: '#0e4a63', sky: ['#06222f', '#0e4a63'] },
  thorn: { name: 'Thorn', glyph: 'leaf', color: '#5fd068', deep: '#1d5c2a', sky: ['#0a2412', '#1d5c2a'] },
  gloom: { name: 'Gloom', glyph: 'moon', color: '#a06bff', deep: '#3d1e7a', sky: ['#150a2e', '#3d1e7a'] },
};

export const RARITY = {
  common: { frame: '#8fa3b8', glow: null },
  rare: { frame: '#3fa9f5', glow: 'rgba(63,169,245,0.55)' },
  epic: { frame: '#a06bff', glow: 'rgba(160,107,255,0.6)' },
  legend: { frame: '#e8b84b', glow: 'rgba(232,184,75,0.75)' },
};

// Animation timings, seconds.
export const TIMING = {
  draw: 0.45,
  play: 0.38,
  lunge: 0.42,
  banner: 1.15,
  floater: 1.1,
  aiStep: 0.85,
  death: 0.5,
};

export const FONT = {
  display: '"Georgia", "Times New Roman", serif',
  body: '"Verdana", "Geneva", sans-serif',
};
