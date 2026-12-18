// Ember Court — combat resolution: damage, Guard legality, attacks,
// playing cards from hand, spell effects, Resonance and Clash payoffs.

import { HOUSES, cardDef, hasTag } from './houses-and-cards.js';
import {
  boardCreatures, checkDuelEnd, creatureAtk, drawCards, foeOf, freeSlot,
  logEvent, noteHousePlayed, sideOf, summonCreature,
} from './duel-state.js';

export function guardsOf(side) {
  return side.board
    .map((creature, slot) => ({ creature, slot }))
    .filter(({ creature }) => creature && hasTag(cardDef(creature.cardId), 'guard'));
}

// Where a creature of `attackerKey` may strike: Guard creatures first.
export function legalAttackTargets(state, attackerKey) {
  const foe = foeOf(state, attackerKey);
  const guards = guardsOf(foe);
  if (guards.length > 0) {
    return guards.map(({ slot }) => ({ kind: 'creature', side: foe.key, slot }));
  }
  const targets = foe.board
    .map((creature, slot) => (creature ? { kind: 'creature', side: foe.key, slot } : null))
    .filter(Boolean);
  targets.push({ kind: 'face', side: foe.key });
  return targets;
}

// Where a targeted spell may be aimed. Enemy-side targets obey Guard.
export function legalSpellTargets(state, casterKey, def) {
  const me = sideOf(state, casterKey);
  const foe = foeOf(state, casterKey);
  if (def.spell.target === 'friendly') {
    return me.board
      .map((creature, slot) => (creature ? { kind: 'creature', side: me.key, slot } : null))
      .filter(Boolean);
  }
  const targets = legalAttackTargets(state, casterKey);
  for (let slot = 0; slot < me.board.length; slot++) {
    if (me.board[slot]) targets.push({ kind: 'creature', side: me.key, slot });
  }
  return targets;
}

export function spellNeedsTarget(def) {
  return def.type === 'spell' && Boolean(def.spell.target);
}

export function damageFace(state, key, amount, sourceKey) {
  const side = sideOf(state, key);
  side.life -= amount;
  if (sourceKey === 'player' && key === 'warden') state.stats.damageDealt += amount;
  state.fx.push({ kind: 'face', side: key, amount: -amount });
  checkDuelEnd(state);
  return amount;
}

export function healFace(state, key, amount) {
  const side = sideOf(state, key);
  const healed = Math.min(amount, side.maxLife - side.life);
  side.life += healed;
  if (healed > 0) state.fx.push({ kind: 'face', side: key, amount: healed });
  return healed;
}

// Returns the hit points actually removed (Shield negates the whole hit).
export function damageCreature(state, ownerKey, slot, amount) {
  const side = sideOf(state, ownerKey);
  const creature = side.board[slot];
  if (!creature || amount <= 0) return 0;
  if (creature.shieldUp) {
    creature.shieldUp = false;
    logEvent(state, `${cardDef(creature.cardId).name}'s Shield absorbs the hit.`);
    state.fx.push({ kind: 'shield', side: ownerKey, slot });
    return 0;
  }
  creature.hp -= amount;
  state.fx.push({ kind: 'damage', side: ownerKey, slot, amount: -amount });
  return amount;
}

export function sweepDeaths(state) {
  for (const key of ['player', 'warden']) {
    const side = sideOf(state, key);
    for (let slot = 0; slot < side.board.length; slot++) {
      const creature = side.board[slot];
      if (creature && creature.hp <= 0) {
        side.board[slot] = null;
        side.discard.push({ uid: creature.uid, cardId: creature.cardId });
        logEvent(state, `${cardDef(creature.cardId).name} shatters.`);
        state.fx.push({ kind: 'death', side: key, slot, name: cardDef(creature.cardId).name });
      }
    }
  }
}

// One creature attacks a target; defender strikes back. Drain heals the
// attacker's owner by the damage actually dealt.
export function resolveAttack(state, attackerKey, attackerSlot, target) {
  const me = sideOf(state, attackerKey);
  const attacker = me.board[attackerSlot];
  if (!attacker || !attacker.ready || attacker.exhausted) return false;
  const legal = legalAttackTargets(state, attackerKey);
  const ok = legal.some((t) => t.kind === target.kind && t.side === target.side && t.slot === target.slot);
  if (!ok) return false;

  attacker.exhausted = true;
  attacker.ready = false;
  const atk = creatureAtk(attacker);
  const attackerName = cardDef(attacker.cardId).name;
  let dealt = 0;

  if (target.kind === 'face') {
    const foe = foeOf(state, attackerKey);
    logEvent(state, `${attackerName} strikes ${foe.name} for ${atk}.`);
    dealt = damageFace(state, foe.key, atk, attackerKey);
  } else {
    const defender = sideOf(state, target.side).board[target.slot];
    if (!defender) return false;
    logEvent(state, `${attackerName} attacks ${cardDef(defender.cardId).name}.`);
    dealt = damageCreature(state, target.side, target.slot, atk);
    damageCreature(state, attackerKey, attackerSlot, creatureAtk(defender));
  }

  if (dealt > 0 && hasTag(cardDef(attacker.cardId), 'drain')) {
    const healed = healFace(state, attackerKey, dealt);
    if (healed > 0) logEvent(state, `${attackerName} drains ${healed} life.`);
  }
  sweepDeaths(state);
  checkDuelEnd(state);
  return true;
}

function applyResonance(state, key, house) {
  const me = sideOf(state, key);
  for (const creature of boardCreatures(me)) creature.tempAtk += 1;
  logEvent(state, `${HOUSES[house].name.toUpperCase()} RESONANCE — creatures +1 attack, draw a card.`, 'log-resonance');
  state.fx.push({ kind: 'resonance', house, side: key });
  drawCards(state, me, 1);
}

function applyClash(state, key) {
  const foe = foeOf(state, key);
  logEvent(state, `CLASH — opposing houses spark: ${foe.name} takes 1.`, 'log-clash');
  state.fx.push({ kind: 'clash', side: key });
  damageFace(state, foe.key, 1, key);
}

function resolveSpell(state, key, def, target) {
  const me = sideOf(state, key);
  const foe = foeOf(state, key);
  const spell = def.spell;
  if (spell.kind === 'blast' || spell.kind === 'blast-draw') {
    if (target.kind === 'face') {
      logEvent(state, `${def.name} blasts ${foe.name} for ${spell.amount}.`);
      damageFace(state, foe.key, spell.amount, key);
    } else {
      const victim = sideOf(state, target.side).board[target.slot];
      logEvent(state, `${def.name} blasts ${cardDef(victim.cardId).name} for ${spell.amount}.`);
      damageCreature(state, target.side, target.slot, spell.amount);
    }
    if (spell.kind === 'blast-draw') drawCards(state, me, 1);
  } else if (spell.kind === 'firestorm') {
    logEvent(state, `${def.name} scorches every enemy creature for ${spell.amount}.`);
    for (let slot = 0; slot < foe.board.length; slot++) {
      if (foe.board[slot]) damageCreature(state, foe.key, slot, spell.amount);
    }
  } else if (spell.kind === 'draw') {
    logEvent(state, `${def.name} — ${me.name} draws ${spell.amount}.`);
    drawCards(state, me, spell.amount);
  } else if (spell.kind === 'heal') {
    const healed = healFace(state, key, spell.amount);
    logEvent(state, `${def.name} restores ${healed} life to ${me.name}.`);
  } else if (spell.kind === 'buff') {
    const creature = me.board[target.slot];
    creature.atk += spell.atk; creature.hp += spell.hp; creature.maxHp += spell.hp;
    logEvent(state, `${def.name} hardens ${cardDef(creature.cardId).name} (+${spell.atk}/+${spell.hp}).`);
    state.fx.push({ kind: 'buff', side: key, slot: target.slot });
  } else if (spell.kind === 'wild-growth') {
    logEvent(state, `${def.name} — ${me.name}'s creatures gain +${spell.atk}/+${spell.hp}.`);
    me.board.forEach((creature, slot) => {
      if (!creature) return;
      creature.atk += spell.atk; creature.hp += spell.hp; creature.maxHp += spell.hp;
      state.fx.push({ kind: 'buff', side: key, slot });
    });
  } else if (spell.kind === 'siphon') {
    logEvent(state, `${def.name} drains ${spell.amount} from ${foe.name}.`);
    damageFace(state, foe.key, spell.amount, key);
    if (state.phase !== 'over') healFace(state, key, spell.amount);
  }
  sweepDeaths(state);
  checkDuelEnd(state);
}

// Play the hand card at handIndex. Targeted spells need a legal target.
// Returns { ok } or { ok:false, reason } without mutating on failure.
export function playCardFromHand(state, key, handIndex, target) {
  const me = sideOf(state, key);
  const instance = me.hand[handIndex];
  if (!instance || state.phase === 'over') return { ok: false, reason: 'no-card' };
  const def = cardDef(instance.cardId);
  if (def.cost > me.energy) return { ok: false, reason: 'energy' };
  if (def.type === 'creature' && freeSlot(me) < 0) return { ok: false, reason: 'board-full' };
  if (spellNeedsTarget(def)) {
    if (!target) return { ok: false, reason: 'needs-target' };
    const legal = legalSpellTargets(state, key, def);
    const ok = legal.some((t) => t.kind === target.kind && t.side === target.side && t.slot === target.slot);
    if (!ok) return { ok: false, reason: 'illegal-target' };
    if (def.spell.target === 'friendly' && boardCreatures(me).length === 0) {
      return { ok: false, reason: 'no-friendly' };
    }
  }

  me.energy -= def.cost;
  me.hand.splice(handIndex, 1);
  if (key === 'player') state.stats.cardsPlayed += 1;
  state.fx.push({ kind: def.type === 'creature' ? 'play' : 'cast', side: key, name: def.name });

  if (def.type === 'creature') {
    const creature = summonCreature(state, me, instance);
    logEvent(state, `${me.name} summons ${def.name} (${creatureAtk(creature)}/${creature.hp}).`);
    if (hasTag(def, 'draw-on-play')) drawCards(state, me, 1);
  } else {
    me.discard.push(instance);
    resolveSpell(state, key, def, target);
  }

  if (state.phase !== 'over') {
    const { resonance, clash } = noteHousePlayed(state, key, def.house);
    if (resonance) applyResonance(state, key, resonance);
    if (clash && state.phase !== 'over') applyClash(state, key);
  }
  checkDuelEnd(state);
  return { ok: true };
}
