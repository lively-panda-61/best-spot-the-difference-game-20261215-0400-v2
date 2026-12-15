# best-spot-the-difference-game-20261215-0400-v2

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/lively-panda-61/best-spot-the-difference-game-20261215-0400-v2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/lively-panda-61/best-spot-the-difference-game-20261215-0400-v2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**The Clockmaker's Vault** — a spot-the-difference game of six clockwork workshops and fifty-two planted differences. Every room is a dense, lamplit interior painted entirely in code on canvas: packed bookshelves and specimen jars, wall clocks, hanging lamps, a sleeping cat, and a different centerpiece in each workshop — a grandfather clock, a gear wall, three pendulums, a brass astrolabe, an emerald vault door, and a midnight orrery. The twin beside it is identical except for 7–10 differences planted by design: a moon that waned, a crate stencil that changed its word, a gear short of teeth, a pendulum swinging wider, a planet that tilted its ring.

Ring a find on either picture and it answers with a gold ring, a check badge, a particle burst and a chime that climbs with your combo chain. A miss costs five seconds and shakes the panel; hints ring one hiding difference in dashed cyan for a score price; under thirty seconds the picture frames themselves pulse red. Three difficulties scale the clock and the hint count, finishing a workshop teaches every difference by name with a star rating, and progress persists between visits. Play by mouse or touch, or aim a keyboard reticle with the arrow keys and spot with Enter. All art is procedural canvas, all sound is synthesized WebAudio — no assets, no network requests, no build step.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Tests and the make.fun hand-in:

```sh
node --test tests/*.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

A staged link opens mid-hunt, e.g. `index.html#scene=4&found=4&time=96&combo=3`.

## Layout

- `game/index.html`, `game/styles.css` — page chrome, HUD, menu and overlay
- `game/src/main.js` — screens, input, markers, particles, the hunt loop
- `game/src/hunt-state.js` — pure hunt logic (finds, misses, hints, clock, stars)
- `game/src/scene-catalog.js` — the six workshops and their 52 planted differences
- `game/src/room-layout.js` — deterministic shelf and element layout both twins share
- `game/src/room-painter.js` — paints one workshop panel, applying differences to the twin
- `game/src/paint-helpers.js` — gears, clock faces, wood, glass and glow helpers
- `game/src/vault-audio.js` — synthesized chimes, thuds and ticks, no audio files
- `tests/vault-hunt.test.mjs` — logic and catalog tests
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?ref=q85rcyn4&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
