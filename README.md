# Harbor City Strikers

A two-minute, top-down soccer match you play in a desktop browser — no
build step, no network, no libraries. Harbor City Strikers (teal) take on
the Riverside Rovers (orange) in a 5-a-side game: first to outscore the
other side before the final whistle.

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/ahadmalam001/best-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/ahadmalam001/best-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html`.

## Controls

- **WASD / Arrow keys** — move the controlled player (yellow marker)
- **SPACE** — hold to charge a shot, release to strike at goal (aims toward
  the mouse when it is over the pitch)
- **X** — pass to the best-placed teammate ahead of you
- **Shift** — sprint
- **Click a teammate** — take control of them
- **Click the pitch** — pass toward that spot
- **R** — restart the match, **M** — mute, **ENTER** — kick off

## The match

Two minutes on the clock, shown with the score in the bar above the pitch.
Teammates hold a shifted formation and support the carrier; the Rovers
press, tackle, dribble and shoot; both keepers track the ball and parry
fast shots. A goal freezes play for a celebration with confetti, then the
conceding team kicks off again. At full time the result screen shows the
final score and the shot count, and R starts a fresh match.

Sounds (kick, whistle, goal cheer, crowd bed) are synthesised with the
Web Audio API — no audio files are loaded. The art is all drawn on canvas:
striped pitch, goals with nets, numbered players and a rolling ball.

## Files

- `game/index.html` — page, scoreboard HUD and styles
- `game/src/main.js` — loop, input handling, HUD, screenshot states
- `game/src/world.js` — match state, ball physics, goals, tackles, saves
- `game/src/ai.js` — teammate and opponent decisions, keeper behaviour
- `game/src/render.js` — pitch, players, ball, banners, confetti
- `game/src/input.js` — keyboard and mouse state
- `game/src/audio.js` — synthesised sound effects
- `game/src/config.js` — teams, formation, physics constants
- `game/src/shots.js` — fixed `?shot=` states used for the screenshots
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the vendored make.fun library

## Screenshots

`screenshots/` holds four renders of the game's own code in a desktop
browser: the title screen, mid-match play, a goal celebration, and the
full-time result. They were taken with `?shot=start|play|goal|end`.

## License

MIT — see `LICENSE`.
