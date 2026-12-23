// MediaPipe wants its two networks as one file: a zip with nothing compressed and each network starting on a
// multiple of four bytes. They are kept beside the page as two plain files and put together here, in memory.

export interface Part {
  name: string;
  data: Uint8Array;
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function bundle(parts: Part[]): Uint8Array {
  const text = new TextEncoder();
  const entries: { name: Uint8Array; data: Uint8Array; crc: number; head: number }[] = [];
  let at = 0;
  for (const p of parts) {
    const name = text.encode(p.name);
    // leave a gap before the entry, so that its data begins on a multiple of four
    at += (4 - ((at + 30 + name.length) % 4)) % 4;
    entries.push({ name, data: p.data, crc: crc32(p.data), head: at });
    at += 30 + name.length + p.data.length;
  }
  const directory = at;
  const size = entries.reduce((n, e) => n + 46 + e.name.length, 0);
  const out = new Uint8Array(directory + size + 22);
  const v = new DataView(out.buffer);
  for (const e of entries) {
    v.setUint32(e.head, 0x04034b50, true);
    v.setUint16(e.head + 4, 20, true);
    v.setUint16(e.head + 12, 33, true); // 1 January 1980
    v.setUint32(e.head + 14, e.crc, true);
    v.setUint32(e.head + 18, e.data.length, true);
    v.setUint32(e.head + 22, e.data.length, true);
    v.setUint16(e.head + 26, e.name.length, true);
    out.set(e.name, e.head + 30);
    out.set(e.data, e.head + 30 + e.name.length);
    v.setUint32(at, 0x02014b50, true);
    v.setUint16(at + 4, 20, true);
    v.setUint16(at + 6, 20, true);
    v.setUint16(at + 14, 33, true);
    v.setUint32(at + 16, e.crc, true);
    v.setUint32(at + 20, e.data.length, true);
    v.setUint32(at + 24, e.data.length, true);
    v.setUint16(at + 28, e.name.length, true);
    v.setUint32(at + 42, e.head, true);
    out.set(e.name, at + 46);
    at += 46 + e.name.length;
  }
  v.setUint32(at, 0x06054b50, true);
  v.setUint16(at + 8, entries.length, true);
  v.setUint16(at + 10, entries.length, true);
  v.setUint32(at + 12, size, true);
  v.setUint32(at + 16, directory, true);
  return out;
}
