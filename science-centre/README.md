# Virtual science centre

A 3D science museum on an island. Students join a class with a code and a nickname, design a character, explore, finish quests and stations, and race classmates in the island dash.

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

## What is stored

- Teachers: username and a scrambled (scrypt) password.
- Students: nickname picked from a list, scrambled PIN, character, progress, best time, and when they joined and were last seen. No names, emails or free text.
- Deleting a class deletes its students, their progress and their sign-ins.

Teachers keep their own list of which student has which nickname, away from the site.

## Files

- `public/game.js`: world, movement, quests, stations, character creator, island dash
- `public/avatar.js`, `public/names.js`: character choices and nicknames, shared by the page and the server
- `public/account.js`: sign-in screens, teacher page, saving
- `public/demo.js`: pretend server, used only when the page runs without the real one
- `server.mjs`: the server
- `public/three.module.min.js`: three.js r170, MIT licence

Graphics start at full and switch to light (low-poly) on a computer without a graphics chip or when the frame rate stays low. Settings can force either.
