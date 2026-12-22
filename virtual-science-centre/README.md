# Virtual science centre

A 3D science centre that students explore in the browser as a character: an outdoor campus with a herb garden and a playground, and later the plane, rocket and deep sea halls. Stations happen in the world (you push the crate on the seesaw yourself), followed by a short explanation and one or two exam-style checks. Quests, a passport of stamps, XP and badges tie it together.

The plan this follows is the build brief (a Claude Doc, "Virtual science centre: Claude Code build brief"). The look is stylised realism; the reference pages are in `previews/`.

## Run it

```
npm install
npm run dev          # http://127.0.0.1:5173
npm run api          # the sign-in service on this computer, http://127.0.0.1:8787 (see api/README.md)
npm test             # unit tests (formulas, station data, quests, XP, badges, progress, sign-in service)
npm run test:e2e     # end-to-end tests in a real browser (builds first: npm run build)
npm run lint
npm run build        # hosted build in dist/
npm run build:single # one offline file in dist-single/index.html
```

## What is in the first slice

One corner of the campus in the stylised realism look: the entrance building and forecourt, the herb garden, the playground and the three hall gateways (closed, "Opening soon"). You walk a character you can design, talk to Kai the guide and Mr Rahim the gardener, and take three quests. The seesaw station runs end to end: step into the ring, push the 300 N crate along the beam until it balances the 150 N crate, read why, answer two checks, and earn a passport stamp and XP. Progress is saved in the browser. The three halls come next.

## Sign-in, saves and leaderboards

Students never give a name. A teacher makes a class and shares its six-character code; each student picks one of three nicknames the centre makes up (two words and a number, such as Curious Otter 42) and sets a four-digit PIN. After that the class code, nickname and PIN bring their progress back on any device. Anyone can still play as a guest, with progress kept in the browser.

There are three ways the centre can run, and the start screen says which one applies:

| How it is built | Where classes live | What it is for |
| --- | --- | --- |
| `VITE_API_URL=https://… npm run build` | on the sign-in service (`api/`, a Cloudflare Worker with a D1 database) | the hosted centre: progress follows the student between devices, and a class shares one leaderboard |
| `npm run build` or `npm run build:single` with no address | in that one browser's own storage | the offline file and previews: the whole flow works, but a class exists only on that device |
| service set but out of reach | nowhere | guests only until it answers again; nothing a guest does is lost |

What the service stores, and all it stores: class code, nickname, a salted hash of the PIN, stamps, quests, XP, badges, mini-game bests, the character's look and the time of the last save. The requests the game may send are listed in `shared/protocol.ts`; a request with any other field is refused, and tests check both sides. XP is worked out by the service from the stamps, quests and medals, and a score above a game's maximum is dropped, so a leaderboard cannot be topped by editing a save.

The teacher page (`?teacher=1`, or "For teachers" on the start screen) is behind one passphrase. It lists classes, shows each nickname's stamps, XP and bests, resets a PIN, removes a player and deletes a class with all its data. Five wrong PINs or passphrases in a row mean a one-minute wait.

Mini-games are short scored games built from a station's experiment, open once that station is stamped. Each keeps a personal best, pays XP once per medal, and has a class leaderboard beside the one for total XP. The first is Balance rush at the seesaw.

To put the service on your own Cloudflare account, follow `api/README.md`.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/core` | renderer and post-processing, input, quality presets, textures and geometry helpers, shared types |
| `src/world/campus` | the campus: `layout.ts` (where everything sits), `base.ts` (sky, ground, building, gateways, trees), `garden.ts`, `playground.ts`, put together in `scene.ts`; `greybox.ts` is the plain-blocks version tests can fall back on |
| `src/player` | third-person controller with capsule collision, and the character: one rigged body with swappable hair, headwear, glasses and outfits (`avatar/`) |
| `src/stations` | station content (`data/`), the formulas (`physics.ts`), the simulations (`sims/`), the rings |
| `src/game` | quests, XP, levels and badges: values in `data.ts`, rules in the other files |
| `src/progress` | saved progress (browser storage, no personal data): one slot for a guest, one for each signed-in player |
| `src/account` | sign-in as the game sees it: the two ways to reach the service, and keeping progress in step with it |
| `src/minigames` | mini-games (the table of games and medals is in `src/game/data.ts`) |
| `shared` | rules used by both the game and the service: class codes, nicknames, PINs, the list of requests, and how two copies of a player's progress combine |
| `api` | the sign-in service: `src/core.ts` (all the logic), storage for Cloudflare D1 and for tests, the Worker and a local server, `schema.sql` |
| `src/app/game.ts` | the game loop and its modes (explore, dialogue, station, mini-game, menu) |
| `src/ui` | the interface: `shell.ts` (layers, panels, toasts), the HUD, dialogue, station panels, passport, settings, map |
| `tests` | `unit` (Vitest) and `e2e` (Playwright) |
| `previews` | the look test and the stylised realism previews (standalone pages) |

## Changing content

- Station wording, numbers and checks: `src/stations/data`. The owner signs off the science, so ask before changing it.
- Quest lines, XP values, level titles and badges: `src/game/data.ts`.
- Positions of everything on the campus: `src/world/campus/layout.ts`.

## Helper scripts

- `node tools/shot.mjs <url> <out.png>`: one screenshot of the running game.
- `node dev/flow-shots.mjs`: plays the slice once and saves a screenshot at each stage in `shots/flow/`.
- `node dev/measure.mjs`: draw calls and triangles from eight viewpoints at each quality preset.
- `node dev/panels-check.mjs`, `node dev/sound-check.mjs`: checks for the panels and the sounds.
- `dev/avatar.html`: a line-up of characters and poses (open it through the dev server).

These use the Chromium that Playwright installs. In a headless container it renders in software, so frame rates there mean nothing; draw calls and triangle counts are exact.

## Testing switches

Add these to the address: `?q=low|medium|high`, `?world=grey` (plain blocks), `?avatar=stub`, `?ui=basic`, `?fresh=1` (ignore saved progress), `?skip=1` (no start screen), `?perf=1` (performance readout, also F3), `?pose=x,z,yaw` (start somewhere else), `?manual=1` (tests step the game themselves through `window.__vsc.step(seconds)`), `?intro=1` (keep the start screen even with `?manual`), `?teacher=1` (open the teacher page), `?account=fake` (a made-up class, TEST42, held in memory, for working on the panels), `?api=http://127.0.0.1:8787` (use a sign-in service on this computer; ignored unless the page itself is served from this computer).
