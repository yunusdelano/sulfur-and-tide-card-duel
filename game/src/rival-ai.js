// Nyai Laras, keeper of the five islands. She declares an intent suit each
// round (so her play can be read and countered), then chooses her actual
// play after seeing yours — and she remembers which suits you favour,
// leaning her intent toward the suit that counters your habit.

import { SUITS, SUIT_ORDER } from './cards.js';
import { legalPlays, resolveRound, scorePlay } from './duel-engine.js';

export class RivalBrain {
  constructor(islandIndex) {
    this.islandIndex = islandIndex;
    this.suitMemory = { ember: 0, rimba: 0, gale: 0, tide: 0 };
    this.roundsSeen = 0;
  }

  remember(playerCards) {
    for (const card of playerCards) this.suitMemory[card.suit] += 1;
    this.roundsSeen += 1;
  }

  favouriteSuitOfPlayer() {
    return SUIT_ORDER.reduce((best, s) => (this.suitMemory[s] > this.suitMemory[best] ? s : best), 'ember');
  }

  counterSuit(suit) {
    return SUIT_ORDER.find((s) => SUITS[s].beats === suit);
  }

  // Intent: early islands telegraph honestly; later she hunts your habit.
  declareIntent(hand, rng) {
    const suitsInHand = [...new Set(hand.map((c) => c.suit))];
    if (this.roundsSeen >= 2 && rng() < 0.35 + this.islandIndex * 0.12) {
      const hunt = this.counterSuit(this.favouriteSuitOfPlayer());
      if (suitsInHand.includes(hunt)) return hunt;
    }
    const strongest = hand.reduce((b, c) => (c.rank > b.rank ? c : b), hand[0]);
    return strongest.suit;
  }

  intentLine(intentSuit) {
    const lines = {
      ember: '“The caldera stirs. I reach for EMBER.”',
      tide: '“The moon pulls. I reach for TIDE.”',
      gale: '“The monsoon turns. I reach for GALE.”',
      rimba: '“The jungle listens. I reach for RIMBA.”',
    };
    return lines[intentSuit];
  }

  // Choose the play that minimises her damage, saving royals when ahead.
  choosePlay(hand, energy, playerCards, weatherSuit, lifeLead, rng) {
    const plays = legalPlays(hand, energy);
    if (!plays.length) return [hand[0]];
    let best = null;
    for (const play of plays) {
      const result = resolveRound(playerCards, play, weatherSuit);
      let value = -result.diff; // positive when she wins the round
      if (play.some((c) => c.royal) && lifeLead > 4) value -= 3; // hoard royals
      value -= play.reduce((s, c) => s + c.cost, 0) * 0.35;
      value += rng() * (2.2 - this.islandIndex * 0.4); // sharper on later islands
      if (!best || value > best.value) best = { play, value };
    }
    return best.play;
  }

  previewStrength(hand, energy, intentSuit, weatherSuit) {
    let best = 0;
    for (const play of legalPlays(hand, energy)) {
      const lead = play.reduce((b, c) => (c.rank > b.rank ? c : b), play[0]);
      if (lead.suit === intentSuit)
        best = Math.max(best, scorePlay(play, null, weatherSuit).total);
    }
    return best;
  }
}
