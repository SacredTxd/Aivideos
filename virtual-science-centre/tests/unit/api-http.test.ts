// The sign-in service over HTTP: who may call it, what it refuses before the request reaches the service,
// and one pass over a real connection to the local server.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApi, type Api } from '../../api/src/core';
import { MAX_BODY_BYTES, isLocalOrigin, originList, respond, type HttpRequest } from '../../api/src/http';
import { MemoryStore } from '../../api/src/memory';
import { startServer, type RunningServer } from '../../api/src/node';
import worker, { type Env } from '../../api/src/worker';
import { D1Store } from '../../api/src/d1';
import { openDatabase } from '../../api/src/sqlite';
import type { Session } from '../../shared/protocol';

const SITE = 'https://centre.example';

function setup(allowed = SITE) {
  const api = createApi({ store: new MemoryStore(), storage: 'cloud', now: () => 1_000_000, teacherPassphrase: 'open sesame', allowTeacherSetup: false });
  const logged: string[] = [];
  const send = (req: Partial<HttpRequest> & { json?: unknown; text?: string }, use: Api = api) =>
    respond(
      { api: use, allows: originList(allowed), log: (line) => logged.push(line) },
      {
        method: 'POST',
        path: '/health',
        origin: SITE,
        contentType: 'application/json',
        secure: true,
        body: async () => req.text ?? JSON.stringify(req.json ?? {}),
        ...req,
      },
    );
  return { send, logged };
}

describe('sign-in service over HTTP', () => {
  it('answers a page from an allowed site, with permission for that site only', async () => {
    const { send } = setup();
    const out = await send({});
    expect(out.status).toBe(200);
    expect(JSON.parse(out.body)).toEqual({ ok: true, v: 1, storage: 'cloud', teacher: true, teacherSetup: false });
    expect(out.headers['Access-Control-Allow-Origin']).toBe(SITE);
    expect(out.headers['Cache-Control']).toBe('no-store');
    expect(out.headers['Content-Type']).toMatch(/^application\/json/);
    expect(out.headers.Vary).toBe('Origin');
  });

  it('gives a page from any other site no permission and does not carry out its request', async () => {
    const { send } = setup();
    let reached = false;
    const spy: Api = { call: async () => ((reached = true), { status: 200, body: {} }) };
    for (const method of ['POST', 'OPTIONS']) {
      const out = await send({ method, origin: 'https://elsewhere.example' }, spy);
      expect(out.status).toBe(403);
      expect(Object.keys(out.headers).filter((h) => h.startsWith('Access-Control'))).toEqual([]);
    }
    expect(reached).toBe(false);
    // no Origin at all (a command line, a server): answered, with no permission headers to give
    const plain = await send({ origin: null });
    expect(plain.status).toBe(200);
    expect(plain.headers['Access-Control-Allow-Origin']).toBeUndefined();
  });

  it('reads the list of allowed sites', () => {
    const two = originList(' https://a.example/ , https://b.example');
    expect([two('https://a.example'), two('https://b.example'), two('https://c.example'), two('http://a.example')]).toEqual([true, true, false, false]);
    expect(originList(undefined)('https://a.example')).toBe(false);
    expect(originList('*')('https://anything.example')).toBe(true);
    expect(['http://localhost:4173', 'http://127.0.0.1:5173', 'http://localhost', 'http://[::1]:8080'].every(isLocalOrigin)).toBe(true);
    expect(['https://localhost.evil.example', 'http://localhost.evil.example', 'http://127.0.0.1.evil.example:80', 'null'].some(isLocalOrigin)).toBe(false);
  });

  it('answers the browser\'s question before a request (OPTIONS) without touching the service', async () => {
    const { send } = setup();
    const out = await send({ method: 'OPTIONS', contentType: null, body: async () => '' });
    expect(out.status).toBe(204);
    expect(out.body).toBe('');
    expect(out.headers['Access-Control-Allow-Methods']).toBe('POST, OPTIONS');
    expect(out.headers['Access-Control-Allow-Headers']).toBe('Content-Type');
  });

  it('refuses anything that is not a POST of JSON of a sensible size', async () => {
    const { send } = setup();
    const get = await send({ method: 'GET' });
    expect(get.status).toBe(405);
    expect(get.headers.Allow).toBe('POST, OPTIONS');
    expect((await send({ method: 'DELETE' })).status).toBe(405);
    expect((await send({ contentType: 'text/plain' })).status).toBe(415);
    expect((await send({ contentType: null })).status).toBe(415);
    expect((await send({ contentType: 'application/json; charset=utf-8' })).status).toBe(200);
    expect((await send({ text: '{not json' })).status).toBe(400);
    expect((await send({ text: '' })).status).toBe(400);
    expect((await send({ body: async () => null })).status).toBe(413);
    expect((await send({ secure: false })).status).toBe(403);
    for (const bad of [get, await send({ text: '{' })]) expect(JSON.parse(bad.body)).toEqual({ error: 'bad-request' });
  });

  it('passes on what the service says: unknown paths, unknown fields, wrong passphrases', async () => {
    const { send } = setup();
    expect((await send({ path: '/no-such-thing' })).status).toBe(404);
    expect((await send({ path: '/' })).status).toBe(404);
    expect((await send({ path: '/health', json: { name: 'someone' } })).status).toBe(400);
    expect((await send({ path: '/health', json: [] })).status).toBe(400);
    const wrong = await send({ path: '/teacher/classes', json: { passphrase: 'guess' } });
    expect(wrong.status).toBe(401);
    expect(JSON.parse(wrong.body)).toEqual({ error: 'bad-passphrase', triesLeft: 4 });
    const made = await send({ path: '/teacher/create/', json: { passphrase: 'open sesame' } });
    expect(made.status).toBe(200);
    const { classCode } = JSON.parse(made.body) as { classCode: string };
    const extra = await send({ path: '/register', json: { classCode, nickname: 'Curious Otter 42', pin: '1234', email: 'someone@example.com' } });
    expect(extra.status).toBe(400);
    expect((await send({ path: '/class/check', json: { classCode } })).body).toBe('{"players":[]}');
  });

  it('says only that it failed when the service breaks, and logs nothing from the request', async () => {
    const { send, logged } = setup();
    const broken: Api = {
      call: async () => {
        throw new Error('database is away');
      },
    };
    const out = await send({ path: '/signin', json: { classCode: 'ABC234', nickname: 'Curious Otter 42', pin: '4821' } }, broken);
    expect(out.status).toBe(500);
    expect(out.body).toBe('{"error":"server"}');
    expect(logged).toEqual(['sign-in service: signin failed: database is away']);
    expect(logged.join()).not.toMatch(/4821|Otter|ABC234/);
  });
});

describe('sign-in service as a Cloudflare Worker', () => {
  const env = (): Env => ({ DB: openDatabase(), TOKEN_SECRET: 'test secret', TEACHER_PASSPHRASE: 'open sesame', ALLOWED_ORIGIN: `${SITE}, https://www.centre.example` });
  const post = (address: string, body: unknown, headers: Record<string, string> = {}) => new Request(address, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: SITE, ...headers }, body: JSON.stringify(body) });

  it('serves the game\'s requests over HTTPS and keeps them in the database', async () => {
    const e = env();
    const made = await worker.fetch(post('https://api.centre.example/teacher/create', { passphrase: 'open sesame' }), e);
    expect(made.status).toBe(200);
    expect(made.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
    expect(made.headers.get('Cache-Control')).toBe('no-store');
    const { classCode } = (await made.json()) as { classCode: string };
    const reg = await worker.fetch(post('https://api.centre.example/register', { classCode, nickname: 'Curious Otter 42', pin: '1234' }), e);
    expect(((await reg.json()) as Session).nickname).toBe('Curious Otter 42');
    expect((await new D1Store(e.DB).listPlayers(classCode)).map((p) => p.nickname)).toEqual(['Curious Otter 42']);
  });

  it('refuses plain HTTP, other sites, other methods and oversize bodies', async () => {
    const e = env();
    expect((await worker.fetch(post('http://api.centre.example/health', {}), e)).status).toBe(403);
    // on this computer, where `wrangler dev` serves plain HTTP, it answers
    expect((await worker.fetch(post('http://localhost:8787/health', {}), e)).status).toBe(200);
    const other = await worker.fetch(post('https://api.centre.example/health', {}, { Origin: 'https://elsewhere.example' }), e);
    expect(other.status).toBe(403);
    expect(other.headers.get('Access-Control-Allow-Origin')).toBeNull();
    // the service's own address counts as its own site
    expect((await worker.fetch(post('https://api.centre.example/health', {}, { Origin: 'https://api.centre.example' }), e)).status).toBe(200);
    expect((await worker.fetch(new Request('https://api.centre.example/health', { headers: { Origin: SITE } }), e)).status).toBe(405);
    const pre = await worker.fetch(new Request('https://api.centre.example/signin', { method: 'OPTIONS', headers: { Origin: 'https://www.centre.example', 'Access-Control-Request-Method': 'POST' } }), e);
    expect(pre.status).toBe(204);
    expect(pre.headers.get('Access-Control-Allow-Origin')).toBe('https://www.centre.example');
    expect(await pre.text()).toBe('');
    const big = await worker.fetch(post('https://api.centre.example/save', { token: 'x', save: { pad: 'x'.repeat(MAX_BODY_BYTES) } }), e);
    expect(big.status).toBe(413);
  });
});

describe('sign-in service on this computer', () => {
  let server: RunningServer;
  beforeAll(async () => {
    server = await startServer({ port: 0, teacherPassphrase: 'open sesame', secret: 'test secret' });
  });
  afterAll(() => server.close());

  const post = (path: string, body: unknown, headers: Record<string, string> = {}) => fetch(`${server.url}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:4173', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });

  it('answers over a real connection', async () => {
    const health = await post('health', {});
    expect(health.status).toBe(200);
    expect(health.headers.get('access-control-allow-origin')).toBe('http://localhost:4173');
    expect(await health.json()).toEqual({ ok: true, v: 1, storage: 'cloud', teacher: true, teacherSetup: false });

    const { classCode } = (await (await post('teacher/create', { passphrase: 'open sesame' })).json()) as { classCode: string };
    const { nicknames } = (await (await post('nicknames', { classCode })).json()) as { nicknames: string[] };
    const a = (await (await post('register', { classCode, nickname: nicknames[0], pin: '1234', save: { v: 1, stamps: { 'campus-seesaw': { firstTry: 1 } } } })).json()) as Session;
    expect(a.save.xp).toBe(15);
    // "a fresh browser": nothing but the class code, the nickname and the PIN
    const b = (await (await post('signin', { classCode, nickname: nicknames[0], pin: '1234' })).json()) as Session;
    expect(b.save.stamps).toEqual({ 'campus-seesaw': { firstTry: 1 } });
    const board = (await (await post('board', { token: b.token, board: 'xp' })).json()) as { rows: unknown[] };
    expect(board.rows).toEqual([{ nickname: nicknames[0], score: 15 }]);
  });

  it('refuses other sites, other methods, bad JSON and oversize bodies', async () => {
    const other = await post('health', {}, { Origin: 'https://elsewhere.example' });
    expect(other.status).toBe(403);
    expect(other.headers.get('access-control-allow-origin')).toBeNull();
    expect((await fetch(`${server.url}/health`)).status).toBe(405);
    const pre = await fetch(`${server.url}/signin`, { method: 'OPTIONS', headers: { Origin: 'http://127.0.0.1:5173', 'Access-Control-Request-Method': 'POST' } });
    expect(pre.status).toBe(204);
    expect(pre.headers.get('access-control-allow-methods')).toBe('POST, OPTIONS');
    expect((await post('health', '{oops')).status).toBe(400);
    expect((await post('register', { classCode: 'ABC234', nickname: 'Curious Otter 42', pin: '1234', name: 'someone' })).status).toBe(400);
    expect((await post('save', { token: 'x', save: { pad: 'x'.repeat(MAX_BODY_BYTES) } })).status).toBe(413);
    expect((await post('nope', {})).status).toBe(404);
  });
});
