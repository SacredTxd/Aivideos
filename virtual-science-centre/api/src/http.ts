// The sign-in service over HTTP, written once for both hosts: worker.ts (Cloudflare) and node.ts (a computer,
// for development and tests) turn their own kind of request into an HttpRequest and send back what this
// returns. Every request is a POST of JSON to /<path>, with the paths of shared/protocol.ts. Nothing about
// a request is logged or kept beyond what core.ts stores.
import type { ApiError } from '../../shared/protocol';
import type { Api } from './core';

/** A request body may not be larger than this. A whole save is a few kilobytes. */
export const MAX_BODY_BYTES = 64 * 1024;

export interface HttpRequest {
  method: string;
  /** the path of the address, for example '/signin' */
  path: string;
  /** the Origin header: the site the page that asks was loaded from; null when there is none */
  origin: string | null;
  /** the Content-Type header */
  contentType: string | null;
  /** false for a request that came over plain HTTP from somewhere other than this computer */
  secure: boolean;
  /** the body as text, or null if it is larger than MAX_BODY_BYTES */
  body(): Promise<string | null>;
}

export interface HttpResponse {
  status: number;
  headers: Record<string, string>;
  /** JSON, or '' for no body */
  body: string;
}

export interface HttpOptions {
  api: Api;
  /** may pages loaded from this origin use the service */
  allows(origin: string): boolean;
  /** told when the service itself fails; never given anything from a request body */
  log?(line: string): void;
}

/** Collects a body piece by piece and stops at the size limit. */
export class BodyReader {
  private parts: Uint8Array[] = [];
  private size = 0;

  /** false once the body has grown past the limit: stop reading */
  add(chunk: Uint8Array): boolean {
    this.size += chunk.length;
    if (this.size > MAX_BODY_BYTES) return false;
    this.parts.push(chunk);
    return true;
  }

  text(): string {
    const all = new Uint8Array(this.size);
    let at = 0;
    for (const p of this.parts) {
      all.set(p, at);
      at += p.length;
    }
    return new TextDecoder().decode(all);
  }
}

/**
 * Reads a setting such as "https://centre.example, https://www.centre.example" into a test for origins.
 * "*" lets any site's pages use the service.
 */
export function originList(setting: string | undefined): (origin: string) => boolean {
  const list = (setting ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return (origin) => list.includes('*') || list.includes(origin);
}

/** Pages opened from this computer itself, on any port: the default while developing. */
export const isLocalOrigin = (origin: string): boolean => /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);

const refuse = (error: ApiError['error']): string => JSON.stringify({ error } satisfies ApiError);

export async function respond(opts: HttpOptions, req: HttpRequest): Promise<HttpResponse> {
  const headers: Record<string, string> = {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  };
  const out = (status: number, body: string): HttpResponse => ({ status, headers, body });

  // A page from a site that is not on the list gets no permission headers, so its browser will not let it
  // read anything, and the request is not carried out either.
  if (req.origin !== null) {
    if (!opts.allows(req.origin)) return out(403, refuse('not-allowed'));
    headers['Access-Control-Allow-Origin'] = req.origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    headers['Access-Control-Max-Age'] = '86400';
  }
  if (!req.secure) return out(403, refuse('not-allowed'));

  if (req.method === 'OPTIONS') {
    delete headers['Content-Type'];
    return out(204, '');
  }
  if (req.method !== 'POST') {
    headers.Allow = 'POST, OPTIONS';
    return out(405, refuse('bad-request'));
  }
  if (!/^application\/json\s*(;|$)/i.test(req.contentType ?? '')) return out(415, refuse('bad-request'));

  const text = await req.body();
  if (text === null) return out(413, refuse('bad-request'));
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return out(400, refuse('bad-request'));
  }

  const path = req.path.replace(/^\/+|\/+$/g, '');
  try {
    const result = await opts.api.call(path, body);
    return out(result.status, JSON.stringify(result.body));
  } catch (e) {
    // the service itself failed (the database, most likely). Say which request, never what was in it.
    opts.log?.(`sign-in service: ${path} failed: ${e instanceof Error ? e.message : 'unknown error'}`);
    return out(500, JSON.stringify({ error: 'server' }));
  }
}
