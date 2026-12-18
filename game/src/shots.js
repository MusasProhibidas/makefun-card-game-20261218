// The screenshot scenes behind ?shot=title|table|win|loss. Each one builds a
// real duel state with the engine itself — cards dealt, played and wounded
// through the same rules the player uses — then freezes it at a fixed moment
// so the same seed always renders the same frame.

import { FOE, YOU, createDuel, playCard, startTurn } from './duel.js';
import { makeCard } from './cards.js';
import { createRandom } from './random.js';

/** Replace a player's hand with exactly these cards. */
function setHand(state, who, ids) {
  state.players[who].hand = ids.map((id) => makeCard(id));
}

/** Put creatures straight onto a board, ready or sleeping, optionally hurt. */
function setBoard(state, who, entries) {
  state.players[who].board = entries.map(({ id, hp, ready = true, atkBonus = 0 }) => {
    const card = makeCard(id);
    card.atk += atkBonus;
    if (hp !== undefined) card.hp = hp;
    card.ready = ready;
    card.justPlayed = !ready;
    return card;
  });
}

function baseDuel(seed) {
  const state = createDuel(createRandom(seed));
  state.turn = 6;
  state.active = YOU;
  state.players[YOU].manaMax = 6;
  state.players[YOU].mana = 4;
  state.players[FOE].manaMax = 5;
  state.players[FOE].mana = 0;
  state.players[YOU].life = 22;
  state.players[FOE].life = 17;
  state.stats = { damageDealt: 13, creaturesSlain: 3, cardsPlayed: 9, spellsCast: 2 };
  return state;
}

/** Mid-duel: both boards developed, a Ward to face, a full hand of choices. */
function tableScene(seed) {
  const state = baseDuel(seed);
  setBoard(state, FOE, [
    { id: 'reef-guardian', hp: 4 },
    { id: 'gloom-bat' },
    { id: 'tidecaller', hp: 3 },
  ]);
  setBoard(state, YOU, [
    { id: 'emberhound', hp: 1 },
    { id: 'briar-knight' },
    { id: 'kiln-brute', atkBonus: 1 },
  ]);
  setHand(state, YOU, ['cinder-imp', 'spark-lash', 'ash-phoenix', 'mending-rain', 'night-revenant']);
  setHand(state, FOE, ['mist-sprite', 'riptide', 'storm-leviathan', 'thorn-pup']);
  state.players[YOU].deck = state.players[YOU].deck.slice(0, 11);
  state.players[FOE].deck = state.players[FOE].deck.slice(0, 12);
  return state;
}

function winScene(seed) {
  const state = tableScene(seed);
  state.players[FOE].life = 0;
  state.players[YOU].life = 14;
  state.turn = 9;
  state.winner = YOU;
  state.stats = { damageDealt: 30, creaturesSlain: 6, cardsPlayed: 15, spellsCast: 4 };
  return state;
}

function lossScene(seed) {
  const state = tableScene(seed);
  state.players[YOU].life = 0;
  state.players[FOE].life = 11;
  state.turn = 8;
  state.winner = FOE;
  state.stats = { damageDealt: 19, creaturesSlain: 4, cardsPlayed: 13, spellsCast: 3 };
  return state;
}

/**
 * Stage the named scene. Returns the duel state and the screen to show.
 * The title scene still deals a duel behind the showcase fan.
 */
export function stageShot(name, seed) {
  if (name === 'table') return { duel: tableScene(seed), screen: 'play' };
  if (name === 'win') return { duel: winScene(seed), screen: 'win' };
  if (name === 'loss') return { duel: lossScene(seed), screen: 'loss' };
  const duel = createDuel(createRandom(seed));
  startTurn(duel, YOU);
  // A couple of real plays so the title's backdrop is a living table edge.
  const playable = duel.players[YOU].hand.find((c) => c.kind === 'creature' && c.cost <= duel.players[YOU].mana);
  if (playable) playCard(duel, YOU, playable.uid, null);
  return { duel, screen: 'title' };
}
