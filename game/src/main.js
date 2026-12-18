// Sulfur & Tide — game state, screens and input.
// Campaign: five islands against Nyai Laras, drafting spirits and boons
// between duels. Duel: read her declared intent, answer with one spirit
// or a combining pair, counter-wheel and weather bend the totals, the
// loser takes the difference as damage. Keyboard: 1-6 select, Enter play,
// H hint. Screenshot presets: ?shot=duel|title|draft|endings&seed=N.

import { ART_DATA } from './art-data.js';
import { SUITS, makeSpirit, fullDeck, starterDeck, rivalDeck, shuffle, seededRng } from './cards.js';
import { comboOf, playCost, resolveRound, bestHint, canCombine } from './duel-engine.js';
import { RivalBrain } from './rival-ai.js';
import { ISLANDS, BOONS, draftChoices, boonChoices, ENDINGS } from './campaign.js';
import { cardHtml, cardBackHtml, lifeBar, energyOrbs, counterWheelHtml, suitBadge } from './render-cards.js';
import { playCardSound, playComboSound, playWinRoundSound, playLoseRoundSound, playDraftSound, playCrownSound } from './audio.js';

const screen = document.getElementById('screen');
const topInfo = document.getElementById('topbar-info');
const topScore = document.getElementById('topbar-score');
const params = new URLSearchParams(location.search);
const rng = seededRng(Number(params.get('seed') || 7));

const game = {
  island: 0, deck: starterDeck(), boons: [], score: 0, wins: 0,
  duel: null, draftPicks: [], boonPicks: [], ending: null,
};

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  document.getElementById('stage').style.transform = `translate(-50%,-50%) scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function spawnEmbers() {
  const box = document.getElementById('embers');
  for (let i = 0; i < 26; i++) {
    const dot = document.createElement('span');
    dot.className = 'ember-dot';
    const size = 3 + rng() * 6;
    dot.style.width = dot.style.height = `${size}px`;
    dot.style.left = `${rng() * 100}%`;
    dot.style.animationDuration = `${7 + rng() * 9}s`;
    dot.style.animationDelay = `${-rng() * 12}s`;
    box.appendChild(dot);
  }
}
document.getElementById('backdrop').style.backgroundImage = `url(${ART_DATA.bg})`;
spawnEmbers();

let toastTimer = 0;
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.opacity = '0'; }, 2600);
}

function setTopbar(info) {
  topInfo.textContent = info;
  topScore.textContent = game.score ? `SCORE ${game.score.toLocaleString('en-US')}` : '';
}

/* ---------------- title & campaign map ---------------- */

function islandStrip(activeIndex) {
  return `<div class="campaign-strip">${ISLANDS.map((isle, i) => `
    ${i ? '<div class="island-link"></div>' : ''}
    <div class="island-node">
      <div class="island-dot" style="--suit:${SUITS[isle.weather].color}">${SUITS[isle.weather].glyph}</div>
      <b>${i + 1}. ${isle.name}</b><small>${SUITS[isle.weather].name} weather · Laras ${isle.rivalLife} life</small>
    </div>`).join('')}</div>`;
}

function showTitle() {
  setTopbar('a five-island campaign against Nyai Laras, keeper of the caldera crown');
  const royals = ['ember', 'tide', 'gale', 'rimba'].map((s) => makeSpirit(s, 12));
  screen.innerHTML = `<div class="title-wrap">
    <h1 class="game-title">SULFUR <span class="amp">&amp;</span> TIDE</h1>
    <div class="game-subtitle">VOLCANO-SPIRIT CARD DUEL · 48 ILLUSTRATED SPIRITS</div>
    <div class="title-cards">${royals.map((c) => cardHtml(c, { size: 'hand' })).join('')}</div>
    ${islandStrip(0)}
    <div class="title-actions">
      <button class="btn btn-big" id="start-btn">▶ &nbsp;BEGIN THE CAMPAIGN</button>
      ${counterWheelHtml(null)}
    </div>
    <div class="howto panel">Read Laras's declared <b>intent suit</b>, answer with one spirit or a combining pair —
      <b>same-suit pair +4</b>, <b>rising sequence +5</b>, <b>royal escort +3</b>.
      The counter wheel adds <b>+3</b>: EMBER burns RIMBA, RIMBA breaks GALE, GALE drives TIDE, TIDE douses EMBER.
      Winner deals the difference. Draft spirits and boons between islands — she learns your favourite suit.</div>
  </div>`;
  document.getElementById('start-btn').addEventListener('click', () => { playDraftSound(); startDuel(0); });
}

/* ---------------- duel ---------------- */

function startDuel(islandIndex) {
  game.island = islandIndex;
  const isle = ISLANDS[islandIndex];
  const maxLife = 24 + (game.boons.includes('thick-bark') ? 6 : 0);
  game.duel = {
    island: isle, round: 0,
    playerLife: maxLife, playerMax: maxLife,
    rivalLife: isle.rivalLife, rivalMax: isle.rivalLife,
    playerDeck: shuffle(game.deck, rng), rivalDeck: shuffle(rivalDeck(islandIndex), rng),
    hand: [], rivalHand: [], selected: [], arena: null, intent: 'ember',
    brain: new RivalBrain(islandIndex), busy: false,
  };
  nextRound();
}

function drawCards(deck, hand, count) {
  while (hand.length < count && deck.length) hand.push(deck.pop());
}

function nextRound() {
  const d = game.duel;
  d.round += 1;
  d.energy = Math.min(6, 2 + d.round) + (game.boons.includes('second-wind') ? 1 : 0);
  d.maxEnergy = d.energy;
  drawCards(d.playerDeck, d.hand, game.boons.includes('keen-eye') ? 6 : 5);
  drawCards(d.rivalDeck, d.rivalHand, 5);
  d.selected = [];
  d.arena = null;
  d.intent = d.brain.declareIntent(d.rivalHand, rng);
  d.busy = false;
  renderDuel();
}

function selectionReadout(d) {
  const cards = d.selected.map((i) => d.hand[i]);
  if (!cards.length) return 'Pick a spirit — or two that combine.<br>Keys 1–6 select · Enter plays · H hints';
  const combo = comboOf(cards);
  const cost = playCost(cards);
  const power = cards.reduce((s, c) => s + c.power, 0) + (combo ? combo.bonus : 0);
  return `<b>${cards.map((c) => c.name).join(' + ')}</b><br>` +
    `${combo ? `${combo.name} +${combo.bonus} · ` : ''}power ${power} · cost ${cost}/${d.energy}` +
    (cost > d.energy ? ' · <b>not enough energy</b>' : '');
}

function renderDuel(popText = '') {
  const d = game.duel;
  const isle = d.island;
  setTopbar(`ISLAND ${game.island + 1}/5 · ${isle.name} · WEATHER ${SUITS[isle.weather].name} +2 · ROUND ${d.round}`);
  const arena = d.arena;
  const arenaHtml = arena ? `
    <div class="arena-side">${arena.rivalCards.map((c) => cardHtml(c, { size: 'arena' })).join('')}</div>
    <div class="versus panel">
      <div class="vs-score">${arena.result.player.total}<span class="vs-x"> ✕ </span>${arena.result.rival.total}</div>
      ${arena.result.player.combo ? `<div class="combo-banner">${arena.result.player.combo.name} +${arena.result.player.combo.bonus}${arena.counter ? ' · COUNTER +3' : ''}</div>` : ''}
      <div class="vs-parts">you: ${arena.result.player.parts.join(' · ')}<br>Laras: ${arena.result.rival.parts.join(' · ')}</div>
    </div>
    <div class="arena-side">${arena.playerCards.map((c) => cardHtml(c, { size: 'arena' })).join('')}</div>
    ${popText ? `<div class="damage-pop" style="left:${arena.result.winner === 'player' ? '300px' : '880px'};top:60px">${popText}</div>` : ''}`
    : `<div class="versus panel">
        <div class="combo-banner">ROUND ${d.round} — SHE REACHES FOR ${SUITS[d.intent].name}</div>
        <div class="vs-parts">Counter it with ${SUITS[Object.keys(SUITS).find((s) => SUITS[s].beats === d.intent)].name} for +3,
        or out-muscle her with a pair or sequence.<br>Weather favours ${SUITS[isle.weather].name} spirits +2.</div>
      </div>`;
  screen.innerHTML = `<div class="duel-wrap">
    <div class="rival-row">
      <img class="rival-portrait" src="${ART_DATA.rival}" alt="Nyai Laras">
      <div class="rival-info">
        <div class="rival-name">NYAI LARAS</div>
        <div class="rival-title">KEEPER OF THE CALDERA CROWN · SHE READS YOUR SUITS</div>
        ${lifeBar('LIFE', d.rivalLife, d.rivalMax, 'linear-gradient(90deg,#ff5a3c,#ffb02e)')}
        <div class="intent-banner" style="--suit:${SUITS[d.intent].color}">${suitBadge(d.intent, 34)}<span>${d.brain.intentLine(d.intent)}</span></div>
      </div>
      ${counterWheelHtml(d.intent)}
      <div class="rival-hand">${d.rivalHand.map((_, i) => cardBackHtml('hand', (i - 2) * 4)).join('')}</div>
    </div>
    <div class="arena">
      <span class="arena-label" style="left:120px">LARAS PLAYS</span>
      <span class="arena-label" style="right:120px">YOU PLAY</span>
      ${arenaHtml}
    </div>
    <div class="player-row">
      <div class="player-panel panel">
        <div class="player-name">YOU · SPIRIT-KEEPER</div>
        ${lifeBar('LIFE', d.playerLife, d.playerMax, 'linear-gradient(90deg,#2ee6a8,#b8f26d)')}
        <div class="energy-line">ENERGY ${energyOrbs(d.energy, d.maxEnergy)} ${d.energy}/${d.maxEnergy}</div>
        <div class="boon-chips">${game.boons.map((id) => `<span class="boon-chip">✦ ${BOONS.find((b) => b.id === id).name}</span>`).join('') || '<span class="boon-chip">no boons yet — win an island</span>'}</div>
      </div>
      <div class="player-hand">${d.hand.map((c, i) => cardHtml(c, {
        size: 'hand', index: i, selected: d.selected.includes(i),
        dimmed: c.cost > d.energy && !d.selected.includes(i),
      })).join('')}</div>
      <div class="action-panel">
        <div class="selection-readout">${selectionReadout(d)}</div>
        <button class="btn btn-mid" id="play-btn" ${d.selected.length && !d.busy ? '' : 'disabled'}>PLAY SPIRIT${d.selected.length > 1 ? 'S' : ''} ⏎</button>
        <button class="btn btn-mid btn-ghost" id="hint-btn">✦ HINT (H)</button>
      </div>
    </div>
  </div>`;
  screen.querySelectorAll('.player-hand .card').forEach((el) => {
    el.addEventListener('click', () => toggleSelect(Number(el.dataset.index)));
  });
  document.getElementById('play-btn').addEventListener('click', playSelected);
  document.getElementById('hint-btn').addEventListener('click', showHint);
}

function toggleSelect(index) {
  const d = game.duel;
  if (d.busy) return;
  const at = d.selected.indexOf(index);
  if (at >= 0) d.selected.splice(at, 1);
  else {
    if (d.selected.length >= 2) d.selected.shift();
    const trial = [...d.selected, index].map((i) => d.hand[i]);
    if (!canCombine(trial)) { toast('Those spirits do not combine — pair a suit, a sequence, or escort a royal.'); return; }
    d.selected.push(index);
    playCardSound(d.hand[index].rank);
  }
  renderDuel();
}

function showHint() {
  const d = game.duel;
  const hint = bestHint(d.hand, d.energy, d.intent, d.island.weather, game.boons);
  if (!hint) { toast('No affordable play — Laras takes this round.'); return; }
  d.selected = hint.play.map((c) => d.hand.indexOf(c));
  toast(`Hint: ${hint.play.map((c) => c.name).join(' + ')} scores ${hint.scored.total} against her ${SUITS[d.intent].name} intent.`);
  playComboSound();
  renderDuel();
}

function playSelected() {
  const d = game.duel;
  if (!d.selected.length || d.busy) return;
  const playerCards = d.selected.map((i) => d.hand[i]);
  if (playCost(playerCards) > d.energy) { toast('Not enough energy for that play.'); return; }
  d.busy = true;
  const rivalEnergy = Math.min(6, 2 + d.round);
  const rivalCards = d.brain.choosePlay(d.rivalHand, rivalEnergy, playerCards, d.island.weather, d.rivalLife - d.playerLife, rng);
  const result = resolveRound(playerCards, rivalCards, d.island.weather, game.boons);
  d.brain.remember(playerCards);
  d.hand = d.hand.filter((c) => !playerCards.includes(c));
  d.rivalHand = d.rivalHand.filter((c) => !rivalCards.includes(c));
  d.energy -= playCost(playerCards);
  d.selected = [];
  const counter = SUITS[result.player.lead.suit].beats === result.rival.lead.suit;
  d.arena = { playerCards, rivalCards, result, counter };
  let pop = '';
  if (result.winner === 'player') {
    d.rivalLife -= result.damage;
    game.score += 100 + result.damage * 25;
    pop = `−${result.damage}`;
    playWinRoundSound();
    if (playerCards.some((c) => c.suit === 'tide')) d.playerLife = Math.min(d.playerMax, d.playerLife + 1);
    if (playerCards.some((c) => c.suit === 'gale')) drawCards(d.playerDeck, d.hand, d.hand.length + 1);
  } else if (result.winner === 'rival') {
    const dmg = Math.max(0, result.damage - (game.boons.includes('ember-ward') ? 1 : 0));
    d.playerLife -= dmg;
    pop = `−${dmg}`;
    playLoseRoundSound();
  } else {
    toast('A dead heat — the lagoon holds its breath.');
  }
  if (result.player.combo) playComboSound();
  renderDuel(pop);
  setTimeout(() => {
    if (d.rivalLife <= 0) return winIsland();
    if (d.playerLife <= 0) return showEndings('defeat');
    if (!d.hand.length && !d.rivalHand.length) {
      return d.playerLife >= d.rivalLife ? winIsland() : showEndings('defeat');
    }
    nextRound();
  }, 2100);
}

function winIsland() {
  game.wins += 1;
  game.score += 500;
  playCrownSound();
  if (game.island >= ISLANDS.length - 1) return showEndings('victory');
  const pool = fullDeck().filter((c) => c.rank >= 7 && !game.deck.some((d) => d.id === c.id));
  game.draftPicks = draftChoices(pool, rng);
  game.boonPicks = boonChoices(game.boons, rng);
  showDraft();
}

/* ---------------- draft & boons ---------------- */

function showDraft() {
  setTopbar(`${ISLANDS[game.island].name} WON · DRAFT BEFORE ${ISLANDS[game.island + 1].name}`);
  const gallery = ['ember', 'tide', 'gale', 'rimba'].flatMap((s) => [4, 8, 12].map((r) => makeSpirit(s, r)));
  screen.innerHTML = `<div class="draft-wrap">
    <h2 class="screen-heading">✦ DRAFT A SPIRIT ✦</h2>
    <div class="screen-sub">${ISLANDS[game.island].name} is yours. Choose one spirit to join your deck,
      then a boon — next, ${ISLANDS[game.island + 1].name}: ${ISLANDS[game.island + 1].blurb}</div>
    <div class="draft-cards">${game.draftPicks.map((c, i) => cardHtml(c, { size: 'draft', index: i })).join('')}</div>
    <div class="boon-row">${game.boonPicks.map((b, i) => `
      <button type="button" class="boon-card panel" data-boon="${i}"><b>✦ ${b.name}</b><span>${b.text}</span></button>`).join('')}
    </div>
    <div class="gallery-row" title="The twelve illustrated ages of the archipelago">
      ${gallery.map((c) => cardHtml(c, { size: 'gallery' })).join('')}
    </div>
  </div>`;
  let drafted = false;
  screen.querySelectorAll('.draft-cards .card').forEach((el) => {
    el.addEventListener('click', () => {
      if (drafted) return;
      drafted = true;
      const card = game.draftPicks[Number(el.dataset.index)];
      game.deck.push(card);
      el.classList.add('card-selected');
      playDraftSound();
      toast(`${card.name} joins your deck. Now choose a boon.`);
    });
  });
  screen.querySelectorAll('.boon-card').forEach((el) => {
    el.addEventListener('click', () => {
      if (!drafted) { toast('Draft a spirit first.'); return; }
      game.boons.push(game.boonPicks[Number(el.dataset.boon)].id);
      playDraftSound();
      startDuel(game.island + 1);
    });
  });
}

/* ---------------- endings chronicle ---------------- */

function showEndings(ending) {
  game.ending = ending;
  if (ending === 'victory') { game.score += 1500; playCrownSound(); }
  setTopbar('THE CHRONICLE OF THE FIVE ISLANDS');
  const panel = (key, art) => `
    <div class="ending-panel panel ending-${key === 'victory' ? 'win' : 'loss'} ${ending === key ? '' : 'ending-dim'}">
      <img src="${art}" alt="">
      ${ending === key ? '<span class="ending-stamp">YOUR ENDING</span>' : ''}
      <div class="ending-body"><h2>${ENDINGS[key].title}</h2><p>${ENDINGS[key].text}</p></div>
    </div>`;
  screen.innerHTML = `<div class="endings-wrap">
    <h2 class="screen-heading">${ending === 'victory' ? '♛ THE CALDERA CROWN IS YOURS ♛' : 'THE TIDE TAKES THE CROWN'}</h2>
    <div class="screen-sub">Islands won: ${game.wins}/5 · both endings are kept in the chronicle</div>
    <div class="endings-panels">
      ${panel('victory', ART_DATA['ember-royal'])}
      ${panel('defeat', ART_DATA['tide-royal'])}
    </div>
    <div class="final-score">FINAL SCORE ${game.score.toLocaleString('en-US')}</div>
    <div class="title-actions"><button class="btn btn-big" id="again-btn">↻ &nbsp;SAIL AGAIN</button></div>
  </div>`;
  document.getElementById('again-btn').addEventListener('click', () => {
    game.deck = starterDeck(); game.boons = []; game.score = 0; game.wins = 0;
    showTitle();
  });
}

/* ---------------- keyboard ---------------- */

addEventListener('keydown', (event) => {
  if (!game.duel || !screen.querySelector('.duel-wrap')) return;
  if (event.key >= '1' && event.key <= '6') toggleSelect(Number(event.key) - 1);
  else if (event.key === 'Enter') playSelected();
  else if (event.key.toLowerCase() === 'h') showHint();
});

/* ---------------- screenshot presets ---------------- */

function shotDuel() {
  game.island = 2;
  game.score = 1240;
  game.boons = ['thick-bark', 'keen-eye'];
  const d = {
    island: ISLANDS[2], round: 6,
    playerLife: 18, playerMax: 30, rivalLife: 14, rivalMax: 24,
    playerDeck: [], rivalDeck: [], energy: 2, maxEnergy: 6,
    hand: [makeSpirit('tide', 11), makeSpirit('gale', 6), makeSpirit('rimba', 5), makeSpirit('ember', 4), makeSpirit('tide', 3)],
    rivalHand: [1, 2, 3, 4, 5].map((r) => makeSpirit('gale', r)),
    selected: [], brain: new RivalBrain(2), busy: true, intent: 'rimba',
  };
  const playerCards = [makeSpirit('ember', 9), makeSpirit('ember', 7)];
  const rivalCards = [makeSpirit('rimba', 10), makeSpirit('rimba', 8)];
  const result = resolveRound(playerCards, rivalCards, 'ember', game.boons);
  d.arena = { playerCards, rivalCards, result, counter: true };
  game.duel = d;
  renderDuel('−3');
}

function shotDraft() {
  game.island = 2;
  game.score = 2140;
  game.draftPicks = [makeSpirit('ember', 10), makeSpirit('tide', 9), makeSpirit('gale', 12)];
  game.boonPicks = [BOONS[0], BOONS[2], BOONS[4]];
  showDraft();
}

const shot = params.get('shot');
if (shot === 'duel') shotDuel();
else if (shot === 'draft') shotDraft();
else if (shot === 'endings') { game.wins = 5; game.score = 4860; showEndings('victory'); }
else showTitle();
