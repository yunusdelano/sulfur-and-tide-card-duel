// The 48 spirits of the archipelago: four suits on a counter wheel.
// Ember burns Rimba, Rimba breaks Gale, Gale drives Tide, Tide douses Ember.
// Each suit has three illustrated ages — young (1-4), elder (5-8), royal (9-12) —
// and every rank is its own named spirit with its own cost and gift.

import { ART_DATA } from './art-data.js';

export const SUITS = {
  ember: { name: 'EMBER', glyph: '▲', color: '#ff7a2f', deep: '#7a2405', beats: 'rimba', verb: 'burns' },
  rimba: { name: 'RIMBA', glyph: '❧', color: '#7dd069', deep: '#1d4d1a', beats: 'gale', verb: 'breaks' },
  gale:  { name: 'GALE',  glyph: '≋', color: '#6fd3e7', deep: '#14495e', beats: 'tide', verb: 'drives' },
  tide:  { name: 'TIDE',  glyph: '≈', color: '#4f9dff', deep: '#123a6e', beats: 'ember', verb: 'douses' },
};

export const SUIT_ORDER = ['ember', 'rimba', 'gale', 'tide'];

const NAMES = {
  ember: ['Cinder Pup', 'Spark Coil', 'Ash Dancer', 'Lava Sprite', 'Obsidian Horn', 'Sulfur Maw',
          'Caldera Hound', 'Magma Elder', 'Ashen Duchess', 'Pyre Regent', 'Queen of Cinders', 'SOVEREIGN OF THE CALDERA'],
  tide: ['Pebble Turtle', 'Foam Skipper', 'Coral Nipper', 'Moonpool Cub', 'Reefback Elder', 'Pearl Diver',
         'Lagoon Warden', 'Islandback Ancient', 'Pearl Duchess', 'Reef Regent', 'Queen of the Shoal', 'SOVEREIGN OF THE DEEP'],
  gale: ['Downy Swift', 'Kite Chick', 'Monsoon Pip', 'Cyclone Fledgling', 'Storm Hawk', 'Thunder Talon',
         'Tradewind Hunter', 'Tempest Elder', 'Zephyr Duchess', 'Monsoon Regent', 'King of Crosswinds', 'SOVEREIGN OF THE STORM'],
  rimba: ['Moss Cub', 'Fern Prowler', 'Firefly Stalker', 'Rootclaw Kit', 'Orchid Tiger', 'Vineback Elder',
          'Canopy Ambusher', 'Banyan Ancient', 'Jungle Duchess', 'Rainforest Regent', 'King of the Understory', 'SOVEREIGN OF THE BANYAN'],
};

const GIFTS = {
  ember: 'burns for +1 next round', tide: 'heals you 1 when it wins',
  gale: 'draws a card when it wins', rimba: 'roots the rival: −1 next round',
};

export function spiritAge(rank) {
  return rank <= 4 ? 'young' : rank <= 8 ? 'elder' : 'royal';
}

export function makeSpirit(suit, rank) {
  return {
    id: `${suit}-${rank}`,
    suit,
    rank,
    name: NAMES[suit][rank - 1],
    cost: Math.ceil(rank / 3),
    power: rank,
    age: spiritAge(rank),
    art: ART_DATA[`${suit}-${spiritAge(rank)}`],
    gift: GIFTS[suit],
    royal: rank >= 9,
  };
}

export function fullDeck() {
  const deck = [];
  for (const suit of SUIT_ORDER) for (let rank = 1; rank <= 12; rank++) deck.push(makeSpirit(suit, rank));
  return deck;
}

// The player's starting deck leans young; campaign drafts add elders and royals.
export function starterDeck() {
  const deck = [];
  for (const suit of SUIT_ORDER) for (let rank = 1; rank <= 8; rank++) deck.push(makeSpirit(suit, rank));
  return deck;
}

export function rivalDeck(islandIndex) {
  const deck = [];
  const top = 8 + islandIndex; // later islands field royals
  for (const suit of SUIT_ORDER) for (let rank = 2; rank <= Math.min(12, top); rank++) deck.push(makeSpirit(suit, rank));
  return deck;
}

export function shuffle(deck, rng) {
  const a = [...deck];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function seededRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
