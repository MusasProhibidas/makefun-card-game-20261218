// Ember & Tide — boot and the one loop. The duel engine (duel.js) owns the
// rules; this module owns the flow around it: screens, clicks and keys, the
// Tide Witch's animated turn, and turning engine events into floating
// numbers, particles, banners and sound.
//
// ?seed=N fixes the shuffle. ?shot=title|table|win|loss (with &seed=N)
// stages that scene, paints it twice and sets window.__shotReady.

import { PALETTE, SUITS, TIMING } from './config.js';
import { createRandom } from './random.js';
import { makeCard } from './cards.js';
import {
  FOE, YOU, attack, attackTargets, createDuel, endTurn, findCreature,
  playBlocker, playCard, score, spellTargets, startTurn,
} from './duel.js';
import { nextAiAction } from './ai.js';
import { createAudio } from './audio.js';
import { createInput, inside } from './input.js';
import {
  boardRects, createRenderer, endTurnRect, handRects, heroRect,
} from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const baseSeed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();

const view = {
  screen: 'title',
  duel: null,
  time: 0,
  hoverUid: null,
  hoverButton: null,
  selectedUid: null,
  targeting: null,
  mouse: { x: -100, y: -100 },
  floaters: [],
  particles: [],
  banner: null,
  shakes: { you: 0, foe: 0 },
  lunge: null,
  hint: null,
  hintUntil: 0,
  muted: false,
  score: 0,
  snap: false,
  showcase: ['ash-phoenix', 'storm-leviathan', 'magma-colossus', 'elder-treant', 'void-matriarch']
    .map((id) => makeCard(id)),
};

let aiTimer = 0;
let endTimer = 0;
let duelSeed = baseSeed;

function announce(message) {
  status.textContent = message;
}

function setHint(message, seconds = 2.6) {
  view.hint = message;
  view.hintUntil = view.time + seconds;
}

function showBanner(label, sub = null) {
  view.banner = { text: label, sub, t: 0 };
}

function addFloater(x, y, label, color, big = false) {
  view.floaters.push({ x, y, text: label, color, big, t: 0, life: TIMING.floater });
}

function burst(x, y, color, count = 16, shape = 'dot') {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 190;
    view.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 9,
      size: 4 + Math.random() * 8,
      color,
      shape,
      t: 0,
      life: 0.55 + Math.random() * 0.6,
    });
  }
}

function cardCenter(uid) {
  for (const who of [FOE, YOU]) {
    const rect = boardRects(view, who).find((r) => r.card.uid === uid);
    if (rect) return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  }
  const hand = handRects(view).find((r) => r.card.uid === uid);
  if (hand) return { x: hand.x + hand.w / 2, y: hand.y + hand.h / 2 };
  return { x: 640, y: 352 };
}

function heroCenter(who) {
  const rect = heroRect(who);
  return { x: rect.cx, y: rect.cy };
}

/** Turn engine events into sound, numbers, particles and banners. */
function present(events) {
  for (const event of events) {
    switch (event.type) {
      case 'draw':
        if (event.who === YOU) audio.play('draw');
        break;
      case 'burn': {
        const at = heroCenter(event.who);
        addFloater(at.x, at.y - 70, 'Hand full — card burned', PALETTE.bad);
        break;
      }
      case 'play': {
        audio.play(event.card.kind === 'spell' ? 'spell' : 'play');
        if (event.kindled) {
          audio.play('kindle');
          const at = event.card.kind === 'creature'
            ? cardCenter(event.card.uid)
            : heroCenter(event.who);
          addFloater(at.x, at.y - 84, event.card.kind === 'creature' ? 'KINDLED +1/+1' : 'KINDLED +1', PALETTE.goldBright, true);
          burst(at.x, at.y - 40, SUITS[event.card.suit].color, 14);
        }
        break;
      }
      case 'attack': {
        audio.play('lunge');
        const targetAt = event.target.hero ? heroCenter(event.target.hero) : cardCenter(event.target.uid);
        view.lunge = { uid: event.uid, tx: targetAt.x, ty: targetAt.y, t: 0 };
        break;
      }
      case 'creatureDamage': {
        const at = cardCenter(event.uid);
        addFloater(at.x, at.y - 30, `-${event.amount}`, '#ff7a6b');
        burst(at.x, at.y, '#ffb199', 8, 'shard');
        audio.play('hit');
        break;
      }
      case 'heroDamage': {
        const at = heroCenter(event.who);
        addFloater(at.x, at.y - 58, `-${event.amount}`, '#ff5a5a', true);
        view.shakes[event.who] = 1;
        burst(at.x, at.y, event.who === FOE ? SUITS.tide.color : SUITS.ember.color, 18, 'shard');
        audio.play('heroHit');
        if (event.source === 'fatigue') setHint('The deck is empty — fatigue bites!');
        break;
      }
      case 'heroHeal': {
        const at = heroCenter(event.who);
        addFloater(at.x, at.y - 58, `+${event.amount}`, '#7dff8a', true);
        burst(at.x, at.y, '#7dff8a', 12);
        audio.play('heal');
        break;
      }
      case 'buff': {
        const at = cardCenter(event.uid);
        addFloater(at.x, at.y - 70, `+${event.amount}/+${event.amount}`, '#7dff8a');
        burst(at.x, at.y, SUITS.thorn.color, 14);
        audio.play('buff');
        break;
      }
      case 'death': {
        const at = cardCenter(event.uid);
        burst(at.x, at.y, SUITS[event.card.suit].color, 26, 'shard');
        audio.play('death');
        break;
      }
      case 'turnStart':
        if (event.who === YOU) {
          showBanner('YOUR TURN', `Turn ${event.turn} — energy ${view.duel.players[YOU].manaMax}`);
          audio.play('turn');
        } else {
          showBanner('THE TIDE WITCH', 'She reads the water…');
          audio.play('foeTurn');
        }
        break;
      case 'gameOver':
        endTimer = 1.1;
        break;
      default:
        break;
    }
  }
  view.score = score(view.duel);
}

function newDuel() {
  duelSeed = (duelSeed * 1664525 + 1013904223) >>> 0;
  view.duel = createDuel(createRandom(duelSeed));
  view.screen = 'play';
  view.selectedUid = null;
  view.targeting = null;
  view.floaters = [];
  view.particles = [];
  view.score = 0;
  present(startTurn(view.duel, YOU));
  setHint('Play a card, then attack with glowing creatures.', 4);
  announce('Duel started. Your turn.');
}

function finishDuel() {
  const won = view.duel.winner === YOU;
  view.screen = won ? 'win' : 'loss';
  view.targeting = null;
  view.selectedUid = null;
  audio.play(won ? 'win' : 'lose');
  if (won) {
    for (let i = 0; i < 5; i += 1) {
      burst(300 + i * 170, 240 + (i % 2) * 90, [SUITS.ember.color, PALETTE.goldBright, SUITS.tide.color][i % 3], 34, 'shard');
    }
  }
  announce(won ? `Victory. Score ${view.score}.` : `Defeat. Score ${view.score}.`);
}

function clearSelection() {
  view.selectedUid = null;
  view.targeting = null;
}

/** The player clicked one of their hand cards. */
function chooseHandCard(card) {
  const duel = view.duel;
  const blocker = playBlocker(duel, YOU, card);
  if (blocker) {
    audio.play('error');
    setHint(blocker);
    return;
  }
  if (card.kind === 'spell' && card.aim !== 'none') {
    const rect = handRects(view).find((r) => r.card.uid === card.uid);
    view.selectedUid = card.uid;
    view.targeting = {
      kind: 'spell',
      uid: card.uid,
      targets: spellTargets(duel, YOU, card),
      from: { x: rect.x + rect.w / 2, y: rect.y },
    };
    audio.play('select');
    setHint(card.aim === 'own' ? 'Choose one of your creatures.' : 'Choose a target.');
    return;
  }
  const events = playCard(duel, YOU, card.uid, null);
  if (events) {
    clearSelection();
    present(events);
  }
}

/** The player clicked one of their board creatures. */
function chooseAttacker(card) {
  const duel = view.duel;
  if (!card.ready) {
    audio.play('error');
    setHint(card.justPlayed ? 'It just arrived — Swift creatures strike at once.' : 'That creature has already attacked.');
    return;
  }
  const rect = boardRects(view, YOU).find((r) => r.card.uid === card.uid);
  view.selectedUid = card.uid;
  view.targeting = {
    kind: 'attack',
    uid: card.uid,
    targets: attackTargets(duel, YOU),
    from: { x: rect.x + rect.w / 2, y: rect.y },
  };
  audio.play('select');
  const warded = duel.players[FOE].board.some((c) => c.keywords.includes('ward'));
  setHint(warded ? 'A Ward creature must be faced first.' : 'Choose what to attack.');
}

function resolveTarget(target) {
  const duel = view.duel;
  const { kind, uid } = view.targeting;
  const events = kind === 'spell'
    ? playCard(duel, YOU, uid, target)
    : attack(duel, YOU, uid, target);
  clearSelection();
  if (events) present(events);
  else {
    audio.play('error');
    setHint('That target is not legal.');
  }
}

function playerEndsTurn() {
  if (view.screen !== 'play' || view.duel.active !== YOU || view.duel.winner) return;
  clearSelection();
  present(endTurn(view.duel));
  aiTimer = TIMING.aiStep;
  setHint('The Tide Witch is thinking…', 3);
}

function aiStep() {
  const duel = view.duel;
  if (duel.winner || duel.active !== FOE) return;
  const action = nextAiAction(duel);
  if (action.kind === 'play') {
    const events = playCard(duel, FOE, action.uid, action.target);
    if (events) present(events);
  } else if (action.kind === 'attack') {
    const events = attack(duel, FOE, action.uid, action.target);
    if (events) present(events);
  } else {
    present(endTurn(duel));
    setHint('Your turn — chain one suit to Kindle.', 3);
    return;
  }
  aiTimer = TIMING.aiStep;
}

function handleClick(point) {
  audio.unlock();
  if (view.screen === 'title') {
    newDuel();
    return;
  }
  if (view.screen === 'win' || view.screen === 'loss') {
    newDuel();
    return;
  }
  const duel = view.duel;
  if (duel.active !== YOU || duel.winner) return;

  if (view.targeting) {
    for (const target of view.targeting.targets) {
      if (target.hero) {
        if (inside(point, heroRect(target.hero))) {
          resolveTarget(target);
          return;
        }
      } else {
        const found = findCreature(duel, target.uid);
        if (!found) continue;
        const rect = boardRects(view, found.owner).find((r) => r.card.uid === target.uid);
        if (rect && inside(point, rect)) {
          resolveTarget(target);
          return;
        }
      }
    }
    clearSelection();
    setHint('Targeting cancelled.');
    return;
  }

  if (inside(point, endTurnRect())) {
    playerEndsTurn();
    return;
  }
  const hand = [...handRects(view)].reverse();
  for (const rect of hand) {
    if (inside(point, rect)) {
      chooseHandCard(rect.card);
      return;
    }
  }
  for (const rect of boardRects(view, YOU)) {
    if (inside(point, rect)) {
      chooseAttacker(rect.card);
      return;
    }
  }
}

function handleKey(key) {
  audio.unlock();
  if (key === 'm' || key === 'M') {
    view.muted = audio.toggleMute();
    setHint(view.muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (view.screen === 'title' && (key === 'Enter' || key === ' ')) {
    newDuel();
    return;
  }
  if ((view.screen === 'win' || view.screen === 'loss') && (key === 'Enter' || key === ' ' || key === 'r' || key === 'R')) {
    newDuel();
    return;
  }
  if (view.screen !== 'play') return;
  if (key === 'Escape') {
    clearSelection();
    return;
  }
  if (key === 'Enter') {
    if (view.targeting) clearSelection();
    else playerEndsTurn();
    return;
  }
  const index = Number.parseInt(key, 10) - 1;
  if (index >= 0 && index < view.duel.players[YOU].hand.length && view.duel.active === YOU && !view.targeting) {
    chooseHandCard(view.duel.players[YOU].hand[index]);
  }
}

function updateHover() {
  view.hoverUid = null;
  view.hoverButton = null;
  if (view.screen !== 'play') return;
  if (inside(view.mouse, endTurnRect())) view.hoverButton = 'end';
  const hand = [...handRects(view)].reverse();
  for (const rect of hand) {
    if (inside(view.mouse, rect)) {
      view.hoverUid = rect.card.uid;
      break;
    }
  }
}

function stepFx(dt) {
  view.time += dt;
  if (view.banner) {
    view.banner.t += dt;
    if (view.banner.t > TIMING.banner) view.banner = null;
  }
  if (view.hint && view.time > view.hintUntil) view.hint = null;
  view.floaters = view.floaters.filter((f) => (f.t += dt) < f.life);
  for (const p of view.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.rot += p.vr * dt;
  }
  view.particles = view.particles.filter((p) => p.t < p.life);
  view.shakes.you = Math.max(0, view.shakes.you - dt * 2.4);
  view.shakes.foe = Math.max(0, view.shakes.foe - dt * 2.4);
  if (view.lunge) {
    view.lunge.t += dt;
    if (view.lunge.t > TIMING.lunge) view.lunge = null;
  }
}

function runGame() {
  const input = createInput(canvas, renderer.toStage);
  view.duel = createDuel(createRandom(baseSeed));
  let last = performance.now();
  announce('Ember & Tide. Press Enter or click to duel.');

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    view.mouse = input.mouse;
    for (const action of input.takeActions()) {
      if (action.type === 'click') handleClick(action);
      else if (action.type === 'key') handleKey(action.key);
    }
    updateHover();
    stepFx(dt);
    if (view.screen === 'play' && view.duel.active === FOE && !view.duel.winner) {
      aiTimer -= dt;
      if (aiTimer <= 0) aiStep();
    }
    if (endTimer > 0) {
      endTimer -= dt;
      if (endTimer <= 0 && view.duel.winner) finishDuel();
    }
    renderer.draw(view, dt);
  }
  requestAnimationFrame(frame);
}

function runShot(name) {
  const scene = stageShot(name, baseSeed);
  view.duel = scene.duel;
  view.screen = scene.screen;
  view.snap = true;
  view.time = 1.35;
  view.score = score(view.duel);
  if (name === 'table') {
    const brute = view.duel.players[YOU].board[2];
    view.selectedUid = brute.uid;
    const at = cardCenter(brute.uid);
    view.targeting = {
      kind: 'attack',
      uid: brute.uid,
      targets: attackTargets(view.duel, YOU),
      from: { x: at.x, y: at.y - 73 },
    };
    view.mouse = { x: 640, y: 268 };
    view.hint = 'A Ward creature must be faced first.';
    view.hintUntil = 99;
    addFloater(728, 92, '-3', '#ff5a5a', true);
    view.floaters[0].t = 0.35;
  }
  if (name === 'win') {
    for (let i = 0; i < 5; i += 1) {
      burst(300 + i * 170, 240 + (i % 2) * 90, [SUITS.ember.color, PALETTE.goldBright, SUITS.tide.color][i % 3], 30, 'shard');
    }
    for (const p of view.particles) {
      p.x += p.vx * 0.32;
      p.y += p.vy * 0.32 + 14;
      p.t = 0.32;
    }
  }
  // Paint synchronously, twice: headless screenshot tools may capture before
  // the first animation frame, and the second pass settles animated layout.
  renderer.draw(view, 0.016);
  renderer.draw(view, 0.016);
  window.__shotReady = true;
}

if (shotName) runShot(shotName);
else runGame();
