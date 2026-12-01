# NOVA ZOMBIE SIMULATOR

A browser game in [q5.js](https://q5js.org/home) + [q5play](https://q5play.org), designed by my son, coded by us (with LLM assists).

Play it at https://michaelpaulukonis.github.io/nova-zombie-simulator

![a screenshot of Nova Zombie Simulator play](./docs/nvs_screenshot.00.png)

## How to play

You are a zombie. Bite every human to clear the round. Each round brings more humans and more soldiers.

- 😃 **Humans** run from zombies. Bite one and it turns into a zombie that hunts on its own.
- ✭ **Soldiers** chase you and other zombies. Touching one costs you a life (you get 2 seconds of invulnerability after a hit). Zombies they catch turn into tombstones.
- ⛑ **Doctors** chase zombies and heal them back into humans, then rest for a few seconds.

Controls: arrow keys move, `p` or space pauses, `h` toggles help. Three lives; game over when they're gone.

## Development

```bash
npm install
npm run dev       # vite dev server on http://localhost:5173
npm run build     # production build to dist/
npm run preview   # serve dist/ locally
```

Architecture notes live in [docs/overview.md](./docs/overview.md); design and refactor plans in [docs/plans/](./docs/plans/).

### Box2D (physics) is pinned locally

q5play loads its Box2D physics engine at runtime with `import.meta.resolve('box2d3-wasm')`. Browsers can't resolve that bare name on their own, and q5play then falls back to an unpinned build on the q5play.org CDN, which broke the game in Nov 2026 when the CDN drifted out of sync with q5play 4.3. So:

- `index.html` has an import map pointing `box2d3-wasm` at `./box2d3/entry.mjs`.
- The `copy-box2d` script (run automatically by `predev` and `prebuild`) copies `node_modules/box2d3-wasm` into `public/box2d3/`, which is gitignored.

Upgrading q5play? Make sure the `box2d3-wasm` version it depends on gets installed, since that's what ships.

## Publishing

`npm run deploy` builds and publishes to GitHub Pages. Before building, `predeploy` auto-bumps the version:

- `scripts/bump-version.js` reads commit messages since the last release tag and picks a bump level from [Conventional Commits](https://www.conventionalcommits.org/): `feat:` → minor, `fix:`/other → patch, `!:` or `BREAKING CHANGE` → major.
- It commits the bump (`chore(release): vX.Y.Z`) and creates an annotated tag, both local only.
- After deploying, push the release yourself: `git push --follow-tags`.
- Nothing to release (no commits since the last tag)? The script skips the bump and deploy continues as-is.

Current version is shown in-game: bottom-right corner of the title screen, and in the HELP overlay (press `h`).

## Roadmap

Open bugs and tasks are tracked in beads (`bd ready`). Bigger ideas:

- other graphics? This is more an Anthony concern, but he does love emojis
- soldiers shoot bullets, not kill-on-contact (see [docs/plans/02.soldier-bullet-system.md](./docs/plans/02.soldier-bullet-system.md))
- extra lives, mechanical tweaks
- power-packs that give temporary invulnerability
- better help screen: keys, invulnerability after a hit, doctors resting after a heal
- more visual feedback: sleeping doctors, bullets
- dark playfield instead of light?
  - I like the title screen better than the playscreen hah hah hah

## Libraries

- q5.js: https://q5js.org/home - https://github.com/q5js/q5.js
- q5play: https://q5play.org - https://github.com/q5play/q5play
- box2d3-wasm (q5play's physics): https://github.com/Birch-san/box2d3-wasm
- [Vite](https://vitejs.dev/) for dev server and build

## Audio

Bone Crunch by Clearwavsound -- https://freesound.org/s/524609/ -- License: Attribution 3.0

wilhelm_scream.wav by Syna-Max -- https://freesound.org/s/64940/ -- License: Attribution NonCommercial 4.0

Layered Gunshot 7.wav by Xenonn -- https://freesound.org/s/128297/ -- License: Creative Commons 0

Carpenter meets Tron Seq (120 BPM).wav by Xinematix -- https://freesound.org/s/262442/ -- License: Attribution 4.0

Loopy Thing.wav by jarethorin -- https://freesound.org/s/425941/ -- License: Creative Commons 0

Tremolo Strings 2 by nomiqbomi -- https://freesound.org/s/578581/ -- License: Creative Commons 0

Bite (Cartoon Style) by Jofae -- https://freesound.org/s/353067/ -- License: Creative Commons 0

Nom Noise by TheDragonsSpark -- https://freesound.org/s/543386/ -- License: Attribution 4.0

nom ! by chestnutjam -- https://freesound.org/s/399289/ -- License: Creative Commons 0

Sound Effect by <a href="https://pixabay.com/users/fredchaferfrommedia-29969733/?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=120135">James White</a> from <a href="https://pixabay.com/sound-effects//?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=120135">Pixabay</a>


## Other resources

- https://www.dafont.com/charriot-deluxe.font
  - as seen @ https://glicpixxx.love/
