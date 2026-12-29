// The Launch pad: a rocket on its launch table beside a gantry tower, in a blast bowl south of the campus.
// The student walks in through a tunnel under the bank, rides the gantry's lift, crosses the access arm into
// the crew capsule, and launches the rocket from the viewing deck.
//
// What is drawn when:
// - The shell is the bank, the tunnel, the blast screen, the floor, the launch table, the rocket and the
//   gantry. It is always drawn, so the rocket stands over the campus from everywhere.
// - The interior is everything on the floor of the bowl (the deck, the exhibits, the propellant store) and the
//   exhibit on top of the gantry. The 8 m bank, the blast screen and the gantry's weather screens hide all of
//   it from outside the bowl, so it appears and goes unseen, once the student is within 10 m of the tunnel.
// - Inside the bowl, south of the blast screen, the campus keeps only its buildings, trees and ground. The
//   switch is made with the blast screen between the camera and the tunnel, and no sight line from beyond the
//   ends of the screen passes through the tunnel, so it is never seen. From the lift and the top of the gantry
//   the campus is therefore seen without its garden beds, playground and outdoor exhibits: with all of it
//   drawn from up there the frame measured 184 draw calls at high and 215 000 triangles at low, over budget.
import * as THREE from 'three';
import { fromAnchor } from '../../core/anchor';
import { boxCollider, collisionOnly, cylinderCollider, place } from '../../core/geo';
import type { Host, Lamp, ViewInfo, Zone } from '../../core/types';
import { HALL_COLOURS } from '../campus/base/signs';
import { hallChallengePost } from '../campus/playground/challenge';
import { addBatches, makeBatches, placeExhibits, type Batches, type HallCtx } from '../hall';
import { buildBowl, CONCRETE, CONCRETE_DARK } from './bowl';
import { buildGantry, railing } from './gantry';
import { ANCHORS, AREA, BAY_PAD, BAYS, BOWL, CHALLENGE, DECK, ENGINEER, ENTRANCE, GANTRY, ORBIT, ROCKET, SCREEN, SIDE_TUNNEL } from './layout';
import { buildMoonYard } from './moon';
import { ramp } from './shapes';
import { buildSpace, SPACE_RIG } from './space';
import { buildPad, buildVehicle, capsuleColliders } from './vehicle';

const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();
const WHITE = 0xeef0f1;

/** The viewing deck: a raised terrace east of the pad with a ramp at each end. */
function buildDeck(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const D = DECK;
  const cx = (D.minX + D.maxX) / 2;
  const cz = (D.minZ + D.maxZ) / 2;
  const w = D.maxX - D.minX;
  const d = D.maxZ - D.minZ;
  b.stone.box(w, D.height - 0.08, d, cx, (D.height - 0.08) / 2, cz, CONCRETE);
  b.timber.box(w, 0.08, d, cx, D.height - 0.04, cz, 0xb98a5a, 0, 'turn');
  b.stone.box(w + 0.2, 0.16, d + 0.2, cx, 0.08, cz, CONCRETE_DARK);
  colliders.push(boxCollider(cx, D.height / 2, cz, w, D.height, d));
  const rx = (D.rampMinX + D.rampMaxX) / 2;
  const rw = D.rampMaxX - D.rampMinX;
  for (const [low, high] of [[D.minZ - D.rampLength, D.minZ], [D.maxZ + D.rampLength, D.maxZ]] as const) {
    const g = ramp(rx, low, rx, high, rw, D.height);
    colliders.push(collisionOnly(g));
    b.stone.add(g, CONCRETE);
    // a low kerb down each side of the ramp
    for (const s of [-1, 1]) b.stone.beam([rx + s * (rw / 2 + 0.08), 0.12, low], [rx + s * (rw / 2 + 0.08), D.height + 0.12, high], 0.16, CONCRETE_DARK);
  }
  const y = D.height;
  railing(b, colliders, [D.minX, D.minZ], [D.minX, D.maxZ], y);
  railing(b, colliders, [D.maxX, D.minZ], [D.maxX, D.maxZ], y);
  for (const z of [D.minZ, D.maxZ]) {
    railing(b, colliders, [D.minX, z], [D.rampMinX, z], y);
    railing(b, colliders, [D.rampMaxX, z], [D.maxX, z], y);
  }
  // two viewers on the west rail and a bench at the back
  for (const z of [D.minZ + 2.6, D.maxZ - 2.6]) {
    b.steel.cyl(0.06, 0.09, 1.25, D.minX + 0.5, y, z, 0x5a616b, 10);
    b.paint.add(place(new THREE.CylinderGeometry(0.13, 0.16, 0.5, 12), D.minX + 0.5, y + 1.38, z, 0, 0, Math.PI / 2), 0x3a4150);
    colliders.push(cylinderCollider(D.minX + 0.5, z, 0.2, 1.5, y));
  }
  b.timber.box(0.5, 0.08, 3, D.maxX - 0.6, y + 0.46, cz + 3.5, 0x9c6d3f);
  for (const z of [cz + 2.3, cz + 4.7]) b.steel.box(0.4, 0.44, 0.08, D.maxX - 0.6, y + 0.22, z, 0x5a616b);
  colliders.push(boxCollider(D.maxX - 0.6, y + 0.25, cz + 3.5, 0.5, 0.5, 3));
}

/** The propellant store by the west bank, with covered pipe trenches across the floor to the pad. */
function buildStore(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const x = -24.1;
  const z = 90.5;
  const r = 1.35;
  const len = 8;
  b.paint.add(place(new THREE.CylinderGeometry(r, r, len, 22, 1, true), x, 2.05, z, Math.PI / 2), WHITE);
  for (const s of [-1, 1]) b.paint.add(place(new THREE.SphereGeometry(r, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2), x, 2.05, z + (s * len) / 2, (s * Math.PI) / 2), WHITE);
  b.paint.add(place(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.5, 22, 1, true), x, 2.05, z - 2.6, Math.PI / 2), ACCENT);
  for (const dz of [-2.8, 0, 2.8]) b.stone.box(2.4, 0.9, 0.7, x, 0.45, z + dz, CONCRETE_DARK);
  colliders.push(boxCollider(x, 1.75, z, 2.8, 3.5, len + 2.8));
  // a smaller upright tank beside it
  b.paint.cyl(1, 1, 3.2, x - 0.2, 0.3, 83.4, WHITE, 20);
  b.paint.add(place(new THREE.SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2), x - 0.2, 3.5, 83.4), WHITE);
  b.stone.cyl(1.15, 1.15, 0.3, x - 0.2, 0, 83.4, CONCRETE_DARK, 20);
  b.paint.cyl(1.02, 1.02, 0.4, x - 0.2, 2.3, 83.4, ACCENT, 20);
  colliders.push(cylinderCollider(x - 0.2, 83.4, 1.1, 4.4));
  // pipe trenches under steel covers: from the store to the foot of the gantry and on to the launch table
  const cover = (x0: number, z0: number, x1: number, z1: number) => b.steel.box(Math.abs(x1 - x0) + 0.7, 0.03, Math.abs(z1 - z0) + 0.7, (x0 + x1) / 2, 0.045, (z0 + z1) / 2, 0x7d848d);
  cover(x + 1.6, 87.6, -6.4, 87.6);
  cover(-6.4, 87.6, -6.4, 86.6);
  // the pipes come up out of the trench and climb a leg of the launch table
  b.steel.cyl(0.12, 0.12, ROCKET.baseY - ROCKET.tableThick, -5.2, 0, 86.3, 0xc9ced6, 10);
  b.steel.cyl(0.09, 0.09, ROCKET.baseY - ROCKET.tableThick, -5.2, 0, 85.9, ACCENT, 10);
}

const MASTS = [[12.2, 92.6], [-9.8, 70.2], [8.5, 66]] as const;
/** Floodlight masts round the pad: low enough to stay hidden behind the bank. */
function buildMasts(b: Batches, colliders: THREE.BufferGeometry[]): void {
  for (const [x, z] of MASTS) {
    b.steel.cyl(0.09, 0.14, 5, x, 0, z, 0x8d949c, 10);
    b.stone.cyl(0.4, 0.45, 0.3, x, 0, z, CONCRETE_DARK, 10);
    const a = Math.atan2(ROCKET.x - x, ROCKET.z - z);
    b.paint.add(place(new THREE.BoxGeometry(1.3, 0.5, 0.3), x, 5.15, z, -0.35, a, 0), 0x3a4150);
    b.paint.add(place(new THREE.BoxGeometry(1.14, 0.36, 0.04), x + Math.sin(a) * 0.16, 5.1, z + Math.cos(a) * 0.16, -0.35, a, 0), 0xfff3d2);
    colliders.push(cylinderCollider(x, z, 0.3, 5.3));
  }
}

/** True up on the grass bank, near enough to the top to see over it. */
const onBank = (p: THREE.Vector3): boolean => p.y > BOWL.height - 2.5 && p.y < BOWL.height + 1.5 && (Math.abs(p.x) > BOWL.sideKerb || p.z > BOWL.southKerb || p.z < BOWL.northWall);

export function buildRocketHall(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'rocket';
  const shell = new THREE.Group();
  shell.name = 'rocket-shell';
  const interior = new THREE.Group();
  interior.name = 'rocket-interior';
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [];

  /* ---- the shell ---- */
  const out = makeBatches(h.mats, 'rocket-shell');
  const bank = buildBowl(h, out, colliders);
  buildPad(out, colliders);
  capsuleColliders(colliders);
  const gantry = buildGantry(h, out, colliders);
  const vehicle = buildVehicle(h);
  addBatches(out, shell);
  shell.add(bank, vehicle.object, gantry.object);

  /* ---- the interior ---- */
  const inn = makeBatches(h.mats, 'rocket');
  buildDeck(inn, colliders);
  buildStore(inn, colliders);
  buildMasts(inn, colliders);
  const moon = buildMoonYard(inn, colliders);
  interior.add(moon.object);
  hallChallengePost(inn.paint, colliders, CHALLENGE);
  hallChallengePost(inn.paint, colliders, ORBIT);
  const placed = placeExhibits('rocket', ANCHORS, h, inn, colliders);
  addBatches(inn, interior);
  interior.add(placed.object);
  // the Lift-off station launches the hall's own rocket
  const rigs: Record<string, unknown> = { ...placed.rigs, [CHALLENGE.id]: moon.rig };
  if (rigs['rocket-lift-off']) rigs['rocket-lift-off'] = { ...(rigs['rocket-lift-off'] as object), launcher: vehicle.launcher };

  // space, where the last station and "Put it in orbit" send the student: built only when someone is about to fly
  const space = buildSpace(h.ctx, vehicle.launcher, () => object);
  rigs[SPACE_RIG] = space;

  /* ---- the gravity pads in front of the Weigh yourself bays: the student jumps as they would on that world ---- */
  const weigh = ANCHORS['rocket-weigh-yourself'];
  const pads = BAYS.map((bay) => {
    const [x, , z] = fromAnchor(weigh, bay.x, 0, BAY_PAD.z);
    return { x, z, g: bay.g, name: bay.name, where: bay.where, told: false };
  });
  let onPad: (typeof pads)[number] | null = null;

  let host: Host | null = null;
  const lamps: Lamp[] = [];
  const tunnelLamps: Lamp[] = [
    { position: [0, 3.3, BOWL.northFoot + 2.8], colour: 0xffe2b0, intensity: 26, distance: 11 },
    { position: [0, 3.3, BOWL.northWall - 2.8], colour: 0xffe2b0, intensity: 26, distance: 11 },
  ];
  const sideLamp: Lamp = { position: [(BOWL.sideKerb + BOWL.outerX) / 2, 2.7, (SIDE_TUNNEL.minZ + SIDE_TUNNEL.maxZ) / 2], colour: 0xffe2b0, intensity: 22, distance: 10 };
  const capsuleLamp: Lamp = { position: [ROCKET.x - 0.4, ROCKET.capsuleFloor + 3.1, ROCKET.z], colour: 0xfff1d6, intensity: 16, distance: 8 };

  return {
    id: 'rocket',
    name: 'Launch pad',
    object,
    shell,
    interior,
    colliders,
    inside: [AREA],
    // the bank hides the floor of the bowl from every place outside it, so the interior waits until the student is at the tunnel
    showWithin: 10,
    // from the top of the bank the student looks out over the whole museum
    campus: (view: ViewInfo) => (view.camera.position.z < SCREEN.maxZ + 0.3 ? 'full' : onBank(view.player) ? 'lean' : 'far'),
    entrance: ENTRANCE,
    rigs,
    shots: placed.shots,
    minigames: [CHALLENGE, ORBIT].map((c) => ({ id: c.id, position: new THREE.Vector3(c.x, 0, c.z) })),
    // the floodlight masts, which light the ground after dark, and the lamp over the Moon yard
    posts: [...MASTS.map(([x, z]) => new THREE.Vector3(x, 5, z)), moon.lamp],
    npcs: [
      {
        id: 'rocket-engineer',
        name: 'Ms Farah',
        role: 'Launch engineer',
        position: new THREE.Vector3(ENGINEER.x, ENGINEER.y, ENGINEER.z),
        yaw: ENGINEER.yaw,
        look: { skin: 3, hair: 5, hairColour: 0, headwear: 0, glasses: 2, outfit: 0, topColour: 0, bottomColour: 1, adult: true, extras: ['lanyard'] },
      },
    ],
    interactables: gantry.interactables,
    atmosphere(view) {
      const p = view.player;
      if (space.shown) return { lamps: space.lamps(), sun: 3.4, fill: 0.5, exposure: 1, env: 1, fogDensity: 0 };
      lamps.length = 0;
      if (p.z < BOWL.northWall + 1.5) lamps.push(...tunnelLamps);
      else if (p.x > BOWL.sideKerb - 2 && p.y < 2 && Math.abs(p.z - sideLamp.position[2]) < 5) lamps.push(sideLamp);
      else if (p.y > GANTRY.level - 1 && Math.hypot(p.x - ROCKET.x, p.z - ROCKET.z) < ROCKET.radius + 2.5 && vehicle.launcher.home) lamps.push(capsuleLamp);
      const glow = vehicle.lamp();
      if (glow) lamps.push(glow);
      return { lamps };
    },
    attach(next) {
      host = next;
      space.host = next;
      vehicle.attach(next);
      gantry.attach(next);
    },
    update(dt, t, view) {
      placed.update(dt, t, view);
      vehicle.update(dt, t, view);
      gantry.update(dt, view, vehicle.launcher.home);
      if (!host) return;
      // on a gravity pad the student's weight is that of the Moon or Mars, so a jump goes higher and takes longer
      const p = view.player;
      let now: (typeof pads)[number] | null = null;
      if (p.y < 8 && p.z < weigh.z + BAY_PAD.z + 4) for (const pad of pads) if (Math.hypot(p.x - pad.x, p.z - pad.z) < BAY_PAD.radius) now = pad;
      if (now !== onPad) {
        onPad = now;
        host.player.gravityScale = now ? now.g / 10 : 1;
        if (now && !now.told && host.exploring()) {
          now.told = true;
          host.note(`${now.name} pad`, `Here gravity pulls as it does ${now.where}: ${now.g} N on every kilogram. Try a jump.`);
        }
      }
    },
    setQuality(q) {
      placed.setQuality(q);
      vehicle.setQuality(q);
    },
    dispose() {
      placed.dispose();
      vehicle.dispose();
      gantry.dispose();
      moon.dispose();
    },
  };
}
