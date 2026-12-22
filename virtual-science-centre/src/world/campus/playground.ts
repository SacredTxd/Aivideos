// Playground, east of the main path: rubber safety surfacing, a low fence, the seesaw the moments station
// uses, a swing set, a slide, a spring rider, a sandpit and a plain metal bench in the sun.
// Everything stays inside LAYOUT.playground. The sun, the sky and the grass outside belong to the base part.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../core/geo';
import { rng } from '../../core/math';
import { fbm, fieldTex, normalTex } from '../../core/textures';
import type { Ctx, Quality, SeesawRig, WorldPart } from '../../core/types';
import { swayMaterial } from '../wind';
import { fenceRun, gateway, newParts, signFaces } from './garden/furniture';
import { groundDisc, groundRect, kitFor, moved, solid, weather } from './garden/kit';
import { LeafBatch, hedgeLeaves, leafMaterial } from './garden/plants';
import { LAYOUT } from './layout';
import { challengePost } from './playground/challenge';
import { metalBench, sandpit, slideTower, springRider, steppingLogs, swingFrame, swingSeat } from './playground/equipment';
import { buildSeesaw } from './playground/seesaw';

const TILE = 1.4;
/** the two calm tones of the surfacing, an accent for the hop circles, and the sand */
const BUFF = 0xb59c78;
const SAGE = 0x5d7866;
const MUSTARD = 0xc6a65e;
const SAND = 0xcfbb8a;

/** Wet-pour rubber crumb: a fine speckle, tinted by vertex colour. */
function rubberMaterial(): THREE.MeshStandardMaterial {
  const N = 512;
  const fine = fbm(N, 53, { oct: 3, fx: 96, fy: 96, gain: 0.8 });
  const blot = fbm(N, 59, { oct: 4, fx: 2, fy: 2 });
  const map = fieldTex(
    fine,
    N,
    (v, x, y) => {
      const k = Math.min(255, (0.76 + v * 0.34 + (blot[y * N + x] - 0.5) * 0.14) * 255);
      return [k, k, k];
    },
    { repeat: [1, 1] },
  );
  return new THREE.MeshStandardMaterial({ map, normalMap: normalTex(fine, N, 3.5, [1, 1]), vertexColors: true, roughness: 0.94 });
}

export function buildPlayground(ctx: Ctx): WorldPart & { seesaw: SeesawRig } {
  const object = new THREE.Group();
  object.name = 'playground';
  const kit = kitFor(ctx);
  const P = LAYOUT.playground;
  const r = rng(4107);
  const parts = newParts();

  /* ---------- the seesaw ---------- */
  const S = LAYOUT.seesaw;
  const built = buildSeesaw();
  const seesaw = built.rig;
  seesaw.root.position.set(S.x, 0, S.z);
  object.add(seesaw.root);
  parts.solid.push(...moved(built.frame, S.x, S.z, 0));
  // the beam moves, so the collider is one fixed box round the whole seesaw
  parts.colliders.push(boxCollider(S.x, built.bounds[1] / 2, S.z, built.bounds[0], built.bounds[1], built.bounds[2]));
  // with the heavy crate far out its end rests on the pad
  seesaw.setTilt(-seesaw.maxTilt);

  /* ---------- other equipment ---------- */
  metalBench(parts, LAYOUT.hotBench.x, LAYOUT.hotBench.z);
  const swing = swingFrame(parts, LAYOUT.swing.x, LAYOUT.swing.z);
  const slide = { x: 24.9, z: 8.5 };
  const chute = slideTower(parts, slide.x, slide.z, r);
  const rider = { x: 9.0, z: 20.4 };
  springRider(parts, rider.x, rider.z, 0.5);
  const pit = { x: 18.9, z: 21.55, r: 1.8 };
  sandpit(parts, pit.x, pit.z, pit.r, r);
  steppingLogs(parts, 6.5, 12.4, 22.75, 8, r);
  // the stopwatch post for the timed game: its dial looks towards the seesaw and the gate
  const C = LAYOUT.challenge;
  challengePost(parts, C.x, C.z, -1.2);

  /* ---------- fence, open to the link path on the west side ---------- */
  const fx0 = P.minX + 0.25;
  const fx1 = P.maxX - 0.25;
  const fz0 = P.minZ + 0.25;
  const fz1 = P.maxZ - 0.25;
  const gateA = LAYOUT.linkZ - 1.8;
  const gateB = LAYOUT.linkZ + 1.8;
  fenceRun(parts, fx0, fz0, fx1, fz0, 'rail', -1, r);
  fenceRun(parts, fx0, fz1, fx1, fz1, 'rail', 1, r);
  fenceRun(parts, fx1, fz0, fx1, fz1, 'rail', 1, r);
  fenceRun(parts, fx0, fz0, fx0, gateA - 0.12, 'rail', -1, r);
  fenceRun(parts, fx0, gateB + 0.12, fx0, fz1, 'rail', -1, r);
  object.add(signFaces('Playground', gateway(parts, fx0, gateA, gateB, -1, -1, r), '#31495c', '#f2ead2'));

  /* ---------- a clipped hedge inside the north fence: a calm backdrop for the seesaw station ---------- */
  const hedge = { minX: 6.0, maxX: 23.4, minZ: fz0 + 0.22, maxZ: fz0 + 0.92, h: 1.55 };
  parts.solid.push(solid(place(new THREE.BoxGeometry(hedge.maxX - hedge.minX - 0.12, hedge.h - 0.06, hedge.maxZ - hedge.minZ - 0.12), (hedge.minX + hedge.maxX) / 2, (hedge.h - 0.06) / 2, (hedge.minZ + hedge.maxZ) / 2), 0x2b5531, 1));
  parts.colliders.push(boxCollider((hedge.minX + hedge.maxX) / 2, hedge.h / 2, (hedge.minZ + hedge.maxZ) / 2, hedge.maxX - hedge.minX, hedge.h, hedge.maxZ - hedge.minZ));
  const batch = new LeafBatch();
  hedgeLeaves(batch, hedge.minX, hedge.maxX, hedge.minZ, hedge.maxZ, hedge.h, r);
  const leaves = batch.build();
  const hedgeMesh = new THREE.Mesh(leaves.geometry, swayMaterial(leafMaterial(ctx), ctx, { amount: 0, from: 0.2, to: 1.2, flutter: 0.008 }));
  hedgeMesh.castShadow = hedgeMesh.receiveShadow = true;
  hedgeMesh.name = 'hedge';
  object.add(hedgeMesh);

  /* ---------- surfacing: one tone everywhere, a second under the equipment that moves ---------- */
  const y0 = 0.015;
  const y1 = 0.024;
  const ground: THREE.BufferGeometry[] = [tint(groundRect(P.minX, P.maxX, P.minZ, P.maxZ, y0, TILE), BUFF)];
  const zone = (g: THREE.BufferGeometry, colour: number) => ground.push(tint(g, colour));
  // swing bay: a rounded patch as long as the swings travel
  const sw = LAYOUT.swing;
  zone(groundRect(sw.x - 1.5, sw.x + 1.5, sw.z - 1.9, sw.z + 1.9, y1, TILE), SAGE);
  for (const sx of [-1, 1]) zone(groundDisc(sw.x + sx * 1.5, sw.z, 1.9, y1, TILE, 0, 40), SAGE);
  zone(groundDisc(slide.x, chute.end + 0.35, 1.55, y1, TILE, 0, 40), SAGE);
  zone(groundDisc(rider.x, rider.z, 1.25, y1, TILE, 0, 36), SAGE);
  zone(groundDisc(pit.x, pit.z, pit.r + 0.75, y1, TILE, pit.r + 0.1, 48), SAGE);
  zone(groundDisc(pit.x, pit.z, pit.r + 0.02, 0.085, TILE * 0.6, 0, 40), SAND);
  // a ring round the challenge post
  zone(groundDisc(C.x, C.z, 1.1, y1, TILE, 0.82, 44), MUSTARD);
  // hop circles from the gate towards the logs
  for (let i = 0; i < 6; i++) zone(groundDisc(7.0 + i * 1.02, 18.0 + i * 0.27 + Math.sin(i * 1.3) * 0.32, 0.31, y1, TILE, 0, 22), i % 2 ? SAGE : MUSTARD);
  const rubber = new THREE.Mesh(merge(ground), rubberMaterial());
  rubber.receiveShadow = true;
  object.add(rubber);

  /* ---------- static meshes ---------- */
  const timber = new THREE.Mesh(weather(merge(parts.timber)), kit.timber);
  const solids = new THREE.Mesh(weather(merge(parts.solid), 0.12, 0.85), kit.solid);
  for (const m of [timber, solids]) {
    m.castShadow = m.receiveShadow = true;
    object.add(m);
  }

  /* ---------- swing seats ---------- */
  const seats = new THREE.InstancedMesh(swingSeat(), kit.solid, swing.xs.length);
  seats.castShadow = true;
  seats.frustumCulled = false;
  seats.name = 'swing-seats';
  object.add(seats);
  const M = new THREE.Matrix4();
  const sway = (t: number, amount: number) => {
    swing.xs.forEach((x, i) => {
      const a = amount * (i ? 0.1 : 0.17) * Math.sin(t * (i ? 2.15 : 2.3) + i * 1.9);
      seats.setMatrixAt(i, M.makeRotationX(a).setPosition(x, swing.y, sw.z));
    });
    seats.instanceMatrix.needsUpdate = true;
  };
  sway(0, 0);

  return {
    object,
    colliders: parts.colliders,
    seesaw,
    update(_dt, t) {
      built.animate(t, ctx.reducedMotion);
      // with reduced motion the seats hang still
      if (!ctx.reducedMotion) sway(t, 1);
    },
    setQuality(q: Quality) {
      leaves.setDensity(q.density);
    },
  };
}
