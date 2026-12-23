// The Power station: a switchyard open to the sky, then a brick turbine hall with one steam turbine and
// generator set turning slowly, its casing cut away. Station 6 stands in the yard, stations 1 to 5 round the
// visitors' floor of the hall and station 7 in the hall's shielded corner.
//
// How it is drawn without anything popping:
//   shell     far: the shed, its roof, the chimney, the pylons and the ground: four draw calls, drawn from
//             170 m, so the chimney is a landmark from the concourse and the campus.
//             kit: the yard's transformers, fence, wires and lettering. Small things: hidden beyond 75 m.
//   interior  yard: the model grid (station 6) on its bench. Drawn while the camera is outdoors, or indoors
//             with the door on the screen.
//             indoor: the hall's frame, crane, turbine set, desk, shielded corner and exhibits. The windows are
//             mirrored glass, so from outside the inside is seen only through the door: it is drawn while the
//             camera is indoors or the door is on the screen.
//   campus    its garden, playground and exhibits are left out while the camera is inside the hall. The only way
//             to see out is the door in the south wall, which looks down the yard to the gap and the concourse;
//             the campus's own parts are more than 100 m off to the south-west, behind its hedge and the entrance building.
import * as THREE from 'three';
import { merge } from '../../core/geo';
import type { Atmosphere, Quality, ViewInfo, Zone } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { hallChallengePost } from '../campus/playground/challenge';
import { addBatches, boundary, makeBatches, placeExhibits, Plates, type Batches, type HallCtx } from '../hall';
import { buildOutside } from './building';
import { buildDesk } from './desk';
import { buildInside, rotorGeometry } from './inside';
import { ANCHORS, AREA, CHALLENGE, ENGINEER, ENTRANCE, GAP, HALL, NAME, TURBINE } from './layout';

/** Is the exhibit now being built (the batch has been moved to its anchor) out in the yard? */
const outdoors = (xf: THREE.Matrix4 | null): boolean => !!xf && xf.elements[14] > HALL.maxZ;

/** A batch that hands each piece on to one of two others: `yard` for an exhibit in the switchyard, `hall` for one indoors. */
class Routed extends Batch {
  constructor(private hall: Batch, private yard: Batch) {
    super('routed', hall.material);
  }
  override add(...args: Parameters<Batch['add']>): this {
    const to = outdoors(this.xf) ? this.yard : this.hall;
    to.xf = this.xf;
    to.add(...args);
    to.xf = null;
    return this;
  }
}
class RoutedPlates extends Plates {
  constructor(private hall: Plates, private yard: Plates) {
    super('routed', 8);
  }
  override add(...args: Parameters<Plates['add']>): void {
    const to = outdoors(this.xf) ? this.yard : this.hall;
    to.xf = this.xf;
    to.add(...args);
    to.xf = null;
  }
}

/** beyond this distance from the ground's edge the yard's small things are not drawn */
const KIT_WITHIN = 75;

export function buildPowerHall(h: HallCtx): Zone {
  const A = AREA;
  const object = new THREE.Group();
  object.name = 'power';
  const shell = new THREE.Group();
  shell.name = 'power-shell';
  const kitGroup = new THREE.Group();
  kitGroup.name = 'power-kit';
  const interior = new THREE.Group();
  interior.name = 'power-interior';
  const indoor = new THREE.Group();
  indoor.name = 'power-indoor';
  const yard = new THREE.Group();
  yard.name = 'power-yard';
  object.add(shell, interior);
  shell.add(kitGroup);
  interior.add(indoor, yard);
  const colliders: THREE.BufferGeometry[] = [...boundary(A, [GAP])];
  const detail = h.ctx.quality.name !== 'low';

  /* ---- shell: the shed, the chimney and the switchyard ---- */
  const far = makeBatches(h.mats, 'power-far');
  const kit = makeBatches(h.mats, 'power-kit');
  const outside = buildOutside(far, kit);
  colliders.push(...outside.colliders);
  addBatches(far, shell);
  addBatches(kit, kitGroup);
  // thin wires and fence rails are not worth a second drawing for their shadows
  const kitSteel = kitGroup.getObjectByName('power-kit-steel');
  if (kitSteel) kitSteel.castShadow = false;

  /* ---- interior: the hall's inside, and the yard's exhibit ---- */
  const inn = makeBatches(h.mats, 'power', { cast: false });
  const out = makeBatches(h.mats, 'power-yard', { cast: false });
  const inside = buildInside(inn);
  colliders.push(...inside.colliders);
  const desk = buildDesk(inn, colliders);
  indoor.add(desk.object);
  hallChallengePost(inn.paint, colliders, CHALLENGE);
  const routed: Batches = {
    stone: new Routed(inn.stone, out.stone),
    timber: new Routed(inn.timber, out.timber),
    steel: new Routed(inn.steel, out.steel),
    paint: new Routed(inn.paint, out.paint),
    glass: new Routed(inn.glass, out.glass),
    slabs: new Routed(inn.slabs, out.slabs),
    pavers: new Routed(inn.pavers, out.pavers),
    lamp: new Routed(inn.lamp, out.lamp),
    plates: new RoutedPlates(inn.plates, out.plates),
  };
  const placed = placeExhibits('power', ANCHORS, h, routed, colliders);
  addBatches(inn, indoor);
  addBatches(out, yard);
  // the moving parts of each exhibit go the same way as its fixed parts
  const hallParts = new THREE.Group();
  hallParts.name = 'power-hall-exhibits';
  const yardParts = new THREE.Group();
  yardParts.name = 'power-yard-exhibits';
  indoor.add(hallParts);
  yard.add(yardParts);
  for (const part of [...placed.object.children]) (part.position.z > HALL.maxZ ? yardParts : hallParts).add(part);

  // two materials of the hall's own: the lamps' glow and the turbine's polished rotor
  const lit = new THREE.MeshBasicMaterial({ color: 0xfff3dc, toneMapped: false });
  const lamps = new THREE.Mesh(merge(inside.glow), lit);
  lamps.name = 'power-lamps';
  const polished = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.7, envMapIntensity: 0.9 });
  const rotor = new THREE.Mesh(rotorGeometry(detail), polished);
  rotor.name = 'power-rotor';
  rotor.position.set(TURBINE.x, TURBINE.shaft, TURBINE.z);
  indoor.add(lamps, rotor);

  /* ---- what is drawn when ---- */
  const frustum = new THREE.Frustum();
  const m = new THREE.Matrix4();
  const box = new THREE.Box3();
  /** Is the camera inside the hall's walls? */
  const indoors = (c: THREE.Vector3): boolean => c.x > HALL.minX && c.x < HALL.maxX && c.z > HALL.minZ && c.z < HALL.maxZ - 0.2 && c.y < HALL.ridge;
  /** Is the door in the south wall on the screen? */
  const doorOnScreen = (cam: THREE.PerspectiveCamera): boolean => {
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(m.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix));
    box.min.set(HALL.door.from, 0, HALL.maxZ - 0.6);
    box.max.set(HALL.door.to, HALL.door.height, HALL.maxZ + 0.1);
    return frustum.intersectsBox(box);
  };
  /** How far a point is from the ground's edge, in metres (0 inside it). */
  const away = (p: THREE.Vector3): number => Math.hypot(Math.max(A.minX - p.x, 0, p.x - A.maxX), Math.max(A.minZ - p.z, 0, p.z - A.maxZ));

  let shadows = h.ctx.quality.shadows;
  let spin = 0;
  const lampAt = new THREE.Vector3(91.5, 8.5, -80);
  const air: Partial<Atmosphere> = {};

  return {
    id: 'power',
    name: NAME,
    object,
    shell,
    interior,
    colliders,
    inside: [A],
    // the turbine hall: its windows are mirrored glass, so the doorway in the south wall is the only way to see in or out
    solids: [{ minX: HALL.minX, maxX: HALL.maxX, minZ: HALL.minZ, maxZ: HALL.maxZ, height: HALL.eave, doors: [{ ax: HALL.door.from, az: HALL.maxZ, bx: HALL.door.to, bz: HALL.maxZ }] }],
    shellWithin: 170,
    showWithin: 36,
    campus(view: ViewInfo) {
      // thinned out while the camera is inside the hall's walls (see the note at the top of this file)
      return indoors(view.camera.position) ? 'far' : 'full';
    },
    entrance: ENTRANCE,
    rigs: { ...placed.rigs, [CHALLENGE.id]: desk.rig },
    shots: placed.shots,
    minigames: [{ id: CHALLENGE.id, position: new THREE.Vector3(CHALLENGE.x, 0, CHALLENGE.z) }],
    npcs: [
      {
        id: ENGINEER.id,
        name: ENGINEER.name,
        role: ENGINEER.role,
        position: new THREE.Vector3(ENGINEER.x, 0, ENGINEER.z),
        yaw: ENGINEER.yaw,
        look: { skin: 3, hair: 0, hairColour: 0, headwear: 0, glasses: 0, outfit: 0, topColour: 4, bottomColour: 1, adult: true, extras: ['lanyard', 'moustache'] },
      },
    ],
    atmosphere(view: ViewInfo) {
      const p = view.player;
      if (!(p.x > HALL.minX && p.x < HALL.maxX && p.z > HALL.minZ && p.z < HALL.maxZ - 0.6)) return null;
      // one lamp stays over the student; two more hang over the turbine set and the visitors' floor
      lampAt.x = p.x;
      lampAt.z = p.z;
      air.fog = 0xd9dde0;
      air.background = 0xc9d3dc;
      air.fogDensity = 0.003;
      // with no shadows the sun would shine straight through the roof, so it is turned down instead
      air.sun = shadows ? 3.2 : 0.8;
      air.fill = shadows ? 1.0 : 1.3;
      air.fillSky = 0xf2f1ea;
      air.fillGround = 0x9aa1a8;
      air.exposure = 1.04;
      air.lamps = [
        { position: [lampAt.x, lampAt.y, lampAt.z], colour: 0xfff1dc, intensity: 36, distance: 28 },
        { position: [TURBINE.x, 9, TURBINE.z - 2], colour: 0xfff1dc, intensity: 62, distance: 42 },
        { position: [TURBINE.x, 9, -74], colour: 0xfff1dc, intensity: 58, distance: 42 },
      ];
      return air;
    },
    update(dt: number, t: number, view: ViewInfo) {
      kitGroup.visible = away(view.player) < KIT_WITHIN;
      if (interior.visible) {
        const cam = view.camera;
        const camIn = indoors(cam.position);
        const door = doorOnScreen(cam);
        // (the doorway is in the south wall: from north of it the inside cannot be seen from outdoors)
        indoor.visible = camIn || (door && cam.position.z > HALL.maxZ - 0.5);
        yard.visible = !camIn || door;
        if (indoor.visible) {
          // the set turns slowly so the wheels can be watched; it stands still for reduced motion
          if (!h.ctx.reducedMotion) spin += dt * 0.55;
          rotor.rotation.x = spin;
        }
      }
      placed.update(dt, t, view);
    },
    setQuality(q: Quality) {
      shadows = q.shadows;
      placed.setQuality(q);
    },
    dispose() {
      placed.dispose();
      desk.dispose();
      lit.dispose();
      polished.dispose();
      lamps.geometry.dispose();
      rotor.geometry.dispose();
    },
  };
}
