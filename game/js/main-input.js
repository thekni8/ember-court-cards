// Ember Court — main wiring: input (mouse + keyboard), turn flow, the
// Warden's animated turn, overlays, and draining fx cues into sound/motion.

import { HOUSES, cardDef } from './houses-and-cards.js';
import {
  boardCreatures, checkDuelEnd, endSideTurn, logEvent, newDuel, startSideTurn,
} from './duel-state.js';
import {
  guardsOf, legalAttackTargets, legalSpellTargets, playCardFromHand,
  resolveAttack, spellNeedsTarget,
} from './combat.js';
import { bestWardenPlay, computeIntent, nextWardenAttack } from './warden-ai.js';
import { renderPreview, renderTable } from './render-table.js';
import { buildEndOverlay, buildHelpOverlay, buildTitleOverlay } from './render-overlays.js';
import { buildEmberField, lunge, pulseLife, shake, showBanner, spawnFloater, stagePoint, wait } from './animation-helpers.js';
import { cue, ensureAudio, isMuted, setMuted } from './audio-cues.js';
import { setupShotState } from './screenshot-states.js';

const stage = document.getElementById('stage');
const session = { crowns: 0, bestRound: null, duels: 0, wins: 0 };
let state = null;
let busy = false;
let helpOpen = false;
let previewDef = null;
let duelCounted = false;

buildEmberField(document.getElementById('embers'));

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

// ---------- rendering ----------

function currentLegalTargets() {
  if (!state || state.phase !== 'player') return [];
  if (state.targetingSpellUid !== null) {
    const instance = state.player.hand.find((c) => c.uid === state.targetingSpellUid);
    if (instance) return legalSpellTargets(state, 'player', cardDef(instance.cardId));
  }
  if (state.selectedAttackerUid !== null) return legalAttackTargets(state, 'player');
  return [];
}

function currentHint() {
  if (!state) return '';
  if (state.phase === 'warden') return 'The Warden is acting — watch its intent come true.';
  if (state.phase !== 'player') return '';
  if (state.targetingSpellUid !== null) {
    const instance = state.player.hand.find((c) => c.uid === state.targetingSpellUid);
    return instance ? `Choose a target for ${cardDef(instance.cardId).name} — Esc cancels.` : '';
  }
  if (state.selectedAttackerUid !== null) {
    return guardsOf(state.warden).length > 0
      ? 'A Guard blocks the way — it must be attacked first.'
      : 'Choose where to strike: a creature, or the Warden portrait.';
  }
  const ready = boardCreatures(state.player).some((c) => c.ready && !c.exhausted);
  const playable = state.player.hand.some((c) => cardDef(c.cardId).cost <= state.player.energy);
  if (ready && playable) return 'Play cards (1–8), attack with glowing creatures, then End Turn.';
  if (ready) return 'Your glowing creatures can attack — click one, then a target.';
  if (playable) return 'Click a glowing card to play it. Two of one house = Resonance.';
  return 'Nothing left to play — End Turn (Space) and face the intent.';
}

function render() {
  renderTable(stage, state, session, {
    legalTargets: currentLegalTargets(),
    busy,
    hint: currentHint(),
    previewDef,
  });
  renderOverlay();
}

function renderOverlay() {
  const root = document.getElementById('overlay-root');
  root.textContent = '';
  if (helpOpen) root.appendChild(buildHelpOverlay());
  else if (state.phase === 'title') root.appendChild(buildTitleOverlay(session));
  else if (state.phase === 'over') root.appendChild(buildEndOverlay(state, session));
}

// Turn queued fx cues into floaters, banners, shakes, and sounds.
function drainFx() {
  const fx = state.fx.splice(0, state.fx.length);
  const heard = new Set();
  const hear = (name) => { if (!heard.has(name)) { heard.add(name); cue[name](); } };
  for (const event of fx) {
    if (event.kind === 'draw') { if (event.side === 'player') hear('slide'); }
    else if (event.kind === 'play') hear('play');
    else if (event.kind === 'cast' || event.kind === 'buff') hear('cast');
    else if (event.kind === 'damage' || event.kind === 'death') {
      hear(event.kind === 'death' ? 'shatter' : 'thud');
      const slotEl = stage.querySelector(`.board-slot[data-side="${event.side}"][data-slot="${event.slot}"]`);
      if (slotEl) {
        shake(slotEl.querySelector('.card'));
        if (event.kind === 'damage') spawnFloater(stage, stagePoint(stage, slotEl), String(event.amount), '');
      }
    } else if (event.kind === 'shield') {
      hear('shield');
      const slotEl = stage.querySelector(`.board-slot[data-side="${event.side}"][data-slot="${event.slot}"]`);
      if (slotEl) spawnFloater(stage, stagePoint(stage, slotEl), 'SHIELD', 'shield-pop');
    } else if (event.kind === 'face') {
      const portrait = document.getElementById(event.side === 'player' ? 'player-portrait' : 'warden-portrait');
      const life = document.getElementById(event.side === 'player' ? 'player-life' : 'warden-life');
      if (event.amount < 0) { hear('thud'); pulseLife(life); spawnFloater(stage, stagePoint(stage, portrait), String(event.amount), ''); }
      else if (event.amount > 0) { hear('heal'); spawnFloater(stage, stagePoint(stage, portrait), '+' + event.amount, 'heal'); }
    } else if (event.kind === 'burn') {
      const portrait = document.getElementById(event.side === 'player' ? 'player-portrait' : 'warden-portrait');
      spawnFloater(stage, stagePoint(stage, portrait), `${event.name} burns`, 'info');
    } else if (event.kind === 'resonance') {
      hear('resonance');
      showBanner(stage, `${HOUSES[event.house].name.toUpperCase()} RESONANCE`, event.house);
    } else if (event.kind === 'clash') {
      hear('clash');
      showBanner(stage, 'CLASH! −1', null);
    } else if (event.kind === 'victory') hear('victory');
    else if (event.kind === 'defeat') hear('defeat');
  }
  // Animation marker classes are one-shot; clear them after they play.
  const drawn = [...state.justDrawnUids];
  const played = [...state.justPlayedUids];
  if (drawn.length || played.length) {
    setTimeout(() => {
      drawn.forEach((uid) => state.justDrawnUids.delete(uid));
      played.forEach((uid) => state.justPlayedUids.delete(uid));
    }, 520);
  }
}

function refresh() {
  render();
  drainFx();
  if (state.phase === 'over') finishDuel();
}

// ---------- duel lifecycle ----------

function startDuel() {
  session.duels += 1;
  duelCounted = false;
  state.phase = 'player';
  state.round = 1;
  logEvent(state, 'The duel begins. The Warden watches from the far side.');
  startSideTurn(state, 'player', { draw: false });
  state.intent = computeIntent(state);
  showBanner(stage, 'YOUR TURN — ROUND 1', null);
  cue.turn();
  refresh();
}

function newDuelFromTitle(seed) {
  state = newDuel(seed);
  previewDef = null;
  startDuel();
}

function finishDuel() {
  if (duelCounted) return;
  duelCounted = true;
  if (state.winner === 'player') {
    session.wins += 1;
    session.crowns += 1;
    if (!session.bestRound || state.round < session.bestRound) session.bestRound = state.round;
  }
  render(); // repaint score + end panel with the fresh crown
}

function concede() {
  if (!state || state.phase === 'over' || state.phase === 'title' || busy) return;
  state.conceded = true;
  state.player.life = 0;
  logEvent(state, 'You concede the court.');
  checkDuelEnd(state);
  refresh();
}

// ---------- player actions ----------

function deny(handIndex, message) {
  cue.deny();
  const cardEl = stage.querySelector(`.card.hand-card[data-hand-index="${handIndex}"]`);
  if (cardEl) {
    const gem = cardEl.querySelector('.cost-gem');
    if (gem) { gem.classList.remove('deny-pulse'); void gem.offsetWidth; gem.classList.add('deny-pulse'); }
    shake(cardEl);
  }
  document.getElementById('hint-line').textContent = message;
}

function tryPlayHand(handIndex) {
  if (busy || state.phase !== 'player') return;
  const instance = state.player.hand[handIndex];
  if (!instance) return;
  const def = cardDef(instance.cardId);
  if (def.cost > state.player.energy) {
    deny(handIndex, `${def.name} costs ${def.cost} — you have ${state.player.energy} energy.`);
    return;
  }
  if (def.type === 'creature' && boardCreatures(state.player).length >= 3) {
    deny(handIndex, 'Your board is full — three creatures at most.');
    return;
  }
  if (spellNeedsTarget(def)) {
    if (legalSpellTargets(state, 'player', def).length === 0) {
      deny(handIndex, `${def.name} has no legal target right now.`);
      return;
    }
    state.targetingSpellUid = instance.uid;
    state.selectedAttackerUid = null;
    cue.slide();
    render();
    return;
  }
  const result = playCardFromHand(state, 'player', handIndex, null);
  if (!result.ok) { deny(handIndex, 'That card cannot be played now.'); return; }
  refresh();
}

function castTargetedSpell(target) {
  const handIndex = state.player.hand.findIndex((c) => c.uid === state.targetingSpellUid);
  if (handIndex < 0) { state.targetingSpellUid = null; render(); return; }
  const result = playCardFromHand(state, 'player', handIndex, target);
  state.targetingSpellUid = null;
  if (!result.ok) {
    cue.deny();
    render();
    document.getElementById('hint-line').textContent = 'Illegal target — a Guard must be dealt with first.';
    return;
  }
  refresh();
}

async function attackWithSelected(target) {
  const slot = state.player.board.findIndex((c) => c && c.uid === state.selectedAttackerUid);
  if (slot < 0) { state.selectedAttackerUid = null; render(); return; }
  const attackerEl = stage.querySelector(`#player-board .card[data-slot="${slot}"]`);
  busy = true;
  state.selectedAttackerUid = null;
  cue.whoosh();
  await lunge(attackerEl, 'up');
  const ok = resolveAttack(state, 'player', slot, target);
  busy = false;
  if (!ok) cue.deny();
  refresh();
}

function clickTarget(target) {
  if (state.targetingSpellUid !== null) castTargetedSpell(target);
  else if (state.selectedAttackerUid !== null) attackWithSelected(target);
}

// ---------- the Warden's animated turn ----------

async function runWardenTurn() {
  const myDuel = state; // a restart replaces `state`; this loop must not touch the new duel
  busy = true;
  state.phase = 'warden';
  state.selectedAttackerUid = null;
  state.targetingSpellUid = null;
  endSideTurn(state, 'player');
  showBanner(stage, "WARDEN'S TURN", null);
  logEvent(state, '— The Ash Warden acts —');
  startSideTurn(state, 'warden');
  refresh();
  await wait(650);
  if (state !== myDuel) { busy = false; return; }

  for (let step = 0; step < 40 && state.phase !== 'over'; step++) {
    const play = bestWardenPlay(state);
    if (play) {
      playCardFromHand(state, 'warden', play.handIndex, play.target);
      refresh();
      await wait(720);
      if (state !== myDuel) { busy = false; return; }
      continue;
    }
    const attack = nextWardenAttack(state);
    if (attack) {
      const attackerEl = stage.querySelector(`#warden-board .card[data-slot="${attack.slot}"]`);
      cue.whoosh();
      await lunge(attackerEl, 'down');
      if (state !== myDuel) { busy = false; return; }
      resolveAttack(state, 'warden', attack.slot, attack.target);
      refresh();
      await wait(620);
      if (state !== myDuel) { busy = false; return; }
      continue;
    }
    break;
  }

  busy = false;
  if (state.phase === 'over') { refresh(); return; }
  endSideTurn(state, 'warden');
  state.round += 1;
  state.phase = 'player';
  startSideTurn(state, 'player');
  if (state.phase !== 'over') {
    state.intent = computeIntent(state);
    showBanner(stage, `YOUR TURN — ROUND ${state.round}`, null);
    cue.turn();
  }
  refresh();
}

function endPlayerTurn() {
  if (busy || state.phase !== 'player') return;
  runWardenTurn();
}

// ---------- input wiring ----------

stage.addEventListener('pointerdown', () => ensureAudio());

stage.addEventListener('click', (event) => {
  ensureAudio();
  const overlay = event.target.closest('.overlay');
  if (overlay) {
    if (helpOpen) { helpOpen = false; render(); }
    else if (state.phase === 'title') startDuel();
    else if (state.phase === 'over') newDuelFromTitle((Math.random() * 1e9) | 0);
    return;
  }
  if (busy || state.phase !== 'player') return;

  const portrait = event.target.closest('.portrait');
  if (portrait) {
    const side = portrait.id === 'warden-portrait' ? 'warden' : 'player';
    if (currentLegalTargets().some((t) => t.kind === 'face' && t.side === side)) {
      clickTarget({ kind: 'face', side });
    }
    return;
  }

  const handCard = event.target.closest('.card.hand-card');
  if (handCard) {
    tryPlayHand(Number(handCard.dataset.handIndex));
    return;
  }

  const boardCard = event.target.closest('.card.board-card');
  if (boardCard) {
    const side = boardCard.dataset.side;
    const slot = Number(boardCard.dataset.slot);
    const creature = state[side].board[slot];
    if (state.targetingSpellUid !== null || state.selectedAttackerUid !== null) {
      const legal = currentLegalTargets();
      if (legal.some((t) => t.kind === 'creature' && t.side === side && t.slot === slot)) {
        clickTarget({ kind: 'creature', side, slot });
        return;
      }
      if (side === 'player' && state.selectedAttackerUid !== null && creature
          && creature.ready && !creature.exhausted) {
        state.selectedAttackerUid = creature.uid; // switch attacker
        render();
        return;
      }
      cue.deny();
      return;
    }
    if (side === 'player' && creature && creature.ready && !creature.exhausted) {
      state.selectedAttackerUid = creature.uid;
      cue.slide();
      render();
    }
    return;
  }

  // Clicking empty felt cancels a selection.
  if (state.selectedAttackerUid !== null || state.targetingSpellUid !== null) {
    state.selectedAttackerUid = null;
    state.targetingSpellUid = null;
    render();
  }
});

stage.addEventListener('mouseover', (event) => {
  const card = event.target.closest('.card');
  if (!card || card.classList.contains('preview-card') || card.classList.contains('sample-card')) return;
  const uid = Number(card.dataset.uid);
  const instance = state.player.hand.find((c) => c.uid === uid)
    || [...state.player.board, ...state.warden.board].find((c) => c && c.uid === uid);
  if (instance) {
    previewDef = cardDef(instance.cardId);
    renderPreview(stage, previewDef);
  }
});

document.getElementById('end-turn-btn').addEventListener('click', () => { ensureAudio(); endPlayerTurn(); });
document.getElementById('concede-btn').addEventListener('click', () => { ensureAudio(); concede(); });
document.getElementById('help-btn').addEventListener('click', () => { helpOpen = !helpOpen; render(); });
const muteBtn = document.getElementById('mute-btn');
function syncMuteLabel() { muteBtn.textContent = isMuted() ? 'Muted (M)' : 'Sound (M)'; }
muteBtn.addEventListener('click', () => { ensureAudio(); setMuted(!isMuted()); syncMuteLabel(); });
syncMuteLabel();

document.addEventListener('keydown', (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); syncMuteLabel(); return; }
  if (key === 'h') { helpOpen = !helpOpen; render(); return; }
  if (helpOpen) {
    if (key === 'escape') { helpOpen = false; render(); }
    else if (key === 'r' && state.phase !== 'title') { helpOpen = false; newDuelFromTitle((Math.random() * 1e9) | 0); }
    return;
  }
  if (state.phase === 'title') {
    if (key === 'enter' || key === ' ') { event.preventDefault(); startDuel(); }
    return;
  }
  if (state.phase === 'over') {
    if (key === 'r' || key === 'enter') newDuelFromTitle((Math.random() * 1e9) | 0);
    return;
  }
  if (busy || state.phase !== 'player') return;
  if (key === 'escape') {
    state.selectedAttackerUid = null;
    state.targetingSpellUid = null;
    render();
    return;
  }
  if (key === ' ' || key === 'enter') { event.preventDefault(); endPlayerTurn(); return; }

  // Targeting keys: 1-3 Warden slots, 4-6 your slots, 0 Warden face.
  if (state.targetingSpellUid !== null || state.selectedAttackerUid !== null) {
    let target = null;
    if (key >= '1' && key <= '3') target = { kind: 'creature', side: 'warden', slot: Number(key) - 1 };
    else if (key >= '4' && key <= '6') target = { kind: 'creature', side: 'player', slot: Number(key) - 4 };
    else if (key === '0') target = { kind: 'face', side: 'warden' };
    if (target) {
      const legal = currentLegalTargets();
      if (legal.some((t) => t.kind === target.kind && t.side === target.side && t.slot === target.slot)) {
        clickTarget(target);
      } else cue.deny();
      return;
    }
  }
  if (key >= '1' && key <= '8') { tryPlayHand(Number(key) - 1); return; }
  const slotKeys = { q: 0, w: 1, e: 2 };
  if (key in slotKeys) {
    const creature = state.player.board[slotKeys[key]];
    if (creature && creature.ready && !creature.exhausted) {
      state.selectedAttackerUid = creature.uid;
      state.targetingSpellUid = null;
      render();
    } else cue.deny();
  }
});

// ---------- boot ----------

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = params.get('seed');
const shotState = shot ? setupShotState(shot, Number(seedParam || 1), session) : null;
if (shotState) {
  stage.classList.add('shot-mode');
  state = shotState;
  duelCounted = true; // screenshot states are already-settled duels
  if (shot === 'cover' && state.player.hand[1]) {
    previewDef = cardDef(state.player.hand[1].cardId); // Ember Blast, read up close
  }
  render();
} else {
  const seed = seedParam ? Number(seedParam) : (Math.random() * 1e9) | 0;
  state = newDuel(seed);
  render();
}

// Small handle for scripted playtests; the game itself never reads it.
window.__emberCourt = {
  get state() { return state; },
  get session() { return session; },
  get busy() { return busy; },
  startDuel, endPlayerTurn, tryPlayHand, concede,
  snapshot() {
    const side = (s) => ({
      life: s.life, energy: s.energy, maxEnergy: s.maxEnergy,
      hand: s.hand.map((c) => c.cardId),
      board: s.board.map((c) => (c ? { cardId: c.cardId, atk: c.atk + c.tempAtk, hp: c.hp, ready: c.ready, exhausted: c.exhausted } : null)),
      deck: s.deck.length, discard: s.discard.length,
    });
    return {
      phase: state.phase, round: state.round, winner: state.winner, busy,
      intent: state.intent, player: side(state.player), warden: side(state.warden),
      log: state.log.slice(-6).map((l) => l.text),
    };
  },
};
