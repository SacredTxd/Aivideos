// The blast bowl: the grass bank round the pad, the tunnel under its north side, the blast screen and the
// floor. All of it can be seen from the campus, so it belongs to the hall's shell.
import * as THREE from 'three';
import { boxCollider, merge, place } from '../../core/geo';
import { tintAt } from '../campus/base/ground';
import { makeNoise, type Kit } from '../campus/base/kit';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import type { Batches, HallCtx } from '../hall';
import { AREA, BOWL, ROCKET, SCREEN, TUNNEL } from './layout';
import { sheet, type P } from './shapes';

export const CONCRETE = 0xcfcbc2;
export const CONCRETE_DARK = 0x9b978f;
export const FLOOR = 0xd6d2c8;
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
  lawn([ox, 0, B.northFoot], [tx, H, B.northCrest], [tx, H, tzS], [ox, 0, oz], [1, 1, 0]);
  lawn([-ox, 0, oz], [-tx, H, tzS], [tx, H, tzS], [ox, 0, oz], [0, 1, 1]);
  // the top
  lawn([-tx, H, B.northCrest], [tx, H, B.northCrest], [tx, H, B.northWall], [-tx, H, B.northWall], [0, 1, 0]);
  lawn([-tx, H, izS], [tx, H, izS], [tx, H, tzS], [-tx, H, tzS], [0, 1, 0]);
  lawn([-tx, H, B.northWall], [-ix, H, B.northWall], [-ix, H, izS], [-tx, H, izS], [0, 1, 0]);
  lawn([ix, H, B.northWall], [tx, H, B.northWall], [tx, H, izS], [ix, H, izS], [0, 1, 0]);
  // inner slopes, from the kerbs up to the top
  lawn([-kx, kh, B.northWall], [-kx, kh, kzS], [-ix, H, izS], [-ix, H, B.northWall], [1, 1, 0]);
  lawn([kx, kh, B.northWall], [kx, kh, kzS], [ix, H, izS], [ix, H, B.northWall], [-1, 1, 0]);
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
  for (const s of [-1, 1]) {
    b.stone.box(sideW, H + 0.25, 0.6, s * (T.halfWidth + sideW / 2), (H + 0.25) / 2, wallZ, CONCRETE);
    // tunnel walls
    b.stone.box(T.wall, boxTop, B.northWall - B.northFoot, s * (T.halfWidth + T.wall / 2), boxTop / 2, (B.northWall + B.northFoot) / 2, CONCRETE);
    // kerbs
    b.stone.box(0.6, kh, B.southKerb - B.northWall + 0.6, s * (B.sideKerb + 0.3), kh / 2, (B.southKerb + B.northWall + 0.6) / 2, CONCRETE);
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
  const wallH = H + 1;
  const nd = B.northWall - B.northFoot;
  const nw = AREA.maxX - T.halfWidth;
  for (const s of [-1, 1]) {
    colliders.push(boxCollider(s * (T.halfWidth + nw / 2), wallH / 2, B.northFoot + nd / 2, nw, wallH, nd));
    colliders.push(boxCollider(s * (B.sideKerb + (AREA.maxX - B.sideKerb) / 2), wallH / 2, (B.northWall + AREA.maxZ) / 2, AREA.maxX - B.sideKerb, wallH, AREA.maxZ - B.northWall));
  }
  colliders.push(boxCollider(0, T.height + (wallH - T.height) / 2, B.northFoot + nd / 2, T.halfWidth * 2, wallH - T.height, nd));
  colliders.push(boxCollider(0, wallH / 2, (B.southKerb + AREA.maxZ) / 2, B.sideKerb * 2, wallH, AREA.maxZ - B.southKerb));
  colliders.push(boxCollider(0, (SCREEN.height + 0.4) / 2, (SCREEN.minZ + SCREEN.maxZ) / 2, SCREEN.halfWidth * 2 + 1.2, SCREEN.height + 0.4, 1.2));
  return mesh;
}
