# Virtual science centre

A 3D science museum on an island. Students join a class with a code and a nickname, design a character, explore, finish quests and stations, and race classmates in the island dash. The yellow door at the back of the museum opens the Aviation hangar, where nine hands-on stations sit in and around an airliner.

## Run it

Needs Node 22.13 or later. There is nothing to install.

```
npm run dev     # http://localhost:8080, teacher invitation code: dev-invite
npm test        # server tests
```

To host it for a class:

```
TEACHER_INVITE="a long private phrase" npm start
```

| Setting | What it does |
| --- | --- |
| `TEACHER_INVITE` | Code needed to create a teacher account. Without it, nobody can create one. |
| `PORT` | Defaults to 8080. |
| `DB_PATH` | Where the database file lives. Defaults to `data/centre.db`. Put it on a disk that survives restarts, and back it up. |
| `TRUST_PROXY=1` | Set this when the site sits behind a host's own proxy, so the limit on tries counts visitors separately. |
| `INSECURE_COOKIES=1` | For testing over plain http on a local network only. |

The site must be served over https, because sign-in cookies are only sent over a secure connection. Run one copy of the server, since the database is a single file.

## Phones, tablets and laptops

The same site runs in the browser on all of them, with nothing to install. Phones and tablets get an on-screen stick, a jump button and larger panels, upright or sideways. Phones start in light graphics. On a phone, "Add to Home Screen" opens the site without the browser bars, but only the hosted site, not a preview link. It needs a browser with WebGL 2: Chrome, Edge or Firefox from the last few years, or Safari 15.4 or later.

## What is stored

- Teachers: username and a scrambled (scrypt) password.
- Students: nickname picked from a list, scrambled PIN, character, progress, best time, and when they joined and were last seen. No names, emails or free text.
- Deleting a class deletes its students, their progress and their sign-ins.

Teachers keep their own list of which student has which nickname, away from the site.

## Files

- `public/game.js`: world, movement, quests, stations, character creator, island dash
- `public/stations.js`: all hangar station wording, diagrams and questions. Edit this file to change the text or the answers.
- `public/hangar.js`: the hangar, airliner and cabin
- `public/rigs.js`: the nine working exhibits
- `public/avatar.js`, `public/names.js`: character choices and nicknames, shared by the page and the server
- `public/account.js`: sign-in screens, teacher page, saving
- `public/demo.js`: pretend server, used only when the page runs without the real one
- `server.mjs`: the server
- `public/three.module.min.js`: three.js r170, MIT licence

Graphics start at full and switch to light (low-poly) on a computer without a graphics chip or when the frame rate stays low. Settings can force either.

## Science in the hangar

The stations follow the owner's brief. Some values in the models are simplified for teaching, and these need the owner's sign-off:

- Outside pressure uses the standard atmosphere. Cabin pressure follows it down to 75 kPa, then holds.
- Drag is proportional to speed squared, and time runs ten times faster at the engine station so that it settles in seconds.
- The pushes that make the pure metal (24%) and the alloy (82%) slide are for comparison only.
- The blood oxygen gauge shows the direction of the change, not a medical value.
- The wing model gives each wing 400 kN of lift acting 6 m from the root (2400 kN m) and up to 120 kN of fuel acting 5 m from it. The wing's own weight is left out, and the bending is drawn larger than life.
- Cabin pressure at the ear station rises evenly from 75 to 101 kPa during the descent.
- The burner treats 100% as just enough oxygen for complete combustion. Its energy gauge shows only more or less.
- The oxygen counts (21 molecules in a breath at sea level) stand for the 21% share.
