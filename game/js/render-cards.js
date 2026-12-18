// Ember Court — building card faces: house glyphs (shape + colour), original
// silhouette motifs drawn as inline SVG, cost gems, and stat badges.

import { HOUSES } from './houses-and-cards.js';

const GLYPH_PATHS = {
  ember: '<path d="M20 2 L37 35 L3 35 Z" fill="var(--house-soft)" stroke="rgba(10,4,14,0.8)" stroke-width="2.4"/><path d="M20 15 L28 31 L12 31 Z" fill="var(--house-deep)"/>',
  tide: '<path d="M20 2 C26 12 34 19 34 27 a14 12 0 1 1 -28 0 C6 19 14 12 20 2 Z" fill="var(--house-soft)" stroke="rgba(10,4,14,0.8)" stroke-width="2.4"/><circle cx="15" cy="27" r="3.4" fill="var(--house-deep)"/>',
  thorn: '<path d="M35 5 C19 7 8 18 6 35 C23 33 34 22 35 5 Z" fill="var(--house-soft)" stroke="rgba(10,4,14,0.8)" stroke-width="2.4"/><path d="M9 32 C16 22 24 14 33 8" fill="none" stroke="var(--house-deep)" stroke-width="2.6"/>',
  star: '<path d="M20 2 L35 20 L20 38 L5 20 Z" fill="var(--house-soft)" stroke="rgba(10,4,14,0.8)" stroke-width="2.4"/><path d="M20 11 L27 20 L20 29 L13 20 Z" fill="var(--house-deep)"/>',
};

export function houseGlyphSvg(house) {
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${GLYPH_PATHS[house]}</svg>`;
}

// Silhouette motifs, one per card-art key, in a 120x84 viewBox.
const INK = 'rgba(22,9,20,0.88)';
const MOTIFS = {
  imp: `<polygon points="38,30 30,8 50,22" fill="${INK}"/><polygon points="82,30 90,8 70,22" fill="${INK}"/><circle cx="60" cy="44" r="24" fill="${INK}"/><polygon points="84,58 104,72 82,72" fill="${INK}"/><circle cx="51" cy="40" r="3.6" fill="#ffd9a0"/><circle cx="69" cy="40" r="3.6" fill="#ffd9a0"/>`,
  hound: `<ellipse cx="56" cy="52" rx="34" ry="17" fill="${INK}"/><circle cx="92" cy="38" r="15" fill="${INK}"/><polygon points="84,28 76,8 96,20" fill="${INK}"/><rect x="34" y="62" width="8" height="18" fill="${INK}"/><rect x="72" y="62" width="8" height="18" fill="${INK}"/><polygon points="24,46 4,30 16,58" fill="${INK}"/><circle cx="97" cy="35" r="3" fill="#ffd9a0"/>`,
  knight: `<polygon points="60,6 74,26 46,26" fill="${INK}"/><rect x="46" y="24" width="28" height="26" rx="6" fill="${INK}"/><path d="M38 44 L82 44 L82 62 C82 74 70 80 60 84 C50 80 38 74 38 62 Z" fill="${INK}"/><polygon points="86,80 108,14 114,18 94,82" fill="${INK}"/><rect x="52" y="33" width="16" height="4" fill="#ffd9a0"/>`,
  burst: `<polygon points="60,4 70,30 98,16 78,38 108,42 80,52 100,72 72,60 66,84 54,60 26,74 42,52 12,44 42,38 24,16 50,30" fill="${INK}"/><circle cx="60" cy="45" r="11" fill="#ffe9b8"/>`,
  storm: `<ellipse cx="46" cy="30" rx="30" ry="16" fill="${INK}"/><ellipse cx="76" cy="26" rx="26" ry="15" fill="${INK}"/><polygon points="64,38 44,70 58,70 48,86 78,54 63,54 76,38" fill="#ffe9b8"/>`,
  sprite: `<ellipse cx="34" cy="36" rx="22" ry="10" fill="${INK}" opacity="0.65" transform="rotate(-24 34 36)"/><ellipse cx="86" cy="36" rx="22" ry="10" fill="${INK}" opacity="0.65" transform="rotate(24 86 36)"/><path d="M60 12 C68 26 76 34 76 48 a16 16 0 1 1 -32 0 C44 34 52 26 60 12 Z" fill="${INK}"/><circle cx="54" cy="46" r="3" fill="#cfe8ff"/><circle cx="66" cy="46" r="3" fill="#cfe8ff"/>`,
  turtle: `<path d="M18 66 C18 38 38 22 60 22 C82 22 102 38 102 66 Z" fill="${INK}"/><circle cx="106" cy="58" r="10" fill="${INK}"/><ellipse cx="36" cy="72" rx="13" ry="6" fill="${INK}"/><ellipse cx="84" cy="72" rx="13" ry="6" fill="${INK}"/><path d="M34 58 C44 40 76 40 86 58" fill="none" stroke="#b5e3a8" stroke-width="4"/>`,
  rider: `<path d="M4 66 C24 44 40 78 60 58 C80 38 96 70 116 52 L116 84 L4 84 Z" fill="${INK}"/><circle cx="62" cy="26" r="9" fill="${INK}"/><polygon points="62,34 46,58 78,58" fill="${INK}"/><polygon points="70,20 96,8 78,30" fill="${INK}"/>`,
  wave: `<path d="M0 52 C20 30 34 62 54 44 C74 26 88 56 120 36 L120 84 L0 84 Z" fill="${INK}"/><path d="M0 66 C22 50 38 74 58 60 C78 46 94 68 120 54 L120 84 L0 84 Z" fill="${INK}" opacity="0.6"/><circle cx="92" cy="20" r="8" fill="#eaf6ff"/>`,
  rain: `<ellipse cx="48" cy="26" rx="30" ry="15" fill="${INK}"/><ellipse cx="78" cy="22" rx="24" ry="14" fill="${INK}"/><g stroke="#eaf6ff" stroke-width="5" stroke-linecap="round"><line x1="34" y1="48" x2="28" y2="66"/><line x1="58" y1="50" x2="52" y2="70"/><line x1="82" y1="48" x2="76" y2="66"/></g>`,
  pup: `<circle cx="58" cy="50" r="27" fill="${INK}"/><polygon points="36,34 28,10 50,26" fill="${INK}"/><polygon points="80,34 88,10 66,26" fill="${INK}"/><polygon points="58,24 50,4 68,16" fill="${INK}"/><circle cx="49" cy="47" r="3.4" fill="#b5e3a8"/><circle cx="67" cy="47" r="3.4" fill="#b5e3a8"/><ellipse cx="58" cy="60" rx="7" ry="5" fill="#b5e3a8"/>`,
  stalker: `<path d="M34 84 C30 54 44 40 38 14" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M86 84 C90 54 76 40 82 14" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M60 84 C58 58 62 44 60 24" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><circle cx="52" cy="34" r="3.6" fill="#d8ffb0"/><circle cx="68" cy="34" r="3.6" fill="#d8ffb0"/>`,
  golem: `<rect x="38" y="30" width="44" height="46" rx="8" fill="${INK}"/><rect x="48" y="10" width="24" height="22" rx="5" fill="${INK}"/><rect x="16" y="36" width="18" height="38" rx="8" fill="${INK}"/><rect x="86" y="36" width="18" height="38" rx="8" fill="${INK}"/><polygon points="48,10 42,-2 58,6" fill="${INK}"/><polygon points="72,10 78,-2 62,6" fill="${INK}"/><circle cx="54" cy="20" r="3" fill="#b5e3a8"/><circle cx="66" cy="20" r="3" fill="#b5e3a8"/>`,
  armor: `<rect x="54" y="44" width="12" height="38" fill="${INK}"/><circle cx="60" cy="30" r="26" fill="${INK}"/><circle cx="36" cy="42" r="16" fill="${INK}"/><circle cx="84" cy="42" r="16" fill="${INK}"/><path d="M44 62 L76 62 L76 72 C76 80 68 84 60 86 C52 84 44 80 44 72 Z" fill="#b5e3a8"/>`,
  growth: `<path d="M60 84 C60 62 60 48 60 34" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M60 44 C44 44 32 34 30 16 C48 18 58 28 60 44 Z" fill="${INK}"/><path d="M60 36 C76 36 88 26 90 8 C72 10 62 20 60 36 Z" fill="${INK}"/><ellipse cx="60" cy="82" rx="30" ry="6" fill="${INK}"/>`,
  moth: `<ellipse cx="34" cy="40" rx="28" ry="17" fill="${INK}" transform="rotate(-28 34 40)"/><ellipse cx="86" cy="40" rx="28" ry="17" fill="${INK}" transform="rotate(28 86 40)"/><ellipse cx="38" cy="64" rx="20" ry="12" fill="${INK}" opacity="0.75" transform="rotate(24 38 64)"/><ellipse cx="82" cy="64" rx="20" ry="12" fill="${INK}" opacity="0.75" transform="rotate(-24 82 64)"/><rect x="54" y="26" width="12" height="44" rx="6" fill="${INK}"/><circle cx="60" cy="22" r="8" fill="${INK}"/>`,
  dancer: `<circle cx="88" cy="18" r="11" fill="${INK}"/><polygon points="80,24 34,58 50,62 84,34" fill="${INK}" opacity="0.75"/><polygon points="84,30 48,78 62,76 88,40" fill="${INK}" opacity="0.5"/><circle cx="52" cy="34" r="8" fill="${INK}"/><polygon points="52,42 36,74 68,74" fill="${INK}"/><polygon points="58,48 84,38 62,58" fill="${INK}"/><circle cx="52" cy="58" r="5" fill="#ffd166"/>`,
  priest: `<polygon points="60,6 84,44 36,44" fill="${INK}"/><path d="M42 42 L78 42 L88 84 L32 84 Z" fill="${INK}"/><circle cx="60" cy="32" r="9" fill="#0e0614"/><circle cx="54" cy="31" r="2.4" fill="#ffd166"/><circle cx="66" cy="31" r="2.4" fill="#ffd166"/><circle cx="60" cy="60" r="8" fill="#ffd166"/>`,
  starfall: `<polygon points="66,6 74,30 100,30 79,46 87,72 66,56 45,72 53,46 32,30 58,30" fill="${INK}"/><g stroke="#ffe9b8" stroke-width="4" stroke-linecap="round"><line x1="26" y1="14" x2="40" y2="30"/><line x1="96" y1="8" x2="88" y2="26"/></g>`,
  moon: `<path d="M78 8 C52 14 38 34 42 56 C45 74 60 84 78 86 C58 92 34 80 28 56 C22 32 40 10 78 8 Z" fill="${INK}"/><polygon points="92,18 96,30 108,30 98,38 102,50 92,42 82,50 86,38 76,30 88,30" fill="#ffd166"/>`,
};

function hashCode(text) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function artSvg(def) {
  const seed = hashCode(def.id);
  let sparkles = '';
  for (let i = 0; i < 7; i++) {
    const x = 8 + ((seed >> (i * 3)) % 104);
    const y = 6 + ((seed >> (i * 2 + 1)) % 66);
    sparkles += `<circle cx="${x}" cy="${y}" r="${1.4 + (i % 3) * 0.7}" fill="rgba(255,246,220,0.75)"/>`;
  }
  return `<svg viewBox="0 0 120 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `<g opacity="0.3" transform="translate(38,14) scale(1.15)">${GLYPH_PATHS[def.house]}</g>`
    + sparkles
    + `<ellipse cx="60" cy="80" rx="46" ry="7" fill="rgba(16,6,18,0.45)"/>`
    + (MOTIFS[def.art] || MOTIFS.burst)
    + '</svg>';
}

const TAG_LABELS = { swift: 'SWIFT', guard: 'GUARD', drain: 'DRAIN', shield: 'SHIELD', growth: 'GROWTH', 'draw-on-play': 'DRAWS' };

// Build one card face. opts: variant, creature (live board state), classes.
export function buildCardElement(def, opts = {}) {
  const el = document.createElement('div');
  const variant = opts.variant || 'hand';
  el.className = `card ${variant}-card house-${def.house}` + (opts.extraClass ? ' ' + opts.extraClass : '');
  if (opts.uid !== undefined) el.dataset.uid = String(opts.uid);
  if (opts.handIndex !== undefined) el.dataset.handIndex = String(opts.handIndex);
  if (opts.slot !== undefined) el.dataset.slot = String(opts.slot);
  if (opts.side) el.dataset.side = opts.side;
  el.title = `${def.name} — ${def.text}`;

  const creature = opts.creature || null;
  const atk = creature ? creature.atk + creature.tempAtk : def.atk;
  const hp = creature ? creature.hp : def.hp;

  const cost = document.createElement('div');
  cost.className = 'cost-gem';
  cost.textContent = String(def.cost);
  el.appendChild(cost);

  const name = document.createElement('div');
  name.className = 'card-name';
  name.textContent = def.name;
  el.appendChild(name);

  const mark = document.createElement('div');
  mark.className = 'house-mark';
  mark.innerHTML = houseGlyphSvg(def.house);
  el.appendChild(mark);

  const art = document.createElement('div');
  art.className = 'card-art';
  art.innerHTML = artSvg(def);
  el.appendChild(art);

  const kind = document.createElement('div');
  kind.className = 'card-kind';
  kind.textContent = `${HOUSES[def.house].name.toUpperCase()} ${def.type.toUpperCase()}`;
  el.appendChild(kind);

  const text = document.createElement('div');
  text.className = 'card-text';
  text.textContent = def.text;
  el.appendChild(text);

  if (def.type === 'spell') {
    const sigil = document.createElement('div');
    sigil.className = 'spell-sigil';
    sigil.innerHTML = houseGlyphSvg(def.house);
    el.appendChild(sigil);
  }

  if (def.type === 'creature') {
    const tags = def.tags.map((t) => TAG_LABELS[t]).filter(Boolean);
    if (tags.length > 0 && variant !== 'hand') {
      const row = document.createElement('div');
      row.className = 'tag-row';
      for (const label of tags) {
        const chip = document.createElement('span');
        chip.className = 'tag';
        chip.textContent = label;
        row.appendChild(chip);
      }
      el.appendChild(row);
    }
    if (creature && creature.shieldUp) {
      const badge = document.createElement('div');
      badge.className = 'shield-badge';
      badge.textContent = '⛨';
      badge.title = 'Shield ready';
      el.appendChild(badge);
    }
    const atkEl = document.createElement('div');
    atkEl.className = 'stat stat-atk' + (creature && atk > def.atk ? ' buffed' : '');
    atkEl.innerHTML = `<span class="stat-glyph">⚔</span>${atk}`;
    el.appendChild(atkEl);

    const hpEl = document.createElement('div');
    hpEl.className = 'stat stat-hp' + (creature && hp < creature.maxHp ? ' wounded' : '');
    hpEl.innerHTML = `<span class="stat-glyph">♥</span>${hp}`;
    el.appendChild(hpEl);
  }
  return el;
}

export function buildCardBack() {
  const el = document.createElement('div');
  el.className = 'card-back';
  return el;
}
