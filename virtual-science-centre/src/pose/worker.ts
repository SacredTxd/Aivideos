// The pose tracker, in a worker of its own so that the picture stays smooth while it thinks. It is handed one
// video frame at a time and answers with where the joints are. Nothing is kept: each frame is thrown away as
// soon as it has been looked at, and nothing is sent anywhere.
import { PoseLandmarker } from '@mediapipe/tasks-vision';
import { bundle } from './bundle';
import { PER_JOINT, type FromWorker, type ToWorker } from './messages';

interface WorkerScope {
  postMessage(m: FromWorker, transfer?: Transferable[]): void;
  onmessage: ((e: MessageEvent<ToWorker>) => void) | null;
}
const scope = self as unknown as WorkerScope;
let tracker: PoseLandmarker | null = null;

async function open(base: string): Promise<void> {
  const file = async (name: string): Promise<Uint8Array> => {
    const r = await fetch(base + name);
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return new Uint8Array(await r.arrayBuffer());
  };
  const names = ['pose_detector.tflite', 'pose_landmarks_detector.tflite'];
  const nets = await Promise.all(names.map(file));
  tracker = await PoseLandmarker.createFromOptions(
    { wasmLoaderPath: `${base}vision_wasm_internal.js`, wasmBinaryPath: `${base}vision_wasm_internal.wasm` },
    { baseOptions: { modelAssetBuffer: bundle(names.map((name, i) => ({ name, data: nets[i] }))), delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1 },
  );
}

scope.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'open') {
    open(m.base).then(
      () => scope.postMessage({ type: 'ready' }),
      (err: unknown) => scope.postMessage({ type: 'failed', why: String((err as Error)?.message ?? err) }),
    );
    return;
  }
  const began = performance.now();
  let joints: Float32Array | null = null;
  try {
    const r = tracker?.detectForVideo(m.image, m.at);
    const world = r?.worldLandmarks[0];
    const flat = r?.landmarks[0];
    if (world && flat) {
      joints = new Float32Array(world.length * PER_JOINT);
      world.forEach((p, i) => joints!.set([p.x, p.y, p.z, flat[i].x, flat[i].y, flat[i].visibility ?? 0], i * PER_JOINT));
    }
    r?.close?.();
  } catch {
    // one bad frame is only one frame
  }
  m.image.close();
  scope.postMessage({ type: 'pose', at: m.at, took: performance.now() - began, joints }, joints ? [joints.buffer] : []);
};
