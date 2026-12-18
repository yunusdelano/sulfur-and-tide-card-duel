// Card rendering: full-bleed illustrated spirit, a huge rank and suit glyph
// readable at thumbnail size, cost orbs, and a name plate. Suits are told
// apart by colour AND shape — flame triangle, leaf, wind swirl, wave.

import { SUITS } from './cards.js';

export function suitBadge(suit, size = 30) {
  const s = SUITS[suit];
  return `<span class="suit-badge" style="--suit:${s.color};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.72)}px" title="${s.name}">${s.glyph}</span>`;
}

export function costOrbs(cost) {
  return `<span class="cost-orbs" title="cost ${cost}">${'●'.repeat(cost)}</span>`;
}

export function cardHtml(card, { size = 'hand', selected = false, dimmed = false, index = -1 } = {}) {
  const s = SUITS[card.suit];
  const classes = ['card', `card-${size}`, card.royal ? 'card-royal' : '', selected ? 'card-selected' : '', dimmed ? 'card-dimmed' : ''].join(' ');
  return `<button type="button" class="${classes}" data-index="${index}" data-suit="${card.suit}"
      style="--suit:${s.color};--deep:${s.deep}" aria-label="${card.name}, ${s.name} ${card.rank}, cost ${card.cost}">
    <img class="card-art" src="${card.art}" alt="" draggable="false">
    <span class="card-shade"></span>
    <span class="card-rank">${card.rank}</span>
    <span class="card-glyph">${s.glyph}</span>
    ${costOrbs(card.cost)}
    ${card.royal ? '<span class="card-crown">♛</span>' : ''}
    <span class="card-plate">
      <span class="card-name">${card.name}</span>
      <span class="card-suitline">${s.name} · power ${card.power} · ${card.gift}</span>
    </span>
  </button>`;
}

export function cardBackHtml(size = 'hand', tilt = 0) {
  return `<div class="card card-back card-${size}" style="transform:rotate(${tilt}deg)">
    <span class="back-volcano">▲</span><span class="back-wave">≈</span>
    <span class="back-ring"></span>
  </div>`;
}

export function lifeBar(label, life, max, color) {
  const pct = Math.max(0, Math.min(100, (life / max) * 100));
  return `<div class="life-wrap">
    <span class="life-label">${label}</span>
    <span class="life-bar"><span class="life-fill" style="width:${pct}%;background:${color}"></span></span>
    <span class="life-num">${life}<small>/${max}</small></span>
  </div>`;
}

export function energyOrbs(energy, maxEnergy) {
  let orbs = '';
  for (let i = 0; i < maxEnergy; i++) orbs += `<span class="energy-orb${i < energy ? ' lit' : ''}"></span>`;
  return `<span class="energy-wrap" title="energy ${energy}/${maxEnergy}">${orbs}</span>`;
}

export function counterWheelHtml(activeSuit) {
  const order = ['ember', 'rimba', 'gale', 'tide'];
  const cells = order.map((suit) => {
    const s = SUITS[suit];
    return `<span class="wheel-cell${suit === activeSuit ? ' wheel-active' : ''}" style="--suit:${s.color}">${s.glyph}<small>${s.name}</small></span>`;
  }).join('<span class="wheel-arrow">›</span>');
  return `<div class="counter-wheel" title="Ember burns Rimba, Rimba breaks Gale, Gale drives Tide, Tide douses Ember">${cells}<span class="wheel-arrow">›</span></div>`;
}
