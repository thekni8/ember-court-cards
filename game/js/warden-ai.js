// Ember Court — the Ash Warden's brain: a readable policy plus the declared
// intent ribbon. The Warden plays its best affordable cards (chasing
// Resonance), removes your biggest threat, trades when favourable, hides
// behind Guard when behind, and goes for your face under lethal pressure.

import { HOUSES, cardDef, hasTag } from './houses-and-cards.js';
import { boardCreatures, creatureAtk, freeSlot } from './duel-state.js';
import { guardsOf, legalAttackTargets } from './combat.js';

function creatureValue(creature) {
  const def = cardDef(creature.cardId);
  let v = creatureAtk(creature) * 1.4 + creature.hp;
  if (hasTag(def, 'guard')) v += 2;
  if (hasTag(def, 'drain')) v += 1.5;
  if (hasTag(def, 'swift')) v += 1.2;
  if (creature.shieldUp) v += 1.5;
  return v;
}

// Best target + score for a Warden spell, or null to hold the card.
function spellPlan(state, def) {
  const warden = state.warden;
  const player = state.player;
  const spell = def.spell;
  const myCreatures = boardCreatures(warden);
  const foeCreatures = player.board
    .map((creature, slot) => ({ creature, slot }))
    .filter(({ creature }) => creature);

  if (spell.kind === 'blast' || spell.kind === 'blast-draw') {
    const guards = guardsOf(player);
    const pool = guards.length > 0 ? guards : foeCreatures;
    let best = null;
    for (const { creature, slot } of pool) {
      const kills = !creature.shieldUp && spell.amount >= creature.hp;
      const score = kills ? 7 + creatureValue(creature) : 2.5 + creatureAtk(creature) * 0.4;
      if (!best || score > best.score) {
        best = { score, target: { kind: 'creature', side: 'player', slot }, phrase: kills ? 'blast your strongest creature' : 'wound your creature' };
      }
    }
    const readyAtk = boardCreatures(warden).reduce((sum, c) => sum + creatureAtk(c), 0);
    const faceScore = player.life <= spell.amount + readyAtk ? 12 : player.life <= 9 ? 6.5 : 3.4;
    if (guards.length === 0 && (!best || faceScore > best.score)) {
      best = { score: faceScore, target: { kind: 'face', side: 'player' }, phrase: `burn your face for ${spell.amount}` };
    }
    return best;
  }
  if (spell.kind === 'firestorm') {
    if (foeCreatures.length === 0) return null;
    const kills = foeCreatures.filter(({ creature }) => !creature.shieldUp && creature.hp <= spell.amount).length;
    const score = foeCreatures.length * 3 + kills * 3;
    if (foeCreatures.length === 1 && kills === 0) return null;
    return { score, target: null, phrase: 'scorch your whole board' };
  }
  if (spell.kind === 'draw') {
    return { score: warden.hand.length <= 5 ? 6.2 : 3.2, target: null, phrase: 'draw fresh cards' };
  }
  if (spell.kind === 'heal') {
    if (warden.life > 23) return null;
    return { score: warden.life <= 14 ? 8 : 5.4, target: null, phrase: 'mend its wounds' };
  }
  if (spell.kind === 'buff') {
    if (myCreatures.length === 0) return null;
    let bestSlot = -1; let bestValue = -1;
    warden.board.forEach((creature, slot) => {
      if (creature && creatureValue(creature) > bestValue) { bestValue = creatureValue(creature); bestSlot = slot; }
    });
    return { score: 5.6, target: { kind: 'creature', side: 'warden', slot: bestSlot }, phrase: 'harden a creature' };
  }
  if (spell.kind === 'wild-growth') {
    if (myCreatures.length === 0) return null;
    return { score: myCreatures.length >= 2 ? 7.2 : 3.6, target: null, phrase: 'grow its whole board' };
  }
  if (spell.kind === 'siphon') {
    return { score: player.life <= 10 ? 9 : 6.4, target: null, phrase: `siphon ${spell.amount} life from you` };
  }
  return null;
}

// Score one candidate play from the Warden's hand right now.
function playPlan(state, handIndex) {
  const warden = state.warden;
  const def = cardDef(warden.hand[handIndex].cardId);
  if (def.cost > warden.energy) return null;
  let plan;
  if (def.type === 'creature') {
    if (freeSlot(warden) < 0) return null;
    let score = def.atk * 1.4 + def.hp + def.cost * 0.7;
    if (hasTag(def, 'guard')) score += warden.life <= 16 || boardCreatures(state.player).length >= 2 ? 3.2 : 1.4;
    if (hasTag(def, 'swift')) score += 1.6;
    if (hasTag(def, 'drain')) score += 1.5;
    if (hasTag(def, 'shield')) score += 1.2;
    if (hasTag(def, 'growth')) score += 1.2;
    if (hasTag(def, 'draw-on-play')) score += 2.2;
    const phrase = hasTag(def, 'guard') ? 'summon a Guard'
      : hasTag(def, 'swift') ? 'summon a swift striker'
      : `summon ${def.name}`;
    plan = { score, target: null, phrase };
  } else {
    plan = spellPlan(state, def);
    if (!plan) return null;
  }
  // Combo awareness: Resonance is worth chasing, Clash is a free spark.
  const played = state.housesPlayed.warden;
  if (!state.resonanceUsed.warden && played.includes(def.house)) plan.score += 2.6;
  const previous = played[played.length - 1];
  if (previous && HOUSES[previous].opposite === def.house) plan.score += 1.1;
  return { ...plan, handIndex, def };
}

export function bestWardenPlay(state) {
  let best = null;
  for (let i = 0; i < state.warden.hand.length; i++) {
    const plan = playPlan(state, i);
    if (plan && plan.score >= 3 && (!best || plan.score > best.score)) best = plan;
  }
  return best;
}

// One attack decision for the Warden, or null when nothing can swing.
export function nextWardenAttack(state) {
  const warden = state.warden;
  const player = state.player;
  const ready = warden.board
    .map((creature, slot) => ({ creature, slot }))
    .filter(({ creature }) => creature && creature.ready && !creature.exhausted);
  if (ready.length === 0) return null;
  const legal = legalAttackTargets(state, 'warden');
  const guardTargets = legal.filter((t) => t.kind === 'creature' && guardsOf(player).some((g) => g.slot === t.slot));

  if (guardTargets.length > 0) {
    const guardSlot = guardTargets[0].slot;
    const guard = player.board[guardSlot];
    const cleanKill = ready.find(({ creature }) => creatureAtk(creature) >= guard.hp && creature.hp > creatureAtk(guard));
    const chipper = ready.slice().sort((a, b) => creatureAtk(a.creature) - creatureAtk(b.creature))[0];
    const chosen = cleanKill || chipper;
    return { slot: chosen.slot, target: { kind: 'creature', side: 'player', slot: guardSlot } };
  }

  const totalAtk = ready.reduce((sum, { creature }) => sum + creatureAtk(creature), 0);
  const face = { kind: 'face', side: 'player' };
  if (totalAtk >= player.life) {
    const strongest = ready.slice().sort((a, b) => creatureAtk(b.creature) - creatureAtk(a.creature))[0];
    return { slot: strongest.slot, target: face };
  }

  // Favourable trade: kill something that matters and live, or trade up.
  let bestTrade = null;
  for (const { creature, slot } of ready) {
    for (const target of legal) {
      if (target.kind !== 'creature') continue;
      const defender = player.board[target.slot];
      const kills = !defender.shieldUp && creatureAtk(creature) >= defender.hp;
      const survives = creature.hp > creatureAtk(defender) || defender.shieldUp;
      if (kills && (survives || creatureValue(defender) > creatureValue(creature) + 1)) {
        const score = creatureValue(defender) - (survives ? 0 : creatureValue(creature) * 0.7);
        if (!bestTrade || score > bestTrade.score) bestTrade = { score, slot, target };
      }
    }
  }
  if (bestTrade) return { slot: bestTrade.slot, target: bestTrade.target };

  const strongest = ready.slice().sort((a, b) => creatureAtk(b.creature) - creatureAtk(a.creature))[0];
  return { slot: strongest.slot, target: face };
}

// The declared intent, computed from the Warden's real hand and board at the
// start of your turn: greedy simulated plays, then its likely attack line.
export function computeIntent(state) {
  const warden = state.warden;
  const player = state.player;
  const energyNext = Math.min(state.round, 8);
  const phrases = [];

  // Simulate affordable plays without mutating the duel.
  let energy = energyNext;
  let slotsFree = warden.board.filter((c) => !c).length;
  const handCopy = warden.hand.map((card) => cardDef(card.cardId));
  const playedHouses = [];
  for (let guard = 0; guard < 6; guard++) {
    let best = null;
    handCopy.forEach((def, index) => {
      if (def.cost > energy) return;
      if (def.type === 'creature' && slotsFree <= 0) return;
      let score = def.cost * 1.6 + (def.type === 'creature' ? def.atk + def.hp : 4);
      if (playedHouses.includes(def.house)) score += 2.6;
      if (def.type === 'spell' && def.spell.kind === 'heal' && warden.life > 23) score = -1;
      if (def.type === 'spell' && def.spell.kind === 'firestorm' && boardCreatures(player).length === 0) score = -1;
      if (score >= 3 && (!best || score > best.score)) best = { def, index, score };
    });
    if (!best) break;
    const def = best.def;
    energy -= def.cost;
    if (def.type === 'creature') slotsFree -= 1;
    playedHouses.push(def.house);
    handCopy.splice(best.index, 1);
    let phrase;
    if (def.type === 'creature') {
      phrase = hasTag(def, 'guard') ? 'summon a Guard'
        : hasTag(def, 'swift') ? 'summon a swift striker'
        : `summon ${def.name}`;
    } else {
      const plan = spellPlan(state, def);
      phrase = plan ? plan.phrase : `cast ${def.name}`;
    }
    if (!phrases.includes(phrase)) phrases.push(phrase);
    if (phrases.length >= 2) break;
  }

  const attackers = boardCreatures(warden);
  const swiftIncoming = playedHouses.length > 0 && warden.hand.some(
    (card) => cardDef(card.cardId).cost <= energyNext && hasTag(cardDef(card.cardId), 'swift'),
  );
  const swing = attackers.reduce((sum, c) => sum + creatureAtk(c), 0);
  if (attackers.length > 0 || swiftIncoming) {
    const guards = guardsOf(player);
    if (guards.length > 0) phrases.push('break through your Guard');
    else if (swing >= player.life && swing > 0) phrases.push('strike for lethal — defend yourself');
    else if (boardCreatures(player).length > 0 && swing >= 5) phrases.push('trade into your creatures');
    else if (swing > 0) phrases.push(`strike your face for about ${swing}`);
  }

  if (phrases.length === 0) return 'gather its strength and watch you';
  return phrases.slice(0, 3).join(', then ');
}
