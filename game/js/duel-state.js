// Ember Court — duel state: sides, decks in play, turns, drawing, fatigue.
// Pure rules bookkeeping; combat.js resolves damage, main-input.js drives it.

import { HOUSES, cardDef, hasTag } from './houses-and-cards.js';
import { PLAYER_RECIPE, WARDEN_RECIPE, buildDeck, makeRng } from './deck-building.js';

export const START_LIFE = 30;
export const HAND_CAP = 8;
export const BOARD_SLOTS = 3;
export const ENERGY_CAP = 8;
export const OPENING_HAND = 5;

function makeSide(key, name, recipe, rng) {
  return {
    key, name,
    life: START_LIFE, maxLife: START_LIFE,
    energy: 0, maxEnergy: 0,
    deck: buildDeck(recipe, rng),
    hand: [], board: [null, null, null], discard: [],
    fatigue: 0,
  };
}

export function newDuel(seed) {
  const rng = makeRng(seed);
  const state = {
    rng,
    round: 1,
    phase: 'title', // title | player | warden | over
    winner: null,
    player: makeSide('player', 'You', PLAYER_RECIPE, rng),
    warden: makeSide('warden', 'Ash Warden', WARDEN_RECIPE, rng),
    housesPlayed: { player: [], warden: [] },
    resonanceUsed: { player: false, warden: false },
    intent: '',
    log: [],
    fx: [], // sound/floater cues for the presentation layer to drain
    stats: { damageDealt: 0, cardsPlayed: 0 },
    selectedAttackerUid: null,
    targetingSpellUid: null,
    justDrawnUids: new Set(),
    justPlayedUids: new Set(),
    conceded: false,
  };
  for (let i = 0; i < OPENING_HAND; i++) {
    state.player.hand.push(state.player.deck.pop());
    state.warden.hand.push(state.warden.deck.pop());
  }
  return state;
}

export function sideOf(state, key) {
  return key === 'player' ? state.player : state.warden;
}

export function foeOf(state, key) {
  return key === 'player' ? state.warden : state.player;
}

export function logEvent(state, text, cls) {
  state.log.push({ text, cls: cls || '' });
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function boardCreatures(side) {
  return side.board.filter(Boolean);
}

export function freeSlot(side) {
  return side.board.indexOf(null);
}

export function creatureAtk(creature) {
  return creature.atk + creature.tempAtk;
}

export function summonCreature(state, side, cardInstance) {
  const def = cardDef(cardInstance.cardId);
  const slot = freeSlot(side);
  if (slot < 0) return null;
  const creature = {
    uid: cardInstance.uid,
    cardId: def.id,
    atk: def.atk, hp: def.hp, maxHp: def.hp,
    tempAtk: 0,
    shieldUp: hasTag(def, 'shield'),
    ready: hasTag(def, 'swift'),
    exhausted: false,
    summonedRound: state.round,
  };
  side.board[slot] = creature;
  state.justPlayedUids.add(creature.uid);
  return creature;
}

// Draw n cards; overdraw past the hand cap burns, an empty deck fatigues.
export function drawCards(state, side, count) {
  for (let i = 0; i < count; i++) {
    if (state.phase === 'over') return;
    if (side.deck.length === 0) {
      side.fatigue += 1;
      side.life -= side.fatigue;
      logEvent(state, `${side.name} has no cards left — fatigue ${side.fatigue}!`);
      state.fx.push({ kind: 'face', side: side.key, amount: -side.fatigue });
      checkDuelEnd(state);
      continue;
    }
    const card = side.deck.pop();
    if (side.hand.length >= HAND_CAP) {
      side.discard.push(card);
      logEvent(state, `${side.name}'s hand is full — ${cardDef(card.cardId).name} burns.`);
      state.fx.push({ kind: 'burn', side: side.key, name: cardDef(card.cardId).name });
    } else {
      side.hand.push(card);
      if (side.key === 'player') state.justDrawnUids.add(card.uid);
      state.fx.push({ kind: 'draw', side: side.key });
    }
  }
}

// Start-of-turn upkeep for one side: energy refill, creatures ready up,
// Growth ticks, then the turn draw (skipped on the player's first turn).
export function startSideTurn(state, key, options) {
  const side = sideOf(state, key);
  side.maxEnergy = Math.min(state.round, ENERGY_CAP);
  side.energy = side.maxEnergy;
  state.housesPlayed[key] = [];
  state.resonanceUsed[key] = false;
  for (const creature of boardCreatures(side)) {
    creature.ready = true;
    creature.exhausted = false;
    if (hasTag(cardDef(creature.cardId), 'growth')) {
      creature.atk += 1; creature.hp += 1; creature.maxHp += 1;
      logEvent(state, `${cardDef(creature.cardId).name} grows to ${creatureAtk(creature)}/${creature.hp}.`);
    }
  }
  if (!options || options.draw !== false) drawCards(state, side, 1);
}

// End-of-turn cleanup: Resonance attack bonus fades.
export function endSideTurn(state, key) {
  for (const creature of boardCreatures(sideOf(state, key))) creature.tempAtk = 0;
}

// Record a played card's house; report Resonance / Clash triggers.
// Resonance: second card of a house already played this turn (once per turn).
// Clash: house opposite the previous card played this turn.
export function noteHousePlayed(state, key, house) {
  const played = state.housesPlayed[key];
  const previous = played[played.length - 1];
  const clash = previous !== undefined && HOUSES[previous].opposite === house;
  let resonance = null;
  if (!state.resonanceUsed[key] && played.includes(house)) {
    resonance = house;
    state.resonanceUsed[key] = true;
  }
  played.push(house);
  return { resonance, clash };
}

export function checkDuelEnd(state) {
  if (state.phase === 'over') return true;
  if (state.warden.life <= 0 || state.player.life <= 0) {
    state.phase = 'over';
    state.winner = state.warden.life <= 0 && state.player.life > 0 ? 'player' : 'warden';
    if (state.warden.life <= 0 && state.player.life <= 0) state.winner = 'warden';
    state.selectedAttackerUid = null;
    state.targetingSpellUid = null;
    logEvent(state, state.winner === 'player' ? 'The Ash Warden falls!' : 'You fall to the Warden.');
    state.fx.push({ kind: state.winner === 'player' ? 'victory' : 'defeat' });
    return true;
  }
  return false;
}
