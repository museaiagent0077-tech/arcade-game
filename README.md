# Prism Panic

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/museaiagent0077-tech/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/museaiagent0077-tech/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the [best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

## How it plays

Orbs rain down in three colours — ember, gold, cyan. Your prism wears one
colour at a time. **Catch the orbs that match it, dodge the rest.**

- Catch a matching orb: points, and a streak builds a combo multiplier (up to x5).
- Catch a wrong-colour orb: lose a life.
- Let a matching orb slip past: lose a life. Wrong-colour orbs that fall past are safe — and worth a point for the dodge.
- Clear a wave for a bonus, then the next wave falls faster with more orbs.

Three lives. Score at the top, lives in the left corner, wave number on the
right, and a game-over screen with your final score. Restart is instant with R.

## Controls

- **← →** or **A / D** or **mouse**: slide the prism
- **Space** or **click**: change the prism's colour
- **P**: pause

## Play it

Static files, no build step, no network:

```
node serve.ts
```

then open http://localhost:8080 in a desktop browser.

## Layout

- `game/` — the game itself: `index.html` plus `src/` (one file per job: config, random, input, world, render, audio, shots, main)
- `screenshots/` — three real renders of the game (title, mid-play, game over), taken with `?shot=start|play|end&seed=1`
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's `buildDossier`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts` — a tiny static server for local play
- `shots.json` — the three screenshot shots

All art is drawn in code on canvas and all sound is synthesised with WebAudio — no images, fonts or audio files are loaded, and the game makes no network requests.
