// The Ember & Tide card catalogue: eighteen original cards across four suits.
// A creature has cost / attack / health and may carry a keyword:
//   swift  — may attack the turn it is played
//   ward   — enemies must attack it before anything else
//   drain  — damage it deals also heals its hero
//   draw   — its controller draws a card when it is played
// A spell resolves at once; `aim` says what it needs: 'any' creature or hero,
// 'creature', 'own' creature, or 'none' for untargeted effects.
// Playing a card whose suit matches the previous card played that turn Kindles
// it: +1/+1 for a creature, +1 to a spell's number.

export const KEYWORDS = {
  swift: 'Swift',
  ward: 'Ward',
  drain: 'Drain',
  draw: 'Draw a card',
};

export const CATALOGUE = [
  // Ember — fast and hot.
  { id: 'cinder-imp', name: 'Cinder Imp', suit: 'ember', rarity: 'common', kind: 'creature', cost: 1, atk: 2, hp: 1, keywords: ['swift'], text: 'Swift' },
  { id: 'emberhound', name: 'Emberhound', suit: 'ember', rarity: 'common', kind: 'creature', cost: 2, atk: 3, hp: 2, keywords: [], text: 'It fetches sparks.' },
  { id: 'kiln-brute', name: 'Kiln Brute', suit: 'ember', rarity: 'rare', kind: 'creature', cost: 4, atk: 4, hp: 5, keywords: [], text: 'Fired twice, angry once.' },
  { id: 'ash-phoenix', name: 'Ash Phoenix', suit: 'ember', rarity: 'epic', kind: 'creature', cost: 6, atk: 5, hp: 4, keywords: ['swift'], text: 'Swift' },
  { id: 'magma-colossus', name: 'Magma Colossus', suit: 'ember', rarity: 'legend', kind: 'creature', cost: 8, atk: 8, hp: 8, keywords: ['ward'], text: 'Ward' },
  { id: 'spark-lash', name: 'Spark Lash', suit: 'ember', rarity: 'common', kind: 'spell', cost: 1, aim: 'any', amount: 2, text: 'Deal 2 damage.' },
  { id: 'wildfire', name: 'Wildfire', suit: 'ember', rarity: 'rare', kind: 'spell', cost: 5, aim: 'none', amount: 3, text: 'Deal 3 to all enemy creatures.' },

  // Tide — patient, mending, deep.
  { id: 'mist-sprite', name: 'Mist Sprite', suit: 'tide', rarity: 'common', kind: 'creature', cost: 1, atk: 1, hp: 2, keywords: [], text: 'Here, then weather.' },
  { id: 'tidecaller', name: 'Tidecaller', suit: 'tide', rarity: 'rare', kind: 'creature', cost: 3, atk: 2, hp: 4, keywords: ['draw'], text: 'Draw a card.' },
  { id: 'reef-guardian', name: 'Reef Guardian', suit: 'tide', rarity: 'common', kind: 'creature', cost: 3, atk: 1, hp: 6, keywords: ['ward'], text: 'Ward' },
  { id: 'storm-leviathan', name: 'Storm Leviathan', suit: 'tide', rarity: 'epic', kind: 'creature', cost: 7, atk: 6, hp: 7, keywords: [], text: 'The harbour bell rings itself.' },
  { id: 'mending-rain', name: 'Mending Rain', suit: 'tide', rarity: 'common', kind: 'spell', cost: 2, aim: 'none', amount: 6, text: 'Restore 6 life.' },
  { id: 'riptide', name: 'Riptide', suit: 'tide', rarity: 'rare', kind: 'spell', cost: 3, aim: 'creature', amount: 4, text: 'Deal 4 to a creature.' },

  // Thorn — roots, patience, teeth.
  { id: 'thorn-pup', name: 'Thorn Pup', suit: 'thorn', rarity: 'common', kind: 'creature', cost: 1, atk: 1, hp: 1, keywords: ['drain'], text: 'Drain' },
  { id: 'briar-knight', name: 'Briar Knight', suit: 'thorn', rarity: 'common', kind: 'creature', cost: 3, atk: 3, hp: 3, keywords: ['ward'], text: 'Ward' },
  { id: 'elder-treant', name: 'Elder Treant', suit: 'thorn', rarity: 'epic', kind: 'creature', cost: 6, atk: 4, hp: 8, keywords: ['drain'], text: 'Drain' },
  { id: 'overgrowth', name: 'Overgrowth', suit: 'thorn', rarity: 'common', kind: 'spell', cost: 2, aim: 'own', amount: 2, text: 'Give a creature +2/+2.' },

  // Gloom — the dark between stars.
  { id: 'gloom-bat', name: 'Gloom Bat', suit: 'gloom', rarity: 'common', kind: 'creature', cost: 2, atk: 2, hp: 2, keywords: ['drain'], text: 'Drain' },
  { id: 'night-revenant', name: 'Night Revenant', suit: 'gloom', rarity: 'rare', kind: 'creature', cost: 5, atk: 5, hp: 3, keywords: ['swift'], text: 'Swift' },
  { id: 'void-matriarch', name: 'Void Matriarch', suit: 'gloom', rarity: 'legend', kind: 'creature', cost: 9, atk: 9, hp: 9, keywords: ['drain'], text: 'Drain' },
  { id: 'soul-siphon', name: 'Soul Siphon', suit: 'gloom', rarity: 'rare', kind: 'spell', cost: 4, aim: 'none', amount: 3, text: 'Drain 3 life from the enemy hero.' },
];

export const CARD_BY_ID = new Map(CATALOGUE.map((card) => [card.id, card]));

// One 24-card deck, the same list for both duelists; the seeded shuffle is what
// makes each duel different. Cheap cards come in pairs so early turns move.
export const DECK_LIST = [
  'cinder-imp', 'cinder-imp', 'mist-sprite', 'thorn-pup',
  'emberhound', 'emberhound', 'gloom-bat', 'spark-lash', 'spark-lash',
  'tidecaller', 'reef-guardian', 'briar-knight', 'briar-knight',
  'mending-rain', 'overgrowth', 'riptide',
  'kiln-brute', 'kiln-brute', 'night-revenant', 'wildfire',
  'ash-phoenix', 'elder-treant', 'storm-leviathan', 'magma-colossus',
];

let nextUid = 1;

/** A fresh copy of a catalogue card, with its own identity for the table. */
export function makeCard(id) {
  const base = CARD_BY_ID.get(id);
  const card = { ...base, keywords: [...(base.keywords ?? [])], uid: nextUid };
  nextUid += 1;
  if (card.kind === 'creature') {
    card.maxHp = card.hp;
    card.baseAtk = card.atk;
    card.ready = false;
    card.justPlayed = false;
  }
  return card;
}

export function buildDeck(random) {
  return random.shuffle(DECK_LIST.map((id) => makeCard(id)));
}
