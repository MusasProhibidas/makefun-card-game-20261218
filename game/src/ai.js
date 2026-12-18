// The Tide Witch's brain. It plans one action at a time so the table can
// animate her turn step by step: play a card, attack, or end the turn. Her
// choices are meant to be read and countered — she plays on curve, chains
// suits to Kindle, saves removal for real threats, heals when she is low,
// trades when the trade favours her, and goes for the hero when she smells
// lethal.

import { FOE, YOU, attackTargets, canAfford, playBlocker } from './duel.js';

/** Rough worth of a creature on the board, for trades and removal. */
function creatureValue(creature) {
  let value = creature.atk * 1.15 + creature.hp;
  if (creature.keywords.includes('ward')) value += 1.6;
  if (creature.keywords.includes('drain')) value += 1.2;
  if (creature.keywords.includes('swift')) value += 0.8;
  return value;
}

function readyAttackers(state) {
  return state.players[FOE].board.filter((c) => c.ready && c.atk > 0);
}

/** Damage she could deal to the hero this turn if nothing blocks her. */
function faceDamage(state) {
  const targets = attackTargets(state, FOE);
  const heroOpen = targets.some((t) => t.hero === YOU);
  let total = heroOpen ? readyAttackers(state).reduce((sum, c) => sum + c.atk, 0) : 0;
  for (const card of state.players[FOE].hand) {
    if (!canAfford(state, FOE, card)) continue;
    if (card.id === 'spark-lash') total += card.amount + (state.lastSuit[FOE] === card.suit ? 1 : 0);
    if (card.id === 'soul-siphon') total += card.amount + (state.lastSuit[FOE] === card.suit ? 1 : 0);
  }
  return total;
}

function bestRemovalTarget(state, amount) {
  let best = null;
  for (const creature of state.players[YOU].board) {
    const kills = creature.hp <= amount;
    const worth = creatureValue(creature) + (kills ? 4 : 0);
    if (!best || worth > best.worth) best = { creature, worth, kills };
  }
  return best;
}

/** Score a possible play; higher is played first. -Infinity means hold it. */
function playScore(state, card) {
  const me = state.players[FOE];
  const foe = state.players[YOU];
  const kindleBonus = state.lastSuit[FOE] === card.suit ? 2.2 : 0;
  if (card.kind === 'creature') {
    let score = card.cost * 2 + creatureValue(card) + kindleBonus;
    if (card.keywords.includes('swift') && foe.life <= card.atk + 2) score += 3;
    return score;
  }
  switch (card.id) {
    case 'spark-lash': {
      const amount = card.amount + (kindleBonus ? 1 : 0);
      if (foe.life <= amount) return 100;
      const target = bestRemovalTarget(state, amount);
      if (target && target.kills && target.creature.cost >= 2) return 9 + kindleBonus;
      if (target && target.creature.atk >= 4) return 6 + kindleBonus;
      return me.mana >= 6 ? 1 : -Infinity; // keep the spark for a real threat
    }
    case 'riptide': {
      const target = bestRemovalTarget(state, card.amount);
      if (target && target.kills && target.creature.cost >= 3) return 11 + kindleBonus;
      if (target && target.creature.atk >= 5) return 7 + kindleBonus;
      return -Infinity;
    }
    case 'wildfire': {
      const caught = foe.board.filter((c) => c.hp <= card.amount);
      if (caught.length >= 2) return 12 + kindleBonus;
      if (caught.length === 1 && caught[0].cost >= 5) return 8 + kindleBonus;
      return -Infinity;
    }
    case 'mending-rain':
      if (me.life <= 12) return 10 + kindleBonus;
      if (me.life <= 18 && me.mana >= 5) return 4 + kindleBonus;
      return -Infinity;
    case 'overgrowth': {
      const ready = me.board.filter((c) => c.ready);
      if (ready.length > 0) return 8 + kindleBonus;
      if (me.board.length > 0 && me.mana >= 6) return 3 + kindleBonus;
      return -Infinity;
    }
    case 'soul-siphon':
      if (foe.life <= card.amount + (kindleBonus ? 1 : 0)) return 100;
      return 5 + kindleBonus;
    default:
      return card.cost + kindleBonus;
  }
}

function choosePlay(state) {
  let best = null;
  for (const card of state.players[FOE].hand) {
    if (playBlocker(state, FOE, card)) continue;
    const score = playScore(state, card);
    if (score === -Infinity) continue;
    if (!best || score > best.score) best = { card, score };
  }
  if (!best) return null;
  const { card } = best;
  let target = null;
  if (card.kind === 'spell' && card.aim !== 'none') {
    if (card.id === 'spark-lash') {
      const amount = card.amount + (state.lastSuit[FOE] === card.suit ? 1 : 0);
      const removal = bestRemovalTarget(state, amount);
      target = state.players[YOU].life <= amount || !removal
        ? { hero: YOU }
        : { uid: removal.creature.uid };
    } else if (card.id === 'riptide') {
      const removal = bestRemovalTarget(state, card.amount);
      target = removal ? { uid: removal.creature.uid } : null;
    } else if (card.id === 'overgrowth') {
      const pool = state.players[FOE].board;
      const pick = [...pool].sort((a, b) => creatureValue(b) - creatureValue(a))[0];
      target = pick ? { uid: pick.uid } : null;
    }
    if (!target) return null;
  }
  return { kind: 'play', uid: card.uid, target };
}

function chooseAttack(state) {
  const attackers = readyAttackers(state);
  if (attackers.length === 0) return null;
  const targets = attackTargets(state, FOE);
  const heroOpen = targets.some((t) => t.hero === YOU);
  const foeLife = state.players[YOU].life;
  const lethal = faceDamage(state) >= foeLife;

  // Biggest attacker first: its trade shapes the rest of the turn.
  const attacker = [...attackers].sort((a, b) => b.atk - a.atk)[0];

  if (lethal && heroOpen) return { kind: 'attack', uid: attacker.uid, target: { hero: YOU } };

  // A trade that kills something worth more than the attacker, or kills
  // anything while surviving, is taken.
  let bestTrade = null;
  for (const target of targets) {
    if (!target.uid) continue;
    const defender = state.players[YOU].board.find((c) => c.uid === target.uid);
    if (!defender) continue;
    const kills = defender.hp <= attacker.atk;
    const survives = attacker.hp > defender.atk;
    if (!kills) continue;
    const gain = creatureValue(defender) - (survives ? 0 : creatureValue(attacker));
    if (gain > 0.5 && (!bestTrade || gain > bestTrade.gain)) {
      bestTrade = { uid: defender.uid, gain };
    }
  }
  if (bestTrade) return { kind: 'attack', uid: attacker.uid, target: { uid: bestTrade.uid } };

  // Otherwise press the hero when the way is open, unless a huge threat must
  // be answered and this attacker can at least wound it alongside friends.
  if (heroOpen) {
    const threat = state.players[YOU].board.find((c) => c.atk >= 6 && c.hp > attacker.atk);
    const friends = attackers.filter((c) => c.uid !== attacker.uid);
    const combined = attacker.atk + friends.reduce((sum, c) => sum + c.atk, 0);
    if (threat && combined >= threat.hp && state.players[FOE].life <= 16) {
      return { kind: 'attack', uid: attacker.uid, target: { uid: threat.uid } };
    }
    return { kind: 'attack', uid: attacker.uid, target: { hero: YOU } };
  }

  // A Ward blocks the way: hit the smallest ward that dies, else the weakest.
  const wards = targets
    .map((t) => state.players[YOU].board.find((c) => c.uid === t.uid))
    .filter(Boolean)
    .sort((a, b) => a.hp - b.hp);
  const ward = wards.find((c) => c.hp <= attacker.atk) ?? wards[0];
  if (ward) return { kind: 'attack', uid: attacker.uid, target: { uid: ward.uid } };
  return null;
}

/**
 * Her next action: lethal burn first, then plays (so Swift creatures and
 * buffs join the attack), then attacks, then the turn ends.
 */
export function nextAiAction(state) {
  if (state.winner || state.active !== FOE) return { kind: 'end' };
  const play = choosePlay(state);
  const attackers = readyAttackers(state);
  // Hold a cheap play back only when attacking first could open a Kindle
  // chain; in practice she simply develops her board, then swings.
  if (play && (attackers.length === 0 || playScore(state, state.players[FOE].hand.find((c) => c.uid === play.uid)) >= 6)) {
    return play;
  }
  const attack = chooseAttack(state);
  if (attack) return attack;
  if (play) return play;
  return { kind: 'end' };
}
