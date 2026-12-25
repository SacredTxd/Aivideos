// The main building between the arrival plaza and the grounds: one tall room under a glass dome. The student walks in
// from the plaza and straight out at the back, past the giant pendulum. The west wing keeps what they have earned
// (the hall of honours) and the changing mirror; the east wing has the directory, a model of the grounds and the
// leaderboard; six scientists look down from the north wall.
//
// How it is drawn:
//   shell     the walls, the glass, the dome, the floor and the ceiling: seen from the plaza and the campus.
//   interior  everything in the room. From outside the panes are mirrors, so it shows only through the two doorways.
import * as THREE from 'three';
import type { Host, Quality, ViewInfo, Zone } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { canvasTex } from '../../core/textures';
import { rng } from '../../core/math';
import { makeGreen } from '../gate/green';
import { addBatches, makeBatches, placeExhibits, Plates, type HallCtx } from '../hall';
import { glowAtNight } from '../night';
import { buildDirectory } from './directory';
import { buildShell } from './front';
import { buildHonours, makeHonours } from './honours';
import { buildInside } from './inside';
import { ANCHORS, AREA, BOARDS, DIRECTORY, DOME, DOOR, ENTRANCE, GLASS, HOST, INNER, MEDALS, MID, MIRROR, MODEL, NAME, OUTER, PORTRAITS, SIGN } from './layout';
import { buildMarquee, makeMarquee } from './marquee';
import { buildMirrorCorner, makeMirror } from './mirror';
import { buildPortraits, SITTERS } from './portraits';

/** the polished floor: pale terrazzo, one tile of the picture is 2 m */
function terrazzo(): THREE.CanvasTexture {
  const t = canvasTex(512, 512, (c, w, h) => {
    const R = rng(1887);
    c.fillStyle = '#e9e4d8';
    c.fillRect(0, 0, w, h);
    const chips = ['#cfc6b4', '#b9b1a3', '#f7f3ea', '#d8b98f', '#9aa39f', '#c9a08a'];
    for (let i = 0; i < 1500; i++) {
      const [x, y, r] = [R() * w, R() * h, 1 + R() * 3.2];
      c.fillStyle = chips[Math.floor(R() * chips.length)];
      // each chip is drawn again across the edges, so that the picture repeats without a seam
      for (const dx of [-w, 0, w])
        for (const dy of [-h, 0, h]) {
          if (x + dx < -8 || x + dx > w + 8 || y + dy < -8 || y + dy > h + 8) continue;
          c.beginPath();
          c.ellipse(x + dx, y + dy, r, r * (0.5 + 0.4 * ((i * 7) % 10) * 0.1), i, 0, Math.PI * 2);
          c.fill();
        }
    }
    // thin brass strips where the slabs meet
    c.fillStyle = 'rgba(150,118,66,0.55)';
    c.fillRect(0, 0, w, 2);
    c.fillRect(0, 0, 2, h);
  });
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function buildMainHall(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'main';
  const shell = new THREE.Group();
  shell.name = 'main-shell';
  const interior = new THREE.Group();
  interior.name = 'main-interior';
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [];

  /* ---- shell ---- */
  // painted surfaces here are smooth plaster and enamel, and the panes can be looked through from inside
  const smooth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
  const clear = new THREE.MeshStandardMaterial({ color: 0xcfe4ea, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const polished = new THREE.MeshStandardMaterial({ map: terrazzo(), vertexColors: true, roughness: 0.34, metalness: 0.02, envMapIntensity: 0.6 });
  // the one-way panes and the dome mirror the plaza by day; at night the light inside shows through them
  const glow = h.mats.glass.clone();
  glow.emissive.set(0xffc27a);
  glow.emissiveMap = null;
  glowAtNight(glow, 0, 0.15);
  const out = { ...makeBatches(h.mats, 'main-shell'), paint: new Batch('main-shell-paint', smooth, { uvScale: 2.6 }), glass: new Batch('main-shell-glass', glow, { cast: false }) };
  const pane = new Batch('main-panes', clear, { cast: false, receive: false });
  const floor = new Batch('main-floor', polished, { cast: false, uvScale: 2 });
  const letters = new Plates('main-letters', 2048);
  buildShell(out, { lit: letters, pane, floor }, colliders);
  const panes = pane.build();
  const ground = floor.build();
  for (const mesh of [panes, ground]) if (mesh) shell.add(mesh);
  const lamplit = (mesh: THREE.Mesh | null, day: number, night: number, tint = 0xffffff): void => {
    if (!mesh) return;
    const m = mesh.material as THREE.MeshStandardMaterial;
    m.emissive.set(tint);
    m.emissiveMap = m.map;
    glowAtNight(m, day, night);
  };
  const name = letters.build();
  lamplit(name, 0, 1.5, 0xfff2d0);
  if (name) shell.add(name);

  /* ---- interior ---- */
  // (its timber and its lamps go in with the shell's: two draw calls fewer whenever a door is in view)
  const own = { ...makeBatches(h.mats, 'main', { cast: false }), paint: new Batch('main-paint', smooth, { cast: false }) };
  const inn = { ...own, timber: out.timber, lamp: out.lamp };
  const lit = new Plates('main-lit', 2048);
  const green = makeGreen(h, inn, 'main', colliders, [], 20261225, false);
  buildInside(green.kit, inn, lit, colliders);
  buildPortraits(inn, colliders);
  buildHonours(inn);
  buildMarquee(inn);
  buildMirrorCorner(inn, lit, colliders);
  buildDirectory(inn, lit, colliders);
  const placed = placeExhibits('main', ANCHORS, h, inn, colliders);
  const room = new THREE.Group();
  room.name = 'main-room';
  addBatches(own, room);
  addBatches(out, shell);
  // (the slats of the canopy hang under its roof, which throws the shadow)
  for (const o of shell.children) if (o.name === 'main-shell-timber') o.castShadow = false;
  green.into(room);
  // boards with a light of their own, by day and by night
  const boards = lit.build();
  lamplit(boards, 0.22, 0.55);
  if (boards) room.add(boards);
  lamplit((room.children.find((o) => o.name === 'main-plates') as THREE.Mesh | undefined) ?? null, 0.1, 0.22);
  const loose = room.children.find((o) => o.name === 'main-leaf-cards');
  const honours = makeHonours();
  const marquee = makeMarquee();
  // the glass shows this building and the student, nothing else
  const mirror = makeMirror(() => (object.parent ? [object, ...object.parent.children.filter((o) => o.name === 'dynamic')] : [object]));
  room.add(honours.object, marquee.object, mirror.object, placed.object);
  interior.add(room);

  let shadows = h.ctx.quality.shadows;
  let host: Host | null = null;
  let wait = 0;
  let wing = false;
  let lifted = false;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const indoors = (c: THREE.Vector3): boolean => c.x > OUTER.minX && c.x < OUTER.maxX && c.z > OUTER.minZ && c.z < GLASS.z;
  const refresh = (): void => {
    if (host) honours.show(host);
  };
  return {
    id: 'main',
    name: NAME,
    object,
    shell,
    interior,
    colliders,
    inside: [AREA],
    // what can be seen through: the wall of glass with the front doors in it, and the back door
    solids: [
      {
        minX: OUTER.minX,
        maxX: OUTER.maxX,
        minZ: OUTER.minZ,
        maxZ: OUTER.maxZ,
        height: OUTER.height,
        doors: [
          { ax: GLASS.from - 2.1, az: OUTER.maxZ, bx: GLASS.to + 2.1, bz: OUTER.maxZ },
          { ax: DOOR.from, az: OUTER.minZ, bx: DOOR.to, bz: OUTER.minZ },
        ],
      },
    ],
    shellWithin: 150,
    showWithin: 24,
    campus: 'lean',
    // from the two wings the back door is seen edge-on: the halls beyond it are open to view, but not what is inside them
    get othersWithin() {
      return wing ? 5 : undefined;
    },
    entrance: ENTRANCE,
    // outside, over the front doors
    nameAt: { x: MID, y: DOOR.height + 0.5, z: OUTER.maxZ + 1 },
    rigs: placed.rigs,
    shots: placed.shots,
    // the lamps under the canopy and over the back door light the ground before them at night
    posts: [V(MID, 4.3, OUTER.maxZ + 1.4), V(MID, DOOR.height + 0.3, OUTER.minZ - 2)],
    npcs: [
      {
        id: HOST.id,
        name: HOST.name,
        role: HOST.role,
        position: V(HOST.x, 0, HOST.z),
        yaw: HOST.yaw,
        look: { skin: 3, hair: 5, hairColour: 0, headwear: 0, glasses: 0, outfit: 0, topColour: 1, bottomColour: 0, adult: true, extras: ['lanyard'] },
      },
    ],
    interactables: [
      {
        id: 'main-mirror',
        kind: 'use',
        position: V(MIRROR.x, 0, MIRROR.z + 1.35),
        radius: 1.7,
        prompt: 'Change your look',
        onInteract() {
          host?.did('main-mirror');
          host?.open('designer');
        },
      },
      {
        id: 'main-honours',
        kind: 'use',
        position: V(MEDALS.x + 1.4, 0, MEDALS.z + 1.6),
        radius: 2.4,
        prompt: 'Look at your medals and stamps',
        onInteract() {
          if (!host) return;
          refresh();
          host.did('main-honours');
          host.sound('ping');
          const { medals, stamps, of } = honours.count;
          host.note('Hall of honours', `${medals} ${medals === 1 ? 'medal' : 'medals'} on the wall, and ${stamps} of ${of} stamps on the board. An outline marks each place that is still empty.`);
        },
      },
      {
        id: 'main-directory',
        kind: 'use',
        position: V(MODEL.x - 1.5, 0, DIRECTORY.z - 0.4),
        radius: 1.9,
        prompt: 'Open the map',
        onInteract() {
          host?.did('main-directory');
          host?.open('map');
        },
      },
      {
        id: 'main-boards',
        kind: 'use',
        position: V(BOARDS.x, 0, INNER.maxZ - 1.3),
        radius: 1.6,
        prompt: 'Look at the leaderboard',
        onInteract: () => host?.open('boards'),
      },
      ...SITTERS.map((s, i) => ({
        id: `main-portrait-${s.id}`,
        kind: 'use' as const,
        position: V(PORTRAITS.xs[i], 0, PORTRAITS.z + 0.9),
        radius: 1.15,
        prompt: `Read about ${s.name}`,
        onInteract: () => host?.note(s.name, `${s.did} “${s.saying}” (${s.source})`),
      })),
    ],
    atmosphere(view: ViewInfo) {
      if (!indoors(view.player)) return null;
      return {
        fog: 0xdfe6ea,
        fogDensity: 0.003,
        sun: shadows ? 2.9 : 0.7,
        fill: 0.95,
        fillSky: 0xfff8ee,
        fillGround: 0xb0a898,
        exposure: 1.0,
        lamps: [
          { position: [MID, 7.0, DOME.z], colour: 0xfff0d6, intensity: 34, distance: 20 },
          { position: [MID - 10.9, 5.6, DOME.z - 0.2], colour: 0xffe9c8, intensity: 30, distance: 16 },
          { position: [MID + 10.9, 5.6, DOME.z - 0.2], colour: 0xffe9c8, intensity: 30, distance: 16 },
        ],
      };
    },
    attach(given: Host) {
      host = given;
      refresh();
    },
    update(dt: number, t: number, view: ViewInfo) {
      // the faint panes are for whoever looks out: from outside the one-way glass is all there is
      if (panes) panes.visible = interior.visible && indoors(view.camera.position);
      // whoever walks up to the hall of honours has the view lifted to the lit sign over it, until they stand before the boards
      if (host) {
        const see = indoors(view.player) && view.player.x > SIGN.x + 5 && view.player.x < MID - 1.5 && Math.sin(host.player.camYaw) > (lifted ? 0.6 : 0.75);
        if (see !== lifted) host.player.tilt = see ? 0.02 : null;
        lifted = see;
      }
      if (!interior.visible) return;
      wing = Math.abs(view.camera.position.x - MID) > (wing ? 7 : 8);
      // the medals and the mirror hang round the corner from both doors, so nobody outside can see them, and the
      // loose leaves on the clipped bushes are too small to be missed from there
      const p = view.player;
      const near = p.x > AREA.minX && p.x < AREA.maxX && p.z > AREA.minZ - 1.5 && p.z < AREA.maxZ + 1.5;
      honours.object.visible = mirror.object.visible = near;
      // (the lit sign over the boards does show through the front doors)
      marquee.update(t, h.ctx.reducedMotion);
      if (loose) loose.visible = near;
      placed.update(dt, t, view);
      mirror.update(view);
      // what has been earned since the student was last here
      wait -= dt;
      if (wait <= 0) {
        wait = 1;
        refresh();
      }
    },
    setQuality(q: Quality) {
      shadows = q.shadows;
      green.setQuality(q);
      placed.setQuality(q);
      mirror.setQuality(q);
    },
    dispose() {
      placed.dispose();
      honours.dispose();
      marquee.dispose();
      mirror.dispose();
      for (const m of [smooth, clear, polished, glow]) m.dispose();
      polished.map?.dispose();
    },
  };
}
