// Duel resolution: counter wheel, weather, combos and gifts.
// A play is one spirit, or two that combine: a same-suit pair, a rising
// sequence, or a royal escort. Effective power decides the round; the
// loser takes the difference as damage to their life total.

import { SUITS } from './cards.js';

export const COUNTER_BONUS = 3;
export const PAIR_BONUS = 4;
export const SEQUENCE_BONUS = 5;
export const ESCORT_BONUS = 3;
export const WEATHER_BONUS = 2;

export function comboOf(cards) {
  if (cards.length < 2) return null;
  const [a, b] = cards;
  if (a.suit === b.suit && Math.abs(a.rank - b.rank) === 1)
    return { name: 'RISING SEQUENCE', bonus: SEQUENCE_BONUS };
  if (a.suit === b.suit)
    return { name: `${SUITS[a.suit].name} PAIR`, bonus: PAIR_BONUS };
  if ((a.royal && b.rank <= 4) || (b.royal && a.rank <= 4))
    return { name: 'ROYAL ESCORT', bonus: ESCORT_BONUS };
  return null;
}

export function canCombine(cards) {
  return cards.length <= 1 || comboOf(cards) !== null;
}

export function playCost(cards) {
  return cards.reduce((sum, c) => sum + c.cost, 0);
}

// Score one side's play against the other side's lead suit.
export function scorePlay(cards, opposingLeadSuit, weatherSuit, boons = []) {
  const parts = [];
  let total = 0;
  for (const card of cards) {
    total += card.power;
    parts.push(`${card.rank}`);
  }
  const lead = cards.reduce((best, c) => (c.rank > best.rank ? c : best), cards[0]);
  if (opposingLeadSuit && SUITS[lead.suit].beats === opposingLeadSuit) {
    total += COUNTER_BONUS;
    parts.push(`counter +${COUNTER_BONUS}`);
  }
  if (weatherSuit && cards.some((c) => c.suit === weatherSuit)) {
    total += WEATHER_BONUS;
    parts.push(`weather +${WEATHER_BONUS}`);
  }
  const combo = comboOf(cards);
  if (combo) {
    total += combo.bonus;
    parts.push(`${combo.name.toLowerCase()} +${combo.bonus}`);
  }
  if (boons.includes('kindled') && cards.some((c) => c.suit === 'ember')) {
    total += 2; parts.push('kindled +2');
  }
  if (boons.includes('deep-current') && cards.some((c) => c.suit === 'tide')) {
    total += 2; parts.push('deep current +2');
  }
  return { total, lead, combo, parts };
}

export function resolveRound(playerCards, rivalCards, weatherSuit, boons = []) {
  const rivalLead = rivalCards.reduce((b, c) => (c.rank > b.rank ? c : b), rivalCards[0]);
  const playerLead = playerCards.reduce((b, c) => (c.rank > b.rank ? c : b), playerCards[0]);
  const player = scorePlay(playerCards, rivalLead.suit, weatherSuit, boons);
  const rival = scorePlay(rivalCards, playerLead.suit, weatherSuit, []);
  const diff = player.total - rival.total;
  return {
    player, rival, diff,
    winner: diff > 0 ? 'player' : diff < 0 ? 'rival' : 'draw',
    damage: Math.abs(diff),
  };
}

// Every legal play from a hand within an energy budget — the hint search
// and the rival both think with this.
export function legalPlays(hand, energy) {
  const plays = [];
  for (const card of hand) if (card.cost <= energy) plays.push([card]);
  for (let i = 0; i < hand.length; i++)
    for (let j = i + 1; j < hand.length; j++) {
      const pair = [hand[i], hand[j]];
      if (comboOf(pair) && playCost(pair) <= energy) plays.push(pair);
    }
  return plays;
}

// Hint: the play that wins by most against the rival's declared intent,
// holding back royals when a cheaper play already wins.
export function bestHint(hand, energy, intentSuit, weatherSuit, boons = []) {
  let best = null;
  for (const play of legalPlays(hand, energy)) {
    const scored = scorePlay(play, intentSuit, weatherSuit, boons);
    const thrift = play.some((c) => c.royal) ? 2.5 : 0;
    const value = scored.total - playCost(play) * 0.6 - thrift;
    if (!best || value > best.value) best = { play, scored, value };
  }
  return best;
}
