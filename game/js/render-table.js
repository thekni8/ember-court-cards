// Ember Court — painting the table from duel state: portraits, hands,
// boards, piles, intent ribbon, score, log, energy, and the card preview.

import { cardDef, hasTag } from './houses-and-cards.js';
import { buildCardBack, buildCardElement } from './render-cards.js';

export function targetKey(target) {
  return target.kind === 'face' ? `face:${target.side}` : `creature:${target.side}:${target.slot}`;
}

function renderPiles(element, side) {
  element.textContent = '';
  const deck = document.createElement('div');
  deck.className = 'pile';
  deck.innerHTML = `<div class="pile-num">${side.deck.length}</div><div class="pile-lab">DECK</div>`;
  const discard = document.createElement('div');
  discard.className = 'pile discard-pile';
  discard.innerHTML = `<div class="pile-num">${side.discard.length}</div><div class="pile-lab">ASHES</div>`;
  element.append(deck, discard);
}

function renderBoardRow(element, state, side, legalKeys) {
  element.textContent = '';
  side.board.forEach((creature, slot) => {
    const slotEl = document.createElement('div');
    slotEl.className = 'board-slot' + (creature ? ' filled' : '');
    slotEl.dataset.side = side.key;
    slotEl.dataset.slot = String(slot);
    if (creature) {
      const def = cardDef(creature.cardId);
      const classes = [];
      if (side.key === 'player' && state.phase === 'player' && creature.ready && !creature.exhausted) classes.push('ready');
      if (creature.exhausted) classes.push('exhausted');
      else if (!creature.ready) classes.push('sleeping');
      if (hasTag(def, 'guard')) classes.push('guard-rim');
      if (legalKeys.has(`creature:${side.key}:${slot}`)) classes.push('targetable');
      if (state.selectedAttackerUid === creature.uid) classes.push('attacker-selected');
      if (state.justPlayedUids.has(creature.uid)) classes.push('just-played');
      slotEl.appendChild(buildCardElement(def, {
        variant: 'board', creature, uid: creature.uid, slot, side: side.key,
        extraClass: classes.join(' '),
      }));
    }
    element.appendChild(slotEl);
  });
}

function renderPlayerHand(element, state) {
  element.textContent = '';
  const hand = state.player.hand;
  const mid = (hand.length - 1) / 2;
  hand.forEach((instance, index) => {
    const def = cardDef(instance.cardId);
    const affordable = def.cost <= state.player.energy && state.phase === 'player';
    const classes = [];
    if (state.phase === 'player') classes.push(affordable ? 'playable' : 'unaffordable');
    if (state.targetingSpellUid === instance.uid) classes.push('selected');
    if (state.justDrawnUids.has(instance.uid)) classes.push('just-drawn');
    const card = buildCardElement(def, {
      variant: 'hand', uid: instance.uid, handIndex: index, side: 'player',
      extraClass: classes.join(' '),
    });
    const offset = index - mid;
    card.style.transform = `rotate(${offset * 3.4}deg) translateY(${Math.abs(offset) * 7}px)`;
    card.style.zIndex = String(10 + index);
    const keyBadge = document.createElement('div');
    keyBadge.className = 'key-badge';
    keyBadge.textContent = String(index + 1);
    card.appendChild(keyBadge);
    element.appendChild(card);
  });
}

export function renderPreview(stage, def) {
  const slot = stage.querySelector('#preview-slot');
  slot.textContent = '';
  if (!def) {
    const empty = document.createElement('div');
    empty.className = 'preview-empty';
    empty.textContent = 'Hover a card to read it up close.';
    slot.appendChild(empty);
    return;
  }
  slot.appendChild(buildCardElement(def, { variant: 'preview' }));
}

// view: { legalTargets, busy, hint, previewDef }
export function renderTable(stage, state, session, view) {
  const legalKeys = new Set((view.legalTargets || []).map(targetKey));

  stage.querySelector('#warden-life').textContent = String(Math.max(0, state.warden.life));
  stage.querySelector('#player-life').textContent = String(Math.max(0, state.player.life));
  stage.querySelector('#warden-portrait').classList.toggle('targetable', legalKeys.has('face:warden'));
  stage.querySelector('#player-portrait').classList.toggle('targetable', legalKeys.has('face:player'));
  stage.classList.toggle('victory-embers', state.phase === 'over' && state.winner === 'player');

  const wardenHand = stage.querySelector('#warden-hand');
  wardenHand.textContent = '';
  for (let i = 0; i < state.warden.hand.length; i++) wardenHand.appendChild(buildCardBack());
  const badge = document.createElement('div');
  badge.className = 'hand-count-badge';
  badge.textContent = `Warden hand × ${state.warden.hand.length}`;
  wardenHand.appendChild(badge);

  renderPiles(stage.querySelector('#warden-piles'), state.warden);
  renderPiles(stage.querySelector('#player-piles'), state.player);

  const intent = stage.querySelector('#intent-ribbon');
  if ((state.phase === 'player' || state.phase === 'warden') && state.intent) {
    intent.innerHTML = '';
    const label = document.createElement('b');
    label.textContent = 'WARDEN INTENT — ';
    intent.append(label, document.createTextNode(state.intent));
  } else {
    intent.textContent = '';
  }

  renderBoardRow(stage.querySelector('#warden-board'), state, state.warden, legalKeys);
  renderBoardRow(stage.querySelector('#player-board'), state, state.player, legalKeys);
  stage.querySelector('#round-label').textContent = `ROUND ${state.round}`;

  renderPlayerHand(stage.querySelector('#player-hand'), state);

  const score = stage.querySelector('#score-box');
  score.innerHTML = '';
  const crowns = document.createElement('div');
  crowns.innerHTML = `<span class="crowns">♛ Crowns ${session.crowns}</span>`;
  const best = document.createElement('div');
  best.className = 'dim';
  best.textContent = session.bestRound ? `Fastest win: round ${session.bestRound}` : 'No crown yet — win a duel.';
  const record = document.createElement('div');
  record.className = 'dim';
  record.textContent = `Duels ${session.duels} · Wins ${session.wins}`;
  score.append(crowns, best, record);

  const log = stage.querySelector('#event-log');
  log.textContent = '';
  const lines = state.log.slice(-7);
  lines.forEach((entry, i) => {
    const line = document.createElement('div');
    line.className = 'log-line' + (entry.cls ? ' ' + entry.cls : '') + (i === lines.length - 1 ? ' fresh' : '');
    line.textContent = entry.text;
    log.appendChild(line);
  });

  const orbs = stage.querySelector('#energy-orbs');
  orbs.textContent = '';
  for (let i = 0; i < state.player.maxEnergy; i++) {
    const orb = document.createElement('div');
    orb.className = 'energy-orb' + (i < state.player.energy ? ' lit' : '');
    orbs.appendChild(orb);
  }
  stage.querySelector('#energy-label').textContent =
    `Energy ${state.player.energy}/${state.player.maxEnergy}`;

  const endBtn = stage.querySelector('#end-turn-btn');
  endBtn.disabled = state.phase !== 'player' || view.busy;
  endBtn.textContent = state.phase === 'warden' ? 'WARDEN ACTS…' : 'END TURN';
  stage.querySelector('#hint-line').textContent = view.hint || '';

  renderPreview(stage, view.previewDef || null);
}
