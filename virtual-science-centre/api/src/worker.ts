// The sign-in service on Cloudflare Workers, with a D1 database (section 19 of the brief). The game sends
// each request as a POST of JSON to /<path>. Settings, all set in the Cloudflare account and never in this
// repository:
//   DB                   the D1 database (binding in wrangler.toml; tables in schema.sql)
//   TOKEN_SECRET         secret: a long random text that signs sign-in tokens
//   TEACHER_PASSPHRASE   secret: what a teacher types to open the teacher page
//   ALLOWED_ORIGIN       the site or sites whose pages may use the service, separated by commas
//   ALLOW_TEACHER_SETUP  optional, "1": with no TEACHER_PASSPHRASE set, let the first visitor to the teacher page set one
// See README.md in this folder for how to deploy it.
import { createApi, type Api } from './core';
import { D1Store, type D1Like } from './d1';
import { BodyReader, MAX_BODY_BYTES, originList, respond } from './http';

export interface Env {
  DB: D1Like;
  TOKEN_SECRET?: string;
  TEACHER_PASSPHRASE?: string;
  ALLOWED_ORIGIN?: string;
  ALLOW_TEACHER_SETUP?: string;
}

// one service for as long as this copy of the Worker lives
let made: { env: Env; api: Api } | null = null;

function apiFor(env: Env): Api {
  if (made?.env !== env) {
    const api = createApi({
      store: new D1Store(env.DB),
      storage: 'cloud',
      now: () => Date.now(),
      secret: env.TOKEN_SECRET || undefined,
      teacherPassphrase: env.TEACHER_PASSPHRASE || undefined,
      allowTeacherSetup: env.ALLOW_TEACHER_SETUP === '1' || env.ALLOW_TEACHER_SETUP === 'true',
    });
    made = { env, api };
  }
  return made.api;
}

async function readBody(request: Request): Promise<string | null> {
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY_BYTES) return null;
  if (!request.body) return '';
  const collected = new BodyReader();
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return collected.text();
    if (!collected.add(value)) {
      await reader.cancel();
      return null;
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const listed = originList(env.ALLOWED_ORIGIN);
    // plain HTTP is refused, except on this computer, where `wrangler dev` serves it
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    const out = await respond(
      {
        api: apiFor(env),
        // the site's own pages when the service is served under the same address, and the sites on the list
        allows: (origin) => origin === url.origin || listed(origin),
        log: (line) => console.error(line),
      },
      {
        method: request.method,
        path: url.pathname,
        origin: request.headers.get('Origin'),
        contentType: request.headers.get('Content-Type'),
        secure: url.protocol === 'https:' || local,
        body: () => readBody(request),
      },
    );
    return new Response(out.body === '' ? null : out.body, { status: out.status, headers: out.headers });
  },
};
