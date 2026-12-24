// The blast bowl: the grass bank round the pad, the tunnel under its north side, the blast screen and the
// floor. All of it can be seen from the campus, so it belongs to the hall's shell.
import * as THREE from 'three';
import { boxCollider, collisionOnly, merge, place } from '../../core/geo';
import { closed } from '../edges';
import { LAYOUT } from '../campus/layout';
import { tintAt } from '../campus/base/ground';
import { makeNoise, type Kit } from '../campus/base/kit';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import type { Batches, HallCtx } from '../hall';
import { AREA, BOWL, ROCKET, SCREEN, SIDE_TUNNEL, TUNNEL } from './layout';
import { sheet, type P } from './shapes';
import { fitText } from '../../core/lettering';

export const CONCRETE = 0xcfcbc2;
export const CONCRETE_DARK = 0x9b978f;
export const FLOOR = 0xd6d2c8;
const RAIL = 0x8d949c;
const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();

/** Builds the bowl into the shell's batches and returns its grass (one mesh). Colliders are added in world space. */
export function buildBowl(h: HallCtx, b: Batches, colliders: THREE.BufferGeometry[]): THREE.Mesh {
  const B = BOWL;
  const H = B.height;
  const T = TUNNEL;
  const ox = B.outerX;
  const oz = B.outerZ;
  /** the top of the bank: its outer and inner edges */
  const tx = ox - 1.7;
  const tzS = oz - 1.5;
  const ix = B.sideKerb + B.slopeRun;
  const izS = B.southKerb + B.slopeRun;
  /** where the slopes meet the top of the kerbs */
  const kx = B.sideKerb + 0.3;
  const kzS = B.southKerb + 0.3;
  const kh = B.kerbHeight;

  /* ---- grass ---- */
  const grass: THREE.BufferGeometry[] = [];
  const cells = (a: P, b2: P) => Math.max(1, Math.round(Math.hypot(b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]) / 4.5));
  const lawn = (a: P, b2: P, c: P, d: P, toward: P) => grass.push(sheet(a, b2, c, d, toward, cells(a, b2), cells(a, d)));
  // the tunnel's concrete box stands out of the north slope up to this point
  const boxTop = T.height + T.wall;
  const boxX = T.halfWidth + T.wall;
  const slope = (H - 0) / (B.northCrest - B.northFoot);
  const zCut = B.northFoot + boxTop / slope;
  // north slope, either side of the tunnel and above it; its ends are hipped to meet the side slopes
  lawn([-ox, 0, B.northFoot], [-boxX, 0, B.northFoot], [-boxX, H, B.northCrest], [-tx, H, B.northCrest], [0, 1, -1]);
  lawn([boxX, 0, B.northFoot], [ox, 0, B.northFoot], [tx, H, B.northCrest], [boxX, H, B.northCrest], [0, 1, -1]);
  lawn([-boxX, boxTop, zCut], [boxX, boxTop, zCut], [boxX, H, B.northCrest], [-boxX, H, B.northCrest], [0, 1, -1]);
  // outer slopes to the west, east and south
  lawn([-ox, 0, B.northFoot], [-tx, H, B.northCrest], [-tx, H, tzS], [-ox, 0, oz], [-1, 1, 0]);
  // (the east one either side of the small tunnel's concrete box, and above it)
  const e0 = SIDE_TUNNEL.minZ - SIDE_TUNNEL.wall;
  const e1 = SIDE_TUNNEL.maxZ + SIDE_TUNNEL.wall;
  const eTop = SIDE_TUNNEL.height + SIDE_TUNNEL.wall;
  const eOut = ox - ((ox - tx) * eTop) / H;
  const eIn = kx + ((ix - kx) * (eTop - kh)) / (H - kh);
  lawn([ox, 0, B.northFoot], [tx, H, B.northCrest], [tx, H, e0], [ox, 0, e0], [1, 1, 0]);
  lawn([ox, 0, e1], [tx, H, e1], [tx, H, tzS], [ox, 0, oz], [1, 1, 0]);
  lawn([eOut, eTop, e0], [tx, H, e0], [tx, H, e1], [eOut, eTop, e1], [1, 1, 0]);
  lawn([-ox, 0, oz], [-tx, H, tzS], [tx, H, tzS], [ox, 0, oz], [0, 1, 1]);
  // the top
  lawn([-tx, H, B.northCrest], [tx, H, B.northCrest], [tx, H, B.northWall], [-tx, H, B.northWall], [0, 1, 0]);
  lawn([-tx, H, izS], [tx, H, izS], [tx, H, tzS], [-tx, H, tzS], [0, 1, 0]);
  lawn([-tx, H, B.northWall], [-ix, H, B.northWall], [-ix, H, izS], [-tx, H, izS], [0, 1, 0]);
  lawn([ix, H, B.northWall], [tx, H, B.northWall], [tx, H, izS], [ix, H, izS], [0, 1, 0]);
  // inner slopes, from the kerbs up to the top
  lawn([-kx, kh, B.northWall], [-kx, kh, kzS], [-ix, H, izS], [-ix, H, B.northWall], [1, 1, 0]);
  lawn([kx, kh, B.northWall], [kx, kh, e0], [ix, H, e0], [ix, H, B.northWall], [-1, 1, 0]);
  lawn([kx, kh, e1], [kx, kh, kzS], [ix, H, izS], [ix, H, e1], [-1, 1, 0]);
  lawn([eIn, eTop, e0], [eIn, eTop, e1], [ix, H, e1], [ix, H, e0], [-1, 1, 0]);
  lawn([-kx, kh, kzS], [kx, kh, kzS], [ix, H, izS], [-ix, H, izS], [0, 1, -1]);
  const gg = merge(grass);
  const gp = gg.attributes.position;
  const uv = new Float32Array(gp.count * 2);
  const col = new Float32Array(gp.count * 3);
  const kit = { noise: makeNoise(77) } as Kit;
  const c = new THREE.Color();
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i);
    const z = gp.getZ(i);
    uv[i * 2] = x / 5;
    uv[i * 2 + 1] = (z + gp.getY(i) * 0.6) / 5;
    // the same tint as the campus's ground has at the foot of the bank, so the two meet without a seam
    tintAt(kit, x, Math.min(z, AREA.minZ + 14), c);
    col.set([c.r, c.g, c.b], i * 3);
  }
  gg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(gg, h.mats.terrain);
  mesh.name = 'rocket-bank';
  mesh.receiveShadow = true;

  /* ---- concrete: the north wall, the tunnel, the kerbs and the blast screen ---- */
  const wallZ = B.northWall - 0.3;
  const sideW = ix - T.halfWidth;
  /** the kerb along one side of the floor, in the east with an opening for the small tunnel */
  const kerbs = (s: number): [number, number][] => (s < 0 ? [[B.northWall, B.southKerb + 0.6]] : [[B.northWall, e0], [e1, B.southKerb + 0.6]]);
  for (const s of [-1, 1]) {
    b.stone.box(sideW, H + 0.25, 0.6, s * (T.halfWidth + sideW / 2), (H + 0.25) / 2, wallZ, CONCRETE);
    // tunnel walls
    b.stone.box(T.wall, boxTop, B.northWall - B.northFoot, s * (T.halfWidth + T.wall / 2), boxTop / 2, (B.northWall + B.northFoot) / 2, CONCRETE);
    // kerbs
    for (const [z0, z1] of kerbs(s)) b.stone.box(0.6, kh, z1 - z0, s * (B.sideKerb + 0.3), kh / 2, (z0 + z1) / 2, CONCRETE);
    // a pier at each end of the screen
    b.stone.box(1.2, SCREEN.height + 0.4, 1.2, s * SCREEN.halfWidth, (SCREEN.height + 0.4) / 2, (SCREEN.minZ + SCREEN.maxZ) / 2, CONCRETE_DARK);
  }
  b.stone.box(T.halfWidth * 2, H + 0.25 - T.height, 0.6, 0, T.height + (H + 0.25 - T.height) / 2, wallZ, CONCRETE);
  b.stone.box(boxX * 2, T.wall, B.northWall - B.northFoot, 0, T.height + T.wall / 2, (B.northWall + B.northFoot) / 2, CONCRETE);
  b.stone.box(B.sideKerb * 2 + 1.2, kh, 0.6, 0, kh / 2, B.southKerb + 0.3, CONCRETE);
  b.stone.box(SCREEN.halfWidth * 2, SCREEN.height, SCREEN.maxZ - SCREEN.minZ, 0, SCREEN.height / 2, (SCREEN.minZ + SCREEN.maxZ) / 2, CONCRETE);
  b.stone.box(SCREEN.halfWidth * 2 + 0.2, 0.25, SCREEN.maxZ - SCREEN.minZ + 0.3, 0, SCREEN.height + 0.125, (SCREEN.minZ + SCREEN.maxZ) / 2, CONCRETE_DARK);
  // a band in the hall's colour over each mouth of the tunnel, and lamps along its ceiling
  b.paint.box(boxX * 2, 0.45, 0.08, 0, T.height + 0.3, B.northFoot - 0.04, ACCENT);
  b.paint.box(T.halfWidth * 2, 0.45, 0.08, 0, T.height + 0.3, B.northWall + 0.04, ACCENT);
  for (let z = B.northFoot + 1.6; z < B.northWall - 1; z += 2.4) for (const s of [-1, 1]) b.paint.box(0.22, 0.06, 1.3, s * 2.2, T.height - 0.03, z, 0xfff3d2);

  /* ---- the small tunnel through the east bank ---- */
  const S = SIDE_TUNNEL;
  const sz = (S.minZ + S.maxZ) / 2;
  const [s0, s1] = [B.sideKerb, ox + 0.05];
  for (const z of [S.minZ - S.wall / 2, S.maxZ + S.wall / 2]) {
    b.stone.box(s1 - s0, eTop, S.wall, (s0 + s1) / 2, eTop / 2, z, CONCRETE);
    colliders.push(boxCollider((s0 + s1) / 2, eTop / 2, z, s1 - s0, eTop, S.wall));
  }
  b.stone.box(s1 - s0, S.wall, S.maxZ - S.minZ, (s0 + s1) / 2, S.height + S.wall / 2, sz, CONCRETE);
  colliders.push(boxCollider((s0 + s1) / 2, S.height + S.wall / 2, sz, s1 - s0, S.wall, S.maxZ - S.minZ));
  b.pavers.box(LAYOUT.shortcuts.pad.maxX - s0, 0.03, S.maxZ - S.minZ, (LAYOUT.shortcuts.pad.maxX + s0) / 2, 0.02, sz, 0xffffff);
  for (let x = s0 + 1.6; x < s1 - 1; x += 2.6) b.paint.box(1.3, 0.06, 0.22, x, S.height - 0.03, sz, 0xfff3d2);
  // a header with the name over each mouth
  for (const [x, dir, title] of [[s1 - 0.15, 1, 'Launch pad'], [s0 + 0.15, -1, 'To the Arrival plaza']] as const) {
    b.paint.box(0.4, 0.95, e1 - e0, x, S.height + 0.475, sz, ACCENT);
    b.plates.add(e1 - e0 - 0.2, 0.8, [x + dir * 0.212, S.height + 0.475, sz], (g, w, hh) => {
      g.fillStyle = HALL_COLOURS.rocket.main;
      g.fillRect(0, 0, w, hh);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 ${hh * 0.56}px ${FONT}`;
      fitText(g, title, w / 2, hh * 0.54, w * 0.92);
    }, { ry: (dir * Math.PI) / 2, px: 150 });
  }

  /* ---- the floor ---- */
  const flat = (w: number, d: number, x: number, y: number, z: number) => place(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), x, y, z);
  b.slabs.add(flat(B.sideKerb * 2, B.southKerb - B.northWall, 0, 0.012, (B.southKerb + B.northWall) / 2), FLOOR);
  // the campus's path runs on through the tunnel and up to the screen
  b.pavers.add(flat(4, SCREEN.minZ - AREA.minZ - 0.1, 0, 0.03, (SCREEN.minZ + AREA.minZ + 0.1) / 2), 0xffffff);
  for (const s of [-1, 1]) b.slabs.add(flat(T.halfWidth - 2, B.northWall - AREA.minZ, s * (2 + (T.halfWidth - 2) / 2), 0.02, (B.northWall + AREA.minZ) / 2), 0xbdb8ad);
  // the pad: darker concrete under the rocket, with a painted line round it
  b.slabs.add(place(new THREE.CircleGeometry(ROCKET.padRadius, 48).rotateX(-Math.PI / 2), ROCKET.x, 0.03, ROCKET.z), 0x9a968e);
  b.paint.add(place(new THREE.RingGeometry(ROCKET.padRadius, ROCKET.padRadius + 0.3, 64).rotateX(-Math.PI / 2), ROCKET.x, 0.045, ROCKET.z), 0xe2a51f, 'box');

  /* ---- signs on the screen ---- */
  const sign = (title: string, sub: string) => (g: CanvasRenderingContext2D, w: number, hh: number) => {
    g.fillStyle = HALL_COLOURS.rocket.main;
    g.fillRect(0, 0, w, hh);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${hh * 0.4}px ${FONT}`;
    g.fillText(title, w / 2, hh * 0.38);
    g.font = `600 ${hh * 0.2}px ${BODY}`;
    g.fillText(sub, w / 2, hh * 0.76);
  };
  b.plates.add(6.4, 1.6, [0, 3.4, SCREEN.minZ - 0.012], sign('Launch pad', '\u2190  Walk round the blast screen  \u2192'), { ry: Math.PI, px: 150 });
  b.plates.add(4.8, 1.2, [0, 3.2, SCREEN.maxZ + 0.012], sign('Way out', 'Through the tunnel to the campus'), { px: 150 });

  /* ---- what cannot be walked through ---- */
  // the grass itself is solid ground: up the slopes, along the top, and down again
  colliders.push(collisionOnly(gg.clone()));
  const nd = B.northWall - B.northFoot;
  for (const s of [-1, 1]) {
    colliders.push(boxCollider(s * (T.halfWidth + sideW / 2), (H + 0.25) / 2, wallZ, sideW, H + 0.25, 0.6));
    colliders.push(boxCollider(s * (T.halfWidth + T.wall / 2), boxTop / 2, B.northFoot + nd / 2, T.wall, boxTop, nd));
    for (const [z0, z1] of kerbs(s)) colliders.push(boxCollider(s * (B.sideKerb + 0.3), kh / 2, (z0 + z1) / 2, 0.6, kh, z1 - z0));
  }
  colliders.push(boxCollider(0, T.height + (H + 0.25 - T.height) / 2, wallZ, T.halfWidth * 2, H + 0.25 - T.height, 0.6));
  colliders.push(boxCollider(0, T.height + T.wall / 2, B.northFoot + nd / 2, boxX * 2, T.wall, nd));
  colliders.push(boxCollider(0, kh / 2, B.southKerb + 0.3, B.sideKerb * 2 + 1.2, kh, 0.6));
  // a rail along the top wherever the bank is the outer edge of the museum
  const rail = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 3));
    for (let i = 0; i <= n; i++) b.steel.box(0.1, 1.2, 0.1, x0 + ((x1 - x0) * i) / n, H + 0.6, z0 + ((z1 - z0) * i) / n, RAIL);
    for (const y of [0.6, 1.15]) b.steel.beam([x0, H + y, z0], [x1, H + y, z1], 0.07, RAIL);
    colliders.push(boxCollider((x0 + x1) / 2, H + 1.5, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.1, 3, Math.abs(z1 - z0) + 0.1));
  };
  for (const c of closed(AREA)) {
    if (c.side === 's') rail(-tx + 0.3, tzS - 0.3, tx - 0.3, tzS - 0.3);
    if (c.side === 'w') rail(-tx + 0.3, c.from - 1, -tx + 0.3, tzS - 0.3);
  }
  colliders.push(boxCollider(0, (SCREEN.height + 0.4) / 2, (SCREEN.minZ + SCREEN.maxZ) / 2, SCREEN.halfWidth * 2 + 1.2, SCREEN.height + 0.4, 1.2));
  return mesh;
}
