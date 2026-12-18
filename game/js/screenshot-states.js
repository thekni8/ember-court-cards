// Ember Court — deterministic ?shot=cover|title|win|loss states for real
// browser screenshots. Each state is arranged through the game's own state
// functions (newDuel, summonCreature, computeIntent), never a mock page.

import { makeCardInstance } from './deck-building.js';
import { logEvent, newDuel, summonCreature } from './duel-state.js';
import { computeIntent } from './warden-ai.js';

function setHand(side, cardIds) {
  side.hand = cardIds.map((id) => makeCardInstance(id));
}

function setPiles(side, deckCount, ashesCount) {
  side.deck = side.deck.slice(0, deckCount);
  side.discard = Array.from({ length: ashesCount }, () => makeCardInstance('ash-hound'));
}

function place(state, side, cardId, tweak = {}) {
  const creature = summonCreature(state, side, makeCardInstance(cardId));
  if (tweak.hp !== undefined) creature.hp = tweak.hp;
  if (tweak.atkBonus) creature.atk += tweak.atkBonus;
  if (tweak.maxHp !== undefined) creature.maxHp = tweak.maxHp;
  creature.ready = Boolean(tweak.ready);
  creature.exhausted = Boolean(tweak.exhausted);
  if (tweak.shieldUp !== undefined) creature.shieldUp = tweak.shieldUp;
  return creature;
}

function finish(state) {
  state.justDrawnUids.clear();
  state.justPlayedUids.clear();
  state.fx.length = 0;
  return state;
}

// A rich mid-duel moment: both boards full, both hands visible, Guard up,
// two of your creatures ready to strike, intent declared.
function coverState(seed, session) {
  const state = newDuel(seed);
  state.phase = 'player';
  state.round = 5;
  state.player.life = 24;
  state.warden.life = 18;
  state.player.maxEnergy = 5;
  state.player.energy = 3;
  state.warden.maxEnergy = 5;
  state.warden.energy = 0;

  place(state, state.warden, 'pyre-knight', { ready: true });
  place(state, state.warden, 'bramble-pup', { ready: true });
  place(state, state.warden, 'comet-dancer', { exhausted: true, hp: 1 });
  place(state, state.player, 'vine-stalker', { ready: true, atkBonus: 1, hp: 5, maxHp: 5 });
  place(state, state.player, 'wave-rider', { ready: true });
  place(state, state.player, 'star-moth', { exhausted: true });

  setHand(state.player, ['tide-sprite', 'ember-blast', 'ash-hound', 'void-priest', 'thorn-golem']);
  setHand(state.warden, ['cinder-imp', 'ember-blast', 'comet-dancer', 'star-moth', 'ash-hound']);
  setPiles(state.player, 12, 4);
  setPiles(state.warden, 11, 5);

  state.housesPlayed.player = ['tide'];
  logEvent(state, 'Wave Rider strikes Ash Warden for 3.');
  logEvent(state, 'TIDE RESONANCE — creatures +1 attack, draw a card.', 'log-resonance');
  logEvent(state, 'Your move — break the Guard or burn the Warden?');
  state.intent = computeIntent(state);
  session.crowns = 2; session.bestRound = 6; session.duels = 3; session.wins = 2;
  return finish(state);
}

function titleState(seed, session) {
  const state = newDuel(seed);
  state.phase = 'title';
  state.round = 1;
  state.player.maxEnergy = 1;
  state.player.energy = 1;
  setPiles(state.player, 19, 0);
  setPiles(state.warden, 19, 0);
  session.crowns = 1; session.bestRound = 7; session.duels = 2; session.wins = 1;
  return finish(state);
}

function winState(seed, session) {
  const state = newDuel(seed);
  state.phase = 'over';
  state.winner = 'player';
  state.round = 7;
  state.player.life = 14;
  state.warden.life = 0;
  state.player.maxEnergy = 7;
  state.player.energy = 2;
  place(state, state.warden, 'ash-hound', { exhausted: true, hp: 1 });
  place(state, state.player, 'pyre-knight', { exhausted: true });
  place(state, state.player, 'vine-stalker', { ready: true, atkBonus: 2, hp: 6, maxHp: 6 });
  place(state, state.player, 'comet-dancer', { exhausted: true });
  setHand(state.player, ['ember-blast', 'undertow', 'star-moth']);
  setHand(state.warden, ['cinder-imp', 'starfall']);
  setPiles(state.player, 8, 9);
  setPiles(state.warden, 7, 10);
  state.stats.damageDealt = 31;
  state.stats.cardsPlayed = 14;
  logEvent(state, 'Pyre Knight strikes Ash Warden for 5.');
  logEvent(state, 'The Ash Warden falls!');
  session.crowns = 3; session.bestRound = 6; session.duels = 4; session.wins = 3;
  return finish(state);
}

function lossState(seed, session) {
  const state = newDuel(seed);
  state.phase = 'over';
  state.winner = 'warden';
  state.round = 8;
  state.player.life = 0;
  state.warden.life = 9;
  state.player.maxEnergy = 8;
  state.player.energy = 0;
  place(state, state.warden, 'pyre-knight', { exhausted: true });
  place(state, state.warden, 'void-priest', { exhausted: true, hp: 4 });
  place(state, state.warden, 'comet-dancer', { exhausted: true });
  place(state, state.player, 'mist-turtle', { ready: true, hp: 3, shieldUp: false });
  setHand(state.player, ['healing-rain', 'bramble-pup']);
  setHand(state.warden, ['ember-blast', 'cinder-imp', 'star-moth']);
  setPiles(state.player, 6, 11);
  setPiles(state.warden, 5, 9);
  state.stats.damageDealt = 21;
  state.stats.cardsPlayed = 12;
  logEvent(state, 'Comet Dancer strikes You for 4.');
  logEvent(state, 'You fall to the Warden.');
  session.crowns = 2; session.bestRound = 6; session.duels = 4; session.wins = 2;
  return finish(state);
}

export function setupShotState(kind, seed, session) {
  if (kind === 'cover') return coverState(seed, session);
  if (kind === 'title') return titleState(seed, session);
  if (kind === 'win') return winState(seed, session);
  if (kind === 'loss') return lossState(seed, session);
  return null;
}
