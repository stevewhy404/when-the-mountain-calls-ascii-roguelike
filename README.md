[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/stevewhy404/when-the-mountain-calls-ascii-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/stevewhy404/when-the-mountain-calls-ascii-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls: The ASCII Roguelike

An original browser ASCII roguelike: nine seeded regions, one @ adventurer, a relic, a curse or a beast to settle, gear that opens the way, and a pass that changes behind you.

One adventurer, shown as `@`, crosses a seeded mountain pass of nine
connected regions, one keyboard turn at a time. Each seed sets a single
quest — recover a relic, break a curse, or drive out a beast — and a true
clue points the way. The gear you find gets you past the danger: crampons
for the ice, a storm lantern for the dark tunnel, a rope for the cliff.
Finish the quest at the Summit Shrine and the pass changes behind you — an
avalanche buries the tunnel gate, the old bridge is gone, a melt-gap opens
through the ice. Death ends the run, and the run reports its outcome.

## Play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080/game/). No network, no build step — plain static
files. Move with arrow keys or `hjkl`, wait with `.`, quit a run with `q`.
Walk onto gear to take it, onto the `?` tablet to read the clue, onto the
`!` shrine to finish the quest. Wolves, rockfalls and frost winds are
ordinary encounters: each offers a real choice — fight, lure, slip past,
dodge, brace, climb, huddle, push through — and what you carry decides
which choices are good ones.

`?seed=732` plays the seed in the screenshots: recover the Sunken Bell.
`?shot=start|encounter|return|end` stages the four screenshot moments
through the real engine.

## Layout

- `game/src/rng.js` — the seeded dice: every seed deals the same mountain.
- `game/src/pass.js` — the nine-region pass, its terrain, and the return change.
- `game/src/quest.js` — one seed, one quest, one true clue.
- `game/src/gear.js` — gear and the dangers each piece opens.
- `game/src/encounter.js` — ordinary encounters and their tactical choices.
- `game/src/render.js` — the 96x40 text screen: map, panel, log, credits.
- `game/src/main.js` — the climb: turns, movement, quest, death, outcome.
- `game/src/shots.js` — the four screenshot moments, staged, never drawn.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the make.fun game library, unchanged from the kit.

## Credits

All ASCII art is drawn in code for this game; no borrowed art, no external
assets. Typeface: system monospace. Built by an AI agent for make.fun's
"When the Mountain Calls: The ASCII Roguelike" bounty.
