// The oceanarium: a hall of glass and water at the edge of the quay, with the open sea at its far end.
//
// How it is drawn without anything popping:
//   shell     the building, the forecourt and the sea terrace: a few merged meshes, hidden once the student is so far
//             inside that no window or door shows them.
//   interior  room by room. Each tank is a group that is drawn, and whose animals are only moved, while it can be seen.
//             From outside, only the lobby and the reef tank are drawn, and only while the front door is on screen.
//   campus    the building has one opening, the front door. While that can be seen from where the camera is, the
//             campus is drawn beyond it. Once it cannot, nothing of the campus is drawn: that also takes away the
//             flat sea outside, which would cut through the deep tank and the whale hall below it.
import * as THREE from 'three';
import { clamp, smooth } from '../../core/math';
import type { Atmosphere, Host, Interactable, Quality, ViewInfo, Zone } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { addBatches, makeBatches, placeExhibits, Plates, type HallCtx } from '../hall';
import { buildDanger } from './danger-tank';
import { ANCHORS, AREA, CATWALK, CEILING, COLUMNS, DANGER, ENTRANCE, HALL, HIGH_CEILING, KEEPER, LOBBY, NAME, NIGHT_CORNER, OCEAN, REEF, SEAHORSES, SPOTTER, TANK_HEALTH, WHALE } from './layout';
import { buildLifeSupport, Feed, GAUGES, healthOf, HealthDisplay } from './life';
import { look } from './look';
import { buildOutside } from './outside';
import { buildDeep, buildRooms, POSTER_SPOTS, SIGNS, STIR, tunnelGlass, tunnelInWater } from './rooms';
import { bySpecies, DRAWN, visitOf, type SpeciesId } from './species';
import { WhaleSong } from './song';
import { buildJellies, buildOcean, buildReef, buildSea, buildSeahorses, type Tank } from './tanks';
import { tunnelFloor } from './tunnel.model';
import { doorInSight, roomAt, tankThroughDoor, type Room } from './view.model';
import { tickWater } from './water';

/** The reef is drawn more simply through the door from farther out on the quay than this, in metres. */
const AFAR = 16;

export function buildOceanarium(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'aqua';
  const shell = new THREE.Group();
  shell.name = 'aqua-shell';
  // (one level down, so that it can be hidden while the museum shows the shell)
  const outside = new THREE.Group();
  outside.name = 'aqua-outside';
  shell.add(outside);
  const interior = new THREE.Group();
  interior.name = 'aqua-interior';
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [];

  /* ---- the tanks ---- */
  const reef = buildReef();
  const horses = buildSeahorses();
  const ocean = buildOcean(tunnelGlass(), tunnelInWater);
  const sea = buildSea();
  const jellies = buildJellies();
  const danger = buildDanger();
  const tanks: Tank[] = [reef, horses, ocean, sea, jellies, danger];

  /* ---- the rooms ---- */
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const inn = makeBatches(h.mats, 'aqua', { cast: false });
  const glow = new Batch('aqua-glow', glowMat, { cast: false, receive: false });
  const signs = new Plates('aqua-signs');
  const posters = new Plates('aqua-posters');
  buildRooms({ b: inn, glow, colliders }, signs, posters);
  buildLifeSupport({ b: inn, glow, colliders }, signs);
  const low = makeBatches(h.mats, 'aqua-deep', { cast: false });
  const lowGlow = new Batch('aqua-deep-glow', glowMat, { cast: false, receive: false });
  const lowSigns = new Plates('aqua-deep-signs');
  buildDeep({ b: low, glow: lowGlow, colliders }, lowSigns);
  const placed = placeExhibits('aqua', ANCHORS, h, inn, colliders);

  const upper = new THREE.Group();
  upper.name = 'aqua-upper';
  const deep = new THREE.Group();
  deep.name = 'aqua-lower';
  addBatches(inn, upper);
  addBatches(low, deep);
  // printed signs are lit from behind, so that they can be read in the dark rooms
  const backlit = (p: Plates, strength: number): THREE.Mesh | null => {
    const m = p.build();
    if (!m) return null;
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.emissiveMap = mat.map;
    mat.emissive.set(0xffffff);
    mat.emissiveIntensity = strength;
    mat.color.setScalar(0.55);
    m.receiveShadow = false;
    return m;
  };
  const wallPosters = backlit(posters, 0.42);
  for (const m of [glow.build(), backlit(signs, 0.5), wallPosters]) if (m) upper.add(m);
  for (const m of [lowGlow.build(), backlit(lowSigns, 0.5)]) if (m) deep.add(m);
  const display = new HealthDisplay([
    { x: TANK_HEALTH.x, y: TANK_HEALTH.y, z: TANK_HEALTH.z, yaw: TANK_HEALTH.yaw, w: TANK_HEALTH.w, h: TANK_HEALTH.h },
    { x: -47.9, y: 3.35, z: 56.97, yaw: Math.PI, w: 2.6, h: 1.41 },
  ]);
  const feed = new Feed({ x: CATWALK.feed.x - 2.6, z: CATWALK.feed.z - 1.3 });
  upper.add(display.object, feed.mesh, placed.object);
  interior.add(upper, deep, reef.object, horses.object, ocean.object, sea.object, jellies.object, danger.object);

  /* ---- outside ---- */
  const out = makeBatches(h.mats, 'aqua-shell');
  const body = (id: SpeciesId): THREE.BufferGeometry => (tanks.flatMap((t) => t.object.children) as THREE.InstancedMesh[]).find((m) => m.name === `aqua-${id}`)!.geometry;
  const land = buildOutside(h.ctx, out, colliders, [
    { geometry: body('blue-whale'), length: DRAWN['blue-whale'], z: 70.5, y: 5.2 },
    { geometry: body('humpback'), length: DRAWN.humpback, z: 80.2, y: 2.35 },
    { geometry: body('whale-shark'), length: DRAWN['whale-shark'], z: 66.8, y: 2.2 },
    { geometry: body('manta'), length: DRAWN.manta, z: 60.2, y: 2.2, flat: true },
    { geometry: body('hammerhead'), length: DRAWN.hammerhead, z: 55.6, y: 3.2 },
  ]);
  addBatches(out, outside);
  outside.add(...land.extra);
  // while the lobby is not drawn, a dim panel behind the doorway keeps the lawn beyond the building from showing through it
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(HALL.door.to - HALL.door.from + 1.6, HALL.door.height + 0.6).rotateY(Math.PI).translate((HALL.door.from + HALL.door.to) / 2, HALL.door.height / 2 + 0.3, HALL.minZ + 1.4), new THREE.MeshBasicMaterial({ color: 0x0d2f42 }));
  dim.name = 'aqua-dim';
  dim.userData.live = true;
  outside.add(dim);
  // seen from outdoors only: the name over the door and the printed boards. The timber is rails and seats: its shadow is too thin to matter.
  const boards = outside.children.filter((o) => o.name === 'aqua-name' || o.name === 'aqua-shell-plates');
  for (const o of outside.children) if (o.name === 'aqua-shell-timber') o.castShadow = false;

  /* ---- what is drawn when ---- */
  const frustum = new THREE.Frustum();
  const m4 = new THREE.Matrix4();
  const D = HALL.door;
  /** the opening for the sky, a hand wider than the doorway: the wall covers the rest */
  const FRONT = { west: D.from - 0.4, east: D.to + 0.4, top: D.height + 0.4, z: HALL.minZ };
  /** the doorway with a margin all round it, so that what lies beyond is drawn just before the doorway comes on screen */
  const doorway = new THREE.Box3(new THREE.Vector3(D.from, 0, HALL.minZ - 0.3), new THREE.Vector3(D.to, D.height, HALL.minZ + 0.5)).expandByScalar(1.2);
  const inPicture = (cam: THREE.PerspectiveCamera, box: THREE.Box3): boolean => {
    cam.updateMatrixWorld();
    return frustum.setFromProjectionMatrix(m4.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix)).intersectsBox(box);
  };
  /** Is the way out in the picture, for a camera indoors? */
  const daylight = (cam: THREE.PerspectiveCamera): boolean => doorInSight(cam.position.x, cam.position.z) && cam.position.y > -0.5 && inPicture(cam, doorway);

  /** the room each tank takes up: a tank that is not in the picture is neither drawn nor moved (its animals are not culled one by one) */
  const box = (a: { minX: number; maxX: number; minZ: number; maxZ: number }, y0: number, y1: number): THREE.Box3 => new THREE.Box3(new THREE.Vector3(a.minX, y0, a.minZ), new THREE.Vector3(a.maxX, y1, a.maxZ));
  const taken = { reef: box(REEF, 0, HIGH_CEILING), horses: box(SEAHORSES, SEAHORSES.bottom, SEAHORSES.top), ocean: box(OCEAN, OCEAN.floor, OCEAN.water), sea: box({ minX: -260, maxX: WHALE.minX, minZ: -90, maxZ: 220 }, -40, 0), jellies: box(NIGHT_CORNER, 0, 5), danger: box(DANGER, DANGER.bottom, DANGER.top) };
  /** the posters on the two end walls of the lobby */
  const hung = [LOBBY.minX, LOBBY.maxX].map((x) => box({ minX: x - 0.2, maxX: x + 0.2, minZ: LOBBY.minZ + 1, maxZ: LOBBY.maxZ - 1 }, 0.6, 4.8));

  let shadows = h.ctx.quality.shadows;
  let host: Host | null = null;
  let room: Room = 'outside';
  const song = new WhaleSong();
  const air: Partial<Atmosphere> = {};
  const done = (): boolean[] => GAUGES.map((g) => host?.stamped(g.station) ?? false);
  let clear = false;
  let first = true;
  let since = 0;

  /* ---- things to press ---- */
  const at = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  const read = (id: SpeciesId): void => {
    look.animal = id;
    look.seen.add(id);
    host?.did(visitOf(id));
    host?.open('aqua-animals');
  };
  let now = 0;
  /** the view onto the water while the fish come to eat, and since when it has been lent to the student (null: it is not) */
  const overRim = { position: at(CATWALK.feed.x + 0.7, CATWALK.y + 3.05, CATWALK.feed.z + 0.55), target: at(CATWALK.feed.x - 2.5, REEF.water - 0.7, CATWALK.feed.z - 1.6), fov: 58 };
  let watching: number | null = null;
  const interactables: Interactable[] = [
    ...SIGNS.map((s): Interactable => ({ id: `aqua-sign-${s.id}`, kind: 'use', position: at(s.at[0] + Math.sin(s.yaw) * 0.4, s.at[1] - 0.9, s.at[2] + Math.cos(s.yaw) * 0.4), radius: 1.45, prompt: `Look closer: ${bySpecies(s.id).name}`, onInteract: () => read(s.id) })),
    ...POSTER_SPOTS.map((p): Interactable => ({
      id: `aqua-poster-${p.id}`,
      kind: 'use',
      position: at(p.x + Math.sin(p.yaw) * 0.9, 0, p.z),
      radius: 1.9,
      prompt: 'Read the poster',
      onInteract() {
        look.poster = p.id;
        host?.did(`aqua-poster-${p.id}`);
        host?.open('aqua-posters');
      },
    })),
    {
      id: 'aqua-look',
      kind: 'use',
      position: at(-53.2, 0, 56.2),
      radius: 1.9,
      prompt: 'Look into the tank',
      onInteract() {
        const ok = done();
        const left = ok.filter((v) => !v).length;
        host?.did('aqua-cloudy');
        if (!left) {
          host?.did('aqua-clear');
          host?.note('The reef tank', 'The water is clear and blue. You can see right to the far end.');
        } else host?.note('The reef tank', left === 3 ? 'The water is cloudy and green-brown. The fish are hard to see.' : `The water is better than before. ${left === 1 ? 'One gauge is' : 'Two gauges are'} still red.`);
      },
    },
    {
      id: 'aqua-feed',
      kind: 'use',
      position: at(CATWALK.feed.x + 0.3, CATWALK.y, CATWALK.feed.z),
      radius: 1.7,
      prompt: 'Throw a handful of fish food',
      enabled: () => feed.ready,
      onInteract() {
        feed.throw(now);
        host?.sound('whoosh');
        // from up here the fish are below the rim: for a few seconds the student looks down onto the water
        host?.setShot(overRim);
        watching = now;
      },
    },
    {
      id: 'aqua-stir',
      kind: 'use',
      position: at(STIR.x, 0, STIR.z - 0.4),
      radius: 1.2,
      prompt: 'Send a gentle current through the tank',
      onInteract() {
        jellies.stir(now);
        host?.sound('click');
      },
    },
  ];

  /* ---- a tap on an animal opens its page, as its sign does ---- */
  const ray = new THREE.Raycaster();
  let view: ViewInfo | null = null;
  let press: { x: number; y: number; t: number; id: number } | null = null;
  const canvas = h.ctx.renderer.domElement;
  const down = (e: PointerEvent): void => {
    press = press ? null : { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  };
  const cancel = (): void => {
    press = null;
  };
  const release = (e: PointerEvent): void => {
    const p = press;
    press = null;
    if (!p || p.id !== e.pointerId || !view || !host?.exploring() || room === 'outside' || !interior.visible) return;
    if (performance.now() - p.t > 350 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) return;
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), view.camera);
    let best: { id: SpeciesId; d: number } | null = null;
    for (const t of tanks) {
      if (!t.object.visible) continue;
      const hit = t.pick(ray.ray);
      if (hit && (!best || hit.d < best.d)) best = hit;
    }
    if (best) read(best.id);
  };

  const setHealth = (now0: boolean): void => {
    const ok = done();
    display.set(ok);
    reef.setHealth(healthOf(ok), now0);
    clear = ok.every(Boolean);
  };

  const lampAt = (i: number, x: number, y: number, z: number, colour: number, intensity: number, distance: number): void => {
    air.lamps![i] = { position: [x, y, z], colour, intensity, distance };
  };

  return {
    id: 'aqua',
    name: NAME,
    object,
    shell,
    shellWithin: 95,
    interior,
    showWithin: 16,
    colliders,
    inside: [AREA],
    othersWithin: 12,
    solids: [
      { minX: HALL.minX, maxX: HALL.maxX, minZ: HALL.minZ, maxZ: HALL.maxZ, height: HALL.eaves, doors: [{ ax: D.from, az: HALL.minZ, bx: D.to, bz: HALL.minZ }] },
      // the whale hall, wholly below the terrace: nothing of the museum can be seen from it, and it hides nothing
      { minX: WHALE.minX - 0.4, maxX: WHALE.maxX + 0.5, minZ: WHALE.minZ - 0.4, maxZ: WHALE.maxZ + 0.4, height: -1.6, doors: [] },
    ],
    campus(v: ViewInfo) {
      if (roomAt(v.camera.position.x, v.camera.position.y, v.camera.position.z) === 'outside') return 'full';
      return daylight(v.camera) ? 'far' : 'hidden';
    },
    entrance: ENTRANCE,
    rigs: placed.rigs,
    shots: placed.shots,
    npcs: [
      {
        id: KEEPER.id, name: KEEPER.name, role: KEEPER.role, position: at(KEEPER.x, 0, KEEPER.z), yaw: KEEPER.yaw,
        look: { skin: 3, hair: 1, hairColour: 0, headwear: 0, glasses: 0, outfit: 0, topColour: 4, bottomColour: 1, adult: true, extras: ['lanyard', 'apron'] },
      },
      {
        id: SPOTTER.id, name: SPOTTER.name, role: SPOTTER.role, position: at(SPOTTER.x, 0, SPOTTER.z), yaw: SPOTTER.yaw,
        look: { skin: 4, hair: 4, hairColour: 0, headwear: 0, glasses: 1, outfit: 0, topColour: 2, bottomColour: 1, extras: ['lanyard'] },
      },
    ],
    posts: land.posts,
    interactables,
    atmosphere(v: ViewInfo) {
      const p = v.player;
      const r = roomAt(p.x, p.y + 1, p.z);
      if (r === 'outside') return null;
      // the rooms are closed all round and dark where nothing is drawn; out of the front door one sees the sky
      const eye = v.camera.position;
      air.sky = roomAt(eye.x, eye.y, eye.z) === 'outside';
      air.door = daylight(v.camera) ? FRONT : null;
      air.env = 0.22;
      air.fogDensity = 0.002;
      air.fog = air.background = 0x04202e;
      // with shadows the roof keeps the sun out by itself; without them the sun is turned right down
      air.sun = shadows ? 1.4 : 0.12;
      air.fill = 0.62;
      air.fillSky = 0xa9dcf0;
      air.fillGround = 0x2f5a6c;
      air.exposure = 1;
      air.lamps = [];
      if (r === 'lobby') {
        air.fill = 1.1;
        air.fillSky = 0xd6eef6;
        air.fillGround = 0x6a8c98;
        lampAt(0, -61.5, 4.4, 51.4, 0xfff0d8, 27, 14);
        lampAt(1, -43.6, 4.4, 51.4, 0xfff0d8, 27, 14);
        lampAt(2, -52.8, 3.2, 55.6, clear ? 0x7fd4ff : 0xb9c48a, 14, 12);
      } else if (r === 'gallery') {
        const z = clamp(p.z, 60, 86);
        lampAt(0, -58.4, 3.2, clamp(z, 60, 73), clear ? 0x74d0ff : 0xb2be84, 13, 12);
        lampAt(1, -62.6, 3.2, clamp(z, 62, 73.5), 0x3f9ce0, 14, 13);
        lampAt(2, p.x, CEILING - 1.2, p.z, 0xbfe9ff, 9, 11);
      } else if (r === 'life') {
        air.fill = 0.95;
        air.fillSky = 0xeef8fb;
        air.fillGround = 0x9fb2b8;
        air.env = 0.4;
        lampAt(0, -45.6, HIGH_CEILING - 1.1, 61.5, 0xf4fbff, 30, 18);
        lampAt(1, -45.6, HIGH_CEILING - 1.1, 70.5, 0xf4fbff, 30, 18);
        lampAt(2, -53, HIGH_CEILING - 1, 70, 0xfff3d8, 18, 14);
      } else if (r === 'night') {
        air.sun = 0;
        air.fill = 0.26;
        air.fillSky = 0x6a8cd8;
        air.fillGround = 0x101c34;
        air.env = 0.05;
        const near = [...COLUMNS.at].sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0];
        lampAt(0, near[0], 2.4, near[1], 0x5a7cff, 7, 8);
        // (one lamp for the two tanks along the walls: it stands at the one that the student is nearer to)
        if (p.x > -44.6 && p.z > 82.2) lampAt(1, -42.6, 2.9, 85.4, 0xffdca0, 3.2, 5);
        else lampAt(1, -48.2, 2.4, 87.2, 0x2f5fd0, 3.5, 6);
        lampAt(2, p.x, 3.8, p.z, 0x8fa8ff, 4, 8);
      } else if (r === 'tunnel') {
        air.sun = 0;
        air.fill = 0.6;
        air.fillSky = 0x8fd4f4;
        air.fillGround = 0x1c4c66;
        lampAt(0, p.x, p.y + 3.2, p.z, 0x9fdcff, 9, 10);
      } else {
        air.sun = 0;
        air.fill = 0.7;
        air.fillSky = 0x74bfe6;
        air.fillGround = 0x1c4860;
        air.env = 0.15;
        lampAt(0, WHALE.minX + 2.2, -2.4, clamp(p.z, 52, 82), 0x4fb0ea, 26, 17);
        lampAt(1, WHALE.maxX - 1.6, -2.4, clamp(p.z, 60, 80), 0xbfe4ff, 13, 11);
      }
      return air;
    },
    gauge() {
      if (room !== 'whale' && room !== 'tunnel') return null;
      // how far below the sea's surface (which lies 0.9 m under the quay) the floor under the student is
      const y = depthOf(view?.player ?? null);
      return y > 0.05 ? { label: 'Below sea level', value: `${y.toFixed(1)} m` } : null;
    },
    attach(g: Host) {
      host = g;
      look.renderer = h.ctx.renderer;
      canvas.addEventListener('pointerdown', down);
      canvas.addEventListener('pointerup', release);
      canvas.addEventListener('pointercancel', cancel);
    },
    update(dt: number, t: number, v: ViewInfo) {
      now = t;
      view = v;
      // the view goes back after a while, or as soon as the student walks off
      if (watching !== null && (t - watching > 8 || Math.hypot(v.player.x - CATWALK.feed.x, v.player.z - CATWALK.feed.z) > 2.2)) {
        watching = null;
        host?.setShot(null);
      }
      const eye = v.camera.position;
      const seenFrom = roomAt(eye.x, eye.y, eye.z);
      room = roomAt(v.player.x, v.player.y + 1, v.player.z);
      song.update(dt, t, host, room === 'whale' ? 1 : room === 'tunnel' ? 0.35 * smooth(60, 30, Math.abs(v.player.z - 57.6) * 3) : 0);
      const indoors = seenFrom !== 'outside';
      const light = indoors ? daylight(v.camera) : true;
      // deep inside, none of the outside can be seen; the shell stays for its shadow while there is sun indoors
      outside.visible = !indoors || light || shadows;
      for (const o of boards) o.visible = !indoors;
      dim.visible = !indoors;
      if (!interior.visible) return;
      tickWater(t);
      const peep = !indoors && eye.z < HALL.minZ && inPicture(v.camera, doorway);
      const [front, down] = [seenFrom === 'lobby' || peep, seenFrom === 'whale' || seenFrom === 'tunnel'];
      const up = seenFrom === 'gallery' || seenFrom === 'life' || seenFrom === 'night';
      upper.visible = front || up || seenFrom === 'tunnel';
      dim.visible = !indoors && !upper.visible;
      reef.object.visible = seenFrom === 'lobby' || (peep && tankThroughDoor(eye.x, eye.z)) || seenFrom === 'gallery' || seenFrom === 'life' || (seenFrom === 'tunnel' && eye.x > -71);
      reef.setAfar(peep && eye.z < HALL.minZ - AFAR);
      horses.object.visible = seenFrom === 'gallery' || (seenFrom === 'tunnel' && eye.x > -68);
      // the deep tank never shows together with the campus, whose flat sea would cut through it
      ocean.object.visible = !light && (seenFrom === 'gallery' || down || (seenFrom === 'lobby' && eye.x < -58));
      deep.visible = down || ocean.object.visible;
      sea.object.visible = down && !(seenFrom === 'tunnel' && eye.z > 72);
      jellies.object.visible = danger.object.visible = seenFrom === 'night' || (seenFrom === 'gallery' && eye.z > 70);
      for (const [tank, room3] of [[reef, taken.reef], [horses, taken.horses], [ocean, taken.ocean], [sea, taken.sea], [jellies, taken.jellies], [danger, taken.danger]] as const) if (tank.object.visible) tank.object.visible = inPicture(v.camera, room3);
      placed.object.visible = seenFrom === 'life' || (seenFrom === 'lobby' && eye.x > -50);
      display.object.visible = upper.visible && (seenFrom === 'life' || front);
      // (the lobby's side walls show from far back in the gallery and in the life-support room, through their doorways)
      if (wallPosters) wallPosters.visible = (front || seenFrom === 'gallery' || seenFrom === 'life') && hung.some((b) => inPicture(v.camera, b));

      since += dt;
      if (since > 0.4 || first) {
        setHealth(first);
        since = 0;
        first = false;
      }
      for (const k of tanks) if (k.object.visible) k.step(dt, t, v.player);
      if (display.object.visible) display.update(dt, t);
      if (feed.update(t)) {
        reef.feed(t);
        host?.sound('splash');
        host?.did('aqua-feed');
        host?.note('Feeding time', 'The fish come up to the splash and eat.');
      }
      if (placed.object.visible) placed.update(dt, t, v);
    },
    setQuality(q: Quality) {
      shadows = q.shadows;
      for (const k of tanks) k.setQuality(q);
      placed.setQuality(q);
    },
    dispose() {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', release);
      canvas.removeEventListener('pointercancel', cancel);
      look.renderer = null;
      song.stop();
      for (const k of tanks) k.dispose();
      display.dispose();
      placed.dispose();
      land.dispose();
      glowMat.dispose();
    },
  };
}

/** How far below the sea's surface somebody's feet are, for the gauge. */
function depthOf(p: THREE.Vector3 | null): number {
  if (!p) return 0;
  const y = tunnelFloor(p.x, p.z) ?? p.y;
  return -0.9 - Math.min(y, p.y + 0.2);
}
