// The arrival plaza, where every visit begins: a tram stop on a short street, a round place with a sundial, the arch
// over the way in, a kiosk with someone to say hello, and the wall of sizes along the north side. It is all under the
// open sky, so everything belongs to the shell. From here the ways lead west to the campus, east to the hotel and
// south to the camp.
import * as THREE from 'three';
import { clockText } from '../../game/clock';
import type { Host, Quality, ViewInfo, Zone } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { addBatches, boundary, makeBatches, Plates, placeExhibits, type HallCtx } from '../hall';
import { glowAtNight } from '../night';
import { sunAt } from '../daylight';
import { buildArch } from './arch';
import { makeGreen } from './green';
import { buildGround } from './ground';
import { buildKiosk, buildPlanBoard } from './kiosk';
import { ANCHORS, AREA, CAMP_GAP, ENTRANCE, GAP, HOST, HOTEL_GAP, NAME, PLAN, SUNDIAL } from './layout';
import { buildMural } from './mural';
import { buildFlags, buildPlanting } from './planting';
import { buildSundial } from './sundial';
import { READABLE, read } from './sundial.model';
import { buildShelter, buildTram, buildTunnel } from './tram';

export function buildGatePlaza(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'gate';
  const shell = new THREE.Group();
  shell.name = 'gate-shell';
  // nothing but the characters and markers the world adds: the whole plaza can be seen from outside it
  const interior = new THREE.Group();
  interior.name = 'gate-interior';
  object.add(shell, interior);
  const colliders: THREE.BufferGeometry[] = [...boundary(AREA, [GAP, HOTEL_GAP, CAMP_GAP])];
  const posts: THREE.Vector3[] = [];

  // painted metal here is smooth and clean, and panes of glass can be looked through
  const smooth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.05 });
  const clear = new THREE.MeshStandardMaterial({ color: 0xcfe8ec, transparent: true, opacity: 0.24, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const out = { ...makeBatches(h.mats, 'gate'), paint: new Batch('gate-paint', smooth) };
  const pane = new Batch('gate-panes', clear, { cast: false, receive: false });
  // letters that light up when it gets dark
  const lit = new Plates('gate-letters', 2048);
  const green = makeGreen(h, out, 'gate', colliders, posts, 20261224);

  buildGround(out, colliders);
  buildTram(out, colliders);
  buildShelter(out, pane, colliders);
  buildTunnel(out, green.kit, colliders);
  buildArch(out, lit, colliders);
  buildMural(out, colliders);
  buildKiosk(out, colliders);
  buildPlanBoard(out, colliders);
  buildPlanting(green.kit, out, colliders, posts);
  const flags = buildFlags(out, colliders, h.ctx);
  const sundial = buildSundial(out, colliders);
  const placed = placeExhibits('gate', ANCHORS, h, out, colliders);

  addBatches(out, shell);
  // the printed boards and the wall of sizes are lit a little at night, so that they can still be read
  const boards = shell.children.find((o) => o.name === 'gate-plates') as THREE.Mesh | undefined;
  const lamplit = (mesh: THREE.Mesh, night: number, tint: number): void => {
    const m = mesh.material as THREE.MeshStandardMaterial;
    m.emissive.set(tint);
    m.emissiveMap = m.map;
    glowAtNight(m, 0, night);
  };
  if (boards) lamplit(boards, 0.32, 0xffffff);
  green.into(shell);
  shell.add(flags.mesh, sundial.object);
  const panes = pane.build();
  if (panes) shell.add(panes);
  const letters = lit.build();
  if (letters) {
    lamplit(letters, 1.5, 0xfff2d0);
    shell.add(letters);
  }
  interior.add(placed.object);

  let host: Host | null = null;
  let deep = false;
  const sun = new THREE.Vector3();
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  return {
    id: 'gate',
    name: NAME,
    object,
    shell,
    interior,
    colliders,
    inside: [AREA],
    shellWithin: 60,
    // past the sundial the grass, the garden and the playground are too far off, behind the hedges, to be made out
    campus(view: ViewInfo) {
      const d = Math.hypot(view.player.x - 28, view.player.z - 24);
      deep = d > (deep ? 23.5 : 25.5);
      return deep ? 'far' : 'full';
    },
    entrance: ENTRANCE,
    rigs: placed.rigs,
    shots: placed.shots,
    posts,
    npcs: [
      {
        id: 'gate-host',
        name: 'Auntie Mei',
        role: 'Welcome desk',
        position: V(HOST.x, 0, HOST.z),
        yaw: HOST.yaw,
        look: { skin: 1, hair: 4, hairColour: 5, headwear: 0, glasses: 1, outfit: 0, topColour: 3, bottomColour: 0, adult: true, extras: ['lanyard'] },
      },
    ],
    interactables: [
      {
        id: 'gate-sundial',
        kind: 'use',
        position: V(SUNDIAL.x, 0, SUNDIAL.z + 2.5),
        radius: 2.1,
        prompt: 'Read the sundial',
        onInteract() {
          if (!host) return;
          const { minutes } = host.clock();
          host.did('gate-sundial');
          host.sound('ping');
          if (sunAt(minutes, sun).y < READABLE) host.note('Sundial', 'The Sun is too low to throw a shadow. Come back in daylight.');
          else host.note(`Sundial: about ${clockText(read(minutes))}`, 'Look for the shadow of the rod on the scale. It moves 15° in an hour, as the Earth turns.');
        },
      },
      {
        id: 'gate-plan',
        kind: 'use',
        position: V(PLAN.x + Math.sin(PLAN.yaw) * 0.6, 0, PLAN.z + Math.cos(PLAN.yaw) * 0.6),
        radius: 2.0,
        prompt: 'Look at the plan',
        onInteract: () => host?.open('map'),
      },
    ],
    attach(given: Host) {
      host = given;
    },
    update(dt: number, t: number, view: ViewInfo) {
      placed.update(dt, t, view);
      if (host && shell.visible) sundial.setTime(host.clock().minutes);
    },
    setQuality(q: Quality) {
      green.setQuality(q);
      placed.setQuality(q);
    },
    dispose() {
      placed.dispose();
      flags.dispose();
      sundial.dispose();
    },
  };
}
