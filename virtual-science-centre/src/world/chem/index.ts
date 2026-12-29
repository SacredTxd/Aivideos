// The Chemistry works: a court whose floor is a giant Periodic Table, a teaching laboratory, and a plant yard
// with a fractionating column. One connected place: the student walks in from the concourse, across the
// court, through the laboratory and out of its big doors into the yard.
//
// What is drawn when:
//   far      the laboratory's walls and roof, the column, the stack and the tanks: the landmark, drawn with the shell
//   nearby   everything else out of doors; hidden once the student is more than 70 m from the ground
//   court    the exhibits in the court; drawn while the student is south of the laboratory's north third
//   indoor   the laboratory's furniture and its exhibits; drawn while the student or the camera is in the
//            laboratory, or one of its two doors is on the screen from outside (the front door from within
//            60 m; the yard's doors from within 45 m, or 16 m at low quality: farther off the plant hides them)
//   yard     the exhibits in the yard; drawn from the laboratory, the yard and the avenue
import * as THREE from 'three';
import { merge } from '../../core/geo';
import type { Area, Atmosphere, Quality, ViewInfo, Zone } from '../../core/types';
import { Batch } from '../campus/base/kit';
import type { Materials } from '../campus/base/materials';
import { hallChallengePost } from '../campus/playground/challenge';
import { type Batches, type HallCtx, Plates, addBatches, placeExhibits } from '../hall';
import { AMMONIA_RIG, buildAmmonia } from './ammonia';
import { buildCourt } from './court';
import { buildLabInside, buildLabShell } from './lab';
import { ANCHORS, AREA, CHALLENGE, CHEMIST, ENTRANCE, LAB, NAME, PLANT_POST } from './layout';
import { hangInside, hangOutside } from './walls';
import { buildYard } from './yard';

type Where = 'court' | 'lab' | 'yard';

/** which of the three places a point lies in, by how far north it is */
const whereIs = (z: number): Where => (z > LAB.maxZ ? 'court' : z < LAB.minZ ? 'yard' : 'lab');
const _at = new THREE.Vector3();
const whereOf = (m: THREE.Matrix4 | null): Where => (m ? whereIs(_at.setFromMatrixPosition(m).z) : 'lab');

/** Batches like the hall kit's, with a plate picture of a chosen size. */
function makeSet(mats: Materials, name: string, cast: boolean, plates: number): Batches {
  return {
    stone: new Batch(`${name}-stone`, mats.stone, { uvScale: 2, cast }),
    timber: new Batch(`${name}-timber`, mats.timber, { uvScale: 1.2, cast }),
    steel: new Batch(`${name}-steel`, mats.steel, { uvScale: 2, cast }),
    paint: new Batch(`${name}-paint`, mats.paint, { uvScale: 2.6, cast }),
    glass: new Batch(`${name}-glass`, mats.glass, { cast: false }),
    slabs: new Batch(`${name}-slabs`, mats.slabs, { cast: false, uvScale: 2.4 }),
    pavers: new Batch(`${name}-pavers`, mats.pavers, { cast: false, uvScale: 1.92 }),
    lamp: new Batch(`${name}-lamp`, mats.lamp, { cast: false }),
    plates: new Plates(`${name}-plates`, plates),
  };
}

/** An exhibit's fixed parts go to the batches of the place its anchor stands in. */
class Routed extends Batch {
  constructor(private to: Record<Where, Batch>) {
    super('routed', to.lab.material);
  }
  override add(...args: Parameters<Batch['add']>): this {
    const b = this.to[whereOf(this.xf)];
    b.xf = this.xf;
    b.add(...args);
    b.xf = null;
    return this;
  }
}
class RoutedPlates extends Plates {
  constructor(private to: Record<Where, Plates>) {
    super('routed', 8);
  }
  override add(...args: Parameters<Plates['add']>): void {
    const p = this.to[whereOf(this.xf)];
    p.xf = this.xf;
    p.add(...args);
    p.xf = null;
  }
}

const group = (name: string): THREE.Group => {
  const g = new THREE.Group();
  g.name = name;
  return g;
};

/** how far a point is from a box on the ground; 0 inside it */
const away = (a: Area, p: THREE.Vector3): number => Math.hypot(Math.max(a.minX - p.x, 0, p.x - a.maxX), Math.max(a.minZ - p.z, 0, p.z - a.maxZ));

export function buildChemHall(h: HallCtx): Zone {
  const A = AREA;
  const quality = h.ctx.quality.name;
  const detail = quality !== 'low';
  const object = group('chem');
  const shell = group('chem-shell');
  const interior = group('chem-interior');
  const nearby = group('chem-nearby');
  const court = group('chem-court');
  const indoor = group('chem-indoor');
  const yard = group('chem-yard');
  object.add(shell, interior);
  shell.add(nearby);
  interior.add(court, indoor, yard);
  const colliders: THREE.BufferGeometry[] = [];

  // lamps that glow
  const lit = new THREE.MeshBasicMaterial({ color: 0xfff8ea, toneMapped: false });

  /* ---- out of doors: the landmark, and everything else ---- */
  const far = makeSet(h.mats, 'chem-far', true, 8);
  const near = makeSet(h.mats, 'chem-near', false, 1024);
  const paved = buildCourt(near, quality);
  colliders.push(...paved.colliders, ...buildLabShell(far, near), ...buildYard(far, near, detail));
  hangOutside(near);
  addBatches(far, shell);
  addBatches(near, nearby);
  nearby.add(paved.floor);

  /* ---- the laboratory's furniture, and the exhibits of all three places ---- */
  const sets: Record<Where, Batches> = {
    court: makeSet(h.mats, 'chem-court', false, 1024),
    lab: makeSet(h.mats, 'chem-lab', false, 2048),
    yard: makeSet(h.mats, 'chem-yard', false, 1024),
  };
  const inside = buildLabInside(sets.lab, detail);
  const walls = hangInside(sets.lab, quality);
  indoor.add(walls.mesh);
  colliders.push(...inside.colliders);
  hallChallengePost(sets.lab.paint, colliders, CHALLENGE);
  hallChallengePost(sets.yard.paint, colliders, PLANT_POST);
  const ammonia = buildAmmonia(sets.yard, colliders);
  yard.add(ammonia.object);
  const route = (key: 'stone' | 'timber' | 'steel' | 'paint' | 'glass' | 'slabs' | 'pavers' | 'lamp') => new Routed({ court: sets.court[key], lab: sets.lab[key], yard: sets.yard[key] });
  const routed: Batches = {
    stone: route('stone'),
    timber: route('timber'),
    steel: route('steel'),
    paint: route('paint'),
    glass: route('glass'),
    slabs: route('slabs'),
    pavers: route('pavers'),
    lamp: route('lamp'),
    plates: new RoutedPlates({ court: sets.court.plates, lab: sets.lab.plates, yard: sets.yard.plates }),
  };
  const placed = placeExhibits('chem', ANCHORS, h, routed, colliders);
  const places: Record<Where, THREE.Group> = { court, lab: indoor, yard };
  for (const key of ['court', 'lab', 'yard'] as const) addBatches(sets[key], places[key]);
  const lamps = new THREE.Mesh(merge(inside.glow), lit);
  lamps.name = 'chem-lamps';
  indoor.add(lamps);
  // while the inside is left out, a plain floor and a screen across the middle keep the grass and the sky from showing through the doors
  const bare = new THREE.Mesh(
    merge([
      new THREE.PlaneGeometry(LAB.maxX - LAB.minX, LAB.maxZ - LAB.minZ).rotateX(-Math.PI / 2).translate((LAB.minX + LAB.maxX) / 2, 0.012, (LAB.minZ + LAB.maxZ) / 2),
      new THREE.PlaneGeometry(LAB.maxX - LAB.minX, LAB.height).translate((LAB.minX + LAB.maxX) / 2, LAB.height / 2, (LAB.minZ + LAB.maxZ) / 2),
    ]),
    new THREE.MeshStandardMaterial({ color: 0xaeb4bb, roughness: 0.9, side: THREE.DoubleSide }),
  );
  bare.name = 'chem-bare-floor';
  bare.userData.live = true;
  bare.visible = false;
  shell.add(bare);
  // the moving parts of each exhibit go the same way as its fixed parts
  for (const part of [...placed.object.children]) places[whereIs(part.position.z)].add(part);

  /* ---- what is drawn when ---- */
  const frustum = new THREE.Frustum();
  const m = new THREE.Matrix4();
  const box = new THREE.Box3();
  /** Is this point in the laboratory? `grow` widens the test, in metres. */
  const inLab = (p: THREE.Vector3, grow = 0): boolean => p.x > LAB.minX - grow && p.x < LAB.maxX + grow && p.z > LAB.minZ - grow && p.z < LAB.maxZ + grow;
  const doorOnScreen = (door: { from: number; to: number; height: number }, z: number): boolean => {
    box.min.set(door.from, 0, z - 0.4);
    box.max.set(door.to, door.height, z + 0.4);
    return frustum.intersectsBox(box);
  };

  let shadows = h.ctx.quality.shadows;
  // how far from its two doors the laboratory's inside is still drawn. An open door must never show an empty hall, so this
  // reaches as far as anything can be made out through them (the furniture and the fixed parts are 25 000 triangles)
  const FAR_IN = { low: { front: 60, yard: 16 }, other: { front: 60, yard: 45 } };
  let reach = FAR_IN[quality === 'low' ? 'low' : 'other'];
  const air: Partial<Atmosphere> = {};

  return {
    id: 'chem',
    name: NAME,
    object,
    shell,
    interior,
    colliders,
    inside: [A],
    // the laboratory: a doorway at the front and another onto the yard
    solids: [
      {
        minX: LAB.minX,
        maxX: LAB.maxX,
        minZ: LAB.minZ,
        maxZ: LAB.maxZ,
        height: LAB.height,
        doors: [
          { ax: LAB.door.from, az: LAB.maxZ, bx: LAB.door.to, bz: LAB.maxZ },
          { ax: LAB.yardDoor.from, az: LAB.minZ, bx: LAB.yardDoor.to, bz: LAB.minZ },
        ],
      },
    ],
    shellWithin: 150,
    showWithin: 30,
    // the other courts stand behind walls, hedges and the avenue's trees: from in here only the nearest edge of one is seen
    othersWithin: 8,
    campus(view: ViewInfo) {
      // thinned out once the camera is north of the laboratory's front wall: the building hides the campus from there
      return view.camera.position.z < LAB.maxZ + LAB.wall ? 'far' : 'full';
    },
    entrance: ENTRANCE,
    rigs: { ...placed.rigs, [AMMONIA_RIG]: ammonia.rig },
    shots: placed.shots,
    interactables: walls.interactables,
    attach: (host) => walls.attach(host),
    minigames: [CHALLENGE, PLANT_POST].map((c) => ({ id: c.id, position: new THREE.Vector3(c.x, 0, c.z) })),
    // the strip light under the roof of the cell house in the yard
    posts: [new THREE.Vector3(ANCHORS['chem-electrolysis'].x, 2.7, ANCHORS['chem-electrolysis'].z + 0.5)],
    npcs: [
      {
        id: CHEMIST.id,
        name: CHEMIST.name,
        role: CHEMIST.role,
        position: new THREE.Vector3(CHEMIST.x, 0, CHEMIST.z),
        yaw: CHEMIST.yaw,
        look: { skin: 3, hair: 5, hairColour: 0, headwear: 2, glasses: 1, outfit: 4, topColour: 5, bottomColour: 1, adult: true, extras: ['lanyard'] },
      },
    ],
    atmosphere(view: ViewInfo) {
      const p = view.player;
      if (!inLab(p, 0.2)) return null;
      air.fog = 0xe3e9ee;
      air.background = 0xd5e0ea;
      air.fogDensity = 0.002;
      // with no shadows the sun would shine straight through the roof, so it is turned down instead
      air.sun = shadows ? 3.2 : 0.8;
      air.fill = shadows ? 1.05 : 1.3;
      air.fillSky = 0xf4f7fa;
      air.fillGround = 0xb4bbc2;
      air.exposure = 1.03;
      air.lamps = [
        { position: [p.x, 4.3, p.z], colour: 0xfff6ea, intensity: 14, distance: 14 },
        { position: [3, 4.5, -63.5], colour: 0xfff6ea, intensity: 26, distance: 22 },
        { position: [3, 4.5, -74.5], colour: 0xfff6ea, intensity: 26, distance: 22 },
      ];
      return air;
    },
    update(dt: number, t: number, view: ViewInfo) {
      const p = view.player;
      const d = away(A, p);
      nearby.visible = d < (nearby.visible ? 76 : 70);
      if (interior.visible) {
        const cam = view.camera;
        const c = cam.position;
        cam.updateMatrixWorld();
        frustum.setFromProjectionMatrix(m.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix));
        // from outside, the laboratory's inside can be seen only through its two doors
        indoor.visible =
          inLab(c, 0.3) ||
          inLab(p, 0.3) ||
          (c.z > LAB.maxZ && c.z < LAB.maxZ + reach.front && doorOnScreen(LAB.door, LAB.maxZ + LAB.wall / 2)) ||
          (c.z < LAB.minZ && c.z > LAB.minZ - reach.yard && doorOnScreen(LAB.yardDoor, LAB.minZ - LAB.wall / 2));
        court.visible = p.z > LAB.minZ + 7;
        // the avenue looks into the yard over its hedge
        yard.visible = p.z < LAB.maxZ + 2 || p.x > A.maxX;
      }
      // a plain floor and wall stand in for the inside whenever it is not drawn: nobody looks through the building
      bare.visible = !(interior.visible && indoor.visible);
      // through the laboratory's doors only what stands near them can be made out
      placed.reach = p.z > LAB.maxZ + 0.3 || p.z < LAB.minZ - 0.3 ? 18 : Infinity;
      placed.update(dt, t, view);
      if (yard.visible) ammonia.update(dt);
    },
    setQuality(q: Quality) {
      shadows = q.shadows;
      reach = FAR_IN[q.name === 'low' ? 'low' : 'other'];
      placed.setQuality(q);
    },
    dispose() {
      placed.dispose();
      ammonia.dispose();
      paved.dispose();
      lit.dispose();
    },
  };
}
