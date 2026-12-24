// The pond station: a food chain board beside the garden's raised pond. Four picture tiles to set out in
// order, a net and a bucket, an arrow to turn under each tile for a prediction, and a season wheel to crank.
// The pond's living things are here too, because the station moves them: algae on the water, tadpoles and
// small fish in it, two kingfishers on the dead branch. The pond itself is built by the garden.
// Built around its own origin: the visitor stands on the +z side, with the pond to the left of the board.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { PONDLIFE } from '../../../stations/data/campus/campus-pond';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts, freeMesh, partMaterial, partsMesh } from '../../campus/garden/handling';
import { POND } from '../../campus/garden/pond';
import { CAMPUS_ANCHORS } from '../../campus/layout';
import type { ExhibitKit } from '../../hall';
import { paintBlock } from '../../../core/lettering';

export type Life = 'algae' | 'tadpoles' | 'fish' | 'kingfisher';
export type Dial = 'algae' | 'fish' | 'kingfisher';
const LIFE: Life[] = ['algae', 'tadpoles', 'fish', 'kingfisher'];
const DIALS: Dial[] = ['algae', 'fish', 'kingfisher'];

/** Where things are on the board, in the exhibit's own space (metres). The board's face is the plane z = `z`. */
export const BOARD = {
  x: 1.75,
  z: -0.6,
  /** the four spaces of the food chain, left to right, and their height */
  slotX: [0.85, 1.45, 2.05, 2.65],
  slotY: 1.5,
  tile: 0.4,
  /** the prediction arrows sit under the spaces of the algae, the small fish and the kingfisher */
  dialY: 1.0,
  /** where each tile waits at the start, mixed up */
  tray: { fish: 0.82, algae: 1.28, kingfisher: 1.74, tadpoles: 2.2 } as Record<Life, number>,
  trayY: 0.63,
  wheel: { x: 2.72, y: 0.66, r: 0.17, knob: 0.12 },
  /** the bucket the net rests on */
  bucket: { x: 0.18, z: -0.3, h: 0.42 },
} as const;

const TADPOLES = PONDLIFE.start.tadpoles;
const FISH = PONDLIFE.start.fish;
/** the most algae patches that can show */
const ALGAE = 20;

export interface PondRig {
  /** the exhibit itself: every position below is in its space */
  root: THREE.Object3D;
  /** things to take hold of */
  tiles: Record<Life, THREE.Object3D>;
  dials: Record<Dial, THREE.Object3D>;
  net: THREE.Object3D;
  knob: THREE.Object3D;
  /** true: the tiles, the net, the wheel and the arrows become separate things that can move */
  setLive(on: boolean): void;
  /** a tile by its middle */
  moveTile(o: Life, x: number, y: number, z: number): void;
  /** the net by the middle of its hoop */
  moveNet(x: number, y: number, z: number): void;
  /** the wheel's angle in radians, anticlockwise as the visitor sees it */
  setWheel(angle: number): void;
  /** centre of the wheel, its axis (towards the visitor) and its zero direction, all in world space */
  wheelAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** a prediction arrow's angle: 0 points right, a quarter turn anticlockwise points up */
  setDial(d: Dial, angle: number): void;
  /** swimmer i (tadpoles first, then fish) at a place in the pond, heading in radians, size 0 to 1 */
  swimmer(i: number, x: number, z: number, heading: number, size: number): void;
  /** how many algae patches show; a fraction shows the next one part grown */
  setAlgae(n: number): void;
  /** kingfisher i: 0 on the perch, 1 flown away */
  kingfisher(i: number, away: number): void;
  /** the pond in the exhibit's space: its centre, the half-widths of the open water and the water's height */
  pond: { x: number; z: number; rx: number; rz: number; water: number };
  slots: THREE.Vector3[];
  tray: Record<Life, THREE.Vector3>;
  dialAt: Record<Dial, THREE.Vector3>;
  netHome: THREE.Vector3;
  perch: THREE.Vector3;
  counts: { tadpoles: number; fish: number };
}

/** Pictures for the four tiles, side by side on the top half of one texture; the bottom half is plain white. */
function tileAtlas(): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S * 4;
  canvas.height = S * 2;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, S * 4, S * 2);
  const card = (i: number, bg: string, name: string, draw: () => void) => {
    c.save();
    c.translate(i * S, 0);
    c.fillStyle = '#2f4a3a';
    c.fillRect(0, 0, S, S);
    c.fillStyle = bg;
    c.beginPath();
    c.roundRect(10, 10, S - 20, S - 20, 18);
    c.fill();
    draw();
    c.fillStyle = '#14213a';
    c.font = `800 36px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(name, S / 2, S - 40);
    c.restore();
  };
  card(0, '#dff0e0', 'Algae', () => {
    c.lineCap = 'round';
    c.lineWidth = 13;
    [['#3f9a3a', 60, 0], ['#5cb04a', 105, 12], ['#2f8436', 150, -6], ['#6cbb52', 195, 8]].forEach(([col, x, lean]) => {
      c.strokeStyle = col as string;
      c.beginPath();
      c.moveTo(x as number, 185);
      c.bezierCurveTo((x as number) - 26, 140, (x as number) + 30, 110, (x as number) + (lean as number), 38);
      c.stroke();
    });
  });
  card(1, '#e4edf2', 'Tadpoles', () => {
    c.strokeStyle = '#2a2622';
    c.lineCap = 'round';
    c.lineWidth = 15;
    c.beginPath();
    c.moveTo(125, 108);
    c.bezierCurveTo(160, 80, 185, 135, 222, 100);
    c.stroke();
    c.fillStyle = '#2a2622';
    c.beginPath();
    c.ellipse(88, 108, 52, 40, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(64, 96, 9, 0, Math.PI * 2);
    c.fill();
  });
  card(2, '#e0edf6', 'Small fish', () => {
    c.fillStyle = '#e2892c';
    c.beginPath();
    c.ellipse(112, 108, 76, 38, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(176, 108);
    c.lineTo(228, 70);
    c.lineTo(228, 146);
    c.closePath();
    c.fill();
    c.fillStyle = '#c66f1c';
    c.beginPath();
    c.moveTo(96, 74);
    c.lineTo(140, 50);
    c.lineTo(146, 78);
    c.closePath();
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(66, 98, 10, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#14213a';
    c.beginPath();
    c.arc(64, 98, 5, 0, Math.PI * 2);
    c.fill();
  });
  card(3, '#f4ecd8', 'Kingfisher', () => {
    c.strokeStyle = '#7a5d40';
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(40, 190);
    c.lineTo(216, 180);
    c.stroke();
    c.fillStyle = '#e07b2e';
    c.beginPath();
    c.ellipse(140, 128, 42, 56, 0.25, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1c7fb0';
    c.beginPath();
    c.ellipse(158, 122, 30, 56, 0.3, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(118, 70, 36, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#23272d';
    c.beginPath();
    c.moveTo(92, 60);
    c.lineTo(22, 84);
    c.lineTo(94, 84);
    c.closePath();
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(106, 62, 8, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#14213a';
    c.beginPath();
    c.arc(105, 62, 4, 0, Math.PI * 2);
    c.fill();
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** Point every corner of a geometry at the plain white part of the tile texture. */
function plain<T extends THREE.BufferGeometry>(g: T): T {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.25);
  return g;
}

/** The strip along the top of the board: the name on the left, and beside it what the arrows mean, on two lines. */
export function paintHead(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.fillStyle = '#f3eee0';
  c.fillRect(0, 0, w, h);
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.fillStyle = '#2f4a3a';
  c.font = `800 ${h * 0.54}px ${FONT}`;
  c.fillText('Pond food chain', h * 0.2, h * 0.5);
  const from = h * 0.6 + c.measureText('Pond food chain').width;
  c.fillStyle = '#3d4654';
  c.font = `600 ${h * 0.36}px ${BODY}`;
  paintBlock(c, 'Each arrow shows the way the energy passes. Some is lost to the environment at each step.', from, h * 0.5, w - from - h * 0.15, h * 0.94, 1.25);
}

export function build(kit: ExhibitKit): Exhibit<PondRig> {
  const object = new THREE.Group();
  const B = BOARD;
  const ZF = B.z;

  /* the pond's place in this exhibit's own space */
  const anchor = CAMPUS_ANCHORS['campus-pond'];
  const cos = Math.cos(anchor.yaw);
  const sin = Math.sin(anchor.yaw);
  const toLocal = (wx: number, wz: number): [number, number] => [(wx - anchor.x) * cos - (wz - anchor.z) * sin, (wx - anchor.x) * sin + (wz - anchor.z) * cos];
  const [px, pz] = toLocal(POND.x, POND.z);
  const pond = { x: px, z: pz, rx: POND.rx - POND.wall - 0.06, rz: POND.rz - POND.wall - 0.06, water: POND.water };

  /* ---------- the board ---------- */
  const W = 2.56;
  const Y0 = 0.36;
  const Y1 = 1.96;
  kit.paint.box(W, Y1 - Y0, 0.04, B.x, (Y0 + Y1) / 2, ZF - 0.022, 0xf3eee0);
  kit.timber.box(W + 0.1, 0.07, 0.09, B.x, Y1 + 0.035, ZF - 0.03, 0x7a5d40, 0, 'turn');
  kit.timber.box(W + 0.1, 0.05, 0.16, B.x, Y0 - 0.025, ZF + 0.02, 0x7a5d40, 0, 'turn');
  for (const x of [B.x - W / 2 - 0.02, B.x + W / 2 + 0.02]) kit.timber.box(0.09, Y1 + 0.07, 0.09, x, (Y1 + 0.07) / 2, ZF - 0.03, 0x7a5d40);
  kit.colliders.push(boxCollider(B.x, 1.0, ZF - 0.02, W + 0.2, 2.0, 0.3));
  // the ledge the tiles wait on
  kit.timber.box(1.92, 0.025, 0.07, (B.tray.fish + B.tray.tadpoles) / 2, B.trayY - B.tile / 2 - 0.014, ZF + 0.035, 0x937650, 0, 'turn');
  // the bucket for the tadpoles
  kit.steel.add(place(new THREE.CylinderGeometry(0.2, 0.16, B.bucket.h, 16, 1, true), B.bucket.x, B.bucket.h / 2, B.bucket.z), 0x6f8b9c);
  kit.steel.add(place(new THREE.CircleGeometry(0.16, 16), B.bucket.x, 0.02, B.bucket.z, -Math.PI / 2), 0x5d7686);
  kit.colliders.push(boxCollider(B.bucket.x, 0.3, B.bucket.z, 0.42, 0.6, 0.42));

  /* ---------- printed plates ---------- */
  const PX = 300;
  kit.plates.add(2.4, 0.2, [B.x, 1.84, ZF + 0.002], paintHead, { px: PX });
  B.slotX.forEach((x, i) => {
    // a space for a tile: a dashed frame with what belongs in it
    kit.plates.add(B.tile + 0.06, B.tile + 0.14, [x, B.slotY - 0.04, ZF + 0.002], (c, w, h) => {
      c.fillStyle = '#f3eee0';
      c.fillRect(0, 0, w, h);
      const top = (0.06 * h) / (B.tile + 0.14);
      const box = (w * B.tile) / (B.tile + 0.06);
      c.fillStyle = '#e6dfcc';
      c.fillRect((w - box) / 2, top - 4, box, box);
      c.strokeStyle = '#8b8672';
      c.lineWidth = 3;
      c.setLineDash([9, 7]);
      c.strokeRect((w - box) / 2, top - 4, box, box);
      c.setLineDash([]);
      c.fillStyle = '#5b6577';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${h * 0.085}px ${BODY}`;
      c.fillText(i === 0 ? 'Producer' : 'Consumer', w / 2, h * 0.94);
    }, { px: PX });
    if (i === 0) return;
    // the arrow into this space: thinner each time, because some energy is lost at each step
    kit.plates.add(0.13, 0.2, [(x + B.slotX[i - 1]) / 2, B.slotY, ZF + 0.003], (c, w, h) => {
      c.fillStyle = '#f3eee0';
      c.fillRect(0, 0, w, h);
      const t = h * (0.34 - i * 0.06);
      c.fillStyle = '#b5451b';
      c.fillRect(w * 0.04, h / 2 - t / 2, w * 0.52, t);
      c.beginPath();
      c.moveTo(w * 0.5, h / 2 - t * 1.1);
      c.lineTo(w * 0.98, h / 2);
      c.lineTo(w * 0.5, h / 2 + t * 1.1);
      c.closePath();
      c.fill();
    }, { px: PX });
  });
  // a dial under three of the spaces: up for more, across for no change, down for fewer
  const dialAt = {} as Record<Dial, THREE.Vector3>;
  DIALS.forEach((d) => {
    const x = B.slotX[LIFE.indexOf(d)];
    dialAt[d] = new THREE.Vector3(x, B.dialY, ZF);
    kit.plates.add(0.52, 0.34, [x, B.dialY, ZF + 0.002], (c, w, h) => {
      c.fillStyle = '#f3eee0';
      c.fillRect(0, 0, w, h);
      const r = h * 0.3;
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#8b8672';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${h * 0.13}px ${BODY}`;
      c.fillText('more', w / 2, h * 0.09);
      c.fillText('fewer', w / 2, h * 0.92);
      c.textAlign = 'left';
      c.fillText('same', w / 2 + r + 5, h / 2);
      c.textAlign = 'right';
      c.fillText('?', w / 2 - r - 8, h / 2);
    }, { px: PX });
  });
  kit.plates.add(0.5, 0.2, [B.slotX[1], B.dialY, ZF + 0.002], (c, w, h) => {
    c.fillStyle = '#f3eee0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#5b6577';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 ${h * 0.24}px ${BODY}`;
    c.fillText('Scoop the tadpoles', w / 2, h * 0.3);
    c.fillText('out with the net', w / 2, h * 0.7);
  }, { px: PX });
  kit.plates.add(0.5, 0.1, [B.wheel.x - 0.02, B.wheel.y - B.wheel.r - 0.065, ZF + 0.002], (c, w, h) => {
    c.fillStyle = '#f3eee0';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2f4a3a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.6}px ${FONT}`;
    c.fillText('Season wheel', w / 2, h * 0.55);
  }, { px: PX });

  /* ---------- moving parts ---------- */
  const part = partMaterial(0.65);
  const atlas = tileAtlas();
  const tileMat = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: 0.75 });
  const ghosts = new Ghosts();

  // geometry of each thing that can be handled; every piece carries the tile texture's coordinates
  const tileShape = (i: number): [THREE.BufferGeometry, number][] => {
    const face = new THREE.PlaneGeometry(B.tile, B.tile);
    const uv = face.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + uv.getX(k)) / 4, 0.5 + uv.getY(k) / 2);
    face.translate(0, 0, 0.0135);
    return [
      [face, 0xffffff],
      [plain(new THREE.BoxGeometry(B.tile, B.tile, 0.025)), 0xb08a5a],
    ];
  };
  const netShape = (): [THREE.BufferGeometry, number][] => [
    [plain(new THREE.TorusGeometry(0.2, 0.014, 6, 20).rotateX(Math.PI / 2)), 0x3a4048],
    [plain(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.8, 1)), 0xe9efe9],
    [plain(place(new THREE.CylinderGeometry(0.016, 0.016, 1.25, 8), 0.14, 0.44, 0.52, 0.86, 0, -0.26)), 0xc9a24a],
  ];
  const wheelShape = (): [THREE.BufferGeometry, number][] => {
    const W0 = B.wheel;
    const out: [THREE.BufferGeometry, number][] = [[plain(new THREE.CylinderGeometry(W0.r, W0.r, 0.03, 28).rotateX(Math.PI / 2)), 0x2f4a3a]];
    for (let k = 0; k < 4; k++) out.push([plain(place(new THREE.BoxGeometry(W0.r * 1.8, 0.022, 0.006), 0, 0, 0.018, 0, 0, (k * Math.PI) / 4)), 0xf2ead2]);
    out.push([plain(place(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 12), W0.knob, 0, 0.06, Math.PI / 2)), 0xf2c24a]);
    return out;
  };
  const arrowShape = (): [THREE.BufferGeometry, number][] => [
    [plain(new THREE.BoxGeometry(0.11, 0.032, 0.012).translate(0.015, 0, 0)), 0xb5451b],
    [plain(place(new THREE.ConeGeometry(0.04, 0.07, 3), 0.095, 0, 0, 0, 0, -Math.PI / 2).scale(1, 1, 0.2)), 0xb5451b],
    [plain(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 12).rotateX(Math.PI / 2)), 0x14213a],
  ];
  const shifted = (list: [THREE.BufferGeometry, number][], x: number, y: number, z: number, rz = 0): [THREE.BufferGeometry, number][] => list.map(([g, c]) => [g.rotateZ(rz).translate(x, y, z), c]);

  const TZ = ZF + 0.03;
  const slots = B.slotX.map((x) => new THREE.Vector3(x, B.slotY, TZ));
  const tray = {} as Record<Life, THREE.Vector3>;
  for (const o of LIFE) tray[o] = new THREE.Vector3(B.tray[o], B.trayY, TZ + 0.02);
  const netHome = new THREE.Vector3(B.bucket.x, B.bucket.h + 0.02, B.bucket.z);
  const wheelAt = new THREE.Vector3(B.wheel.x, B.wheel.y, ZF + 0.02);
  const dialZ = ZF + 0.014;

  // while nobody is at the board, everything that can be handled is one mesh
  const idleProps = partsMesh(
    [
      ...LIFE.flatMap((o, i) => shifted(tileShape(i), tray[o].x, tray[o].y, tray[o].z)),
      ...shifted(netShape(), netHome.x, netHome.y, netHome.z),
      ...shifted(wheelShape(), wheelAt.x, wheelAt.y, wheelAt.z),
      ...DIALS.flatMap((d) => shifted(arrowShape(), dialAt[d].x, dialAt[d].y, dialZ, Math.PI)),
    ],
    tileMat,
  );
  object.add(idleProps);

  interface Live {
    tiles: Record<Life, THREE.Mesh>;
    net: THREE.Mesh;
    wheel: THREE.Mesh;
    arrows: THREE.InstancedMesh;
  }
  let live: Live | null = null;

  const tiles = {} as Record<Life, THREE.Object3D>;
  for (const o of LIFE) tiles[o] = ghosts.make(B.tile, B.tile, 0.06, object, tray[o].x, tray[o].y, tray[o].z);
  const dials = {} as Record<Dial, THREE.Object3D>;
  for (const d of DIALS) dials[d] = ghosts.make(0.3, 0.3, 0.05, object, dialAt[d].x, dialAt[d].y, dialZ);
  const net = ghosts.make(0.5, 0.75, 0.7, object, netHome.x + 0.08, netHome.y + 0.32, netHome.z + 0.25);
  const knob = ghosts.make(0.12, 0.12, 0.12, object, wheelAt.x + B.wheel.knob, wheelAt.y, wheelAt.z + 0.06);

  /* ---------- pond life ---------- */
  // tadpoles and small fish: one shape, stretched and coloured for each
  const swimShape = partsMesh(
    [
      [new THREE.SphereGeometry(0.5, 10, 7).scale(1, 0.55, 0.6), 0xffffff],
      [place(new THREE.ConeGeometry(0.34, 0.7, 4), -0.72, 0, 0, 0, 0, -Math.PI / 2, [1, 1, 0.16]), 0xffffff],
    ],
    part,
    false,
  );
  const swimmers = new THREE.InstancedMesh(swimShape.geometry, part, TADPOLES + FISH);
  swimmers.frustumCulled = false;
  const sm = new THREE.Matrix4();
  const sq = new THREE.Quaternion();
  const sp = new THREE.Vector3();
  const ss = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const colour = new THREE.Color();
  for (let i = 0; i < TADPOLES + FISH; i++) swimmers.setColorAt(i, colour.set(i < TADPOLES ? 0x241f1b : [0xe08a2e, 0xd9752a, 0xeaa04a][i % 3]));
  const swimmer = (i: number, x: number, z: number, heading: number, size: number) => {
    const fish = i >= TADPOLES;
    const k = Math.max(0, size);
    if (fish) ss.set(0.17 * k, 0.15 * k, 0.085 * k);
    else ss.set(0.07 * k, 0.085 * k, 0.085 * k);
    sm.compose(sp.set(x, pond.water - (fish ? 0.075 : 0.04), z), sq.setFromAxisAngle(up, -heading), ss);
    swimmers.setMatrixAt(i, sm);
    swimmers.instanceMatrix.needsUpdate = true;
  };

  // algae: flat green mats floating on the water
  let seed = 31;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const matShape = new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2);
  const mats = new THREE.InstancedMesh(matShape, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), ALGAE);
  mats.frustumCulled = false;
  mats.renderOrder = 2;
  const spots: { x: number; z: number; r: number; turn: number }[] = [];
  for (let tries = 0; spots.length < ALGAE && tries < 4000; tries++) {
    const a = rnd() * Math.PI * 2;
    const k = Math.sqrt(rnd()) * 0.86;
    const s = { x: pond.x + Math.cos(a) * pond.rx * k, z: pond.z + Math.sin(a) * pond.rz * k, r: 0.085 + rnd() * 0.05, turn: rnd() * 6 };
    if (spots.every((o) => Math.hypot(o.x - s.x, o.z - s.z) > o.r + s.r + 0.03)) spots.push(s);
  }
  spots.forEach((_, i) => mats.setColorAt(i, colour.set([0x4f9a34, 0x3f8a2e, 0x5da83c][i % 3])));
  const setAlgae = (n: number) => {
    spots.forEach((s, i) => {
      const k = Math.min(1, Math.max(0, n - i));
      sm.compose(sp.set(s.x, pond.water + 0.006 + i * 0.0004, s.z), sq.setFromAxisAngle(up, s.turn), ss.set(s.r * k, 1, s.r * k * 0.85));
      mats.setMatrixAt(i, sm);
    });
    mats.instanceMatrix.needsUpdate = true;
  };

  // kingfishers: blue above, orange below, a long dark bill
  const birdShape = partsMesh(
    [
      [new THREE.SphereGeometry(0.07, 10, 8).scale(0.95, 1.25, 1).translate(0, 0.09, 0), 0xe07b2e],
      [new THREE.SphereGeometry(0.074, 10, 8, 0, Math.PI).scale(0.95, 1.25, 1).rotateY(Math.PI).translate(0, 0.09, -0.004), 0x1c7fb0],
      [new THREE.SphereGeometry(0.056, 10, 8).translate(0, 0.2, 0.02), 0x1c7fb0],
      [new THREE.SphereGeometry(0.03, 8, 6).translate(0, 0.165, 0.05), 0xf4f1e8],
      [place(new THREE.ConeGeometry(0.014, 0.12, 6), 0, 0.2, 0.125, Math.PI / 2), 0x23272d],
      [new THREE.BoxGeometry(0.045, 0.014, 0.08).translate(0, 0.02, -0.075), 0x176a94],
    ],
    part,
  );
  const birds = new THREE.InstancedMesh(birdShape.geometry, part, PONDLIFE.start.kingfisher);
  birds.frustumCulled = false;
  const K = POND.perch;
  const perchAt = (t: number): THREE.Vector3 => {
    const [ax, az] = toLocal(K.x + 0.05, K.z);
    const [bx, bz] = toLocal(K.tipX, K.tipZ);
    return new THREE.Vector3(ax + (bx - ax) * t, K.h * 0.8 + (K.tipY - K.h * 0.8) * t + 0.018, az + (bz - az) * t);
  };
  const seats = [perchAt(0.9), perchAt(0.5)];
  const kingfisher = (i: number, away: number) => {
    const s = seats[i];
    const a = Math.min(1, Math.max(0, away));
    // it faces the water; when it leaves it lifts off and goes over the fence
    sp.set(s.x - a * 2.2, s.y + a * (1.6 - a * 0.3), s.z - a * 2.6);
    sm.compose(sp, sq.setFromAxisAngle(up, Math.atan2(pond.x - s.x, pond.z - s.z) + a * 2.6), ss.setScalar(a >= 1 ? 0 : 1));
    birds.setMatrixAt(i, sm);
    birds.instanceMatrix.needsUpdate = true;
  };
  object.add(swimmers, mats, birds);

  /** the pond as it is found: everything at its starting number, drifting nowhere */
  const rest = () => {
    for (let i = 0; i < TADPOLES + FISH; i++) {
      const a = i * 2.4;
      const k = 0.28 + ((i * 0.37) % 0.6);
      swimmer(i, pond.x + Math.cos(a) * pond.rx * k, pond.z + Math.sin(a) * pond.rz * k, a + 1.6, 1);
    }
    setAlgae(PONDLIFE.start.algae);
    for (let i = 0; i < PONDLIFE.start.kingfisher; i++) kingfisher(i, 0);
    for (const o of LIFE) tiles[o].position.copy(tray[o]);
    net.position.set(netHome.x + 0.08, netHome.y + 0.32, netHome.z + 0.25);
    knob.position.set(wheelAt.x + B.wheel.knob, wheelAt.y, wheelAt.z + 0.06);
  };
  rest();

  const am = new THREE.Matrix4();
  const rig: PondRig = {
    root: object,
    tiles,
    dials,
    net,
    knob,
    pond,
    slots,
    tray,
    dialAt,
    netHome,
    perch: seats[0].clone().setY(seats[0].y + 0.3),
    counts: { tadpoles: TADPOLES, fish: FISH },
    setLive(on) {
      if (on === !!live) return;
      idleProps.visible = !on;
      if (on) {
        const made = {} as Record<Life, THREE.Mesh>;
        LIFE.forEach((o, i) => {
          made[o] = partsMesh(tileShape(i), tileMat);
          made[o].position.copy(tray[o]);
        });
        const arrow = partsMesh(arrowShape(), tileMat, false);
        const arrows = new THREE.InstancedMesh(arrow.geometry, tileMat, DIALS.length);
        live = { tiles: made, net: partsMesh(netShape(), tileMat), wheel: partsMesh(wheelShape(), tileMat), arrows };
        live.net.position.copy(netHome);
        live.wheel.position.copy(wheelAt);
        object.add(...LIFE.map((o) => made[o]), live.net, live.wheel, arrows);
        for (const d of DIALS) rig.setDial(d, Math.PI);
      } else if (live) {
        for (const o of LIFE) freeMesh(live.tiles[o]);
        freeMesh(live.net);
        freeMesh(live.wheel);
        freeMesh(live.arrows);
        live = null;
        rest();
      }
    },
    moveTile(o, x, y, z) {
      tiles[o].position.set(x, y, z);
      live?.tiles[o].position.set(x, y, z);
    },
    moveNet(x, y, z) {
      net.position.set(x + 0.08, y + 0.32, z + 0.25);
      live?.net.position.set(x, y, z);
    },
    setWheel(angle) {
      knob.position.set(wheelAt.x + Math.cos(angle) * B.wheel.knob, wheelAt.y + Math.sin(angle) * B.wheel.knob, wheelAt.z + 0.06);
      if (live) live.wheel.rotation.z = angle;
    },
    wheelAxis(centre, axis, zero) {
      object.updateWorldMatrix(true, false);
      centre.copy(wheelAt).applyMatrix4(object.matrixWorld);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(1, 0, 0).transformDirection(object.matrixWorld);
    },
    setDial(d, angle) {
      if (!live) return;
      am.makeRotationZ(angle).setPosition(dialAt[d].x, dialAt[d].y, dialZ);
      live.arrows.setMatrixAt(DIALS.indexOf(d), am);
      live.arrows.instanceMatrix.needsUpdate = true;
    },
    swimmer,
    setAlgae,
    kingfisher,
  };

  return {
    object,
    rig,
    shot: { position: [0.35, 3.0, 4.7], target: [0.15, 0.95, -1.1], fov: 34 },
    dispose() {
      rig.setLive(false);
      idleProps.geometry.dispose();
      swimShape.geometry.dispose();
      swimmers.dispose();
      matShape.dispose();
      (mats.material as THREE.Material).dispose();
      mats.dispose();
      birdShape.geometry.dispose();
      birds.dispose();
      part.dispose();
      tileMat.dispose();
      atlas.dispose();
      ghosts.dispose();
    },
  };
}
