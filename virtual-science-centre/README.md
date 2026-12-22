# Virtual science centre

A 3D science centre that students explore in the browser as a character: an outdoor campus with a herb garden and a playground, and later the plane, rocket and deep sea halls. Stations happen in the world (you push the crate on the seesaw yourself), followed by a short explanation and one or two exam-style checks. Quests, a passport of stamps, XP and badges tie it together.

The plan this follows is the build brief (a Claude Doc, "Virtual science centre: Claude Code build brief"). The look is stylised realism; the reference pages are in `previews/`.

## Run it

```
npm install
npm run dev          # http://127.0.0.1:5173
npm test             # unit tests (formulas, station data, quests, XP, badges, progress store)
npm run test:e2e     # end-to-end tests in a real browser (builds first: npm run build)
npm run lint
npm run build        # hosted build in dist/
npm run build:single # one offline file in dist-single/index.html
```

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/core` | renderer and post-processing, input, quality presets, textures and geometry helpers, shared types |
| `src/world/campus` | the campus: `layout.ts` (where everything sits), `base.ts`, `garden.ts`, `playground.ts`, put together in `scene.ts`; `greybox.ts` is the plain-blocks version tests can fall back on |
| `src/player` | third-person controller with capsule collision, and the character (avatar) |
| `src/stations` | station content (`data/`), the formulas (`physics.ts`), the simulations (`sims/`), the rings |
| `src/game` | quests, XP, levels and badges: values in `data.ts`, rules in the other files |
| `src/progress` | saved progress (browser storage, no personal data) |
| `src/app/game.ts` | the game loop and its modes (explore, dialogue, station, menu) |
| `src/ui` | the interface: `shell.ts` (layers, panels, toasts), the HUD, dialogue, station panels, passport, settings, map |
| `tests` | `unit` (Vitest) and `e2e` (Playwright) |
| `previews` | the look test and the stylised realism previews (standalone pages) |

## Changing content

- Station wording, numbers and checks: `src/stations/data`. The owner signs off the science, so ask before changing it.
- Quest lines, XP values, level titles and badges: `src/game/data.ts`.
- Positions of everything on the campus: `src/world/campus/layout.ts`.

## Testing switches

Add these to the address: `?q=low|medium|high`, `?world=grey` (plain blocks), `?avatar=stub`, `?ui=basic`, `?fresh=1` (ignore saved progress), `?skip=1` (no start screen), `?pose=x,z,yaw` (start somewhere else), `?manual=1` (tests step the game themselves through `window.__vsc.step(seconds)`).
