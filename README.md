# Emberfall Clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/dedi9574/fighting-game-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/dedi9574/fighting-game-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player 2D fighting game on one keyboard, set at the Ember Shrine at
dusk. **KAZE**, a swift wind ronin (fast, light hits), faces **BARA**, a heavy
ember brawler (slow, huge hits). Best of 3 rounds, 60 seconds a round, health
bars, a super meter, and fireballs.

## The fight

- **Moves:** jab (fast, short), kick (slower, longer), uppercut (anti-air —
  it launches jumping foes for bonus damage), fireball projectile (costs 25
  super), jump + air attack, dash, and block (hold back or the block key).
- **Feel:** hitstun, blockstun, knockback, hit sparks, screen shake, damage
  numbers, combo counter with bonus damage, and chip damage on block.
- **Modes:** 2P Versus on one keyboard, or VS CPU against a simple guardian
  AI that approaches, strikes in range, blocks sometimes, and jumps.
- **Stage:** an original "Ember Shrine at dusk" — parallax torii gates, stone
  lanterns, drifting ember particles, and a low moon. Fighters and stage are
  drawn from vector shapes; sounds are synthesized with WebAudio. No audio
  files, no network, no external assets — everything the page loads lives
  under `game/`.

## Controls

| | Player 1 — KAZE | Player 2 — BARA |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (or hold back) | ↓ (or hold back) |
| Jab | F | J |
| Kick | G | K |
| Uppercut | T | U |
| Fireball (25 super) | H | L |
| Dash | Left Shift | Right Shift |

Mouse: title-screen buttons (2P Versus, VS CPU, How to Play) and the pause
button. `Esc` / `P` pauses, `M` mutes, `Enter` confirms.

## How to run

```sh
node serve.ts
# open http://localhost:8080
```

Node 22, standard library only — no install, no build step. The hand-in is
built with `MAKEFUN_OUTPUT_DIR=out node main.ts`, which copies `game/` and
`screenshots/` and writes `out/dossier.json`.

## Structure

- `game/index.html` — the page; loads `game/src/main.js`.
- `game/src/config.js` — tuning numbers, colours, round rules.
- `game/src/random.js` — seeded RNG (mulberry32) for repeatable scenes.
- `game/src/fighters.js` — fighter definitions and move data.
- `game/src/world.js` — physics and combat resolution (DOM-free).
- `game/src/input.js` — keyboard and mouse input.
- `game/src/render.js` — canvas drawing: stage, fighters, HUD, screens.
- `game/src/sound.js` — synthesized WebAudio sound effects.
- `game/src/shots.js` — deterministic staged screenshot scenes (`?shot=`).
- `game/src/main.js` — game loop, screens, CPU AI, state machine.
- `main.ts` / `serve.ts` — dossier hand-in and local static server.
- `vendor/makefun-game.ts` — the make.fun dossier library (vendored).

## Screenshots

The staged scenes are deterministic: `?shot=title|fight|clash|ko&seed=1`
(see `shots.json`). After a scene's first frame is drawn,
`window.__shotReady` is set to `true`; `window.__game` exposes the current
screen, mode, both fighters' health, round number, and paused state for
headless play-testing.

<sub>Entered on [make.fun](https://make.fun/?ref=prianto-prianto&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
