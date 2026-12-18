// Ember Court — title, victory, defeat, and help panels over the table.

import { HOUSES, HOUSE_ORDER, cardDef } from './houses-and-cards.js';
import { buildCardElement } from './render-cards.js';

const SAMPLE_CARDS = {
  ember: 'pyre-knight',
  tide: 'mist-turtle',
  thorn: 'thorn-golem',
  star: 'void-priest',
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function sessionLine(session) {
  const line = el('div', 'session-line');
  const crowns = el('span', 'crowns', `♛ Crowns ${session.crowns}`);
  line.append(crowns, document.createTextNode(
    session.bestRound ? `  ·  fastest win round ${session.bestRound}` : '  ·  win a duel to earn your first crown',
  ));
  return line;
}

export function buildTitleOverlay(session) {
  const overlay = el('div', 'overlay');
  overlay.id = 'title-overlay';
  const panel = el('div', 'panel');
  panel.appendChild(el('h1', '', 'EMBER COURT'));
  panel.appendChild(el('div', 'subtitle', 'Duel the Ash Warden for the candle-lit court.'));
  const howto = el('div', 'howto');
  howto.innerHTML = 'Spend <b>energy</b> on creatures and spells, then attack. '
    + 'Two cards of one house in a turn trigger <b>Resonance</b> (+1 attack, draw); '
    + 'opposing houses <b>Clash</b> for 1 damage. Read the Warden\'s declared '
    + '<b>intent</b>, break through its <b>Guard</b>, and take it from 30 life to 0.';
  panel.appendChild(howto);

  const samples = el('div', 'house-samples');
  for (const house of HOUSE_ORDER) {
    const wrap = el('div', 'house-sample');
    wrap.appendChild(buildCardElement(cardDef(SAMPLE_CARDS[house]), { variant: 'sample' }));
    const caption = el('div', 'house-caption', HOUSES[house].name.toUpperCase());
    caption.style.color = 'var(--house-soft)';
    wrap.classList.add('house-' + house);
    wrap.append(caption, el('div', 'house-role', HOUSES[house].role));
    samples.appendChild(wrap);
  }
  panel.appendChild(samples);
  panel.appendChild(el('div', 'prompt', 'CLICK OR PRESS ENTER TO DUEL'));
  panel.appendChild(sessionLine(session));
  overlay.appendChild(panel);
  return overlay;
}

function statBlock(num, label) {
  const wrap = el('div', '');
  wrap.append(el('span', 'stat-num', String(num)), el('span', 'stat-lab', label));
  return wrap;
}

export function buildEndOverlay(state, session) {
  const won = state.winner === 'player';
  const overlay = el('div', 'overlay');
  overlay.id = won ? 'win-overlay' : 'loss-overlay';
  const panel = el('div', 'panel');
  const title = el('h1', won ? '' : 'defeat', won ? 'THE COURT IS YOURS' : 'THE WARDEN PREVAILS');
  panel.appendChild(title);
  panel.appendChild(el('div', 'subtitle', won
    ? 'The Ash Warden bows, and the candles flare gold.'
    : 'The candles gutter. The court keeps its keeper — this time.'));

  const stats = el('div', 'end-stats');
  stats.append(
    statBlock(`${Math.max(0, state.player.life)} – ${Math.max(0, state.warden.life)}`, 'FINAL LIFE · YOU – WARDEN'),
    statBlock(state.round, won ? 'ROUNDS TAKEN' : 'ROUNDS SURVIVED'),
    statBlock(state.stats.damageDealt, 'DAMAGE DEALT'),
    statBlock(state.stats.cardsPlayed, 'CARDS PLAYED'),
  );
  panel.appendChild(stats);
  panel.appendChild(el('div', 'prompt', 'PRESS R OR CLICK TO DUEL AGAIN'));
  panel.appendChild(sessionLine(session));
  overlay.appendChild(panel);
  return overlay;
}

export function buildHelpOverlay() {
  const overlay = el('div', 'overlay');
  overlay.id = 'help-overlay';
  const panel = el('div', 'panel help-panel');
  panel.appendChild(el('h2', '', 'HOW TO DUEL'));
  const list = el('ul', '');
  const items = [
    '<b>Goal:</b> reduce the Ash Warden from 30 life to 0 before it does the same to you.',
    '<b>Energy:</b> round N refills N energy (max 8). Click a glowing hand card to play it; keys <b>1–8</b> work too.',
    '<b>Attack:</b> click a ready (green-glowing) creature, then an enemy creature or the Warden portrait. Creatures strike back. <b>Guard</b> creatures must be attacked first.',
    '<b>Resonance:</b> play two cards of the same house in one turn — your creatures gain +1 attack and you draw. <b>Clash:</b> play a house opposite your previous card (Ember↔Tide, Thorn↔Star) to deal 1 to the Warden.',
    '<b>Keywords:</b> Swift attacks at once · Shield ignores the first hit · Drain heals you · Growth swells each turn.',
    '<b>Intent:</b> the ribbon under the Warden declares its plan. Plan around it before you end your turn.',
    '<b>Keys:</b> Space/Enter end turn · Esc cancel · H help · M mute · R new duel after the end.',
  ];
  for (const item of items) {
    const li = el('li', '');
    li.innerHTML = item;
    list.appendChild(li);
  }
  panel.appendChild(list);
  panel.appendChild(el('div', 'prompt', 'PRESS H OR ESC TO RETURN'));
  overlay.appendChild(panel);
  return overlay;
}
