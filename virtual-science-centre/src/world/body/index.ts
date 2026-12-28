// The Body hall: a giant child who lies reading on the ground north of the concourse, to walk into.
//
// There are two ways in. At the mouth the way forks in the throat: down the oesophagus to the stomach, the
// intestines and the way out at the far end, or down the windpipe to the lungs, and from the left lung along a vein
// into the heart. A round door in the left flank leads straight into the heart. The genes gallery stands beside the
// body as a cell nucleus, and three stations stand outside where the arm, the kidney and the knee are.
//
// How it is built:
//   rooms.ts    every passage and chamber on plain numbers; carve.ts makes the walls, floors and colliders from them
//   mouth.ts    the lips, teeth, cheeks and roof of the mouth (face.ts says where); tongue.ts the tongue, which sinks
//               for whoever comes and is walked on
//   skin.ts     the giant from outside; the skin of the back, the head and the legs is a lid (world/lid.ts) that is
//               off while the student is inside, so that the camera looks down into the organs (open.ts says when)
//   details.ts  what makes each room its organ; signs.ts the signs; play.ts what moves and can be worked
//   nucleus.ts  the genes gallery; garden.ts the ground, the path right round the body, and the planting
//
// What is drawn when:
//   shell       the skin, the garden and the nucleus: drawn from as far as the campus can see them
//   interior    the stations outside and the nurse; and `organs`, everything under the skin, only while the lid is off
import * as THREE from 'three';
import type { Atmosphere, Host, Quality, ViewInfo, Zone } from '../../core/types';
import { JOBS } from '../../minigames/games/dental-clinic.text';
import { hallChallengePost } from '../campus/playground/challenge';
import { coarse } from '../coarse';
import { tiled } from '../tiles';
import { makeGreen } from '../gate/green';
import { addBatches, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { Lid } from '../lid';
import { carve } from './carve';
import { CLINIC_RIG, DentalClinic } from './dental';
import { buildCorner, buildFloor } from './dental/corner';
import { buildPump, Coaster, COASTER_RIG } from './coaster';
import { airSacs, BIG_BUNCH, buildCar, capillaryNet, dress, POOL, villi, villus } from './details';
import { buildGarden, buildWindows } from './garden';
import { GUT_RIG, GutCoaster, parkedColliders } from './gut';
import { ANCHORS, AREA, BEAT_POST, CHALLENGE, CLINIC_JOBS, CLINIC_POST, DENTIST, ENTRANCE, east, GUT_POST, MIDDLE, NAME, north, NUCLEUS, NURSE, RIDE_POST } from './layout';
import { castFirst, Mesher } from './mesher';
import { buildNucleus } from './nucleus';
import { opened, within } from './open';
import { outsideSkin } from './outside';
import { Epiglottis, HEART_AT, HeartBeat, Places } from './play';
import { INSIDE, OUTSIDE, standSigns } from './signs';
import { buildSkin } from './skin';
import { Tongue } from './tongue';

/** the stations that stand inside the body; the others stand on the ground round it */
export const INDOORS = ['body-heart', 'body-lungs', 'body-enzymes', 'body-villi', 'body-air-sacs'];
/** the name under which the beating heart is among the hall's rigs */
export const HEART_RIG = 'body-heart-beat';
const SHADOWS_WITHIN = 38;
/** a mesh of fewer points than this casts no shadow outside: it would be a draw call for nothing */
const WORTH_A_SHADOW = 6000;
interface Level {
  from: number;
  cell: number;
  /** the size of the cubes on the front of the face, where it is not FACE.cell */
  face?: number;
}
/** the skin and the nucleus are drawn from coarser copies, made on cubes of `cell` metres, when the student is `from` metres away from the giant */
const FROM_AFAR = {
  low: [
    // before the face: its own shape, with the rest of the body behind it coarser
    { from: 3, cell: 0.6, face: 0.02 },
    { from: 9, cell: 0.6 },
    { from: 22, cell: 1 },
  ],
  other: [
    { from: 50, cell: 0.42 },
    { from: 60, cell: 0.85 },
  ],
} satisfies Record<string, Level[]>;
/** …but the eyes keep all their small parts, and the front of the face its shape */
const EYE = { within: 1.5, cell: 0.06 };
const FACE = { front: 48, cell: 0.5 };
/** the stations outside cast shadows while the student is this near one of them */
const BENCH_SHADOWS = 20;

export function buildBodyHall(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'body';
  const shell = new THREE.Group();
  shell.name = 'body-shell';
  const interior = new THREE.Group();
  interior.name = 'body-interior';
  const organs = new THREE.Group();
  organs.name = 'body-organs';
  object.add(shell, interior);
  interior.add(organs);
  const colliders: THREE.BufferGeometry[] = [];
  const posts: THREE.Vector3[] = [];

  // the hall's own materials: soft wet walls inside, and skin and cloth outside (seen from both sides through the doors)
  const pores = h.mats.stone.normalMap;
  const flesh = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0, envMapIntensity: 0.55, normalMap: pores, normalScale: new THREE.Vector2(0.35, 0.35) });
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66, metalness: 0, envMapIntensity: 0.5, normalMap: pores, normalScale: new THREE.Vector2(0.22, 0.22), side: THREE.DoubleSide });

  /* ---- the ground, the garden, the giant from outside, and the nucleus ---- */
  const out = makeBatches(h.mats, 'body-shell');
  const green = makeGreen(h, out, 'body', colliders, posts, 20270101);
  for (const mesh of buildGarden(h, out, green, colliders, posts)) shell.add(mesh);
  const giant = buildSkin();
  colliders.push(...giant.colliders);
  // the nucleus in the far corner, on its own so that it is drawn only when it is in the picture
  const model = new Mesher();
  buildNucleus(model, out, colliders);
  buildWindows(model, colliders);
  standSigns(OUTSIDE, out.paint, out.steel, out.plates, colliders);
  hallChallengePost(out.paint, colliders, CHALLENGE);
  hallChallengePost(out.paint, colliders, GUT_POST);
  hallChallengePost(out.paint, colliders, CLINIC_POST);
  buildFloor(out, colliders, posts);
  colliders.push(...parkedColliders());
  const body = giant.mesh.build('body-skin', skin, 1.6);
  castFirst(body, giant.fineFrom);
  const nucleus = model.build('body-nucleus', skin, 1.6);
  const tongue = new Tongue(flesh);
  shell.add(body, nucleus, tongue.mesh);
  // from far off, coarser copies of both: they are the most triangles of the whole view, and made only when first wanted
  const plainSkin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66, metalness: 0, envMapIntensity: 0.5, side: THREE.DoubleSide });
  const copies = new Map<Level, THREE.Mesh[]>();
  const copy = (level: Level): THREE.Mesh[] => {
    const { cell, face = FACE.cell } = level;
    let some = copies.get(level);
    if (!some) {
      const eye = (x: number, y: number, z: number): boolean => giant.eyes.some((e) => Math.hypot(x - e[0], y - e[1], z - e[2]) < EYE.within);
      some = [body, nucleus].map((m) => {
        const cubes = (x: number, y: number, z: number): number => (eye(x, y, z) ? EYE.cell : z > north(FACE.front) ? Math.min(cell, face) : cell);
        const mesh = new THREE.Mesh(coarse(m.geometry, cubes), plainSkin);
        mesh.name = `${m.name}-far`;
        shell.add(mesh);
        return mesh;
      });
      copies.set(level, some);
    }
    return some;
  };
  addBatches(out, shell);
  green.into(shell);
  /** what casts a shadow outside: not while the student is under the skin, where only the organs' own shadows are seen */
  const casters: THREE.Object3D[] = [];
  const benchCasters: THREE.Object3D[] = [];
  const cast = (group: THREE.Object3D, list: THREE.Object3D[]): void =>
    group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.castShadow) return;
      const g = mesh.geometry;
      if (((g.index ?? g.attributes.position).count) * ((o as THREE.InstancedMesh).count ?? 1) < WORTH_A_SHADOW) mesh.castShadow = false;
      else list.push(o);
    });
  cast(shell, casters);

  /* ---- under the skin ---- */
  const inn = makeBatches(h.mats, 'body');
  const rooms = carve();
  dress(rooms);
  colliders.push(...rooms.colliders);
  standSigns(INSIDE, inn.paint, inn.steel, inn.plates, colliders);
  const indoors = placeExhibits('body', ANCHORS, h, inn, colliders, (id) => INDOORS.includes(id));
  hallChallengePost(inn.paint, colliders, RIDE_POST);
  hallChallengePost(inn.paint, colliders, BEAT_POST);
  buildPump(inn, colliders);
  addBatches(inn, organs);
  // in two halves, the chest and the belly, and each in tiles, so that what is behind the camera is not drawn. What lies
  // flat casts no shadow
  const walls = flesh.clone();
  const chest = (_x: number, _y: number, z: number): boolean => z > north(79.6);
  const flat = rooms.flat.split(chest);
  const halves = rooms.still.split(chest).map((half, i) => {
    const casting = half.vertices;
    half.append(flat[i]);
    const whole = half.build(i ? 'body-belly' : 'body-chest', walls, 1.4);
    whole.castShadow = whole.receiveShadow = true;
    const { mesh, tail } = tiled(whole, 8, casting);
    whole.geometry.dispose();
    const [before, after] = [mesh.onBeforeShadow, mesh.onAfterShadow];
    mesh.onBeforeShadow = (...a) => {
      for (const id of tail) mesh.setVisibleAt(id, false);
      before.apply(mesh, a);
    };
    mesh.onAfterShadow = (...a) => {
      for (const id of tail) mesh.setVisibleAt(id, true);
      after.apply(mesh, a);
    };
    return mesh;
  });
  const heart = rooms.heart.build('body-heart-walls', flesh, 1.4);
  const centre = new THREE.Vector3(east(HEART_AT.b), 0, north(HEART_AT.v));
  heart.geometry.translate(-centre.x, 0, -centre.z);
  heart.position.copy(centre);
  heart.castShadow = true;

  const sacs = airSacs();
  const net = capillaryNet();
  const sacSkin = new THREE.MeshStandardMaterial({ map: net, roughness: 0.4, envMapIntensity: 0.7 });
  const [m, q, e, s] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3()];
  /** the air sacs of the small bunches, and simpler ones for the low setting */
  const [bigSac, sac, plainSac] = [new THREE.SphereGeometry(1, 13, 9), new THREE.SphereGeometry(1, 8, 6), new THREE.SphereGeometry(1, 6, 4)];
  const alveoli = [sacs.slice(0, BIG_BUNCH), sacs.slice(BIG_BUNCH)].map((some, big) => {
    const mesh = new THREE.InstancedMesh(big ? sac : bigSac, sacSkin, some.length);
    mesh.name = big ? 'body-alveoli-small' : 'body-alveoli';
    some.forEach((a, i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...a.at), q.setFromEuler(e.set(i * 1.3, i * 2.1, 0)), s.setScalar(a.r))));
    mesh.castShadow = !big;
    return mesh;
  });
  // the villi in three stretches, for the same reason as the halves above
  const finger = new THREE.MeshStandardMaterial({ color: 0xf2a78f, roughness: 0.5, envMapIntensity: 0.6 });
  const fingers = villi(rooms.lining);
  const one = villus();
  const at = (f: THREE.Matrix4): number => (f.elements[14] > north(90) ? 0 : f.elements[12] < east(0.5) ? 1 : 2);
  const carpet = [0, 1, 2].map((k) => {
    const some = fingers.filter((f) => at(f) === k);
    const mesh = new THREE.InstancedMesh(one, finger, some.length);
    mesh.name = 'body-villi-carpet';
    some.forEach((f, i) => mesh.setMatrixAt(i, f));
    return { mesh, all: some.length };
  });
  for (const mesh of [...alveoli, ...carpet.map((c) => c.mesh)]) {
    mesh.computeBoundingSphere();
    mesh.receiveShadow = true;
  }

  const juice = new THREE.MeshStandardMaterial({ color: 0xd9c24a, transparent: true, opacity: 0.72, roughness: 0.12, envMapIntensity: 1.2 });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), juice);
  pool.name = 'body-gastric-juice';
  pool.position.set(east(POOL.b), POOL.y, north(POOL.v));
  pool.scale.set(POOL.rb, 1, POOL.rv);
  const car = buildCar(flesh);
  const coaster = new Coaster(h, car, flesh);
  const gut = new GutCoaster(h, flesh);
  interior.add(gut.car);
  const clinic = new DentalClinic(h);
  const riding = (): boolean => coaster.riding || gut.riding || clinic.close;
  const epiglottis = new Epiglottis(flesh);
  organs.add(...halves, heart, ...alveoli, ...carpet.map((c) => c.mesh), pool, car, coaster.plunger, epiglottis.object, indoors.object);

  /* ---- the stations outside ---- */
  const yard = makeBatches(h.mats, 'body-yard');
  const outdoors = placeExhibits('body', ANCHORS, h, yard, colliders, (id) => !INDOORS.includes(id));
  const outside = Object.keys(outdoors.shots).map((id) => ANCHORS[id]);
  const benches = new THREE.Group();
  const enamel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, envMapIntensity: 0.6 });
  benches.add(buildCorner(yard, colliders, posts, enamel));
  addBatches(yard, benches);
  cast(benches, benchCasters);
  const yardStations = new THREE.Group();
  yardStations.add(benches, outdoors.object);
  interior.add(yardStations);

  /* ---- the lid ---- */
  // no roof stands over the organs while it is off, so the sun shines in: the outline that would cast the roof's shadow is nothing
  const none = new THREE.BufferGeometry();
  none.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  const lid = new Lid('body-lid', [{ mesh: body, from: giant.lidFrom }], new THREE.Box3(new THREE.Vector3(east(-14), 0, north(103)), new THREE.Vector3(east(14), 14, north(43))), none, h.ctx.reducedMotion);
  shell.add(lid.object);
  let off = false;
  // the closed back hides what is behind it; with the skin off, nothing does
  const SOLID_HIGH = 4.4;
  const solid = { minX: MIDDLE - 10.6, maxX: MIDDLE + 10.6, minZ: north(96), maxZ: north(59.5), height: SOLID_HIGH, doors: [] };

  const beat = new HeartBeat(heart, h.ctx.reducedMotion);
  const places = new Places(MIDDLE);
  let host: Host | null = null;
  const cameraLimit = outsideSkin(body.geometry, (head) => riding() || within(head, off ? 0.6 : 0));
  /** the low setting: fewer villi, simpler air sacs, and from inside the body nothing of the stations and the nucleus outside it */
  let low = false;
  const thin = (quality: Quality): void => {
    low = quality.density < 0.5;
    for (const c of carpet) c.mesh.count = Math.floor(c.all * (low ? 0.25 : 0.7));
    alveoli[0].geometry = low ? sac : bigSac;
    alveoli[1].geometry = low ? plainSac : sac;
  };
  thin(h.ctx.quality);
  const air: Partial<Atmosphere> = {};

  return {
    id: 'body',
    name: NAME,
    object,
    shell,
    shellWithin: 110,
    interior,
    colliders,
    inside: [AREA],
    othersWithin: 8,
    solids: [solid],
    campus: (view: ViewInfo) => (riding() ? 'hidden' : within(view.player) ? 'far' : 'lean'),
    entrance: ENTRANCE,
    rigs: { ...indoors.rigs, ...outdoors.rigs, [HEART_RIG]: beat, [COASTER_RIG]: coaster, [GUT_RIG]: gut, [CLINIC_RIG]: clinic },
    shots: { ...indoors.shots, ...outdoors.shots },
    posts,
    npcs: [
      {
        id: NURSE.id,
        name: NURSE.name,
        role: NURSE.role,
        position: new THREE.Vector3(NURSE.x, 0, NURSE.z),
        yaw: NURSE.yaw,
        look: { skin: 1, hair: 3, hairColour: 0, headwear: 0, glasses: 0, outfit: 0, topColour: 3, bottomColour: 1, adult: true, extras: ['lanyard'] },
      },
      {
        id: DENTIST.id,
        name: DENTIST.name,
        role: DENTIST.role,
        position: new THREE.Vector3(DENTIST.x, DENTIST.y, DENTIST.z),
        yaw: DENTIST.yaw,
        look: { skin: 2, hair: 2, hairColour: 0, headwear: 0, glasses: 1, outfit: 1, topColour: 5, bottomColour: 2, adult: true, extras: ['lanyard'] },
      },
    ],
    minigames: [CHALLENGE, RIDE_POST, BEAT_POST, GUT_POST, CLINIC_POST].map((c) => ({ id: c.id, position: new THREE.Vector3(c.x, 0, c.z) })),
    interactables: [
      epiglottis.interactable,
      // each stand of the dental clinic opens the game at its own job
      ...CLINIC_JOBS.map((c) => ({
        id: `dental-stand-${c.job}`,
        kind: 'use' as const,
        position: new THREE.Vector3(c.x, c.y, c.z),
        radius: 1.35,
        prompt: `Practise: ${JOBS[c.job].name}`,
        onInteract: () => {
          clinic.wish = c.job;
          host?.play(CLINIC_POST.id);
        },
      })),
    ],
    attach(to: Host) {
      host = beat.host = coaster.host = gut.host = clinic.host = tongue.host = to;
      epiglottis.attach(to);
      to.player.cameraLimit = cameraLimit;
    },
    atmosphere(view: ViewInfo) {
      if (riding()) return coaster.air ?? gut.air ?? clinic.air;
      if (!host?.clock().night || !within(view.player)) return null;
      // after dark lamps hang over the student's part of the body
      const p = view.player;
      air.lamps = [
        { position: [p.x, p.y + 5.5, p.z + 1.5], colour: 0xffe9d6, intensity: 34, distance: 26 },
        { position: [p.x - 7, p.y + 5, p.z - 7], colour: 0xffd9c2, intensity: 20, distance: 22 },
        { position: [p.x + 7, p.y + 5, p.z - 7], colour: 0xffd9c2, intensity: 20, distance: 22 },
      ];
      return air;
    },
    update(dt: number, t: number, view: ViewInfo) {
      coaster.update(dt);
      gut.update(dt);
      // during a ride only the inside of the blood vessels, or of the alimentary canal, is drawn
      object.visible = !riding();
      if (riding()) return beat.quiet();
      tongue.update(dt, view, h.ctx.reducedMotion);
      off = opened(view.player, view.camera.position, off, !!view.fixed);
      lid.update(off, dt);
      solid.height = lid.open ? 0 : SOLID_HIGH;
      organs.visible = lid.open;
      // (in a station's or a game's fixed view the camera decides: the student may stand a step inside the outline of the leg)
      const bare = low && within(view.fixed ? view.camera.position : view.player);
      yardStations.visible = !bare;
      // from the chest the villi are behind the stomach: the low setting leaves them out there
      for (const c of carpet) c.mesh.visible = !low || view.player.z < north(79.6);
      // the sun's shadow map reaches 47 m round the student: from further off, nothing here is in it
      const p = view.player;
      const away = Math.hypot(Math.max(AREA.minX - p.x, 0, p.x - AREA.maxX), Math.max(AREA.minZ - p.z, 0, p.z - AREA.maxZ));
      for (const o of casters) o.castShadow = !lid.open && away < SHADOWS_WITHIN;
      const fromIt = Math.hypot(Math.max(Math.abs(p.x - MIDDLE) - solid.maxX + MIDDLE, 0), Math.max(solid.minZ - p.z, 0, p.z - north(43)));
      let level: Level | null = null;
      if (!lid.open) for (const l of FROM_AFAR[low ? 'low' : 'other']) if (fromIt > l.from) level = l;
      if (level) copy(level);
      for (const [of, some] of copies) for (const m of some) m.visible = of === level;
      const afar = !!level;
      body.visible = !afar;
      nucleus.visible = !afar && !bare;
      const atBench = !lid.open && outside.some((a) => Math.hypot(p.x - a.x, p.z - a.z) < BENCH_SHADOWS);
      for (const o of benchCasters) o.castShadow = atBench;
      nucleus.castShadow = !lid.open && Math.hypot(p.x - NUCLEUS.x, p.z - NUCLEUS.z) < SHADOWS_WITHIN;
      if (!interior.visible) {
        beat.quiet();
        return;
      }
      outdoors.update(dt, t, view);
      beat.update(dt, view.player);
      epiglottis.update(dt);
      if (host) places.update(view, (id) => host!.did(id));
      if (organs.visible) indoors.update(dt, t, view);
    },
    setQuality(quality: Quality) {
      lid.setShadows(quality.shadows);
      thin(quality);
      green.setQuality(quality);
      indoors.setQuality(quality);
      outdoors.setQuality(quality);
    },
    dispose() {
      if (host?.player.cameraLimit === cameraLimit) host.player.cameraLimit = null;
      beat.quiet();
      coaster.dispose();
      gut.dispose();
      clinic.dispose();
      indoors.dispose();
      outdoors.dispose();
      for (const x of [flesh, walls, skin, plainSkin, enamel, finger, sacSkin, net, juice, none, bigSac, sac, plainSac]) x.dispose();
    },
  };
}
