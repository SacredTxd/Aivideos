# Virtual science centre

A 3D science museum that students explore in the browser as a character. A campus with a herb garden and a playground opens onto ten more parts, all one connected place with no portals or loading doors. At 76 stations the student handles a real exhibit (turns the motor, pours the acid, winds the crank), then reads a short explanation and answers one or two exam-style checks. Quests, a passport of stamps, XP, badges, mini-games and class leaderboards tie it together.

The plan this follows is the build brief (a Claude Doc, "Virtual science centre: Claude Code build brief"), extended with the owner's later decisions: hands-on exhibits rather than sliders, one connected museum, and seven more parts. The look is stylised realism; the reference pages are in `previews/`. `SCIENCE-CHECK.md` lists what the owner should look at when signing off the science.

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

## What is in it

| Part | Stations | What the student finds |
| --- | --- | --- |
| Campus | 7 | forecourt with the hand generator, herb garden and pond, playground with the seesaw, swing and hot bench |
| Aviation hangar | 9 | a jet to board; stations along the cabin and on the hangar floor |
| Launch pad | 7 | a rocket, a gantry with a lift, the crew capsule and a viewing deck |
| Deep sea dock | 12 | a pier, a dive to the reef and a submarine that goes down to the vent field |
| Power station | 7 | the turbine hall and a switchyard: static, circuits, the plug, magnets, the motor, the transformer, radiation |
| Light and sound hall | 7 | a dark laser room, a gallery with a prism, and a sound gallery |
| Body hall | 8 | organs, the gut, exercise, dialysis, the reflex arc, and a genes gallery |
| Chemistry works | 7 | wet benches, a Periodic Table floor and a fractionating column to ride up |
| Fun fair | 3 | a roller coaster and a drop tower to ride and watch, and three hands-on stalls |
| Mangrove boardwalk and water works | 5 | the food web, osmosis, water treatment, distillation and the carbon cycle |
| Chinese medicine hall 中医馆 | 4 | beside the herb garden: tuina 推拿, acupuncture 针灸 and herbs 中药 inside, and a court where a morning class does Baduanjin 八段锦 |

Every station can also be worked with buttons and keys alone. The game runs on a phone with an on-screen thumb stick.

## Sign-in, saves and leaderboards

Students never give a name. A teacher makes a class and shares its six-character code; each student picks one of three nicknames the centre makes up (two words and a number, such as Curious Otter 42) and sets a four-digit PIN. After that the class code, nickname and PIN bring their progress back on any device. Anyone can still play as a guest, with progress kept in the browser.

There are three ways the centre can run, and the start screen says which one applies:

| How it is built | Where classes live | What it is for |
| --- | --- | --- |
| `VITE_API_URL=https://… npm run build` | on the sign-in service (`api/`, a Cloudflare Worker with a D1 database) | the hosted centre: progress follows the student between devices, and a class shares one leaderboard |
| `npm run build` or `npm run build:single` with no address | in that one browser's own storage | the offline file and previews: the whole flow works, but a class exists only on that device |
| service set but out of reach | nowhere | guests only until it answers again; nothing a guest does is lost |

What the service stores, and all it stores: class code, nickname, a salted hash of the PIN, stamps, quests, XP, badges, places visited, mini-game bests, the character's look and the time of the last save. The requests the game may send are listed in `shared/protocol.ts`; a request with any other field is refused, and tests check both sides. XP is worked out by the service from the stamps, quests and medals, and a score above a game's maximum is dropped, so a leaderboard cannot be topped by editing a save.

The teacher page (`?teacher=1`, or "For teachers" on the start screen) is behind one passphrase. It lists classes, shows each nickname's stamps, XP and bests, resets a PIN, removes a player and deletes a class with all its data. Five wrong PINs or passphrases in a row mean a one-minute wait.

Mini-games are short scored games built from a station's experiment, open once that station is stamped (Morning class is open from the start). Each is worked by hand on the exhibit itself, keeps a personal best, pays XP once per medal, and has a class leaderboard beside the one for total XP. There are four: Balance rush at the seesaw (balance beams against the clock), Lamp striker at the high striker (raise the mallet so that the puck just reaches a lamp, against the clock), Quick catch at the reflex ruler (six falling rulers) and Morning class on the court of the Chinese medicine hall (follow eight slow exercises). A game is an entry in `MINIGAMES` (`src/game/data.ts`), a model and a play file in `src/minigames`, and a challenge post placed in its hall's layout.

### The exercise class and the camera

In Morning class the student follows eight Baduanjin movements in front of the device's camera, and the closer the movements, the more points: up to 100 for each. Their character stands in the front row and moves as they do. Without a camera, or by choice, they keep a dot on a moving ring by hand, for up to 50 points a movement.

The camera starts only after the student presses "Use my camera" and the browser asks them, and it goes off when the class ends or is left. The picture is worked on in the page itself, by a tracker served with the game (`public/pose/`, put there by `npm run pose`, which every build runs first). No picture or body position is recorded, kept or sent; only the score is saved. The camera needs a page served over `https` or from this computer, so the offline file opened from a folder has the way by hand only.

`src/pose` holds it: `routine.ts` (the eight movements), `camera.ts` and `worker.ts` (the camera and the tracker), `measure.ts` (from points on the picture to a body's pose), `judge.ts` (the marking) and `comeBack.ts`. `src/minigames/morningClass.ts` is the game.

To put the service on your own Cloudflare account, follow `api/README.md`.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/core` | renderer and post-processing, input, quality presets, textures and geometry helpers, shared types |
| `src/world` | the museum: `museum.ts` puts the parts together, `sight.ts` decides which are drawn, `far.ts` and `shadows.ts` keep the frame cheap, and `campus`, `plane`, `rocket`, `ocean`, `power`, `light`, `body`, `chem`, `fair`, `mangrove` and `tcm` hold one part each. `layout.ts` in each says where everything stands |
| `src/world/exhibits` | the exhibits, one file for each station |
| `src/player` | third-person controller with capsule collision, and the character: one rigged body with swappable hair, headwear, glasses and outfits (`avatar/`) |
| `src/stations` | station content (`data/`), the simulations and their formulas (`sims/`, with the working in `*.model.ts`), the diagrams, and the grab, turn and tap toolkit (`hands.ts`) |
| `src/game` | quests, XP, levels and badges: values in `data.ts`, each hall's characters, quests and badges in `halls/` |
| `src/progress` | saved progress (browser storage, no personal data): one slot for a guest, one for each signed-in player |
| `src/account` | sign-in as the game sees it: the two ways to reach the service, and keeping progress in step with it |
| `src/pose` | the exercise class: its movements, the camera, the tracker and the marking |
| `src/minigames` | mini-games (the table of games and medals is in `src/game/data.ts`) |
| `shared` | rules used by both the game and the service: class codes, nicknames, PINs, the list of requests, and how two copies of a player's progress combine |
| `api` | the sign-in service: `src/core.ts` (all the logic), storage for Cloudflare D1 and for tests, the Worker and a local server, `schema.sql` |
| `src/app/game.ts` | the game loop and its modes (explore, dialogue, station, mini-game, menu) |
| `src/ui` | the interface: `shell.ts` (layers, panels, toasts), the HUD, dialogue, station panels, passport, settings, map |
| `tests` | `unit` (Vitest, with a file for each station in `unit/stations`) and `e2e` (Playwright) |
| `previews` | the look test and the stylised realism previews (standalone pages) |

## Changing content

- Station wording, numbers and checks: `src/stations/data/<hall>/<id>.ts`. The owner signs off the science, so ask before changing it. Every number shown must also be worked in that station's unit test.
- Adding a station: give it a data file, a model, a simulation, an exhibit, a diagram and a test under the same id, and an anchor in its hall's `layout.ts`. It registers itself.
- Characters' lines, quests and badges of a hall: `src/game/halls/<hall>.ts`. XP values, level titles and the campus quests: `src/game/data.ts`.

## Helper scripts

Start `npm run dev` first; each script's opening comment gives its options.

- `node dev/station-shot.mjs`: works a station by its buttons and photographs each step.
- `node dev/diagram-audit.mjs`: finds diagram labels that run off the picture or into each other.
- `node dev/frame-cost.mjs`: draw calls and triangles around the museum, by part. `node dev/measure.mjs`: the same from fixed viewpoints at each quality preset.
- `node dev/world-shots.mjs`: screenshots from places round the museum. `node tools/shot.mjs <url> <out.png>`: one screenshot.
- `node dev/phone-audit.mjs`, `node dev/touch-check.mjs`, `node dev/panels-check.mjs`, `node dev/account-check.mjs`, `node dev/sound-check.mjs`, `node dev/minigame-check.mjs`: checks of the interface.
- `dev/avatar.html`: a line-up of characters and poses. `dev/pose.html`: the eight movements of the exercise class, to look at and to try the tracker on (open both through the dev server).
- `python3 tools/zh-font.py <Noto Serif SC woff2>`: cuts the Chinese typeface down to the characters in the source. Run it after adding Chinese text; a unit test fails until it is done.

These use the Chromium that Playwright installs. In a headless container it renders in software, so frame rates there mean nothing; draw calls and triangle counts are exact.

## Testing switches

Add these to the address: `?q=low|medium|high`, `?world=grey` (plain blocks), `?avatar=stub`, `?ui=basic`, `?fresh=1` (ignore saved progress), `?skip=1` (no start screen), `?perf=1` (performance readout, also F3), `?pose=x,z,yaw` (start somewhere else), `?manual=1` (tests step the game themselves through `window.__vsc.step(seconds)`), `?intro=1` (keep the start screen even with `?manual`), `?teacher=1` (open the teacher page), `?account=fake` (a made-up class, TEST42, held in memory, for working on the panels), `?api=http://127.0.0.1:8787` (use a sign-in service on this computer; ignored unless the page itself is served from this computer).
