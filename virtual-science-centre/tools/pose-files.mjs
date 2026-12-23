// Puts the pose tracker's files in public/pose/, where the exercise class loads them from: MediaPipe's code
// (from node_modules), its pose model (downloaded once and checked), and our worker, built into one script.
// Everything is served beside the page, so a student's browser fetches nothing from anyone else.
// Runs before each build. Without a network the game still builds; its class then has only the way by hand.
/* global process, console, fetch, Buffer */
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public/pose');
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const SHA256 = '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a';
/** the two networks inside the model file, which is an uncompressed zip: name, first byte, length */
const PARTS = ['pose_detector.tflite', 'pose_landmarks_detector.tflite'];

const there = (p) => stat(p).then((s) => s.size > 0, () => false);

/** The files in an uncompressed zip, by name. */
function unzip(b) {
  const files = {};
  let end = b.length - 22;
  while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--;
  let at = b.readUInt32LE(end + 16);
  for (let i = 0; i < b.readUInt16LE(end + 10); i++) {
    const [method, size, nameLen, extraLen, noteLen, head] = [b.readUInt16LE(at + 10), b.readUInt32LE(at + 24), b.readUInt16LE(at + 28), b.readUInt16LE(at + 30), b.readUInt16LE(at + 32), b.readUInt32LE(at + 42)];
    if (method !== 0) throw new Error('The model file is packed in a way this script does not read');
    const from = head + 30 + b.readUInt16LE(head + 26) + b.readUInt16LE(head + 28);
    files[b.toString('utf8', at + 46, at + 46 + nameLen)] = b.subarray(from, from + size);
    at += 46 + nameLen + extraLen + noteLen;
  }
  return files;
}

await mkdir(out, { recursive: true });
const wasm = join(root, 'node_modules/@mediapipe/tasks-vision/wasm');
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) await copyFile(join(wasm, f), join(out, f));

if (!(await Promise.all(PARTS.map((p) => there(join(out, p))))).every(Boolean)) {
  try {
    const local = process.argv[2];
    const b = local ? await readFile(local) : Buffer.from(await (await fetch(MODEL)).arrayBuffer());
    const sum = createHash('sha256').update(b).digest('hex');
    if (sum !== SHA256) throw new Error(`the download is not the file expected (sha256 ${sum})`);
    const files = unzip(b);
    for (const p of PARTS) await writeFile(join(out, p), files[p]);
  } catch (e) {
    console.warn(`pose model: ${e.message}. The exercise class will have only the way by hand until this script has run with a network.`);
  }
}

await build({
  configFile: false,
  root,
  logLevel: 'warn',
  publicDir: false,
  build: {
    target: 'es2022',
    outDir: out,
    emptyOutDir: false,
    lib: { entry: join(root, 'src/pose/worker.ts'), formats: ['iife'], name: 'PoseWorker', fileName: () => 'pose-worker.js' },
  },
});
