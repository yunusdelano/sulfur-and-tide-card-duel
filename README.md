# Sulfur & Tide — volcano-spirit card duel

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/yunusdelano/sulfur-and-tide-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/yunusdelano/sulfur-and-tide-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Entry for the make.fun bounty [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

A five-island campaign against Nyai Laras, keeper of the caldera crown.
48 illustrated spirits across four suits on a counter wheel — EMBER burns
RIMBA, RIMBA breaks GALE, GALE drives TIDE, TIDE douses EMBER. She declares
her intent suit every round and remembers your favourite; answer with one
spirit or a combining pair (same-suit pair +4, rising sequence +5, royal
escort +3), bend the totals with island weather, and draft spirits and
boons between islands.

![The duel table](screenshots/1-cover-duel.jpg)

## Play

Static files, no build step, no network: serve `game/` with any static
server (`node serve.ts`, then http://localhost:8080) and open it in desktop
Chrome. Mouse or keyboard (1–6 select, Enter plays, H hints).

Screenshot presets: `?shot=duel`, `?shot=title`, `?shot=draft`,
`?shot=endings` (add `&seed=N`).

## Layout

- `game/` — the playable game (`index.html`, `styles.css`, `src/` modules:
  cards, duel-engine, rival-ai, campaign, render-cards, audio, main;
  `assets/` illustrated spirit art)
- `screenshots/` — 4 renders of the game itself (cover first)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts`
- `shots.json` — screenshot preset list

MIT licensed; see `LICENSE`.
