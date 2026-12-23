# Virtual science centre

A 3D science museum on an island. Students join a class with a code and a nickname, design a character, explore, finish quests and stations, and race classmates in the island dash. Everything is one connected place with no portals or loading screens: the garden and forecourt, the museum, a concourse behind it, then the Launch pad, the Aviation hangar and the four floors of the Deep sea hall. Five newer halls open off the island: the Human body hall on the east shore, the Chemistry lab past the herb garden, Light, sound and waves up the stairs in the museum, the Power station on the south-west shore, and the Chinese medicine hall beside the herb garden.

There are 67 exhibits: nine in the hangar, seven at the launch pad, twelve in the deep sea hall, and seven each in the museum and garden, the human body hall, the chemistry lab, the light hall and the power station (whose wind turbine stands outdoors), and four in the Chinese medicine hall. Each one is worked by hand (cranks, pumps, levers, parts to drag). None uses a slider. The buttons in the panel do the same job from a keyboard.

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


## XP, quests and mini-games

- XP comes from stamps (10), quests (30), checks answered right the first time (5 per station) and mini-game medals (10, 20 or 30). It never comes from time spent, and playing again never adds the same XP twice. Levels are titles only.
- Nine guides, one in each area, each give a list of quests. No station is ever locked, so quests can be finished in any order.
- Mini-games start from the gold rings: Balance it, Find the seabed, Hold the depth, Moon landing, Keep the beat, End point, Beam maze, Keep the lights on and Baduanjin class. The island dash starts from its board.
- Each class has one board for XP and one for each mini-game. The server works out XP itself and times every game, so a made-up score is refused. Guests see their own bests only.
- Databases from before the mini-games are updated the first time the server starts, and island dash times are kept.

## The Baduanjin class and the camera

The class (八段锦) can be played in front of a camera. The student turns the camera on with a button, stands back and copies the teacher. Their figure copies them, and the closer they match, the more points they get. Without a camera, they drag their figure's hands to match the teacher instead, for the same number of points.

- The picture is worked on inside the student's browser. It is never saved, recorded or sent. Only the final score goes to the server. The camera stops when the class ends or the student leaves.
- The camera needs https (or localhost) and the student's permission. Schools can block it, and then the class is played by hand.
- The movement tracker is downloaded only when the camera is first used, about 9 MB. It is served from this site, so no outside service is involved.
- The scoring is in `public/moves.js`, with the movements themselves.

## Phones, tablets and laptops

The same site runs in the browser on all of them, with nothing to install. Phones and tablets get an on-screen stick, a jump button and larger panels, upright or sideways. Phones start in light graphics. On a phone, "Add to Home Screen" opens the site without the browser bars, but only the hosted site, not a preview link. It needs a browser with WebGL 2: Chrome, Edge or Firefox from the last few years, or Safari 15.4 or later.

## What is stored

- Teachers: username and a scrambled (scrypt) password.
- Students: nickname picked from a list, scrambled PIN, character, progress, best time, and when they joined and were last seen. No names, emails or free text.
- Deleting a class deletes its students, their progress and their sign-ins.

Teachers keep their own list of which student has which nickname, away from the site.

## Files

- `public/game.js`: world, movement, quests, exhibits panel, character creator, island dash
- `public/stations.js`: the plane exhibits' wording, diagrams and questions, and the list of all exhibits. `stations-launch.js`, `-sea.js`, `-grounds.js`, `-body.js`, `-chem.js`, `-optic.js`, `-power.js` and `-tcm.js` hold the other halls. Edit these files to change the text or the answers.
- `public/rigs-plane.js`, `rigs-launch.js`, `rigs-sea.js`, `rigs-grounds.js`, `rigs-body.js`, `rigs-chem.js`, `rigs-optic.js`, `rigs-power.js`, `rigs-tcm.js`: the working exhibits. `rigs-new.js` gathers the last five
- `public/hands.js`: turning, pulling, pumping, carrying and tapping by mouse, finger or key
- `public/places.js`: where each hall, exhibit, guide, lift, mini-game ring and lost item stands
- `public/rewards.js`: XP values, levels, quests, badges, mini-game rules and medal scores. Change them here; the page and the server both read this file
- `public/concourse.js`, `hangar.js`, `launch.js`, `sea.js`, `body.js`, `chem.js`, `optic.js`, `power.js`, `tcm.js`: the halls. `rooms.js` builds walls, floors and collisions for the last five from the room list in `places.js`
- `public/moves.js`: the eight Baduanjin movements and how they are scored. `puppet.js` makes a character that can hold any pose, and `dance.js` runs the camera
- `public/pose/`: the movement tracker, MediaPipe Tasks Vision 0.10.21, Apache 2.0 licence. See the note in that folder before updating it
- `public/kit.js`, `diagram.js`: shared shapes and diagram pieces
- `public/avatar.js`, `public/names.js`: character choices and nicknames, shared by the page and the server
- `public/account.js`: sign-in screens, teacher page, saving
- `public/demo.js`: pretend server, used only when the page runs without the real one
- `server.mjs`: the server
- `public/three.module.min.js`: three.js r170, MIT licence

Graphics start at full and switch to light (low-poly) on a computer without a graphics chip or when the frame rate stays low. Settings can force either.

## Science

[SCIENCE.md](SCIENCE.md) lists what was checked, the sources, the worked answers, and where a model is simplified. It is for the owner's final check.
