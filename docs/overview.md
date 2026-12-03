# Nova Zombie Simulator - Project Overview

## Project Description

Browser game where the player is a zombie. Bite humans to turn them into zombies; clear every human to finish the round. Soldiers kill zombies (and cost the player a life) on contact, doctors heal zombies back into humans. Each round adds more humans and soldiers.

## Stack

- **Vite** (v2) - dev server and production build. `vite.config.js` sets the GitHub Pages base path (`DEPLOY_ENV=GH_PAGES`), includes `.wav` assets, and injects `__APP_VERSION__` from `package.json`.
- **q5** (v4.7) - p5-compatible canvas/rendering library, used in instance mode (`new Q5(p => {...})`). Also provides image, font, and sound loading (`loadImage`, `loadFont`, `loadSound`).
- **q5play** (v4.3) - sprites, groups, physics stepping, overlap detection, and keyboard input (`p.kb`). Replaced p5.js + p5play + planck + p5js-wrapper; see `docs/plans/04.q5play-migration.md`. Physics is Box2D from the `box2d3-wasm` package, pinned via an import map in `index.html` and copied into `public/box2d3/` by the `copy-box2d` script (otherwise q5play loads an unpinned CDN build that can break; see README).
- **gh-pages** - publishes `dist/` on `npm run deploy` (after `scripts/bump-version.js` bumps the version).

## Core Files

### `src/nova-zombie-simulator.js`

Entry point and the only "engine". Holds all mutable state in one `params` object (score, level, lives, spawn limits, a q5play `Group` per entity type, and parallel entity lists). Loads assets in `preload`, creates the 600x600 canvas and groups in `setup`, registers the group `overlaps()` callbacks, and runs the mode state machine (`ATTRACT`, `PLAYING`, `PAUSED`, `ROUND_OVER`, `GAME_OVER`, `HELP`) in `draw`. All mode changes go through `setMode()`: physics (`p.world.autoStep`) only runs in `PLAYING`, and sprites (`p.allSprites.autoDraw`) are only drawn in `PLAYING`, `ROUND_OVER`, and `GAME_OVER`, so pause and help freeze the board and hide its live sprites. Pause instead shows a dimmed snapshot of the last frame: `pauseGame()` only sets `pauseRequested`, and a q5 `postdraw` hook (`finishPause()`) captures the canvas with `p.get()` once q5play has drawn the sprites - the canvas is already cleared when `p.draw()` starts, so capturing there gives a black frame. Don't hide sprites with per-sprite `visible` while physics is frozen: q5play rebuilds the draw list for shape-only sprites (soldiers) only during a physics step. Also draws the title, help, score, and version screens.

### `src/nova.mobile.js`

`Mobile` base class. Creates a kinematic sprite in the given group, wanders with Perlin noise by setting `sprite.vel`, offers `steerToward`/`steerAway` nudges for AI, wraps around screen edges, and syncs entity `x`/`y` from the sprite in `display()` (the sprite owns the position).

### `src/nova.player.js`

Player zombie. Arrow keys set velocity directly. Tracks lives; `killed()` costs a life and grants 2 seconds of invulnerability with a different sprite image.

### `src/nova.human.js`

Wanders and flees nearby (< 50px) living zombies and the player.

### `src/nova.zombie.js`

AI zombie. Avoids nearby soldiers and doctors (< 50px), chases humans within 100px. `kill()` turns it into a stationary tombstone that stays until the round resets.

### `src/nova.soldier.js`

Chases the nearest visible target within 200px among living zombies and the player (the player is skipped while invulnerable). Line of sight is a q5play raycast (`canSee()`); every entity group blocks it - zombies (tombstones included), humans, doctors, and other soldiers. The player never blocks. No visible target means plain wander. "Shooting" is contact: overlap kills a zombie or costs the player a life.

Dev builds only (`import.meta.env.DEV`, i.e. `npm run dev`): `l` toggles `params.debugSight`, and each soldier then calls `drawSight()` after moving - a faint 200px range circle, a green line to the target it is chasing, and red lines to closer candidates whose line of sight was blocked. The key toggles in any mode, but the overlay only draws in `PLAYING` (`playloop()` is the only caller); the flag persists across games and is deliberately left out of the in-game help.

### `src/nova.doctor.js`

Chases living zombies within 100px. On contact, heals the zombie back into a human, then waits 3 seconds before moving again.

### `index.html`, `css/style.css`

Page shell and styling. The canvas and Start button sit in a `#game-container` div created in `setup`.

## Interactions

All are q5play `overlaps()` callbacks. The three non-player rows are group-vs-group, registered once in `setup`. The two player rows are sprite-vs-group (`player.sprite.overlaps(group, cb)`), re-registered in each `startGame()` on the freshly created player sprite:

| Overlap | Result |
| --- | --- |
| Player + human | Human becomes zombie, score +1 |
| Player + soldier | Player loses a life (unless invulnerable) |
| Zombie + human | Human becomes zombie (no score) |
| Soldier + zombie | Zombie becomes tombstone |
| Doctor + zombie | Zombie becomes human, doctor waits 3s |

A transformation deletes the old sprite and creates the new entity at the same position in the other group and list.

## Game Flow

- **Start**: click the canvas on the attract screen or press the Start button. After game over, click the canvas or press Enter to play again (the Start button also works at any time).
- **Controls**: arrow keys move; `p` or space pauses; `h` toggles help over any mode.
- **Round over**: no humans left. Bell, 1 second pause, then `resetLevel()` clears all groups and respawns humans, soldiers, and doctors (the player stays).
- **Difficulty**: every even round (2, 4, 6...) adds one soldier and two humans. A new game resets to the base counts.
- **Game over**: lives reach 0. Click or Enter restarts; after 15 seconds idle it clears the board and returns to the title screen (attract demo).
- **Audio**: bite, nom, gunshot, scream, heal, bell, and a looping background track.
