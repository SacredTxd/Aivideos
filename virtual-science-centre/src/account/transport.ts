// The two ways a request reaches the sign-in service: over the network to a hosted one, or straight into the
// same service running inside the page, for copies of the centre that have no hosted service (the offline
// single file, a preview page). In the second case classes live in this browser's own storage and nowhere else.
import { createApi } from '../../api/src/core';
import { MemoryStore } from '../../api/src/memory';
import type { Transport } from '../../shared/protocol';
import type { StorageLike } from '../progress/store';

/** where classes kept on this device are stored */
export const DEVICE_CLASSES_KEY = 'vsc.classes';

/** Requests give up after this long, so a dead connection never leaves the game waiting. */
const TIMEOUT_MS = 8000;

export function remoteTransport(url: string, fetchFn: typeof fetch = (...a) => fetch(...a)): Transport {
  const base = url.replace(/\/+$/, '');
  return async (path, body) => {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
    try {
      // no cookies and no credentials: the sign-in token travels in the body, and only the fields in shared/protocol.ts are sent
      const res = await fetchFn(`${base}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: stop.signal, credentials: 'omit', cache: 'no-store' });
      return { status: res.status, body: await res.json() };
    } finally {
      clearTimeout(timer);
    }
  };
}

export function deviceTransport(storage: StorageLike | null): Transport {
  const persist = storage
    ? {
        load: () => {
          try {
            return storage.getItem(DEVICE_CLASSES_KEY);
          } catch {
            return null;
          }
        },
        save: (text: string) => storage.setItem(DEVICE_CLASSES_KEY, text),
      }
    : undefined;
  const api = createApi({ store: new MemoryStore(persist), storage: 'device', now: () => Date.now(), allowTeacherSetup: true });
  return (path, body) => api.call(path, body);
}
