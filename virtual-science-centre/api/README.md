# Sign-in service

Class codes, generated nicknames, PINs, cloud saves, class leaderboards and the teacher page's requests
(sections 18 and 19 of the build brief). The game works without it: with no service it keeps classes on the
device, and when a service is set up but cannot be reached it carries on in guest mode.

| File | What it is |
| --- | --- |
| `src/core.ts` | the service itself; knows nothing about HTTP or databases |
| `src/http.ts` | the service over HTTP: who may call it and what is refused |
| `src/worker.ts` | runs it on Cloudflare Workers with a D1 database |
| `src/node.ts` | runs it on your computer for development and tests |
| `src/d1.ts`, `schema.sql` | the database statements and tables (SQLite) |
| `src/sqlite.ts` | lets the local server and the tests run those same statements |
| `src/memory.ts` | storage in memory, also used for classes kept on one device |

## What is stored

Only this: the class code, the generated nickname, a salted hash of the PIN, the player's progress (stamps,
quests, XP, badges, mini-game scores and the character's look), the time of the last save, and counters for
wrong PINs and wrong teacher passphrases. No names, email addresses, school IDs, free text, IP addresses,
analytics or trackers. Nicknames are always generated, never typed. A request that carries any field not
listed in `shared/protocol.ts` is refused.

## Limits

- Five wrong PINs for a nickname, then a one-minute wait. The same for the teacher passphrase.
- 60 players in a class and 200 classes.
- A sign-in lasts 12 hours; the PIN is asked for again after that. Resetting a PIN ends that player's sign-ins.
- A score above a mini-game's maximum is dropped, and XP is always worked out again by the service.
- A request body may be at most 64 KB.

## Run it on your computer

From the project folder (not this one):

```
TEACHER_PASSPHRASE="pick something" npm run api
```

It listens on `http://127.0.0.1:8787` and forgets everything when it stops. Then start the game with
`npm run dev` and open it with `?api=http://127.0.0.1:8787` at the end of the address.

Settings, all optional: `PORT` (8787), `HOST` (127.0.0.1), `API_DB` (a file to keep the database in; the
default `:memory:` keeps nothing), `TOKEN_SECRET`, `TEACHER_PASSPHRASE`, `ALLOWED_ORIGIN` (default: any page
served from this computer), `ALLOW_TEACHER_SETUP=1` (with no passphrase set, the first visitor to the teacher
page sets one). This server speaks plain HTTP and is for development only.

## Put it on your own Cloudflare account

You need a Cloudflare account, Node 22 and this project with `npm install` done. Run these in this folder
(`api`). Wrangler is Cloudflare's command-line tool; `npx` fetches it the first time. It may print a notice
about a newer tool called `cf`; these steps use wrangler.

1. Sign in: `npx wrangler login`
2. Make the database: `npx wrangler d1 create vsc-classes`. Copy the `database_id` it prints into
   `wrangler.toml`, in place of `PASTE-THE-DATABASE-ID-HERE`.
3. Make the tables: `npx wrangler d1 execute vsc-classes --remote --file=schema.sql`
4. In `wrangler.toml`, set `ALLOWED_ORIGIN` to the address the game will be served from, such as
   `https://www.your-school-site.example`, with no slash at the end. Pages from any other site are refused.
5. Deploy: `npx wrangler deploy`. Note the address it prints, which ends in `.workers.dev`.
6. Set the two secrets. Each takes effect at once.
   - `npx wrangler secret put TOKEN_SECRET` and paste a long random text. This makes one:
     `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`
   - `npx wrangler secret put TEACHER_PASSPHRASE` and type the passphrase teachers will use. Until this is
     set, the teacher page stays closed.
7. Check it answers. This should print `{"ok":true,...,"teacher":true,...}`:
   `curl -X POST https://YOUR-ADDRESS.workers.dev/health -H "Content-Type: application/json" -d "{}"`
8. Build the site so it knows the address, from the project folder, then upload `dist/` to your site:
   `VITE_API_URL=https://YOUR-ADDRESS.workers.dev npm run build`
   (in Windows PowerShell: `$env:VITE_API_URL="https://YOUR-ADDRESS.workers.dev"; npm run build`)

To change the passphrase later, run step 6 again. To delete everything, delete each class from the teacher
page, or remove the database with `npx wrangler d1 delete vsc-classes`.

Never put the secrets in `wrangler.toml` or anywhere else in the repository.

## What has been checked

`npm test` runs the service against memory and against SQLite, over HTTP and over a real connection to the
local server. The Worker was also bundled with `wrangler deploy --dry-run` and run in Cloudflare's local
runtime (`wrangler dev --local`, wrangler 4.177) with a local D1 database, where registering, saving, signing
in, the leaderboard, a PIN reset and deleting a class all worked. It has not been deployed to a Cloudflare
account, so the steps above are untested on Cloudflare itself. Check Cloudflare's current free-plan limits
before a large event.
