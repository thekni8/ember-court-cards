// Ember Court — seeded randomness and the two 24-card deck recipes.
// The player deck mixes all four houses; the Warden leans Ember + Star.

import { cardDef } from './houses-and-cards.js';

// Small deterministic PRNG (mulberry32) so ?seed= duels and screenshots repeat.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// [cardId, copies] — each recipe totals 24 cards.
export const PLAYER_RECIPE = [
  ['cinder-imp', 2], ['ash-hound', 2], ['ember-blast', 1],
  ['tide-sprite', 2], ['wave-rider', 2], ['undertow', 1], ['healing-rain', 1], ['mist-turtle', 1],
  ['bramble-pup', 2], ['vine-stalker', 2], ['bark-armor', 1], ['thorn-golem', 1],
  ['star-moth', 2], ['comet-dancer', 2], ['starfall', 1], ['void-priest', 1],
];

export const WARDEN_RECIPE = [
  ['cinder-imp', 3], ['ash-hound', 3], ['pyre-knight', 2], ['ember-blast', 2], ['firestorm', 1],
  ['star-moth', 2], ['comet-dancer', 2], ['void-priest', 2], ['starfall', 2], ['moon-siphon', 1],
  ['bramble-pup', 2], ['mist-turtle', 1], ['wave-rider', 1],
];

let nextUid = 1;

export function makeCardInstance(cardId) {
  cardDef(cardId); // validate
  return { uid: nextUid++, cardId };
}

export function buildDeck(recipe, rng) {
  const cards = [];
  for (const [cardId, copies] of recipe) {
    for (let i = 0; i < copies; i++) cards.push(makeCardInstance(cardId));
  }
  return shuffle(cards, rng);
}
