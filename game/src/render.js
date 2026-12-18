// Everything the player sees: the felt table, both heroes, the hands and
// board rows, card faces with procedural suit art, banners, floating damage
// numbers, particles, and the title / victory / defeat screens. The layout
// helpers are exported so input hit-testing uses the exact same geometry.

import {
  BACK_CARD, BOARD_CARD, FONT, HAND_CARD, LAYOUT, PALETTE, RARITY, STAGE, SUITS,
} from './config.js';
import { FOE, YOU } from './duel.js';

// ---------- layout geometry (shared with input) ----------

export function boardRects(view, who) {
  const board = view.duel.players[who].board;
  const cy = who === FOE ? LAYOUT.foeBoardY : LAYOUT.youBoardY;
  const spacing = 118;
  const total = board.length * spacing - (board.length ? spacing - BOARD_CARD.w : 0);
  return board.map((card, i) => ({
    card,
    x: STAGE.width / 2 - total / 2 + i * spacing,
    y: cy - BOARD_CARD.h / 2,
    w: BOARD_CARD.w,
    h: BOARD_CARD.h,
    rot: 0,
  }));
}

export function handRects(view) {
  const hand = view.duel.players[YOU].hand;
  const n = hand.length;
  const spacing = n <= 1 ? 0 : Math.min(112, 648 / (n - 1));
  const center = (n - 1) / 2;
  return hand.map((card, i) => {
    const lifted = view.hoverUid === card.uid || view.selectedUid === card.uid;
    return {
      card,
      x: 668 + (i - center) * spacing - HAND_CARD.w / 2,
      y: LAYOUT.handY - HAND_CARD.h / 2 + Math.abs(i - center) * 7 - (lifted ? 40 : 0),
      w: HAND_CARD.w,
      h: HAND_CARD.h,
      rot: lifted ? 0 : (i - center) * 0.05,
      lifted,
    };
  });
}

export function foeHandRects(view) {
  const n = view.duel.players[FOE].hand.length;
  const center = (n - 1) / 2;
  return Array.from({ length: n }, (_, i) => ({
    x: 640 + (i - center) * 52 - BACK_CARD.w / 2,
    y: LAYOUT.foeHandY - BACK_CARD.h / 2 + Math.abs(i - center) * 4,
    w: BACK_CARD.w,
    h: BACK_CARD.h,
    rot: (i - center) * 0.06,
  }));
}

export function heroRect(who) {
  const h = who === FOE ? LAYOUT.foeHero : LAYOUT.youHero;
  return { x: h.x - h.r, y: h.y - h.r, w: h.r * 2, h: h.r * 2, cx: h.x, cy: h.y, r: h.r };
}

export function endTurnRect() {
  const b = LAYOUT.endTurn;
  return { x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h };
}

// ---------- small drawing helpers ----------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hashCode(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic pseudo-random in [0,1) from a seed and an index. */
function seeded(seed, index) {
  const x = Math.sin(seed * 127.1 + index * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Suit glyphs, drawn as paths so each family has a shape, not just a colour.
function drawGlyph(ctx, glyph, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 40, size / 40);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (glyph === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.bezierCurveTo(10, -8, 15, 0, 13, 9);
    ctx.bezierCurveTo(11, 17, 5, 20, 0, 20);
    ctx.bezierCurveTo(-5, 20, -11, 17, -13, 9);
    ctx.bezierCurveTo(-15, 0, -9, -7, -5, -13);
    ctx.bezierCurveTo(-4, -7, -2, -5, 0, -4);
    ctx.bezierCurveTo(1, -9, 0, -14, 0, -20);
    ctx.fill();
  } else if (glyph === 'wave') {
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const dy of [-9, 1, 11]) {
      ctx.beginPath();
      ctx.moveTo(-17, dy);
      ctx.bezierCurveTo(-9, dy - 8, -3, dy + 8, 4, dy);
      ctx.bezierCurveTo(10, dy - 7, 14, dy - 4, 17, dy - 1);
      ctx.stroke();
    }
  } else if (glyph === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(14, -16);
    ctx.bezierCurveTo(-8, -14, -16, 2, -14, 16);
    ctx.bezierCurveTo(2, 16, 14, 6, 14, -16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-11, 13);
    ctx.quadraticCurveTo(0, 0, 11, -12);
    ctx.stroke();
  } else if (glyph === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, 16, Math.PI * 0.32, Math.PI * 1.68, false);
    ctx.bezierCurveTo(-2, -8, -2, 8, 9, 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(11, -11, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeart(ctx, cx, cy, size, fill) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 40, size / 40);
  ctx.beginPath();
  ctx.moveTo(0, 15);
  ctx.bezierCurveTo(-20, 0, -15, -16, -6, -16);
  ctx.bezierCurveTo(-2, -16, 0, -12, 0, -9);
  ctx.bezierCurveTo(0, -12, 2, -16, 6, -16);
  ctx.bezierCurveTo(15, -16, 20, 0, 0, 15);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawSwords(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = size / 9;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * size * 0.34, size * 0.36);
    ctx.lineTo(dir * -size * 0.3, -size * 0.38);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dir * size * 0.16, size * 0.3);
    ctx.lineTo(dir * size * 0.42, size * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShield(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 40, size / 40);
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(13, -11);
  ctx.lineTo(13, 2);
  ctx.bezierCurveTo(13, 11, 7, 16, 0, 19);
  ctx.bezierCurveTo(-7, 16, -13, 11, -13, 2);
  ctx.lineTo(-13, -11);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function text(ctx, value, x, y, { font, color = PALETTE.ink, align = 'center', baseline = 'middle', shadow = true } = {}) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(value, x + 1.5, y + 1.5);
  }
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function wrapText(ctx, value, maxWidth) {
  const words = value.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

// ---------- card faces ----------

function drawCardArt(ctx, card, x, y, w, h) {
  const suit = SUITS[card.suit];
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, suit.sky[1]);
  grad.addColorStop(1, suit.sky[0]);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  // Embers / stars / spores, seeded by the card so its art never changes.
  const seed = hashCode(card.id);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 16; i += 1) {
    const px = x + seeded(seed, i * 2) * w;
    const py = y + seeded(seed, i * 2 + 1) * h * 0.8;
    const r = 0.8 + seeded(seed, i + 40) * 1.6;
    ctx.globalAlpha = 0.25 + seeded(seed, i + 80) * 0.6;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Distant hills along the bottom of the art window.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  for (let i = 0; i <= 4; i += 1) {
    ctx.lineTo(x + (w / 4) * i, y + h - 6 - seeded(seed, i + 120) * h * 0.22);
  }
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  // The suit glyph, big and glowing.
  ctx.save();
  ctx.shadowColor = suit.color;
  ctx.shadowBlur = 18;
  drawGlyph(ctx, suit.glyph, x + w / 2, y + h / 2 - 2, Math.min(w, h) * 0.92, suit.color);
  ctx.restore();
}

export function drawCardFace(ctx, card, rect, opts = {}) {
  const { x, y, w, h } = rect;
  const suit = SUITS[card.suit];
  const rarity = RARITY[card.rarity];
  const scale = w / HAND_CARD.w;

  ctx.save();
  if (rect.rot) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(rect.rot);
    ctx.translate(-w / 2, -h / 2);
  } else {
    ctx.translate(x, y);
  }

  // Shadow and rarity glow.
  ctx.save();
  ctx.shadowColor = opts.glow ?? rarity.glow ?? 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = opts.glow || rarity.glow ? 22 : 12;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, 0, 0, w, h, 10 * scale);
  ctx.fillStyle = '#101c2c';
  ctx.fill();
  ctx.restore();

  // Body: dark slate washed with the suit's deep colour.
  const body = ctx.createLinearGradient(0, 0, 0, h);
  body.addColorStop(0, suit.deep);
  body.addColorStop(0.45, '#16263c');
  body.addColorStop(1, '#0d1828');
  roundRect(ctx, 0, 0, w, h, 10 * scale);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = Math.max(2, 3.2 * scale);
  ctx.strokeStyle = opts.outline ?? rarity.frame;
  ctx.stroke();

  // Art window.
  const artX = 7 * scale;
  const artY = 26 * scale;
  const artW = w - 14 * scale;
  const artH = h * 0.42;
  ctx.save();
  roundRect(ctx, artX, artY, artW, artH, 6 * scale);
  ctx.clip();
  drawCardArt(ctx, card, artX, artY, artW, artH);
  ctx.restore();
  ctx.lineWidth = 1.4 * scale;
  ctx.strokeStyle = 'rgba(232,184,75,0.65)';
  roundRect(ctx, artX, artY, artW, artH, 6 * scale);
  ctx.stroke();

  // Name.
  const nameSize = Math.max(11, 14.5 * scale);
  ctx.font = `bold ${nameSize}px ${FONT.display}`;
  const nameWidth = ctx.measureText(card.name).width;
  const fitted = nameWidth > w - 52 * scale ? nameSize * ((w - 52 * scale) / nameWidth) : nameSize;
  text(ctx, card.name, w / 2 + 6 * scale, 14 * scale, {
    font: `bold ${fitted}px ${FONT.display}`,
    color: PALETTE.ink,
  });

  // Cost gem, top-left.
  const gemR = 14 * scale;
  ctx.save();
  ctx.translate(gemR + 1, gemR + 1);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = opts.costRed ? '#c0392b' : PALETTE.mana;
  ctx.strokeStyle = '#bfe3ff';
  ctx.lineWidth = 1.6 * scale;
  roundRect(ctx, -gemR * 0.78, -gemR * 0.78, gemR * 1.56, gemR * 1.56, 4 * scale);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  text(ctx, String(card.cost), gemR + 1, gemR + 2, {
    font: `bold ${19 * scale}px ${FONT.body}`,
    color: '#ffffff',
  });

  // Suit icon, top-right.
  drawGlyph(ctx, suit.glyph, w - 15 * scale, 15 * scale, 20 * scale, suit.color);

  // Text box: keyword line and flavour / effect.
  const boxY = artY + artH + 6 * scale;
  ctx.fillStyle = 'rgba(244,236,216,0.92)';
  roundRect(ctx, 7 * scale, boxY, w - 14 * scale, h - boxY - 8 * scale, 6 * scale);
  ctx.fill();
  const ink = '#22314a';
  const bodySize = Math.max(10, 12.5 * scale);
  ctx.font = `${bodySize}px ${FONT.body}`;
  const lines = wrapText(ctx, card.text, w - 26 * scale).slice(0, 3);
  const keywordLine = card.keywords.length > 0 && card.kind === 'creature' && !lines.join(' ').includes(card.text)
    ? card.keywords.join(' · ')
    : null;
  let ly = boxY + 15 * scale;
  if (keywordLine) {
    text(ctx, keywordLine, w / 2, ly, { font: `bold ${bodySize}px ${FONT.body}`, color: suit.deep, shadow: false });
    ly += bodySize + 3 * scale;
  }
  for (const line of lines) {
    text(ctx, line, w / 2, ly, { font: `${bodySize}px ${FONT.body}`, color: ink, shadow: false });
    ly += bodySize + 3 * scale;
  }
  // Suit name at the foot of the text box.
  text(ctx, suit.name.toUpperCase(), w / 2, h - 13 * scale, {
    font: `bold ${Math.max(8, 9.5 * scale)}px ${FONT.body}`,
    color: suit.deep,
    shadow: false,
  });

  if (card.kind === 'creature') {
    // Attack badge, bottom-left.
    const badgeR = 15 * scale;
    ctx.beginPath();
    ctx.arc(badgeR + 1, h - badgeR - 1, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = '#7a4a12';
    ctx.fill();
    ctx.lineWidth = 2 * scale;
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();
    drawSwords(ctx, badgeR + 1, h - badgeR - 1, badgeR * 1.5, 'rgba(255,217,122,0.5)');
    const atkColor = card.atk > (card.baseAtk ?? card.atk) ? '#9dff9d' : '#ffffff';
    text(ctx, String(card.atk), badgeR + 1, h - badgeR, {
      font: `bold ${19 * scale}px ${FONT.body}`,
      color: atkColor,
    });
    // Health heart, bottom-right.
    drawHeart(ctx, w - badgeR - 1, h - badgeR - 1, badgeR * 2.15, PALETTE.heart);
    const hpColor = card.hp < card.maxHp ? '#ffe08a' : '#ffffff';
    text(ctx, String(card.hp), w - badgeR - 1, h - badgeR - 2, {
      font: `bold ${19 * scale}px ${FONT.body}`,
      color: hpColor,
    });
    if (card.keywords.includes('ward')) {
      drawShield(ctx, w / 2, artY + artH - 2, 26 * scale, PALETTE.gold);
    }
  } else {
    // Spell medallion: the number that matters, big.
    const cy = h - 20 * scale;
    ctx.beginPath();
    ctx.arc(w / 2, cy, 15 * scale, 0, Math.PI * 2);
    ctx.fillStyle = suit.deep;
    ctx.fill();
    ctx.lineWidth = 2 * scale;
    ctx.strokeStyle = suit.color;
    ctx.stroke();
    drawGlyph(ctx, suit.glyph, w / 2, cy, 20 * scale, suit.color);
  }

  if (opts.dim) {
    roundRect(ctx, 0, 0, w, h, 10 * scale);
    ctx.fillStyle = 'rgba(6,10,18,0.52)';
    ctx.fill();
  }
  if (opts.sleeping) {
    text(ctx, 'Z z', w - 20 * scale, artY + 16 * scale, {
      font: `bold italic ${15 * scale}px ${FONT.display}`,
      color: '#cfe3ff',
    });
  }
  ctx.restore();
}

function drawCardBack(ctx, rect, suitGlyph, suitColor) {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rect.rot ?? 0);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, '#1d3a5c');
  grad.addColorStop(1, '#0d1f36');
  roundRect(ctx, -w / 2, -h / 2, w, h, 7);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.gold;
  ctx.stroke();
  roundRect(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 5);
  ctx.strokeStyle = 'rgba(232,184,75,0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(w, h) * 0.3, 0, Math.PI * 2);
  ctx.strokeStyle = suitColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawGlyph(ctx, suitGlyph, 0, 0, Math.min(w, h) * 0.52, suitColor);
  ctx.restore();
}

// ---------- table pieces ----------

function drawFelt(ctx, time, guides = true) {
  const grad = ctx.createRadialGradient(640, 400, 120, 640, 400, 820);
  grad.addColorStop(0, PALETTE.feltLight);
  grad.addColorStop(0.55, PALETTE.felt);
  grad.addColorStop(1, PALETTE.feltDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  // A great ring at the centre of the table, half ember, half tide.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(640, 352, 168, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(640, 352, 152, 0, Math.PI * 2);
  ctx.stroke();
  drawGlyph(ctx, 'flame', 560, 352, 90, SUITS.ember.color);
  drawGlyph(ctx, 'wave', 720, 352, 90, SUITS.tide.color);
  ctx.restore();
  // Drifting motes of ember and spray.
  for (let i = 0; i < 42; i += 1) {
    const speed = 6 + seeded(7, i) * 14;
    const px = seeded(11, i) * STAGE.width + Math.sin(time * 0.4 + i) * 12;
    const py = STAGE.height - ((seeded(13, i) * STAGE.height + time * speed) % STAGE.height);
    ctx.globalAlpha = 0.12 + seeded(17, i) * 0.3;
    ctx.fillStyle = i % 2 ? SUITS.ember.color : SUITS.tide.color;
    ctx.beginPath();
    ctx.arc(px, py, 1.4 + seeded(19, i) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Board row guides.
  for (const cy of guides ? [LAYOUT.foeBoardY, LAYOUT.youBoardY] : []) {
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    roundRect(ctx, 640 - 318, cy - BOARD_CARD.h / 2 - 10, 636, BOARD_CARD.h + 20, 16);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHero(ctx, view, who) {
  const rect = heroRect(who);
  const player = view.duel.players[who];
  const isYou = who === YOU;
  const suit = isYou ? SUITS.ember : SUITS.tide;
  const shake = view.shakes[who] > 0 ? Math.sin(view.time * 70) * 5 * view.shakes[who] : 0;
  const cx = rect.cx + shake;
  const cy = rect.cy;

  ctx.save();
  ctx.shadowColor = suit.color;
  ctx.shadowBlur = 24;
  const grad = ctx.createRadialGradient(cx - 12, cy - 14, 8, cx, cy, rect.r);
  grad.addColorStop(0, suit.sky[1]);
  grad.addColorStop(1, suit.sky[0]);
  ctx.beginPath();
  ctx.arc(cx, cy, rect.r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = view.duel.active === who && view.screen === 'play' ? PALETTE.goldBright : PALETTE.gold;
  ctx.beginPath();
  ctx.arc(cx, cy, rect.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(232,184,75,0.5)';
  ctx.beginPath();
  ctx.arc(cx, cy, rect.r - 6, 0, Math.PI * 2);
  ctx.stroke();
  drawGlyph(ctx, suit.glyph, cx, cy - 2, rect.r * 1.25, suit.color);

  // Life heart badge.
  const hx = cx + rect.r * 0.82;
  const hy = cy + rect.r * 0.78;
  drawHeart(ctx, hx, hy, 52, player.life <= 8 ? '#ff2e4d' : PALETTE.heart);
  text(ctx, String(Math.max(0, player.life)), hx, hy - 3, {
    font: `bold 24px ${FONT.body}`,
    color: '#ffffff',
  });

  // Name plate.
  const name = isYou ? 'Ember Keeper (You)' : 'The Tide Witch';
  ctx.font = `bold 16px ${FONT.display}`;
  const nameW = ctx.measureText(name).width + 26;
  const plateY = isYou ? cy - rect.r - 30 : cy + rect.r + 12;
  const plateX = Math.max(8, cx - nameW / 2);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, plateX, plateY, nameW, 26, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,184,75,0.6)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, name, plateX + nameW / 2, plateY + 13.5, { font: `bold 16px ${FONT.display}`, color: PALETTE.ink });

  // Energy crystals.
  const crystals = player.manaMax;
  const startX = isYou ? cx + rect.r + 26 : cx - (crystals * 22) / 2 + 11;
  const crystalY = isYou ? cy + 30 : cy + rect.r + 52;
  for (let i = 0; i < crystals; i += 1) {
    const px = startX + i * 22;
    ctx.save();
    ctx.translate(px, crystalY);
    ctx.rotate(Math.PI / 4);
    const filled = i < player.mana;
    ctx.fillStyle = filled ? PALETTE.mana : PALETTE.manaSpent;
    if (filled) {
      ctx.shadowColor = PALETTE.mana;
      ctx.shadowBlur = 8;
    }
    roundRect(ctx, -7, -7, 14, 14, 3);
    ctx.fill();
    ctx.restore();
  }
  if (crystals > 0) {
    const labelX = isYou ? startX + crystals * 22 + 8 : cx + (crystals * 22) / 2 + 14;
    text(ctx, `${player.mana}/${player.manaMax}`, labelX, crystalY + 1, {
      font: `bold 17px ${FONT.body}`,
      color: '#bfe3ff',
      align: 'left',
    });
  }
}

function drawDeck(ctx, view, who) {
  const at = who === FOE ? LAYOUT.foeDeck : LAYOUT.youDeck;
  const count = view.duel.players[who].deck.length;
  const suit = who === FOE ? SUITS.tide : SUITS.ember;
  for (let i = 2; i >= 0; i -= 1) {
    drawCardBack(ctx, {
      x: at.x - BACK_CARD.w / 2 + i * 2.5,
      y: at.y - BACK_CARD.h / 2 - i * 2.5,
      w: BACK_CARD.w,
      h: BACK_CARD.h,
      rot: 0,
    }, suit.glyph, suit.color);
  }
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, at.x - 26, at.y + BACK_CARD.h / 2 + 4, 52, 24, 12);
  ctx.fill();
  text(ctx, `${count}`, at.x, at.y + BACK_CARD.h / 2 + 16.5, {
    font: `bold 16px ${FONT.body}`,
    color: PALETTE.ink,
  });
}

function drawEndTurn(ctx, view) {
  const r = endTurnRect();
  const mine = view.duel.active === YOU && view.screen === 'play' && !view.duel.winner;
  const hover = view.hoverButton === 'end';
  ctx.save();
  if (mine) {
    ctx.shadowColor = 'rgba(232,184,75,0.8)';
    ctx.shadowBlur = hover ? 26 : 14 + Math.sin(view.time * 4) * 5;
  }
  const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  if (mine) {
    grad.addColorStop(0, hover ? '#f2c95c' : '#e8b84b');
    grad.addColorStop(1, '#b9832a');
  } else {
    grad.addColorStop(0, '#33465e');
    grad.addColorStop(1, '#22334a');
  }
  roundRect(ctx, r.x, r.y, r.w, r.h, 16);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = mine ? '#ffe9a8' : 'rgba(185,196,212,0.4)';
  roundRect(ctx, r.x, r.y, r.w, r.h, 16);
  ctx.stroke();
  text(ctx, view.duel.winner ? 'DUEL OVER' : mine ? 'END TURN' : 'TIDE WITCH…', r.x + r.w / 2, r.y + r.h / 2 + 1, {
    font: `bold 23px ${FONT.display}`,
    color: mine ? '#3a2703' : PALETTE.inkDim,
    shadow: mine,
  });
}

function drawBanner(ctx, view) {
  if (!view.banner) return;
  const { text: label, sub, t } = view.banner;
  const life = 1.15;
  const p = Math.min(1, t / life);
  const alpha = p < 0.15 ? p / 0.15 : p > 0.75 ? (1 - p) / 0.25 : 1;
  const scale = 0.85 + 0.15 * Math.min(1, t / 0.22);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(STAGE.width / 2, LAYOUT.bannerY);
  ctx.scale(scale, scale);
  const grad = ctx.createLinearGradient(-430, 0, 430, 0);
  grad.addColorStop(0, 'rgba(8,18,32,0)');
  grad.addColorStop(0.18, 'rgba(8,18,32,0.88)');
  grad.addColorStop(0.82, 'rgba(8,18,32,0.88)');
  grad.addColorStop(1, 'rgba(8,18,32,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-430, -46, 860, sub ? 104 : 92);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-430, -46, 860, 2);
  ctx.fillRect(-430, sub ? 56 : 44, 860, 2);
  text(ctx, label, 0, sub ? -12 : 0, {
    font: `bold 52px ${FONT.display}`,
    color: PALETTE.goldBright,
  });
  if (sub) {
    text(ctx, sub, 0, 32, { font: `19px ${FONT.body}`, color: PALETTE.ink });
  }
  ctx.restore();
}

function drawFloaters(ctx, view) {
  for (const f of view.floaters) {
    const p = f.t / f.life;
    const y = f.y - p * 64;
    ctx.save();
    ctx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1;
    const size = f.big ? 40 : 30;
    text(ctx, f.text, f.x, y, {
      font: `bold ${size}px ${FONT.body}`,
      color: f.color,
    });
    ctx.restore();
  }
}

function drawParticles(ctx, view) {
  for (const p of view.particles) {
    const k = 1 - p.t / p.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, k);
    ctx.fillStyle = p.color;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.shape === 'shard') ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawTargetArrow(ctx, view) {
  if (!view.targeting || !view.mouse) return;
  const from = view.targeting.from;
  const to = view.mouse;
  ctx.save();
  ctx.strokeStyle = '#ff5a5a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -view.time * 60;
  ctx.shadowColor = 'rgba(255,90,90,0.8)';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo((from.x + to.x) / 2, Math.min(from.y, to.y) - 90, to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const angle = Math.atan2(to.y - (Math.min(from.y, to.y) - 90), to.x - (from.x + to.x) / 2);
  ctx.translate(to.x, to.y);
  ctx.rotate(angle);
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, view) {
  const duel = view.duel;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 18, 16, 238, 74, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,184,75,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, `Turn ${Math.max(1, duel.turn)}`, 38, 40, {
    font: `bold 24px ${FONT.display}`,
    color: PALETTE.goldBright,
    align: 'left',
  });
  text(ctx, `Score ${view.score}`, 38, 70, {
    font: `bold 19px ${FONT.body}`,
    color: PALETTE.ink,
    align: 'left',
  });
  text(ctx, view.muted ? 'Sound off (M)' : 'Sound on (M)', 236, 40, {
    font: `14px ${FONT.body}`,
    color: PALETTE.inkDim,
    align: 'right',
  });

  // Hint toast above the hand.
  if (view.hint) {
    ctx.font = `bold 18px ${FONT.body}`;
    const w = ctx.measureText(view.hint).width + 40;
    ctx.fillStyle = 'rgba(8,18,32,0.9)';
    roundRect(ctx, 640 - w / 2, 534, w, 38, 19);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,184,75,0.7)';
    ctx.stroke();
    text(ctx, view.hint, 640, 554, { font: `bold 18px ${FONT.body}`, color: PALETTE.ink });
  }

  // Help line, bottom centre on its own pill.
  const help = 'Click a card to play it · click a glowing creature, then a target · 1–7 select · Enter ends turn · M sound';
  ctx.font = `14.5px ${FONT.body}`;
  const hw = ctx.measureText(help).width + 36;
  ctx.fillStyle = 'rgba(8,18,32,0.78)';
  roundRect(ctx, 640 - hw / 2, STAGE.height - 30, hw, 24, 12);
  ctx.fill();
  text(ctx, help, 640, STAGE.height - 17.5, { font: `14.5px ${FONT.body}`, color: PALETTE.inkDim });
}

// ---------- screens ----------

function drawTitle(ctx, view) {
  drawFelt(ctx, view.time, false);
  // Showcase fan of real cards under the title.
  const showcase = view.showcase;
  const center = (showcase.length - 1) / 2;
  showcase.forEach((card, i) => {
    const bob = Math.sin(view.time * 1.6 + i * 0.9) * 6;
    drawCardFace(ctx, card, {
      x: 640 + (i - center) * 148 - HAND_CARD.w / 2,
      y: 408 + Math.abs(i - center) * 16 + bob,
      w: HAND_CARD.w,
      h: HAND_CARD.h,
      rot: (i - center) * 0.09,
    }, {});
  });

  text(ctx, 'EMBER & TIDE', 640, 128, {
    font: `bold 92px ${FONT.display}`,
    color: PALETTE.goldBright,
  });
  ctx.save();
  ctx.shadowColor = SUITS.ember.color;
  ctx.shadowBlur = 26;
  drawGlyph(ctx, 'flame', 268, 122, 74, SUITS.ember.color);
  ctx.shadowColor = SUITS.tide.color;
  drawGlyph(ctx, 'wave', 1012, 122, 74, SUITS.tide.color);
  ctx.restore();
  text(ctx, 'A dueling card game — outwit the Tide Witch before your flame goes out', 640, 196, {
    font: `italic 23px ${FONT.display}`,
    color: PALETTE.ink,
  });

  const lines = [
    'Both heroes hold 30 life. Energy grows every turn — spend it on creatures and spells.',
    'Chain cards of one suit in a turn to Kindle them: +1/+1, or +1 to a spell.',
    'Swift strikes at once · Ward must be faced first · Drain heals your hero.',
  ];
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 640 - 470, 232, 940, 118, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,184,75,0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  lines.forEach((line, i) => {
    text(ctx, line, 640, 264 + i * 36, { font: `20px ${FONT.body}`, color: PALETTE.ink });
  });

  const pulse = 0.75 + Math.sin(view.time * 3.2) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to duel', 640, 648, {
    font: `bold 34px ${FONT.display}`,
    color: PALETTE.goldBright,
  });
  ctx.restore();
  text(ctx, 'Mouse and keyboard · 1–7 select a card · Enter ends your turn · M toggles sound', 640, 756, {
    font: `16px ${FONT.body}`,
    color: PALETTE.inkDim,
  });
}

function drawEndScreen(ctx, view) {
  const won = view.screen === 'win';
  ctx.fillStyle = won ? 'rgba(20,12,2,0.62)' : 'rgba(4,8,20,0.72)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  if (!won) {
    // Grey rain over the drowned table.
    ctx.save();
    ctx.strokeStyle = 'rgba(160,190,220,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 90; i += 1) {
      const x = seeded(23, i) * STAGE.width;
      const y = (seeded(29, i) * STAGE.height + view.time * 420) % STAGE.height;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 26);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawGlyph(ctx, won ? 'flame' : 'wave', 640, 168, 110, won ? SUITS.ember.color : SUITS.tide.color);
  text(ctx, won ? 'VICTORY' : 'DEFEAT', 640, 282, {
    font: `bold 96px ${FONT.display}`,
    color: won ? PALETTE.goldBright : '#9fb6cc',
  });
  text(ctx, won
    ? 'The Tide Witch retreats beneath the waves. Your flame still burns.'
    : 'The tide closes over your lantern. The Witch keeps the shore… this time.', 640, 348, {
    font: `italic 23px ${FONT.display}`,
    color: PALETTE.ink,
  });

  const duel = view.duel;
  const rows = [
    ['Turns', String(Math.max(1, duel.turn))],
    ['Damage dealt', String(duel.stats.damageDealt)],
    ['Creatures slain', String(duel.stats.creaturesSlain)],
    ['Cards played', String(duel.stats.cardsPlayed)],
    ['Life remaining', String(Math.max(0, duel.players[YOU].life))],
  ];
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 640 - 250, 392, 500, 252, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,184,75,0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  rows.forEach(([label, value], i) => {
    text(ctx, label, 640 - 210, 428 + i * 36, { font: `20px ${FONT.body}`, color: PALETTE.inkDim, align: 'left' });
    text(ctx, value, 640 + 210, 428 + i * 36, { font: `bold 22px ${FONT.body}`, color: PALETTE.ink, align: 'right' });
  });
  text(ctx, `SCORE  ${view.score}`, 640, 616, {
    font: `bold 36px ${FONT.display}`,
    color: PALETTE.goldBright,
  });
  const pulse = 0.75 + Math.sin(view.time * 3.2) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER to duel again', 640, 700, {
    font: `bold 30px ${FONT.display}`,
    color: PALETTE.ink,
  });
  ctx.restore();
}

// ---------- renderer ----------

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const display = new Map(); // uid -> {x, y, rot} animated position
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    scale = Math.min(canvas.width / STAGE.width, canvas.height / STAGE.height);
    offsetX = (canvas.width - STAGE.width * scale) / 2;
    offsetY = (canvas.height - STAGE.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function toStage(clientX, clientY) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    return {
      x: (clientX * dpr - offsetX) / scale,
      y: (clientY * dpr - offsetY) / scale,
    };
  }

  /** Lerp a card's drawn position toward its layout rect; returns the rect to draw. */
  function animated(rect, uid, dt, snap) {
    let pos = display.get(uid);
    if (!pos || snap) {
      pos = { x: rect.x, y: rect.y, rot: rect.rot ?? 0 };
      display.set(uid, pos);
    }
    const k = snap ? 1 : 1 - Math.exp(-dt * 11);
    pos.x += (rect.x - pos.x) * k;
    pos.y += (rect.y - pos.y) * k;
    pos.rot += ((rect.rot ?? 0) - pos.rot) * k;
    return { ...rect, x: pos.x, y: pos.y, rot: pos.rot };
  }

  function draw(view, dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.feltDark;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

    if (view.screen === 'title') {
      drawTitle(ctx, view);
      drawParticles(ctx, view);
      return;
    }

    drawFelt(ctx, view.time);
    const duel = view.duel;
    const snap = view.snap === true;

    // Opponent hand (backs) and decks.
    for (const rect of foeHandRects(view)) {
      drawCardBack(ctx, rect, 'wave', SUITS.tide.color);
    }
    drawDeck(ctx, view, FOE);
    drawDeck(ctx, view, YOU);

    // Board rows.
    for (const who of [FOE, YOU]) {
      for (const rect of boardRects(view, who)) {
        const card = rect.card;
        let drawRect = animated(rect, card.uid, dt, snap);
        if (view.lunge && view.lunge.uid === card.uid) {
          const p = Math.sin(Math.min(1, view.lunge.t / 0.42) * Math.PI);
          drawRect = {
            ...drawRect,
            x: drawRect.x + (view.lunge.tx - (rect.x + rect.w / 2)) * p * 0.72,
            y: drawRect.y + (view.lunge.ty - (rect.y + rect.h / 2)) * p * 0.72,
          };
        }
        const targetable = view.targeting?.targets.some((t) => t.uid === card.uid);
        const ready = who === YOU && card.ready && duel.active === YOU && !duel.winner;
        const opts = {
          sleeping: card.justPlayed,
          dim: who === YOU && duel.active === YOU && !card.ready && !card.justPlayed,
        };
        if (targetable) opts.outline = '#ff5a5a';
        else if (view.selectedUid === card.uid) opts.outline = '#ffffff';
        else if (ready) opts.outline = PALETTE.goldBright;
        if (targetable || ready || view.selectedUid === card.uid) {
          opts.glow = targetable ? 'rgba(255,90,90,0.8)' : 'rgba(255,217,122,0.85)';
        }
        drawCardFace(ctx, card, drawRect, opts);
        if (ready) {
          text(ctx, 'READY', drawRect.x + drawRect.w / 2, drawRect.y - 12, {
            font: `bold 13px ${FONT.body}`,
            color: PALETTE.goldBright,
          });
        }
      }
    }

    drawHero(ctx, view, FOE);
    drawHero(ctx, view, YOU);
    // A targetable hero gets a red ring.
    if (view.targeting?.targets.some((t) => t.hero)) {
      const hero = view.targeting.targets.find((t) => t.hero).hero;
      const rect = heroRect(hero);
      ctx.save();
      ctx.strokeStyle = '#ff5a5a';
      ctx.lineWidth = 4;
      ctx.shadowColor = 'rgba(255,90,90,0.9)';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(rect.cx, rect.cy, rect.r + 7 + Math.sin(view.time * 6) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Player hand, left to right so the hovered card can overlap neighbours.
    const hand = handRects(view);
    const ordered = [...hand].sort((a, b) => (a.lifted ? 1 : 0) - (b.lifted ? 1 : 0));
    for (const rect of ordered) {
      const card = rect.card;
      const drawRect = animated(rect, card.uid, dt, snap);
      const affordable = duel.players[YOU].mana >= card.cost && duel.active === YOU;
      drawCardFace(ctx, card, drawRect, {
        dim: duel.active === YOU && !affordable,
        costRed: duel.active === YOU && !affordable,
        outline: view.selectedUid === card.uid ? '#ffffff' : undefined,
        glow: rect.lifted && affordable ? 'rgba(255,217,122,0.8)' : undefined,
      });
    }

    drawEndTurn(ctx, view);
    drawHud(ctx, view);
    drawTargetArrow(ctx, view);
    drawParticles(ctx, view);
    drawFloaters(ctx, view);
    drawBanner(ctx, view);

    if (view.screen === 'win' || view.screen === 'loss') {
      drawEndScreen(ctx, view);
      drawParticles(ctx, view);
    }
  }

  return { draw, toStage, resize };
}
