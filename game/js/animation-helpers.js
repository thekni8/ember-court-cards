// Ember Court — presentation motion: banners, floating numerals, lunges,
// shakes, and the drifting ember field behind the table.

import { makeRng } from './deck-building.js';

export const reducedMotion = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, reducedMotion() ? Math.min(ms, 60) : ms));
}

// Deterministic ember dots so screenshot states render identically.
export function buildEmberField(container, count = 42) {
  const rng = makeRng(20261218);
  container.textContent = '';
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('div');
    dot.className = 'ember-dot';
    const size = 3 + rng() * 7;
    dot.style.width = size + 'px';
    dot.style.height = size + 'px';
    dot.style.left = (rng() * 98 + 1) + '%';
    dot.style.top = (rng() * 92 + 4) + '%';
    dot.style.animationDuration = (3.4 + rng() * 4.5) + 's';
    dot.style.animationDelay = (-rng() * 6) + 's';
    container.appendChild(dot);
  }
}

let bannerTimer = null;
export function showBanner(stage, text, houseKey) {
  const banner = stage.querySelector('#banner');
  banner.textContent = text;
  banner.className = houseKey ? 'house-' + houseKey : '';
  // Restart the CSS sweep even if a banner is already showing.
  void banner.offsetWidth;
  banner.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.remove('show'), 1550);
}

// Centre of an element in stage coordinates (stage is scaled by transform).
export function stagePoint(stage, element) {
  const stageRect = stage.getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  return {
    x: (rect.left + rect.width / 2 - stageRect.left) / scale,
    y: (rect.top + rect.height / 2 - stageRect.top) / scale,
  };
}

export function spawnFloater(stage, point, text, cls) {
  const layer = stage.querySelector('#floater-layer');
  const floater = document.createElement('div');
  floater.className = 'floater' + (cls ? ' ' + cls : '');
  floater.textContent = text;
  floater.style.left = point.x + 'px';
  floater.style.top = point.y + 'px';
  layer.appendChild(floater);
  setTimeout(() => floater.remove(), 1150);
}

export async function lunge(element, direction) {
  if (!element) return;
  element.classList.add(direction === 'up' ? 'lunge-up' : 'lunge-down');
  await wait(190);
  element.classList.remove('lunge-up', 'lunge-down');
}

export function shake(element) {
  if (!element) return;
  element.classList.remove('shaking');
  void element.offsetWidth;
  element.classList.add('shaking');
  setTimeout(() => element.classList.remove('shaking'), 420);
}

export function pulseLife(element) {
  if (!element) return;
  element.classList.remove('hurt');
  void element.offsetWidth;
  element.classList.add('hurt');
}
