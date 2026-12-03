# Agent Instructions

Shared rulebook for every coding agent in this repo (Claude Code, Antigravity, others). Edit only this file - `CLAUDE.md` just imports it. Keep it under 12,000 bytes: Antigravity truncates a rule file at 24,000 bytes, and all rules (this file plus global ones) share a 20,000-token budget.

## Project

Nova Zombie Simulator - browser game on q5.js + q5play. Player controls a zombie, converts humans, avoids soldiers (shoot), evades/uses doctors (heal zombies back to human). Designed by Anthony, coded by Michael (+ LLM assists). Deployed to GitHub Pages.

## Commands

```bash
npm install       # setup
npm run dev       # vite dev server (port 5173, auto-open)
npm run build     # production build to dist/
npm run preview   # serve dist/ locally
npm run deploy    # bumps version (scripts/bump-version.js), builds with DEPLOY_ENV=GH_PAGES, publishes via gh-pages
```

No lint and no test suite. Don't assume Vitest/Playwright/Standard exist until actually set up. Verify changes by running the game.

Dev-only debug key: in `npm run dev` builds, `l` toggles the soldier line-of-sight overlay (`params.debugSight`, see `docs/overview.md`).

## Architecture

Single q5 sketch, `new Q5(p => {...})` instance mode, entry `src/nova-zombie-simulator.js`. Everything else is entity classes imported into that one file - no engine layer, no entity registry. `import 'q5'` then `import 'q5play'` at the top; keep that order.

**Entities**: `nova.mobile.js` (`Mobile` base) extended by `nova.human.js`, `nova.zombie.js`, `nova.soldier.js`, `nova.doctor.js`, `nova.player.js`. `Mobile` owns a kinematic q5play `Sprite` (created in the passed-in group), Perlin-noise wander that sets `sprite.vel`, `steerToward`/`steerAway` nudges, screen wrap, and `proximityTo()`. The sprite is the source of truth: `display()` copies `sprite.x/y` back into the entity's `x/y` after the physics step. Don't write sprite positions per frame (screen wrap is the one deliberate exception).

**State**: all mutable game state lives in one `params` object inside the sketch closure - score, level, lives, limits, a q5play `Group` per entity type (`humans`/`zombies`/`doctors`/`soldiers`), and parallel entity arrays (`humanList`/`zombieList`/...). Groups drive collision; lists hold the entity objects. `findBySprite(list, sprite)` maps a sprite back to its entity.

**Collisions**: `overlaps()` callbacks, no nested-loop distance checks. Group-vs-group (`groupA.overlaps(groupB, cb)`) are registered once in setup. The player's are sprite-vs-group (`player.sprite.overlaps(group, cb)`), re-registered in every `startGame()` on the new player sprite (the old sprite, and its callbacks, is deleted).

**Transformation, not state flags**: human to zombie, zombie healed to human, etc. = delete old sprite, `new` the other class at same x/y in the other group, splice old list, push new list.

**Modes**: `gameMode` string enum (`ATTRACT`, `PLAYING`, `PAUSED`, `ROUND_OVER`, `GAME_OVER`, `HELP`) drives an if-chain in `p.draw()`. `params.previousMode` lets `HELP` overlay any state and restore on exit. Change modes only via `setMode()` - it also freezes physics and hides sprites outside play. Static screens redraw every frame (there is no dirty flag).

**Rounds**: `resetLevel()` calls `group.deleteAll()` (not `removeAll()`, which leaks sprites), increments `level` and raises `soldierLimit`/`humanLimit` on even levels, then respawns humans/soldiers/doctors (not the player), so round 2 is the first with extra units. `startGame()` also resets score/level, restores `baseLimits`, and recreates the player. Round-over does `await sleep(1000)` before `resetLevel()` - async in the draw path is intentional.

## Conventions

- Plain JavaScript (TypeScript migration maybe someday). Node 22 LTS. Vite build.
- camelCase vars/functions, PascalCase classes, relative imports.
- Commits: Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`...).
- Styling: plain `css/style.css`, no CSS framework.
- No save/persistent state yet.
- Push back when a request seems wrong; don't agree by default. Ask when a request is genuinely ambiguous.

## Docs

- `docs/overview.md` - architecture/feature reference; keep in sync with real structure.
- `docs/plans/NN.semantic-name.md` - design/refactor plans: two-digit prefix, dot, kebab-case. When a plan changes mid-implementation, append reasoning to the same file; don't rewrite history. A spec and its implementation plan share one NN with `.spec` / `.plan` suffixes (e.g. `07.auto-versioning.spec.md`, `07.auto-versioning.plan.md`). Superpowers skills default to `docs/superpowers/` - save their output here instead.
- Module-specific AI-context docs (if added) go in `docs/src/`, mirroring `src/`.

## Start of Session

1. Run `bd prime` before touching anything. Claude Code (`.claude/settings.json`) and Antigravity (`.agents/hooks.json`) do this via SessionStart hooks; if no `bd prime` output is in your context, run it yourself.
2. `bd ready`, pick a bead, `bd update <id> --claim`.
3. In sandboxed agents (Antigravity, Codex), prefix local `bd` commands with `DOLT_ROOT_PATH=/tmp` so embedded Dolt doesn't fail with `EPERM` on `~/.dolt/config_global.json`. Only `bd dolt push`/`pull`, `git fetch`/`push`, and `gh` need to run outside the sandbox (try sandboxed first, then retry one command at a time).

## Before You Stop (Handoff)

Always, even mid-task, leave a note on the bead you worked:

```bash
bd update <id> --append-notes "DONE: ... / NOT DONE: ... / NEXT: ..."
```

Use `--append-notes`, never `--notes` (it silently replaces). Questions for the maintainer go in the same note, prefixed `QUESTION:`.

## Decisions

Settled choices are stored as `bd remember --key decision-<slug> "..."` and show up in `bd prime`. Never change or `bd forget` a `decision-*` memory. If you disagree, say so in your handoff note and keep following it.

## Concurrency

One agent per working tree at a time. `--claim` locks a task, not files. Parallel work needs a separate git worktree (`.worktrees/`, gitignored).

## Git Profile: Team-Maintainer

This repo opts into the team-maintainer profile (sole maintainer). Agents may close beads, commit, and push (`git push`, `bd dolt push`) at session close. A "don't commit" or "don't push" instruction in the current session still wins. Never force-push.

## Non-Interactive Shell Commands

Shell `cp`/`mv`/`rm` may be aliased to `-i` and hang the agent. Use `cp -f`, `mv -f`, `rm -f`, `rm -rf`, `cp -rf`. For `ssh`/`scp` use `-o BatchMode=yes`; for `brew` set `HOMEBREW_NO_AUTO_UPDATE=1`.

<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:46cd31e7 -->
## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See <https://github.com/gastownhall/beads/blob/main/docs/core-concepts/sync-concepts.md> for details and anti-patterns.

## Agent Context Profiles

The managed Beads block is task-tracking guidance, not permission to override repository, user, or orchestrator instructions.

- **Conservative (default)**: Use `bd` for task tracking. Do not run git commits, git pushes, or Dolt remote sync unless explicitly asked. At handoff, report changed files, validation, and suggested next commands.
- **Minimal**: Keep tool instruction files as pointers to `bd prime`; use the same conservative git policy unless active instructions say otherwise.
- **Team-maintainer**: Only when the repository explicitly opts in, agents may close beads, run quality gates, commit, and push as part of session close. A current "do not commit" or "do not push" instruction still wins.

## Session Completion

This protocol applies when ending a Beads implementation workflow. It is subordinate to explicit user, repository, and orchestrator instructions.

1. **File issues for remaining work** - Create beads for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **Handle git/sync by active profile**:

   ```bash
   # Conservative/minimal/default: report status and proposed commands; wait for approval.
   git status

   # Team-maintainer opt-in only, unless current instructions forbid it:
   git pull --rebase
   bd dolt push
   git push
   git status
   ```

5. **Hand off** - Summarize changes, validation, issue status, and any blocked sync/commit/push step

**Critical rules:**

- Explicit user or orchestrator instructions override this Beads block.
- Do not commit or push without clear authority from the active profile or the current user request.
- If a required sync or push is blocked, stop and report the exact command and error.
<!-- END BEADS INTEGRATION -->
