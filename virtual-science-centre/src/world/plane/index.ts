// The Aviation hangar: a passenger jet parked nose to the door, with airstairs up to a cabin the student walks
// through. Six stations stand in bays along the cabin, one in the galley and two on the hangar floor.
//
// How it is drawn without anything popping:
//   shell     the hangar, the apron, the screen of trees and the outside of the jet. Always drawn: the campus
//             looks in at them.
//   interior  the cabin's room, the exhibits on the hangar floor and the engineer. The world draws it while
//             the student is in the grounds or within 40 m of them; from further off the trees hide the door.
//             From outside the hangar the hall's own part of it is drawn only while the way in is on screen.
//   bays      the cabin's seats and its exhibits. The jet's windows are dark from outside and the airstairs
//             are covered at the top, so the bays can only be seen from inside the cabin or looking up the
//             airstairs: they are drawn only then.
//   campus    its garden, playground, exhibits and flowers are left out while the camera is inside the hangar.
//             Nothing shows the change: the door is shut across the jet's nose and open only at its south end,
//             and a screen of tall trees lines the front of the grounds with one gap, at the promenade. Every
//             line of sight from inside the hangar that passes the door and that gap runs north-west, clear
//             of the garden and the playground, and the trees stand taller than any line over them.
import * as THREE from 'three';
import type { Atmosphere, Quality, ViewInfo, Zone } from '../../core/types';
import { merge } from '../../core/geo';
import { Batch } from '../campus/base/kit';
import { addBatches, boundary, makeBatches, placeExhibits, Plates, type Batches, type HallCtx } from '../hall';
import { buildBays, buildCabin } from './cabin';
import { buildHangar } from './hangar';
import { buildJetExterior } from './jet';
import { ANCHORS, AREA, CABIN_FLOOR, ENGINEER, ENTRANCE, GATE, HANGAR, JET } from './layout';

/** Is the exhibit now being built (the batch has been moved to its anchor) up in the cabin? */
const aboard = (xf: THREE.Matrix4 | null): boolean => !!xf && xf.elements[13] > 1;

/** A batch that hands each piece on to one of two others: `high` for an exhibit in the cabin, `low` for one on the floor. */
class Routed extends Batch {
  constructor(private low: Batch, private high: Batch) {
    super('routed', low.material);
  }
  override add(...args: Parameters<Batch['add']>): this {
    const to = aboard(this.xf) ? this.high : this.low;
    to.xf = this.xf;
    to.add(...args);
    to.xf = null;
    return this;
  }
}
class RoutedPlates extends Plates {
  constructor(private low: Plates, private high: Plates) {
    super('routed', 8);
  }
  override add(...args: Parameters<Plates['add']>): void {
    const to = aboard(this.xf) ? this.high : this.low;
    to.xf = this.xf;
    to.add(...args);
    to.xf = null;
  }
}

/** Is this point inside the jet's cabin? `grow` widens the test, in metres. */
function inCabin(p: THREE.Vector3, grow = 0): boolean {
  const X = p.x - JET.x;
  const Z = p.z - JET.z;
  const y = p.y - JET.cy;
  return X > JET.cabinStart - grow && X < JET.cabinEnd + grow && Z * Z + y * y < (2.5 + grow) ** 2;
}

export function buildPlaneHall(h: HallCtx): Zone {
  const A = AREA;
  const object = new THREE.Group();
  object.name = 'plane';
  const shell = new THREE.Group();
  shell.name = 'plane-shell';
  const interior = new THREE.Group();
  interior.name = 'plane-interior';
  const bays = new THREE.Group();
  bays.name = 'plane-bays';
  // everything of the interior that is the hall's own (the world adds the student and the engineer beside it)
  const indoor = new THREE.Group();
  indoor.name = 'plane-indoor';
  object.add(shell, interior);
  interior.add(indoor);
  indoor.add(bays);
  const colliders: THREE.BufferGeometry[] = [...boundary(A, [{ side: 'w', from: GATE.from, to: GATE.to }])];
  const detail = h.ctx.quality.name !== 'low';

  // two materials of the hall's own: the jet's gloss paint, and lamps that glow
  const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.06, envMapIntensity: 0.9 });
  const lit = new THREE.MeshBasicMaterial({ color: 0xfff6e4, toneMapped: false });
  const glowMesh = (parts: THREE.BufferGeometry[], name: string): THREE.Mesh => {
    const mesh = new THREE.Mesh(merge(parts), lit);
    mesh.name = name;
    return mesh;
  };

  /* ---- shell: hangar, apron and the outside of the jet ---- */
  const out = makeBatches(h.mats, 'plane-shell');
  const skin = new Batch('plane-jet', gloss, { uvScale: 2, cast: false });
  const hangar = buildHangar(out, detail);
  const jet = buildJetExterior(skin, out.glass, out.steel, out.paint, detail);
  colliders.push(...hangar.colliders, ...jet.colliders);
  addBatches(out, shell);
  // The sun never reaches the hangar's floor: the roof and walls shade all of it. So only the building, the
  // door and the trees cast shadows; the jet, the steelwork and the crates indoors need not be drawn twice.
  for (const name of ['plane-shell-steel', 'plane-shell-timber']) {
    const mesh = shell.getObjectByName(name);
    if (mesh) mesh.castShadow = false;
  }
  const skinMesh = skin.build();
  if (skinMesh) shell.add(skinMesh);
  shell.add(glowMesh(hangar.glow, 'plane-lamps'));

  /* ---- interior: the cabin's room; bays: its furniture ---- */
  const inn = makeBatches(h.mats, 'plane', { cast: false });
  const bay = makeBatches(h.mats, 'plane-bays', { cast: false });
  const liner = new Batch('plane-lining', gloss, { cast: false, uvScale: 2 });
  const lockers = new Batch('plane-lockers', gloss, { cast: false, uvScale: 2 });
  const cabin = buildCabin(inn, liner);
  const seats = buildBays(bay, lockers);
  colliders.push(...cabin.colliders, ...seats.colliders);

  // exhibits in the cabin go with the bays, those on the hangar floor with the interior
  const routed: Batches = {
    stone: new Routed(inn.stone, bay.stone),
    timber: new Routed(inn.timber, bay.timber),
    steel: new Routed(inn.steel, bay.steel),
    paint: new Routed(inn.paint, bay.paint),
    glass: new Routed(inn.glass, bay.glass),
    slabs: new Routed(inn.slabs, bay.slabs),
    pavers: new Routed(inn.pavers, bay.pavers),
    lamp: new Routed(inn.lamp, bay.lamp),
    plates: new RoutedPlates(inn.plates, bay.plates),
  };
  const placed = placeExhibits('plane', ANCHORS, h, routed, colliders);
  addBatches(inn, indoor);
  addBatches(bay, bays);
  for (const [batch, into] of [
    [liner, indoor],
    [lockers, bays],
  ] as const) {
    const mesh = batch.build();
    if (mesh) into.add(mesh);
  }
  indoor.add(glowMesh(cabin.glow, 'plane-cabin-lamps'));
  // the moving parts of each exhibit go the same way as its fixed parts
  const floorParts = new THREE.Group();
  floorParts.name = 'plane-floor-exhibits';
  indoor.add(floorParts);
  for (const part of [...placed.object.children]) (part.position.y > 1 ? bays : floorParts).add(part);

  /* ---- what is drawn when ---- */
  const frustum = new THREE.Frustum();
  const m = new THREE.Matrix4();
  const box = new THREE.Box3();
  const see = (cam: THREE.PerspectiveCamera) => {
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(m.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix));
  };
  /** Is the camera inside the hangar's walls? */
  const indoors = (c: THREE.Vector3): boolean => c.x > HANGAR.minX + 0.25 && c.x < HANGAR.maxX && c.z > HANGAR.minZ && c.z < HANGAR.maxZ;
  /** Is the way in, the open end of the hangar's door, on the screen? */
  const wayInOnScreen = (): boolean => {
    box.min.set(HANGAR.minX - 0.8, 0, HANGAR.openMinZ);
    box.max.set(HANGAR.minX + 0.3, HANGAR.doorHeight, HANGAR.doorMaxZ);
    return frustum.intersectsBox(box);
  };
  /** Can the camera look in through one of the jet's doors from outside? Only from on or beyond its airstairs. */
  const doorOnScreen = (cam: THREE.PerspectiveCamera): boolean => {
    const X = cam.position.x - JET.x;
    const Z = cam.position.z - JET.z;
    if (Z < 2.1 || Z > 24) return false;
    for (const d of JET.doors) {
      const xc = (d.from + d.to) / 2;
      if (Math.abs(X - xc) > 1.3 + Math.max(0, Z - JET.canopyEnd) * 0.62) continue;
      box.min.set(JET.x + d.from, CABIN_FLOOR, JET.z + 2.3);
      box.max.set(JET.x + d.to, CABIN_FLOOR + JET.doorHeight, JET.z + 2.7);
      if (frustum.intersectsBox(box)) return true;
    }
    return false;
  };

  let shadows = h.ctx.quality.shadows;
  const head = new THREE.Vector3();
  const lampAt = new THREE.Vector3(70, 9, 1);
  const air: Partial<Atmosphere> = {};

  return {
    id: 'plane',
    name: 'Aviation hangar',
    object,
    shell,
    interior,
    colliders,
    inside: [A],
    showWithin: 40,
    campus(view: ViewInfo) {
      // thinned out while the camera is inside the hangar's walls (see the note at the top of this file)
      return indoors(view.camera.position) ? 'far' : 'full';
    },
    entrance: ENTRANCE,
    rigs: placed.rigs,
    shots: placed.shots,
    npcs: [
      {
        id: ENGINEER.id,
        name: ENGINEER.name,
        role: ENGINEER.role,
        position: new THREE.Vector3(ENGINEER.x, 0, ENGINEER.z),
        yaw: ENGINEER.yaw,
        look: { skin: 3, hair: 5, hairColour: 0, headwear: 0, glasses: 1, outfit: 0, topColour: 1, bottomColour: 2, adult: true, extras: ['lanyard'] },
      },
    ],
    atmosphere(view: ViewInfo) {
      const p = view.player;
      if (p.x < HANGAR.minX + 0.5) return null;
      head.set(p.x, p.y + 1, p.z);
      const aboard = inCabin(head);
      // one lamp stays over the student; two more hang in the hangar and fade out on board
      lampAt.x = p.x;
      lampAt.z = p.z;
      lampAt.y += ((aboard ? CABIN_FLOOR + 2.25 : 9) - lampAt.y) * 0.08;
      air.fog = 0xd4dfe9;
      air.background = 0xc3d2e2;
      air.fogDensity = 0.003;
      // with no shadows the sun would shine straight through the roof, so it is turned down instead
      air.sun = shadows ? 3.4 : 0.9;
      air.fill = shadows ? 0.95 : 1.25;
      air.fillSky = 0xeef4fa;
      air.fillGround = 0x9aa1a8;
      air.exposure = 1.04;
      air.lamps = aboard
        ? [{ position: [lampAt.x, lampAt.y, JET.z], colour: 0xfff0d9, intensity: 7, distance: 11 }]
        : [
            { position: [lampAt.x, lampAt.y, lampAt.z], colour: 0xfff3e0, intensity: 38, distance: 30 },
            { position: [72, 11, 1], colour: 0xfff3e0, intensity: 60, distance: 44 },
            { position: [96, 11, 1], colour: 0xfff3e0, intensity: 60, distance: 44 },
          ];
      return air;
    },
    update(dt: number, t: number, view: ViewInfo) {
      if (interior.visible) {
        const cam = view.camera;
        head.set(view.player.x, view.player.y + 1, view.player.z);
        see(cam);
        // from outside the hangar its inside can be seen only through the way in
        indoor.visible = indoors(cam.position) || wayInOnScreen();
        bays.visible = indoor.visible && (inCabin(cam.position, 0.5) || inCabin(head, 0.5) || doorOnScreen(cam));
      }
      placed.update(dt, t, view);
    },
    setQuality(q: Quality) {
      shadows = q.shadows;
      placed.setQuality(q);
    },
    dispose() {
      placed.dispose();
      gloss.dispose();
      lit.dispose();
    },
  };
}
