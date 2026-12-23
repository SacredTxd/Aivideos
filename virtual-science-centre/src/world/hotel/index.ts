// The Infinity Hotel: a garden court with a fountain, a white hotel of three floors with its name in lights, and its
// ground floor to walk into. The student's own bed for the night is here, and Hilbert's endless corridor.
//
// What is drawn when: the hotel's walls, roof and court (the shell) while the student is within sight of them; the
// rooms only while the student or the camera is indoors, or while the door and the open windows of the front can be
// looked into from the court.
import * as THREE from 'three';
import { clamp } from '../../core/math';
import type { Atmosphere, Door, Host, Lamp, Quality, ViewInfo, Zone } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { addBatches, boundary, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { NIGHT } from '../night';
import { buildInside } from './inside';
import { ANCHORS, AREA, AXIS, BED, ENTRANCE, FOUNTAIN, FRONT, GAP, HOTEL, LOBBY, MANAGER, NAME, ROOMS, WINDOWS } from './layout';
import { buildOutlook, buildOutside } from './outside';
import { LOOK_IN, plaster, warmFromOutside } from './parts';

/** from further than this in front of the arcade the rooms are not drawn */
const GLIMPSE = 26;
const GLIMPSE_LOW = 13;

export function buildHotel(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'hotel';
  const shell = new THREE.Group();
  shell.name = 'hotel-shell';
  const interior = new THREE.Group();
  interior.name = 'hotel-interior';
  // the rooms, apart from what the world itself adds to the interior (the night manager, the rings)
  const indoor = new THREE.Group();
  indoor.name = 'hotel-indoor';
  object.add(shell, interior);
  interior.add(indoor);
  const colliders: THREE.BufferGeometry[] = [...boundary(AREA, [GAP])];

  // the hotel's own pale plaster takes the place of the campus's paint, indoors and out
  const lime = plaster();
  const out = { ...makeBatches(h.mats, 'hotel-shell'), paint: new Batch('hotel-shell-paint', lime, { uvScale: 2.6 }) };
  const outside = buildOutside(h, out, colliders);
  addBatches(out, shell);
  shell.add(outside.group);

  const warm = warmFromOutside(plaster());
  const inn = { ...makeBatches(h.mats, 'hotel', { cast: false }), paint: new Batch('hotel-paint', warm, { uvScale: 2.6, cast: false }) };
  const inside = buildInside(h, inn, colliders);
  const placed = placeExhibits('hotel', ANCHORS, h, inn, colliders);
  addBatches(inn, indoor);
  for (const m of inside.meshes) indoor.add(m);
  indoor.add(placed.object, inside.rear);
  const outlook = buildOutlook(h);
  interior.add(outlook.group);

  /* ---- what is drawn when ---- */
  const H = HOTEL;
  const indoors = (p: THREE.Vector3): boolean => p.x > FRONT.face && p.x < H.maxX + 0.4 && p.z > H.minZ - 0.4 && p.z < H.maxZ + 0.4 && p.y < 9.2;
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4();
  const front = new THREE.Box3(new THREE.Vector3(FRONT.face, 0, WINDOWS[0].from), new THREE.Vector3(H.minX, H.door.height, WINDOWS[5].to));
  const frontOnScreen = (camera: THREE.PerspectiveCamera): boolean => {
    camera.updateMatrixWorld();
    return frustum.setFromProjectionMatrix(matrix.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix)).intersectsBox(front);
  };
  /** Can the camera look out through the front? From the back rooms only along a line through their own arch and the lobby. */
  const looksOut = (view: ViewInfo): boolean => {
    const eye = view.camera.position;
    if (!frontOnScreen(view.camera)) return false;
    if (eye.x <= ROOMS.mattress.minX) return true;
    // no station of the back rooms has the front in its picture
    if (view.fixed) return false;
    const arch = eye.z > ROOMS.mattress.minZ ? LOBBY.mattressArch : eye.z < ROOMS.service.maxZ ? LOBBY.serviceArch : LOBBY.corridor;
    const k = (eye.x - LOBBY.minX) / (eye.x - LOBBY.maxX);
    return eye.z + (arch.to - eye.z) * k > LOBBY.minZ && eye.z + (arch.from - eye.z) * k < LOBBY.maxZ;
  };
  const doors: Door[] = [H.door, ...WINDOWS].map((o) => ({ ax: FRONT.face, az: o.from, bx: FRONT.face, bz: o.to }));
  let shadows = h.ctx.quality.shadows;
  let low = h.ctx.quality.name === 'low';
  let glimpse = h.ctx.quality.name === 'low' ? GLIMPSE_LOW : GLIMPSE;
  const air: Partial<Atmosphere> = {};
  /** the lamps of each room: the one the student is in, and the lobby's, which shines in through its doorway */
  const LOBBY_LAMP: [number, number, number] = [94.7, 6.1, AXIS];
  const CORRIDOR_LAMP: [number, number, number] = [103.2, 3.4, AXIS];
  const lampOf = (p: THREE.Vector3): [number, number, number] => {
    const R = ROOMS;
    if (p.x < R.guest.maxX && p.z < R.guest.maxZ) return [94.8, 3.7, 36.4];
    if (p.x < R.lounge.maxX && p.z > R.lounge.minZ) return [96, 3.7, 57];
    if (p.x > R.service.minX && p.z < R.service.maxZ) return [p.x < 107 ? 104.6 : 109.4, 3.7, 38.6];
    if (p.x > R.mattress.minX && p.z > 49.6) return [107, 3.8, 56.6];
    return [97.2, 3.6, 49.4];
  };
  /** The court at night: the lobby's lamp, which shows the rooms behind the door and the windows, and the nearest lamp-post on either side. */
  const sides = [-1, 1].map((s) => outside.posts.filter((o) => Math.sign(o.z - AXIS) === s));
  const evening = (p: THREE.Vector3): Lamp[] => [
    { position: [95.2, 4.8, AXIS], colour: 0xffd9a8, intensity: 42 * NIGHT.value, distance: 16 },
    ...sides.map((posts): Lamp => {
      const [a, b] = posts.map((o) => ({ o, d: Math.hypot(o.x - p.x, o.z - p.z) })).sort((m, n) => m.d - n.d);
      // the light has gone from one post before it stands at the next
      return { position: [a.o.x, a.o.y, a.o.z], colour: 0xffd9a0, intensity: 26 * NIGHT.value * clamp((b.d - a.d) / 2, 0, 1), distance: 17 };
    }),
  ];
  /** the student is in the rooms, not in the court */
  let inRooms = false;
  let host: Host | null = null;

  return {
    id: 'hotel',
    name: NAME,
    object,
    shell,
    shellWithin: 120,
    interior,
    showWithin: 30,
    colliders,
    inside: [AREA],
    solids: [{ minX: FRONT.face, maxX: H.maxX + H.wall, minZ: H.minZ - H.wall, maxZ: H.maxZ + H.wall, height: 12, doors }],
    // (at low quality a plain stand-in is drawn in its place, for a phone's sake)
    // from the rooms the campus can only be seen through the front door and the windows, far off over the plaza,
    // and nothing at all of what is inside the buildings on either side
    get othersWithin() {
      return inRooms ? 3 : low ? 6 : 18;
    },
    campus: (view: ViewInfo) => (indoors(view.camera.position) && (low || !looksOut(view)) ? 'hidden' : 'far'),
    bed: { ...BED.wake },
    entrance: ENTRANCE,
    rigs: placed.rigs,
    shots: placed.shots,
    npcs: [
      {
        id: MANAGER.id,
        name: MANAGER.name,
        role: MANAGER.role,
        position: new THREE.Vector3(MANAGER.x, 0, MANAGER.z),
        yaw: MANAGER.yaw,
        look: { skin: 3, hair: 1, hairColour: 0, headwear: 0, glasses: 1, outfit: 0, topColour: 5, bottomColour: 0, adult: true, extras: ['lanyard'] },
      },
    ],
    posts: outside.posts,
    interactables: [
      {
        id: 'hotel-sleep',
        kind: 'use',
        position: new THREE.Vector3(BED.x - 0.5, 0.6, BED.z),
        radius: 2.7,
        prompt: 'Go to bed',
        onInteract: () => {
          if (host?.sleep()) host.sound('click');
        },
      },
    ],
    attach(game: Host) {
      host = game;
    },
    atmosphere(view: ViewInfo) {
      const p = view.player;
      if (!indoors(p)) return NIGHT.value > 0.01 && p.x < FRONT.face && FRONT.face - p.x < glimpse ? { lamps: evening(p) } : null;
      // warm lamps under a closed roof; with no shadows to stop it the sun is turned down
      air.sun = shadows ? 2.4 : 0.5;
      air.fill = shadows ? 0.92 : 1.0;
      air.fillSky = 0xfff2df;
      air.fillGround = 0xc4ab92;
      air.fogDensity = 0.002;
      air.env = 0.55 - 0.25 * NIGHT.value;
      air.lamps = [
        { position: lampOf(p), colour: 0xffe0b4, intensity: 22, distance: 15 },
        { position: LOBBY_LAMP, colour: 0xffe2ba, intensity: 34, distance: 17 },
        { position: CORRIDOR_LAMP, colour: 0xffe2ba, intensity: 14, distance: 11 },
      ];
      return air;
    },
    update(dt: number, t: number, view: ViewInfo) {
      const p = view.player;
      const eye = view.camera.position;
      inRooms = indoors(p);
      if (shell.visible) outside.update(t, Math.hypot(p.x - FOUNTAIN.x, p.z - FOUNTAIN.z) < 24 && !(indoors(eye) && !looksOut(view)));
      const inIt = indoors(p) || indoors(eye);
      /** how much of the way the camera looks is towards the front, 1 for straight at it */
      const eastward = -view.camera.matrixWorld.elements[8];
      indoor.visible = interior.visible && (inIt || (eye.x < FRONT.face && FRONT.face - p.x < glimpse && frontOnScreen(view.camera) && (!low || eastward > 0.72)));
      // while the rooms are not drawn, a lit pane stands behind each opening of the front
      outside.panes.visible = !indoor.visible;
      const look = inRooms ? 0 : (p.x < AREA.minX ? 0.3 : 0.06) * NIGHT.value;
      LOOK_IN.value += (look - LOOK_IN.value) * (1 - Math.exp(-dt * 5));
      if (!interior.visible) return;
      outlook.show(low && indoors(eye) && looksOut(view));
      // the furniture at the back cannot be made out through the lobby's arches from the court
      inside.rear.visible = eye.x > LOBBY.maxX || (inIt && eastward > -0.35);
      // the exhibits' moving parts cannot be made out from the court
      placed.object.visible = inIt || FRONT.face - p.x < 4;
      if (indoor.visible && placed.object.visible) placed.update(dt, t, view);
    },
    setQuality(q: Quality) {
      shadows = q.shadows;
      low = q.name === 'low';
      glimpse = q.name === 'low' ? GLIMPSE_LOW : GLIMPSE;
      placed.setQuality(q);
    },
    dispose() {
      outside.dispose();
      outlook.dispose();
      inside.dispose();
      placed.dispose();
      for (const m of [lime, warm]) {
        m.map?.dispose();
        m.normalMap?.dispose();
        m.dispose();
      }
    },
  };
}
