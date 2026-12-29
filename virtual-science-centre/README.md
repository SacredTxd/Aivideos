# Virtual science centre

A 3D science museum that students explore in the browser as a character. They arrive by tram at a plaza, and from there walk to a campus and eighteen more parts, all one connected place with no portals or loading doors. At 136 stations the student handles a real exhibit (turns the motor, pours the acid, winds the crank), then reads a short explanation and answers one or two exam-style checks. Day turns to night: some stations open only after dark, and everybody has to be in bed at the hotel by midnight. Quests, a passport of stamps, XP, badges, mini-games and class leaderboards tie it together.

The plan this follows is the build brief (a Claude Doc, "Virtual science centre: Claude Code build brief"), extended with the owner's later decisions: hands-on exhibits rather than sliders, one connected museum, seven more parts in versions 1 and 2, four more, with day and night, in version 3, and the dome theatre, the flying field and the beach in version 4. The look is stylised realism; the reference pages are in `previews/`. `SCIENCE-CHECK.md` lists what the owner should look at when signing off the science.

## Run it

```
npm install
npm run dev          # http://127.0.0.1:5173
npm run api          # the sign-in service on this computer, http://127.0.0.1:8787 (see api/README.md)
npm test             # unit tests (formulas, station data, quests, XP, badges, progress, sign-in service)
npm run test:e2e     # end-to-end tests in a real browser (builds first: npm run build)
npm run lint
npm run build        # hosted build in dist/
npm run build:single # one offline page, dist-single/index.html (keep the folder films/ beside it for the sound of the three films)
```

## What is in it

| Part | Stations | What the student finds |
| --- | --- | --- |
| Arrival plaza | | the tram stop where a visit begins, a sundial that keeps the game's time and a mural of sizes from the atom to the Sun |
| Main building | 1 | an atrium with a great pendulum, the student's own badges and stamps on the wall, a mirror to change their look, a model of the site and six portraits |
| Campus | 7 | centre square with the hand generator, herb garden with a kitchen bed and a pond, playground with the seesaw, swing and hot bench |
| Aviation hangar | 9 | a jet to board; stations along the cabin and on the hangar floor |
| Launch pad | 8 | a rocket that takes the student into space, a gantry with a lift, the crew capsule and a viewing deck |
| Deep sea dock | 13 | a pier, a sonar console that looks round for wrecks, fish and whales, a dive to the reef, a submarine that goes down to the vent field, and a small one of the student's own that can go too deep |
| Oceanarium | 3 | a reef tank, a tunnel under sharks and rays, a whale hall, jellies in the dark, posters on conservation, and the life-support room behind the tank |
| Power station | 10 | the turbine hall and a switchyard: static, circuits, the plug, magnets, the motor, the transformer, wind, radiation, half-life and the greenhouse effect |
| Light and sound hall | 10 | a dark laser room, a gallery with prisms, a sound gallery, strings and a ripple tank |
| Body hall | 11 | a giant human body to walk through: in at the mouth and on by the food pipe or the windpipe, or straight into the heart, where a red blood cell sets off on its round; a dental clinic beside the mouth |
| Chemistry works | 20 | wet benches, a laboratory of separation, metals and flames, a Periodic Table floor, a wall of chemists, a fractionating column to ride up, an ammonia plant to run, a safe that opens for the voltage of the right two metals, and molecules made of balloons |
| Fun fair | 9 | a roller coaster and a drop tower to ride and watch, three hands-on stalls, and a carnival with a big wheel, prize stalls and a food stand with five benches on cola and burgers |
| Mangrove boardwalk and water works | 8 | the food web, osmosis, water treatment, distillation, the carbon cycle, and animals and trees adapted to salt and mud |
| Chinese medicine hall 中医馆 | 6 | beside the herb garden: tuina 推拿, acupuncture 针灸, herbs 中药, pulse and moxa inside, with a chart of points and a wall of herb drawers, a stand for tongue diagnosis 舌诊 at the front door, and a court where a morning class does Baduanjin 八段锦 |
| Stargazers' camp | 7 | a singing place with an echo, a ring of loungers under the stars and a hill with a telescope: its stations open only after dark |
| Sunset beach | 3 | down the boardwalk beside the Oceanarium: a tank that makes the sea breeze and the land breeze, a wind that turns round with the clock, a campfire and a choir’s stage after dark, a glass that a voice can break, and shallows to paddle in |
| Infinity Hotel | 5 | a corridor that never ends, the science of a hotel room, and the student's bed |
| Dome theatre | 1 | a round hall under a dome, with a ticket machine and a popcorn stand in front, where the box that holds the most is folded from a card, and three films at fixed times: the aurora, the last day of the dinosaurs, and human evolution; the student looks round the whole dome or changes to a flat picture |
| Flying field | 2 | a small airfield: a drone that flies along the graph of an equation, a mini helicopter to skydive from, with a drag station at its open door, and a hot air balloon to fly; both flights draw their velocity and forces as they happen |

Every station can also be worked with buttons and keys alone. The game runs on a phone with an on-screen thumb stick.

## Sign-in, saves and leaderboards

Students never give a name. A teacher makes a class and shares its six-character code; each student picks one of three nicknames the centre makes up (two words and a number, such as Curious Otter 42) and sets a four-digit PIN. After that the class code, nickname and PIN bring their progress back on any device. Anyone can still play as a guest, with progress kept in the browser.

There are three ways the centre can run, and the start screen says which one applies:

| How it is built | Where classes live | What it is for |
| --- | --- | --- |
| `VITE_API_URL=https://… npm run build` | on the sign-in service (`api/`, a Cloudflare Worker with a D1 database) | the hosted centre: progress follows the student between devices, and a class shares one leaderboard |
| `npm run build` or `npm run build:single` with no address | in that one browser's own storage | previews and a site without the service: the whole flow works, but a class exists only on that device |
| service set but out of reach | nowhere | guests only until it answers again; nothing a guest does is lost |

What the service stores, and all it stores: class code, nickname, a salted hash of the PIN, stamps, quests, XP, badges, places visited, films seen and rides taken, mini-game bests, the character's look and the time of the last save. The requests the game may send are listed in `shared/protocol.ts`; a request with any other field is refused, and tests check both sides. XP is worked out by the service from the stamps, quests and medals, and a score above a game's maximum is dropped, so a leaderboard cannot be topped by editing a save.

The teacher page (`?teacher=1`, or "For teachers" on the start screen) is behind one passphrase. It lists classes, shows each nickname's stamps, XP and bests, resets a PIN, removes a player and deletes a class with all its data. Five wrong PINs or passphrases in a row mean a one-minute wait.

Mini-games are short scored games built from a station's experiment, open once that station is stamped (Morning class, Skydive, Hot air balloon, Open wide, Scream meter and Put it in orbit are open from the start). Each is worked by hand on the exhibit itself, keeps a personal best, pays XP once per medal, and has a class leaderboard beside the one for total XP. They are listed in `MINIGAMES` (`src/game/data.ts`) and in each hall's file: balancing beams, a mallet and lamps, a falling ruler, a Moon landing, mirrors in a maze, a town to keep lit, titrations against the clock, animals to photograph, a run through eighteen gates, tunes to play back, a submarine's sonar and ballast, a ride round the body in a red blood cell, a heart to keep beating, a meal to digest on a ride down the alimentary canal, a dental clinic to run, a skydive from 1500 m, a hot air balloon to fly to three kites, a scream meter on the roller coaster, a satellite to put in orbit above Singapore, and Morning class on the court of the Chinese medicine hall. A game is an entry in one of those lists, a model and a play file in `src/minigames/games`, and a challenge post placed in its hall's layout.

### Day and night

A minute passes at the centre for every second the student walks about; the clock waits while they are at a station, in a panel or in a game. It gets dark at 7 pm. A station whose data say `hours: 'night'` can be visited at any time but works only in the dark. The beds in the hotel are made up from 8 pm, and whoever is still up at midnight is carried there and sleeps late. The clock on the screen can let the afternoon pass at once, so that a class can do a night station in any lesson.

### The exercise class and the camera

In Morning class the student follows eight Baduanjin movements in front of the device's camera, and the closer the movements, the more points: up to 100 for each. Their character stands in the front row and moves as they do. Without a camera, or by choice, they keep a dot on a moving ring by hand, for up to 50 points a movement.

The camera starts only after the student presses "Use my camera" and the browser asks them, and it goes off when the class ends or is left. The picture is worked on in the page itself, by a tracker served with the game (`public/pose/`, put there by `npm run pose`, which every build runs first). No picture or body position is recorded, kept or sent; only the score is saved. The camera needs a page served over `https` or from this computer, so a copy opened straight from a folder has the way by hand only. The tongue check in the Chinese medicine hall uses the camera in the same way: only when asked, on the device alone, and with nothing stored or sent. A result stays on the page while the student looks at its other tabs, and it is wiped when the page closes. It compares colours with a sheet of white paper in the picture and needs no outside service or key; without a camera it is a matching game with drawings.

`src/pose` holds it: `routine.ts` (the eight movements), `camera.ts` and `worker.ts` (the camera and the tracker), `measure.ts` (from points on the picture to a body's pose) and `judge.ts` (the marking). `src/core/comeBack.ts` brings the student back to the class, or to the tongue mirror, when a host loads the page again as the camera is allowed. `src/minigames/morningClass.ts` is the game.

To put the service on your own Cloudflare account, follow `api/README.md`.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/core` | renderer and post-processing, input, quality presets, textures and geometry helpers, shared types |
| `src/world` | the museum: `museum.ts` puts the parts together, `sight.ts` decides which are drawn, `far.ts` and `shadows.ts` keep the frame cheap, `tiles.ts` and `coarse.ts` send the graphics card only what is in view, `night.ts`, `stars.ts` and `daylight.ts` make the sky, and `campus`, `gate`, `main`, `plane`, `rocket`, `ocean`, `aqua`, `power`, `light`, `body`, `chem`, `fair`, `mangrove`, `tcm`, `camp`, `hotel` and `sky` hold one part each. `aloft.ts` is the museum as it is drawn from the air. `layout.ts` in each says where everything stands |
| `src/world/exhibits` | the exhibits, one file for each station |
| `src/player` | third-person controller with capsule collision, and the character: one rigged body with swappable hair, headwear, glasses and outfits (`avatar/`) |
| `src/stations` | station content (`data/`), the simulations and their formulas (`sims/`, with the working in `*.model.ts`), the diagrams, and the grab, turn and tap toolkit (`hands.ts`) |
| `src/game` | quests, XP, levels and badges: values in `data.ts`, each hall's characters, quests, badges and mini-games in `halls/`; `clock.ts` keeps the time of day |
| `src/progress` | saved progress (browser storage, no personal data): one slot for a guest, one for each signed-in player |
| `src/account` | sign-in as the game sees it: the two ways to reach the service, and keeping progress in step with it |
| `src/pose` | the exercise class: its movements, the camera, the tracker and the marking |
| `src/minigames` | mini-games: `games/` has one file for each, with its rules in `*.model.ts`; `flight/` holds what the two flights share: the live graphs, gauges and buttons, the look back, and what lies under a landing |
| `src/pages` | what opens over the 3D world: the deep dive, charts, animal pages, posters, the tongue check |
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
- `node dev/board-text-check.mjs`: lists the words on boards, signs and screens in the museum that are cut off, pressed together or run into each other, with a picture of each board.
- `node dev/frame-cost.mjs`: draw calls and triangles around the museum, by part. `node dev/measure.mjs`: the same from fixed viewpoints at each quality preset.
- `node dev/tour.mjs`: visits every station and mini-game, photographs each and lists what does not open, overlaps or goes over the drawing limits.
- `node dev/world-shots.mjs`: screenshots from places round the museum. `node tools/shot.mjs <url> <out.png>`: one screenshot.
- `node dev/phone-audit.mjs`, `node dev/touch-check.mjs`, `node dev/panels-check.mjs`, `node dev/account-check.mjs`, `node dev/sound-check.mjs`, `node dev/minigame-check.mjs`: checks of the interface.
- `dev/avatar.html`: a line-up of characters and poses. `dev/pose.html`: the eight movements of the exercise class, to look at and to try the tracker on (open both through the dev server).
- `python3 tools/zh-font.py <Noto Serif SC woff2>`: cuts the Chinese typeface down to the characters in the source. Run it after adding Chinese text; a unit test fails until it is done.

These use the Chromium that Playwright installs. In a headless container it renders in software, so frame rates there mean nothing; draw calls and triangle counts are exact.

## Testing switches

Add these to the address: `?q=low|medium|high`, `?world=grey` (plain blocks), `?avatar=stub`, `?ui=basic`, `?fresh=1` (ignore saved progress), `?skip=1` (no start screen), `?perf=1` (performance readout, also F3), `?pose=x,z,yaw` (start somewhere else), `?time=21` (the hour to start at), `?manual=1` (tests step the game themselves through `window.__vsc.step(seconds)`), `?intro=1` (keep the start screen even with `?manual`), `?teacher=1` (open the teacher page), `?account=fake` (a made-up class, TEST42, held in memory, for working on the panels), `?api=http://127.0.0.1:8787` (use a sign-in service on this computer; ignored unless the page itself is served from this computer).
