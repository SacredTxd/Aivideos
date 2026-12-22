// The sign-in service on a computer, for development and tests: `npm run api`. It answers the same requests
// as the Cloudflare Worker (worker.ts) and keeps its data in SQLite through the same statements (d1.ts), so
// what works here works there. It is not meant to face the internet: it speaks plain HTTP.
// Settings, all optional, read from the environment:
//   PORT                 default 8787
//   HOST                 default 127.0.0.1
//   API_DB               a file for the database; default ':memory:' (gone when the server stops)
//   TOKEN_SECRET         signs sign-in tokens; when absent the service makes one and keeps it in the database
//   TEACHER_PASSPHRASE   what a teacher types to open the teacher page
//   ALLOWED_ORIGIN       sites whose pages may use the service, separated by commas; default: any page served from this computer
//   ALLOW_TEACHER_SETUP  "1": with no TEACHER_PASSPHRASE set, let the first visitor to the teacher page set one
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { pathToFileURL } from 'node:url';
import { createApi } from './core';
import { D1Store } from './d1';
import { BodyReader, isLocalOrigin, originList, respond } from './http';
import { openDatabase } from './sqlite';

export interface ServerOptions {
  /** 0 = any free port */
  port?: number;
  host?: string;
  /** database file, or ':memory:' */
  db?: string;
  secret?: string;
  teacherPassphrase?: string;
  /** as the ALLOWED_ORIGIN setting; when absent, any page served from this computer */
  allowedOrigin?: string;
  allowTeacherSetup?: boolean;
  /** the clock, for tests */
  now?: () => number;
}

export interface RunningServer {
  /** for example http://127.0.0.1:8787 */
  url: string;
  port: number;
  close(): Promise<void>;
}

export async function startServer(o: ServerOptions = {}): Promise<RunningServer> {
  const host = o.host ?? '127.0.0.1';
  const db = openDatabase(o.db ?? ':memory:');
  const api = createApi({
    store: new D1Store(db),
    storage: 'cloud',
    now: o.now ?? (() => Date.now()),
    secret: o.secret || undefined,
    teacherPassphrase: o.teacherPassphrase || undefined,
    allowTeacherSetup: !!o.allowTeacherSetup,
  });
  const allows = o.allowedOrigin ? originList(o.allowedOrigin) : isLocalOrigin;

  const server = createServer((req, res) => {
    const header = (name: string): string | null => {
      const v = req.headers[name];
      return typeof v === 'string' ? v : null;
    };
    respond(
      { api, allows, log: (line) => console.error(line) },
      {
        method: req.method ?? 'GET',
        path: new URL(req.url ?? '/', 'http://localhost').pathname,
        origin: header('origin'),
        contentType: header('content-type'),
        secure: true, // development only: see the note at the top
        async body() {
          const collected = new BodyReader();
          for await (const chunk of req) if (!collected.add(chunk as Uint8Array)) return null;
          return collected.text();
        },
      },
    )
      .then((out) => {
        res.writeHead(out.status, out.headers);
        res.end(out.body);
      })
      .catch(() => {
        // the connection broke while the request was being read
        res.destroy();
      });
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(o.port ?? 8787, host, resolve);
  });
  const port = (server.address() as AddressInfo).port;
  return {
    url: `http://${host.includes(':') ? `[${host}]` : host}:${port}`,
    port,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
        server.closeAllConnections();
      }),
  };
}

// started as a program (npm run api), not imported by a test
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env;
  const db = env.API_DB || ':memory:';
  const running = await startServer({
    port: env.PORT ? Number(env.PORT) : undefined,
    host: env.HOST || undefined,
    db,
    secret: env.TOKEN_SECRET,
    teacherPassphrase: env.TEACHER_PASSPHRASE,
    allowedOrigin: env.ALLOWED_ORIGIN,
    allowTeacherSetup: env.ALLOW_TEACHER_SETUP === '1' || env.ALLOW_TEACHER_SETUP === 'true',
  });
  console.log(`Sign-in service listening on ${running.url} (database: ${db === ':memory:' ? 'in memory, gone when this stops' : db})`);
  const stop = () => void running.close().then(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
