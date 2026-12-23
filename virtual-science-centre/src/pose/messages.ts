// What the page and the pose tracker's worker say to each other.

export type ToWorker = { type: 'open'; base: string } | { type: 'frame'; image: ImageBitmap; at: number };

/** joints: 33 of them, each x, y, z in metres about the middle of the hips; then x, y on the picture (0..1) and how surely it was seen */
export type FromWorker = { type: 'ready' } | { type: 'failed'; why: string } | { type: 'pose'; at: number; took: number; joints: Float32Array | null };

/** numbers for each joint in `joints` */
export const PER_JOINT = 6;
