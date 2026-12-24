// Herb garden, west of the main path: five raised beds with the herbs of the herb hunt, a row of pots with
// kitchen herbs (garden/kitchen.ts), a brick path and court, stepping stones, a pergola, a potting corner and a raised pond. The three garden stations (the indicator
// bench, the scent tubes and the food chain board by the pond) stand on its gravel. Everything stays inside
// LAYOUT.garden. The sun, the sky and the grass outside belong to the base part.
import * as THREE from 'three';
import { cylinderCollider, merge } from '../../core/geo';
import { rng } from '../../core/math';
import { fbm, fieldTex, normalTex } from '../../core/textures';
import type { Ctx, Quality, WorldPart } from '../../core/types';
import { swayMaterial } from '../wind';
import { compostBin, edging, gateway, newParts, pergola, pot, pottingBench, raisedBed, signFaces, steppingStone, trellis, waterButt, wateringCan, wheelbarrow } from './garden/furniture';
import { kitchenHerbs } from './garden/kitchen';
import { bar, groundDisc, groundRect, kitFor, moved, solid, weather } from './garden/kit';
import { buildPond } from './garden/pond';
import { LeafBatch, bananaLeaves, butterflyPea, flowerBorder, ginger, laksa, leafMaterial, lemongrass, mint, pandan, potHerb, roofClimber, type BedArea } from './garden/plants';
import { GARDEN_GATE } from '../tcm/layout';
import { LAYOUT } from './layout';

const GROUND_Y = 0.015;
const GRAVEL_TILE = 1.6;
const BRICK_TILE = 0.8;

function gravelMaterial(): THREE.MeshStandardMaterial {
  const N = 512;
  const fine = fbm(N, 31, { oct: 3, fx: 64, fy: 64, gain: 0.75 });
  const blot = fbm(N, 47, { oct: 4, fx: 3, fy: 3 });
  const map = fieldTex(
    fine,
    N,
    (v, x, y) => {
      const s = 0.6 + v * 0.58 + (blot[y * N + x] - 0.5) * 0.3;
      return [Math.min(255, s * 168), Math.min(255, s * 154), Math.min(255, s * 131)];
    },
    { repeat: [1, 1] },
  );
  return new THREE.MeshStandardMaterial({ map, normalMap: normalTex(fine, N, 7, [1, 1]), roughness: 0.96 });
}

function brickMaterial(): THREE.MeshStandardMaterial {
  const N = 512;
  const ROW = 64; // one brick is 128 x 64 texels: 200 x 100 mm
  const r = rng(77);
  const tones = Array.from({ length: 32 }, () => {
    const k = 0.84 + r() * 0.3;
    const warm = r();
    return [(150 + warm * 22) * k, (92 + warm * 12) * k, (72 - warm * 6) * k];
  });
  const noise = fbm(N, 91, { oct: 4, fx: 24, fy: 24, gain: 0.6 });
  const h = new Float32Array(N * N);
  const map = fieldTex(
    noise,
    N,
    (v, x, y) => {
      const row = Math.floor(y / ROW);
      const sx = (x + (row % 2 ? ROW : 0)) % N;
      const bx = Math.floor(sx / (ROW * 2));
      const ex = Math.min(sx % (ROW * 2), ROW * 2 - 1 - (sx % (ROW * 2)));
      const ey = Math.min(y % ROW, ROW - 1 - (y % ROW));
      const e = Math.min(ex, ey);
      const joint = e < 2.5;
      h[y * N + x] = joint ? 0.15 + v * 0.1 : Math.min(1, 0.55 + (e - 2.5) * 0.09) + v * 0.22;
      if (joint) return [118 + v * 30, 108 + v * 28, 92 + v * 24];
      const t = tones[(row * 4 + bx) % tones.length];
      const k = 0.82 + v * 0.36;
      return [t[0] * k, t[1] * k, t[2] * k];
    },
    { repeat: [1, 1] },
  );
  return new THREE.MeshStandardMaterial({ map, normalMap: normalTex(h, N, 3.2, [1, 1]), roughness: 0.9 });
}

interface Flyer {
  cx: number;
  cz: number;
  h: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
}

export function buildGarden(ctx: Ctx): WorldPart {
  const object = new THREE.Group();
  object.name = 'garden';
  const kit = kitFor(ctx);
  const G = LAYOUT.garden;
  const r = rng(2026);
  const parts = newParts();
  const plants = new LeafBatch();
  const climbers = new LeafBatch();
  const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  /* ---------- ground: gravel, with a brick path from the gate to a round court and a branch north ---------- */
  const gravel = new THREE.Mesh(groundRect(G.minX, G.maxX, G.minZ, G.maxZ, GROUND_Y, GRAVEL_TILE), gravelMaterial());
  gravel.receiveShadow = true;
  object.add(gravel);

  const court = { x: -13.6, z: LAYOUT.linkZ, r: 2.4 };
  const by = GROUND_Y + 0.009;
  const brick = new THREE.Mesh(
    merge([
      groundRect(court.x + 1.9, G.maxX, LAYOUT.linkZ - 0.9, LAYOUT.linkZ + 0.9, by, BRICK_TILE),
      groundDisc(court.x, court.z, court.r, by + 0.001, BRICK_TILE),
      groundRect(-15.1, -13.7, 7.7, court.z - 1.9, by + 0.002, BRICK_TILE),
    ]),
    brickMaterial(),
  );
  brick.receiveShadow = true;
  object.add(brick);

  /* ---------- edging and gateway: no fence, so the garden can be walked into from any side ---------- */
  const fx0 = G.minX + 0.25;
  const fx1 = G.maxX - 0.25;
  const fz0 = G.minZ + 0.25;
  const fz1 = G.maxZ - 0.25;
  const gateA = LAYOUT.linkZ - 1.8;
  const gateB = LAYOUT.linkZ + 1.8;
  edging(parts, fx0, fz0, fx1, fz0, r);
  // (open in the south where the garden runs on into the court of the Chinese medicine hall)
  edging(parts, fx0, fz1, GARDEN_GATE.from, fz1, r);
  edging(parts, GARDEN_GATE.to, fz1, fx1, fz1, r);
  edging(parts, fx0, fz0, fx0, fz1, r);
  edging(parts, fx1, fz0, fx1, gateA - 0.12, r);
  edging(parts, fx1, gateB + 0.12, fx1, fz1, r);
  const board = gateway(parts, fx1, gateA, gateB, 1, -1, r);
  // the gate's sign, with the labels of the pots of kitchen herbs along the south side (they use random numbers of their own)
  object.add(signFaces('Herb garden', board, '#2f4a3a', '#f2ead2', kitchenHerbs(parts, plants)));

  /* ---------- the five herb beds ---------- */
  const bedAt = (id: string) => LAYOUT.herbs.find((h) => h.id === id)!;
  const LEN = 2.6;
  const WID = 1.4;
  const inner = (x: number, z: number, turned = false): BedArea => ({ x, z, hx: (turned ? WID : LEN) / 2 - 0.07, hz: (turned ? LEN : WID) / 2 - 0.07, y: 0.405 });

  const pd = bedAt('pandan');
  raisedBed(parts, pd.x, pd.z, LEN, WID, 0, r);
  [-0.92, -0.3, 0.32, 0.94].forEach((dx, i) => pandan(plants, v3(pd.x + dx, 0.4, pd.z + (i % 2 ? 0.2 : -0.18)), r, 0.95 + r() * 0.25));
  pandan(plants, v3(pd.x - 0.6, 0.4, pd.z + 0.4), r, 0.6);
  pandan(plants, v3(pd.x + 0.62, 0.4, pd.z - 0.42), r, 0.55);

  const lg = bedAt('lemongrass');
  raisedBed(parts, lg.x, lg.z, LEN, WID, 0, r);
  [-0.95, -0.47, 0.02, 0.5, 0.96].forEach((dx, i) => lemongrass(plants, v3(lg.x + dx, 0.4, lg.z + (i % 2 ? 0.22 : -0.2)), r, 0.9 + r() * 0.2));

  const mt = bedAt('mint');
  raisedBed(parts, mt.x, mt.z, LEN, WID, 0, r);
  mint(plants, inner(mt.x, mt.z), r);

  const lk = bedAt('laksa-leaf');
  raisedBed(parts, lk.x, lk.z, LEN, WID, 0, r);
  laksa(plants, inner(lk.x, lk.z), r);

  // the butterfly pea bed is turned to run along the west side, with its trellis down the middle
  const bp = bedAt('butterfly-pea');
  raisedBed(parts, bp.x, bp.z, LEN, WID, Math.PI / 2, r);
  trellis(parts, bp.x, bp.z - 1.08, bp.z + 1.08, 0.4, 2.2, r);
  butterflyPea(climbers, bp.x, bp.z - 1.15, bp.z + 1.15, 0.45, 2.25, r);

  /* ---------- stepping stones from the paths to the beds ---------- */
  const trail = (pts: [number, number][]) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.78));
      for (let k = i === 0 ? 0 : 1; k <= n; k++) steppingStone(parts, ax + ((bx - ax) * k) / n + (r() - 0.5) * 0.12, az + ((bz - az) * k) / n + (r() - 0.5) * 0.12, r);
    }
  };
  trail([[-15.7, 11.0], [-18.4, 11.75], [-22.6, 11.65]]);
  trail([[-16.6, 16.4], [-20.2, 16.5], [-23.5, 17.7]]);
  trail([[-18.3, 17.1], [-17.3, 19.75]]);
  trail([[-9.2, 16.4], [-9.7, 17.75]]);

  /* ---------- pergola with a bench, potting corner, tools ---------- */
  const px0 = -9.6;
  const px1 = -6.4;
  const pz0 = 6.65;
  const pz1 = 8.05;
  const roof = pergola(parts, px0, px1, pz0, pz1, r);
  roofClimber(climbers, px0 - 0.3, px1 + 0.3, pz0 - 0.25, pz1 + 0.25, roof, [v3(px0, roof, pz1), v3(px1, roof, pz1)], [0xc8468c, 0xd65c9c, 0xb83a7c], r);
  // the climber's stem winds up the south-west post
  let prev = v3(px0 - 0.1, 0, pz1 + 0.1);
  for (let k = 1; k <= 14; k++) {
    const a = k * 1.1;
    const next = v3(px0 + Math.cos(a) * 0.1, (roof * k) / 14, pz1 + Math.sin(a) * 0.1);
    parts.solid.push(solid(bar(prev, next, 0.016, 5), 0x6a5a3c, 0.85));
    prev = next;
  }

  const seedlings = pottingBench(parts, -17.0, 6.86, r);
  for (const s of seedlings) potHerb(plants, s, r, 0.32);
  waterButt(parts, -14.4, 6.95, r);
  wateringCan(parts, -15.55, 7.35, 0.5);
  compostBin(parts, -26.55, 22.55, r);
  wheelbarrow(parts, -24.3, 22.35, 2.6);

  // two big pots of herbs just inside the gate
  for (const z of [gateA - 0.25, gateB + 0.25]) {
    parts.solid.push(...moved(pot(0.3, 0.46, 0xae6240), -7.55, z, 0));
    parts.colliders.push(cylinderCollider(-7.55, z, 0.31, 0.5));
    potHerb(plants, v3(-7.55, 0.41, z), r, 1.25);
  }

  /* ---------- other plantings ---------- */
  // banana clump in the north-west corner
  const bn = { x: -25.7, z: 8.3 };
  [[0, 0, 2.0], [0.42, 0.3, 1.55], [-0.3, 0.42, 1.2]].forEach(([dx, dz, h]) => {
    const stem = new THREE.CylinderGeometry(0.07, 0.115, h, 9);
    stem.translate(0, h / 2, 0);
    stem.rotateZ((r() - 0.5) * 0.14);
    parts.solid.push(...moved([solid(stem, 0x8c9858, 0.8)], bn.x + dx, bn.z + dz, r() * 6));
    bananaLeaves(plants, v3(bn.x + dx, h - 0.05, bn.z + dz), r, 0.75 + h * 0.14);
  });
  parts.colliders.push(cylinderCollider(bn.x + 0.05, bn.z + 0.2, 0.55, 2));
  // ginger in the south-east corner
  ginger(plants, v3(-6.9, GROUND_Y, 22.35), r);
  ginger(plants, v3(-8.0, GROUND_Y, 22.9), r);
  parts.colliders.push(cylinderCollider(-7.3, 22.6, 0.6, 1.2));
  // flower borders on mulch, either side of the gate and along the south side
  const mulch = (x0: number, z0: number, x1: number, z1: number, w: number) => {
    // a lumpy strip of bark mulch, mottled so it does not read as a flat colour
    const lx = Math.abs(x1 - x0) + (x0 === x1 ? w : 0);
    const lz = Math.abs(z1 - z0) + (z0 === z1 ? w : 0);
    const g = new THREE.PlaneGeometry(lx, lz, Math.max(2, Math.round(lx / 0.16)), Math.max(2, Math.round(lz / 0.16)));
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const edge = Math.min(lx / 2 - Math.abs(p.getX(i)), lz / 2 - Math.abs(p.getZ(i)));
      p.setY(i, edge < 0.01 ? 0 : 0.03 + r() * 0.035);
    }
    g.computeVertexNormals();
    g.translate((x0 + x1) / 2, GROUND_Y, (z0 + z1) / 2);
    solid(g, 0x5c4634, 1);
    const c = g.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < c.count; i++) {
      const k = 0.7 + r() * 0.6;
      c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * (0.95 + r() * 0.1), c.getZ(i) * k);
    }
    parts.solid.push(g);
  };
  const marigold = [0xe8922e, 0xf0b23a, 0xd9661f, 0xf2c24a];
  const cosmos = [0xf2ece2, 0xd98aa8, 0xc85a86, 0xe9b8cc];
  mulch(-5.85, 9.3, -5.85, gateA - 0.5, 0.62);
  flowerBorder(plants, -5.85, 9.4, -5.85, gateA - 0.6, 0.5, cosmos, r);
  mulch(-5.85, gateB + 0.5, -5.85, 20.8, 0.62);
  flowerBorder(plants, -5.85, gateB + 0.6, -5.85, 20.7, 0.5, cosmos, r);
  mulch(-15.4, 23.22, -8.9, 23.22, 0.62);
  flowerBorder(plants, -15.3, 23.22, -9.0, 23.22, 0.5, marigold, r);

  /* ---------- the raised pond, west of the laksa bed (its own random numbers, so nothing else shifts) ---------- */
  object.add(buildPond(parts, plants));

  /* ---------- static meshes ---------- */
  const timber = new THREE.Mesh(weather(merge(parts.timber)), kit.timber);
  const solids = new THREE.Mesh(weather(merge(parts.solid), 0.2, 0.8), kit.solid);
  for (const m of [timber, solids]) {
    m.castShadow = m.receiveShadow = true;
    object.add(m);
  }

  /* ---------- leaves ---------- */
  const plantLeaves = plants.build();
  const climberLeaves = climbers.build();
  const plantMesh = new THREE.Mesh(plantLeaves.geometry, swayMaterial(leafMaterial(ctx), ctx, { amount: 0.2, from: 0.45, to: 2.3, flutter: 0.006 }));
  const climberMesh = new THREE.Mesh(climberLeaves.geometry, swayMaterial(leafMaterial(ctx), ctx, { amount: 0, from: 0.3, to: 1.2, flutter: 0.012 }));
  for (const m of [plantMesh, climberMesh]) {
    m.castShadow = m.receiveShadow = true;
    // half of the leaves are enough for the shadow: they lie in order of rank, so these are spread over every plant
    const g = m.geometry;
    const some = Math.round(g.index!.count / 6) * 3;
    let shown = Infinity;
    m.onBeforeShadow = () => {
      shown = g.drawRange.count;
      g.setDrawRange(0, Math.min(some, shown));
    };
    m.onAfterShadow = () => g.setDrawRange(0, shown);
    object.add(m);
  }

  /* ---------- butterflies ---------- */
  const flyers: Flyer[] = [
    [bp.x + 0.5, bp.z, 1.5],
    [mt.x, mt.z, 0.95],
    [-12, 23.0, 0.75],
    [-5.95, 11, 0.7],
    [-5.95, 19, 0.75],
    [lk.x, lk.z, 1.0],
    [-8, 7.6, 2.95],
  ].map(([cx, cz, h], i) => ({ cx, cz, h, rx: 0.5 + r() * 0.8, rz: 0.5 + r() * 0.7, speed: 0.35 + r() * 0.3, phase: i * 2.1 + r() * 3 }));
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.04, 0.075, 0, 0.07, 0.092, 0, 0.005, 0.055, 0, -0.058, 0, 0, -0.04], 3));
  wing.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  wing.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]);
  const wings = new THREE.InstancedMesh(wing, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), flyers.length * 2);
  wings.frustumCulled = false;
  wings.name = 'butterflies';
  const tones = [0xf4e9a8, 0xffffff, 0xf0a64a, 0xa8c8ee, 0xf4e9a8, 0xe98a5a, 0xffffff];
  flyers.forEach((_, i) => {
    wings.setColorAt(i * 2, new THREE.Color(tones[i % tones.length]));
    wings.setColorAt(i * 2 + 1, new THREE.Color(tones[i % tones.length]));
  });
  object.add(wings);
  const M = new THREE.Matrix4();
  const R = new THREE.Matrix4();
  const W = new THREE.Matrix4();
  const mirror = new THREE.Matrix4().makeScale(-1, 1, 1);
  const where = (f: Flyer, a: number, out: THREE.Vector3) => out.set(f.cx + Math.cos(a) * f.rx + Math.sin(a * 2.3 + 1) * 0.25, f.h + Math.sin(a * 3.1) * 0.16, f.cz + Math.sin(a * 1.3) * f.rz);
  const pos = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  let still = false;
  const fly = (t: number, flapping: boolean) => {
    flyers.forEach((f, i) => {
      const a = t * f.speed + f.phase;
      where(f, a, pos);
      where(f, a + 0.05, ahead);
      if (flapping) pos.y += Math.sin(t * 7 + f.phase) * 0.03;
      const flap = flapping ? 0.15 + 1.0 * Math.abs(Math.sin(t * 16 + f.phase)) : 0.55;
      R.makeRotationY(Math.atan2(ahead.x - pos.x, ahead.z - pos.z)).setPosition(pos);
      M.multiplyMatrices(R, W.makeRotationZ(flap));
      wings.setMatrixAt(i * 2, M);
      M.multiplyMatrices(R, W.makeRotationZ(-flap)).multiply(mirror);
      wings.setMatrixAt(i * 2 + 1, M);
    });
    wings.instanceMatrix.needsUpdate = true;
  };
  fly(0, false);

  // from over the hedge, some way off, half of the leaves make the same green, and nobody can see a butterfly
  let density = 1;
  let afar = false;
  const thin = (): void => {
    for (const l of [plantLeaves, climberLeaves]) l.setDensity(density * (afar ? 0.5 : 1));
    wings.visible = !afar;
  };

  return {
    object,
    colliders: parts.colliders,
    update(_dt, t, view) {
      const p = view.player;
      const away = Math.hypot(Math.max(G.minX - p.x, 0, p.x - G.maxX), Math.max(G.minZ - p.z, 0, p.z - G.maxZ));
      if (away > (afar ? 19 : 22) !== afar) {
        afar = !afar;
        thin();
      }
      // with reduced motion the butterflies settle and stay put
      if (ctx.reducedMotion) {
        if (!still) fly(3, false);
        still = true;
        return;
      }
      still = false;
      fly(t, true);
    },
    setQuality(q: Quality) {
      density = q.density;
      thin();
    },
  };
}
