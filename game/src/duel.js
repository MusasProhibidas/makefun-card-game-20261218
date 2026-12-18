// The duel engine: pure rules for Ember & Tide, no DOM and no drawing. Every
// action returns a list of events (draw, play, damage, death, ...) that the
// presentation layer turns into animation and sound, so the same engine can
// drive the live game, the AI's thinking, and the screenshot scenes.

import { HERO_LIFE, MAX_BOARD, MAX_HAND, MAX_MANA, OPENING_HAND } from './config.js';
import { buildDeck } from './cards.js';

export const YOU = 'you';
export const FOE = 'foe';
export const other = (who) => (who === YOU ? FOE : YOU);

function makePlayer(random) {
  return {
    life: HERO_LIFE,
    mana: 0,
    manaMax: 0,
    deck: buildDeck(random),
    hand: [],
    board: [],
    fatigue: 0,
  };
}

export function createDuel(random) {
  const state = {
    random,
    turn: 0,
    active: YOU,
    winner: null,
    players: { you: makePlayer(random), foe: makePlayer(random) },
    lastSuit: { you: null, foe: null },
    stats: { damageDealt: 0, creaturesSlain: 0, cardsPlayed: 0, spellsCast: 0 },
  };
  for (let i = 0; i < OPENING_HAND; i += 1) drawCard(state, YOU, []);
  // The Tide Witch draws one extra card for going second.
  for (let i = 0; i < OPENING_HAND + 1; i += 1) drawCard(state, FOE, []);
  return state;
}

/** Draw one card; an empty deck bites back with growing fatigue damage. */
export function drawCard(state, who, events) {
  const player = state.players[who];
  if (player.deck.length === 0) {
    player.fatigue += 1;
    hurtHero(state, who, player.fatigue, events, 'fatigue');
    return null;
  }
  const card = player.deck.pop();
  if (player.hand.length >= MAX_HAND) {
    events.push({ type: 'burn', who, card });
    return card;
  }
  player.hand.push(card);
  events.push({ type: 'draw', who, card });
  return card;
}

function hurtHero(state, who, amount, events, source) {
  const player = state.players[who];
  player.life -= amount;
  if (who === FOE) state.stats.damageDealt += amount;
  events.push({ type: 'heroDamage', who, amount, source });
  checkWinner(state, events);
}

function healHero(state, who, amount, events) {
  const player = state.players[who];
  const healed = Math.min(amount, HERO_LIFE - player.life);
  if (healed > 0) {
    player.life += healed;
    events.push({ type: 'heroHeal', who, amount: healed });
  }
  return healed;
}

function checkWinner(state, events) {
  if (state.winner) return;
  const youDead = state.players.you.life <= 0;
  const foeDead = state.players.foe.life <= 0;
  if (youDead || foeDead) {
    state.winner = foeDead && !youDead ? YOU : FOE;
    events.push({ type: 'gameOver', winner: state.winner });
  }
}

/** Begin `who`'s turn: grow and refill mana, ready creatures, draw. */
export function startTurn(state, who) {
  const events = [];
  state.active = who;
  if (who === YOU) state.turn += 1;
  const player = state.players[who];
  player.manaMax = Math.min(MAX_MANA, player.manaMax + 1);
  player.mana = player.manaMax;
  state.lastSuit[who] = null;
  for (const creature of player.board) {
    creature.ready = true;
    creature.justPlayed = false;
  }
  events.push({ type: 'turnStart', who, turn: state.turn });
  // The very first turn of the duel draws nothing; the opening hand is enough.
  if (!(who === YOU && state.turn === 1)) drawCard(state, who, events);
  return events;
}

export function findCreature(state, uid) {
  for (const who of [YOU, FOE]) {
    const creature = state.players[who].board.find((c) => c.uid === uid);
    if (creature) return { owner: who, creature };
  }
  return null;
}

export function canAfford(state, who, card) {
  return state.players[who].mana >= card.cost;
}

/** Why a hand card cannot be played right now, or null when it can. */
export function playBlocker(state, who, card) {
  if (state.winner) return 'The duel is over.';
  if (state.active !== who) return 'Not your turn.';
  if (!canAfford(state, who, card)) return 'Not enough energy.';
  if (card.kind === 'creature' && state.players[who].board.length >= MAX_BOARD) return 'Your board is full.';
  if (card.kind === 'spell' && spellTargets(state, who, card).length === 0 && card.aim !== 'none') {
    return 'No target for that spell.';
  }
  return null;
}

/** Legal targets for a spell: heroes and creatures as {hero} or {uid}. */
export function spellTargets(state, who, card) {
  if (card.kind !== 'spell' || card.aim === 'none') return [];
  const targets = [];
  if (card.aim === 'any') targets.push({ hero: YOU }, { hero: FOE });
  for (const owner of [YOU, FOE]) {
    if (card.aim === 'own' && owner !== who) continue;
    for (const creature of state.players[owner].board) targets.push({ uid: creature.uid });
  }
  return targets;
}

/** Legal attack targets, honouring Ward: warded creatures must be faced first. */
export function attackTargets(state, who) {
  const foe = state.players[other(who)];
  const wards = foe.board.filter((c) => c.keywords.includes('ward'));
  if (wards.length > 0) return wards.map((c) => ({ uid: c.uid }));
  return [...foe.board.map((c) => ({ uid: c.uid })), { hero: other(who) }];
}

function damageCreature(state, owner, creature, amount, events, sourceUid) {
  creature.hp -= amount;
  events.push({ type: 'creatureDamage', owner, uid: creature.uid, amount, sourceUid });
}

function sweepDeaths(state, events) {
  for (const who of [YOU, FOE]) {
    const player = state.players[who];
    const dead = player.board.filter((c) => c.hp <= 0);
    for (const creature of dead) {
      events.push({ type: 'death', owner: who, uid: creature.uid, card: creature });
      if (who === FOE) state.stats.creaturesSlain += 1;
    }
    player.board = player.board.filter((c) => c.hp > 0);
  }
}

/**
 * Play a hand card. Creatures need no target; aimed spells take one.
 * Returns the events, or null when the play is not legal.
 */
export function playCard(state, who, uid, target) {
  const player = state.players[who];
  const index = player.hand.findIndex((c) => c.uid === uid);
  if (index === -1) return null;
  const card = player.hand[index];
  if (playBlocker(state, who, card)) return null;
  if (card.kind === 'spell' && card.aim !== 'none') {
    const legal = spellTargets(state, who, card);
    const ok = target && legal.some((t) => t.hero === target.hero && t.uid === target.uid);
    if (!ok) return null;
  }

  const events = [];
  player.hand.splice(index, 1);
  player.mana -= card.cost;
  const kindled = state.lastSuit[who] === card.suit;
  state.lastSuit[who] = card.suit;
  if (who === YOU) {
    state.stats.cardsPlayed += 1;
    if (card.kind === 'spell') state.stats.spellsCast += 1;
  }
  events.push({ type: 'play', who, card, kindled, target });

  if (card.kind === 'creature') {
    if (kindled) {
      card.atk += 1;
      card.hp += 1;
      card.maxHp += 1;
    }
    card.ready = card.keywords.includes('swift');
    card.justPlayed = !card.ready;
    player.board.push(card);
    if (card.keywords.includes('draw')) drawCard(state, who, events);
    return events;
  }

  const amount = card.amount + (kindled ? 1 : 0);
  resolveSpell(state, who, card, amount, target, events);
  sweepDeaths(state, events);
  checkWinner(state, events);
  return events;
}

function resolveSpell(state, who, card, amount, target, events) {
  const foe = other(who);
  switch (card.id) {
    case 'spark-lash':
      if (target.hero) hurtHero(state, target.hero, amount, events, 'spell');
      else {
        const hit = findCreature(state, target.uid);
        if (hit) damageCreature(state, hit.owner, hit.creature, amount, events, null);
      }
      break;
    case 'wildfire':
      for (const creature of [...state.players[foe].board]) {
        damageCreature(state, foe, creature, amount, events, null);
      }
      break;
    case 'mending-rain':
      healHero(state, who, amount, events);
      break;
    case 'riptide': {
      const hit = findCreature(state, target.uid);
      if (hit) damageCreature(state, hit.owner, hit.creature, amount, events, null);
      break;
    }
    case 'overgrowth': {
      const hit = findCreature(state, target.uid);
      if (hit) {
        hit.creature.atk += amount;
        hit.creature.hp += amount;
        hit.creature.maxHp += amount;
        events.push({ type: 'buff', owner: hit.owner, uid: hit.creature.uid, amount });
      }
      break;
    }
    case 'soul-siphon':
      hurtHero(state, foe, amount, events, 'spell');
      if (!state.winner) healHero(state, who, amount, events);
      break;
    default:
      break;
  }
}

/**
 * Attack with a ready creature. Both creatures deal their attack to each
 * other; a hero simply takes it. Drain heals the attacker's hero.
 */
export function attack(state, who, attackerUid, target) {
  if (state.winner || state.active !== who) return null;
  const mine = state.players[who];
  const attacker = mine.board.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.ready) return null;
  const legal = attackTargets(state, who);
  const ok = target && legal.some((t) => t.hero === target.hero && t.uid === target.uid);
  if (!ok) return null;

  const events = [{ type: 'attack', who, uid: attackerUid, target }];
  attacker.ready = false;
  let dealt = 0;
  if (target.hero) {
    dealt = attacker.atk;
    hurtHero(state, target.hero, attacker.atk, events, 'attack');
  } else {
    const hit = findCreature(state, target.uid);
    if (!hit) return null;
    dealt = attacker.atk;
    damageCreature(state, hit.owner, hit.creature, attacker.atk, events, attackerUid);
    damageCreature(state, who, attacker, hit.creature.atk, events, hit.creature.uid);
  }
  if (attacker.keywords.includes('drain') && dealt > 0 && !state.winner) {
    healHero(state, who, dealt, events);
  }
  sweepDeaths(state, events);
  checkWinner(state, events);
  return events;
}

/** End the active turn and begin the other duelist's. */
export function endTurn(state) {
  if (state.winner) return [];
  return startTurn(state, other(state.active));
}

/** The score shown on the end screens: pressure, kills, and a win bonus. */
export function score(state) {
  const s = state.stats;
  let total = s.damageDealt * 40 + s.creaturesSlain * 120 + s.cardsPlayed * 15;
  if (state.winner === YOU) total += 1000 + state.players.you.life * 25;
  return total;
}
