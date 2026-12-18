// The five-island campaign: each island changes the weather (one suit is
// favoured +2), Nyai Laras fields older spirits, and between islands you
// draft one spirit of three and choose a boon that bends the rules.

export const ISLANDS = [
  { name: 'EMBER SHOAL', weather: 'ember', rivalLife: 20, blurb: 'Warm shallows. Ember spirits burn brighter here.' },
  { name: 'PEARL LAGOON', weather: 'tide', rivalLife: 22, blurb: 'Moonlit water. The tide answers when called.' },
  { name: 'ASHEN CALDERA', weather: 'ember', rivalLife: 24, blurb: 'The volcano wakes. Laras stops being polite.' },
  { name: 'MONSOON REACH', weather: 'gale', rivalLife: 26, blurb: 'Crosswinds. Gale spirits ride the storm.' },
  { name: 'BANYAN THRONE', weather: 'rimba', rivalLife: 30, blurb: 'The root of the archipelago. Win the crown.' },
];

export const BOONS = [
  { id: 'kindled', name: 'KINDLED HEART', text: 'Your EMBER plays score +2.' },
  { id: 'deep-current', name: 'DEEP CURRENT', text: 'Your TIDE plays score +2.' },
  { id: 'second-wind', name: 'SECOND WIND', text: 'Start each duel with +1 energy every round.' },
  { id: 'thick-bark', name: 'THICK BARK', text: 'Start each duel with +6 life.' },
  { id: 'keen-eye', name: 'KEEN EYE', text: 'Draw 6 cards instead of 5 each round.' },
  { id: 'ember-ward', name: 'EMBER WARD', text: 'Take 1 less damage every round you lose.' },
];

export function draftChoices(deckPool, rng, count = 3) {
  const pool = [...deckPool];
  const picks = [];
  while (picks.length < count && pool.length) {
    const i = Math.floor(rng() * pool.length);
    picks.push(pool.splice(i, 1)[0]);
  }
  return picks;
}

export function boonChoices(owned, rng, count = 3) {
  const pool = BOONS.filter((b) => !owned.includes(b.id));
  const picks = [];
  while (picks.length < count && pool.length) {
    const i = Math.floor(rng() * pool.length);
    picks.push(pool.splice(i, 1)[0]);
  }
  return picks;
}

export const ENDINGS = {
  victory: {
    title: 'VICTORY — KEEPER OF THE CALDERA',
    text: 'Laras bows, laughing, and presses the obsidian crown into your hands. The five islands keep their weather, and now they keep you.',
  },
  defeat: {
    title: 'DEFEAT — THE TIDE TAKES THE CROWN',
    text: 'The lagoon closes over your last spirit. Laras rows you home under a huge moon. “Come back,” she says, “when your deck has grown teeth.”',
  },
};
