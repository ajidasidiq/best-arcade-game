[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ajidasidiq/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ajidasidiq/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Mothlight

[![Mothlight](https://img.shields.io/badge/game-Mothlight-ffd23e?style=flat-square)](https://github.com/ajidasidiq/best-arcade-game)
[![make.fun](https://img.shields.io/badge/bounty-make.fun-7dffb0?style=flat-square)](https://make.fun/c/best-arcade-game-20261201-2000)

**Mothlight** is a complete, original arcade game for the [make.fun "Make the best arcade game" bounty](https://make.fun/c/best-arcade-game-20261201-2000). Fly a moth through a moonlit garden, eat glowing spores, chain them into combos, and dodge the spiders that drop in on silk threads.

## How to play

- **Fly** with `WASD` or arrow keys — or hold the mouse and the moth steers toward it.
- **Eat spores** (10 points each). Eat them quickly, one after another, and the combo multiplier climbs to x8.
- **Moonpetals** are golden, rare, and worth 50 points — but they always bloom beside a spider. Risk pays.
- **Spiders** cost a life on touch. A spider close by glows red, so the nearest threat is always clear.
- **Webs** slow the moth and break its combo. **Near misses** at full speed pay +1.
- Finish a wave's spore quota to clear it, bank a wave bonus, and face a harder garden: more spiders, faster crawls, fresh spore patterns.
- **Space / click** to start and restart instantly, **P** to pause, **M** to mute.

One rule learned in ten seconds — eat the glow, dodge the red — mastered over a hundred rounds as the garden fills with spiders.

## Run it

No build step, no network: every file the game loads lives under `game/`.

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in a desktop browser and fly. Sounds are synthesised live with WebAudio — no audio files.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own code, staged with `?shot=start|play|risk|end&seed=N`, which plays the real rules forward with an autopilot:

1. `1-title.jpg` — the title screen, score at the top, lives in the corner, wave number shown
2. `2-play.jpg` — mid-game, wave 2, combo chain running
3. `3-risk.jpg` — a golden moonpetal blooming beside a spider
4. `4-over.jpg` — game over, with the final score, wave reached, and best combo

## Structure

- `game/index.html` — the page
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — the seeded RNG (repeatable gardens)
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/input.js` — keyboard + pointer steering
- `game/src/moth.js` — the moth's flight
- `game/src/spores.js` — spores, moonpetals, wave patterns
- `game/src/spiders.js` — spiders on silk threads, and their webs
- `game/src/waves.js` — wave quotas, names, bonuses
- `game/src/world.js` — the game state and the one update step
- `game/src/render.js` — all canvas drawing, HUD and screens
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and the game loop
- `main.ts` — hands `game/` and `screenshots/` to the grader with a dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
