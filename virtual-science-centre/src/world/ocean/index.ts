// The Deep sea dock: a research ship's dock with a submarine on a dive platform. The student walks along the
// pier, across the platform and through the hatch into the cabin. A lever at the helm starts the dive: the
// hatch shuts, the platform lowers the submarine into the sea and the water outside the bow window slides
// past, from the sunlit reef down to a vent field 2000 m deep. Nothing is swapped or loaded on the way.
//
// How it is drawn:
//   shell     the sheds, pier, platform, ship and the submarine's hull, plus the cabin's bare walls
//   interior  rails and fittings, the exhibits, the inside of the cabin, and the sea for the dive
// While the cabin is under water only the cabin and the sea are drawn. The change is made while churned-up
// water covers the bow window, the one opening the cabin has once its hatch is shut.
//
// A student can also go down the ladder on the platform's north arm and swim over the reef under the dock as a
// diver (swim.ts). While the camera is under water only the reef is drawn: the surface hides everything above it.
import * as THREE from 'three';
import type { Atmosphere, CameraShot, Host, Interactable, Lamp, ViewInfo, Zone } from '../../core/types';
import { lightRGB, sunlightLeft } from '../../stations/sims/ocean/ocean-fading-light.model';
import { addBatches, makeBatches, type HallCtx } from '../hall';
import { DiveControl, stopAbove, stopAt, stopBelow, type OceanCabinRig } from './dive';
import { buildDock } from './dock';
import { FLOOD } from './floodlight';
import { ANCHORS, AREA, CABIN, CABIN_STATIONS, ENTRANCE, HATCH, PIER, QUAY, SCIENTIST, SUB, WINDOW, inCabin } from './layout';
import { buildMiniSub } from './mini-sub';
import { placeSome, withoutAnchor } from './place';
import { buildSea } from './sea';
import { buildSub } from './sub';
import { buildSwim } from './swim';

const LAND_STATIONS = ['ocean-warming', 'ocean-coral', 'ocean-shells'];
const PIER_STATIONS = ['ocean-depth-gauge', 'ocean-divers-air', 'ocean-seagrass', 'ocean-detect'];

/** the cabin's own lamps. The floodlights outside are not lamps of the hall: see floodlight.ts */
const CABIN_LAMPS: Lamp[] = [
  { position: [CABIN.minX + 5, CABIN.ceiling - 1.1, SUB.z], colour: 0xffeed2, intensity: 7, distance: 11 },
  { position: [CABIN.maxX - 5, CABIN.ceiling - 1.1, SUB.z], colour: 0xffeed2, intensity: 7, distance: 11 },
];

/** how strongly the sunlight that is left lights the things in the sea (see floodlight.ts) */
const SEA_SUN = 2.6;

const depthText = (d: number): string => (d < 100 ? `${d.toFixed(1)} m` : `${Math.round(d)} m`);

export function buildOceanHall(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'ocean';
  const shell = new THREE.Group();
  const interior = new THREE.Group();
  object.add(shell, interior);
  const group = (name: string, parent: THREE.Object3D): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;
    parent.add(g);
    return g;
  };
  // the dock is hidden while the cabin is under water; the cabin's bare walls never are
  const shellDock = group('ocean-dock', shell);
  const shellCabin = group('ocean-cabin-shell', shell);
  const dockDetail = group('ocean-dock-detail', interior);
  const cabinGroup = group('ocean-cabin', interior);

  // the hall's edge: open where the path comes in from the campus and where the quay runs on to the oceanarium, and along the quay only at the ramp
  const colliders: THREE.BufferGeometry[] = [];

  const land = makeBatches(h.mats, 'ocean-land');
  const sea = makeBatches(h.mats, 'ocean-pier');
  const landDetail = makeBatches(h.mats, 'ocean-land-detail');
  const pierDetail = makeBatches(h.mats, 'ocean-pier-detail');
  const cabinShell = makeBatches(h.mats, 'ocean-cabin-shell', { cast: false });
  const cabin = makeBatches(h.mats, 'ocean-cabin', { cast: false });

  buildDock({ land, sea, landDetail, pierDetail }, colliders);
  const sub = buildSub(h, { outside: sea, shell: cabinShell, cabin }, colliders);

  // exhibits go into the batches of the place they stand in
  const placed = [placeSome(LAND_STATIONS, ANCHORS, h, landDetail, colliders), placeSome(PIER_STATIONS, ANCHORS, h, pierDetail, colliders), placeSome(CABIN_STATIONS, ANCHORS, h, cabin, colliders)];
  for (const id of withoutAnchor(ANCHORS)) console.warn(`The exhibit ${id} has no anchor in the layout of ocean, so it was not built`);

  // the small submarine of the deep dive, and what the two games at the dock are played on
  const extras = buildMiniSub(h, pierDetail, colliders);

  addBatches(land, shellDock);
  addBatches(sea, shellDock);
  addBatches(cabinShell, shellCabin);
  addBatches(landDetail, dockDetail);
  addBatches(pierDetail, dockDetail);
  addBatches(cabin, cabinGroup);
  dockDetail.add(placed[0].object, placed[1].object, extras.object);
  cabinGroup.add(placed[2].object, sub.object);

  const seaScene = buildSea();
  seaScene.object.visible = false;
  interior.add(seaScene.object);

  // the diver's swim: the ladder, the reef under the dock and the rules of the water
  const swim = buildSwim(h);
  interior.add(swim.object);

  /* ---- the dive ---- */
  const dive = new DiveControl();
  const rigs: Record<string, unknown> = { ...extras.rigs };
  const shots: Record<string, CameraShot> = {};
  for (const p of placed) {
    Object.assign(rigs, p.rigs);
    Object.assign(shots, p.shots);
  }
  // every station in the cabin can read and steer the dive
  for (const id of CABIN_STATIONS) {
    const rig = rigs[id];
    if (rig && typeof rig === 'object') Object.assign(rig, { dive } satisfies OceanCabinRig);
  }

  let host: Host | null = null;
  let aboard = false;
  let nearCabin = false;
  let far = false;
  let tags: THREE.Object3D | null = null;
  let motor: ReturnType<Host['voice']> | null = null;
  const lever = { down: 0, up: 0, lamp: 0 };
  // the exhibits on the dock, each drawn while the student could make out what is on it
  const OUT_OF_SIGHT = 42;
  const onDock = Object.keys(ANCHORS).flatMap((id) => {
    const object = dockDetail.getObjectByName(id);
    return object ? [{ object, x: ANCHORS[id].x, z: ANCHORS[id].z }] : [];
  });
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4();
  const cabinBox = new THREE.Box3(new THREE.Vector3(CABIN.minX, CABIN.floor, CABIN.minZ), new THREE.Vector3(CABIN.maxX, CABIN.ceiling, CABIN.maxZ)).expandByScalar(1);
  const cabinInView = (camera: THREE.PerspectiveCamera): boolean => {
    camera.updateMatrixWorld();
    return frustum.setFromProjectionMatrix(matrix.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix)).intersectsBox(cabinBox);
  };

  const helmDown: Interactable = {
    id: 'ocean-helm-dive',
    kind: 'use',
    position: sub.levers.down,
    radius: 1.15,
    prompt: 'Shut the hatch and dive',
    enabled: () => (dive.phase === 'docked' || dive.phase === 'under') && !!stopBelow(Math.max(dive.depth, dive.target)),
    onInteract() {
      const next = stopBelow(Math.max(dive.depth, dive.target));
      if (!next) return;
      dive.goTo(next.depth);
      lever.down = 1;
      host?.sound('click');
    },
  };
  const helmUp: Interactable = {
    id: 'ocean-helm-rise',
    kind: 'use',
    position: sub.levers.up,
    radius: 1.15,
    prompt: 'Rise',
    enabled: () => dive.phase === 'under',
    onInteract() {
      const next = stopAbove(Math.min(dive.depth, dive.target));
      dive.goTo(next ? next.depth : 0);
      lever.up = 1;
      host?.sound('click');
    },
  };
  const helmLamp: Interactable = {
    id: 'ocean-helm-lamps',
    kind: 'use',
    position: sub.levers.lamp,
    radius: 1.15,
    prompt: 'Switch the floodlights on',
    enabled: () => dive.phase === 'under',
    onInteract() {
      dive.setLamp(!dive.lamp);
      host?.sound('click');
    },
  };

  const colour = new THREE.Color();
  /**
   * The sunlight left at a depth, as the picture shows it. The eye adapts: the sea looks dim long before it is
   * black, so the picture fades more gently than the light does. The balance of the colours is kept exactly.
   */
  const seaLight = (d: number): [number, number, number] => {
    const [r, g, b] = lightRGB(d);
    const most = Math.max(r, g, b, 1e-12);
    const k = Math.pow(most, 0.45) / most;
    return [Math.min(1, r * k), Math.min(1, g * k), Math.min(1, b * k)];
  };
  const seaAir = (): Partial<Atmosphere> => {
    const d = dive.depth;
    const [r, g, b] = seaLight(d);
    const fillSky = colour.setRGB(r, g, b).getHex();
    const fillGround = colour.multiplyScalar(0.3).getHex();
    // looking sideways, the water is the colour of the light scattered in it
    const fog = colour.setRGB(r * 0.2, g * 0.55, b * 0.7).getHex();
    return {
      fog,
      background: fog,
      fogDensity: 0.02 + 0.008 * Math.min(1, d / 200),
      sun: 0,
      fill: 1.5,
      fillSky,
      fillGround,
      sky: false,
      lamps: CABIN_LAMPS,
    };
  };

  return {
    id: 'ocean',
    name: 'Deep sea dock',
    object,
    shell,
    interior,
    colliders,
    inside: [AREA],
    // the dock's small things, its people and exhibits are drawn only from 12 m outside the hall, which is the
    // promenade in front of the entrance. From the garden and the centre square only the shell is drawn.
    showWithin: 12,
    // and from the dock the neighbours' small things are drawn from this near only
    othersWithin: 14,
    campus: () => (dive.submerged || swim.under ? 'hidden' : far ? 'far' : 'full'),
    entrance: ENTRANCE,
    rigs,
    shots,
    npcs: [
      {
        id: SCIENTIST.id,
        name: SCIENTIST.name,
        role: SCIENTIST.role,
        position: new THREE.Vector3(SCIENTIST.x, 0, SCIENTIST.z),
        yaw: SCIENTIST.yaw,
        look: { skin: 3, hair: 5, hairColour: 0, headwear: 0, glasses: 1, outfit: 0, topColour: 1, bottomColour: 0, adult: true, extras: ['lanyard'] },
      },
    ],
    interactables: [helmDown, helmUp, helmLamp, ...swim.interactables, ...extras.interactables],
    minigames: extras.minigames,
    atmosphere() {
      if (dive.seaAir) return seaAir();
      if (swim.under) return swim.atmosphere();
      return nearCabin || aboard ? { lamps: CABIN_LAMPS } : null;
    },
    gauge() {
      return swim.gauge() ?? (aboard || dive.phase !== 'docked' ? { label: 'Depth', value: depthText(dive.depth) } : null);
    },
    attach(next: Host) {
      host = next;
      swim.attach(next);
      extras.attach(next);
    },
    update(dt: number, t: number, view: ViewInfo) {
      const p = host ? host.player.position : view.player;
      aboard = inCabin(p.x, p.z) && p.y > CABIN.floor - 1 && p.y < CABIN.ceiling;
      // a student who has been moved out of the cabin in the middle of a dive finds the submarine back at the dock
      if (!aboard && dive.phase !== 'docked') dive.reset();
      dive.update(dt);

      // the hatch is a door the student cannot walk through until it is fully open again
      if (aboard && dive.door > 0.02 && p.z > HATCH.z - 0.34 && p.x > HATCH.minX - 0.4 && p.x < HATCH.maxX + 0.4) p.z = HATCH.z - 0.34;

      for (const e of dive.events) {
        if (e === 'seal') host?.sound('close');
        else if (e === 'lower') {
          host?.sound('splash');
          host?.note('Diving', 'The platform is lowering the submarine into the sea.');
        } else if (e === 'under') host?.sound('hiss');
        else if (e === 'arrive') {
          const stop = stopAt(dive.depth);
          if (stop) {
            host?.sound('ping');
            host?.note(stop.name, `${stop.depth} m below the surface`);
          }
        } else if (e === 'raise') host?.sound('splash');
        else if (e === 'open') host?.sound('open');
        else if (e === 'docked') host?.note('Back at the dock', 'The hatch is open.');
        else if (e === 'lamp') host?.sound('click');
      }
      // the motor hums while the submarine moves
      const moving = dive.phase === 'under' && Math.abs(dive.rate) > 0.01;
      if (moving && !motor && host) motor = host.voice('sine', 62);
      if (motor) {
        if (dive.phase === 'docked') {
          motor.stop();
          motor = null;
        } else motor.set(moving ? 0.12 : 0, 62);
      }

      // what is drawn
      const under = dive.submerged;
      if (nearCabin ? p.x > PIER.minX + 3 : p.x < PIER.minX + 1) nearCabin = !nearCabin;
      if (far ? p.x > QUAY - 6 : p.x < QUAY - 9) far = !far;
      // a diver under the surface sees only the reef: the sheet of the surface hides the dock above it
      swim.update(dt, t, view);
      const diving = swim.under;
      shellDock.visible = !under && !diving;
      shellCabin.visible = !diving;
      // the hall's characters, hint rings and name tags stand above the water too
      tags ??= interior.getObjectByName('ocean-layer') ?? null;
      if (tags) tags.visible = !diving;
      dockDetail.visible = !under && !diving;
      // the hatch is in the south wall and the window looks west, so from any other side the eye cannot see in
      const seesIn = view.camera.position.z > HATCH.z - 0.5 || view.camera.position.x < WINDOW.x + 0.5;
      cabinGroup.visible = under || ((aboard || (nearCabin && seesIn && cabinInView(view.camera))) && !diving);
      for (const e of onDock) e.object.visible = Math.hypot(view.camera.position.x - e.x, view.camera.position.z - e.z) < (aboard ? OUT_OF_SIGHT / 2 : OUT_OF_SIGHT);
      seaScene.object.visible = under;
      if (under) seaScene.update(dive.scenery, t, dt, sunlightLeft(dive.depth), dive.lamp);

      FLOOD.level.value += ((under && dive.lamp ? 1 : 0) - FLOOD.level.value) * (1 - Math.exp(-5 * dt));
      FLOOD.under.value += ((dive.seaAir ? 1 : 0) - FLOOD.under.value) * (1 - Math.exp(-5 * dt));
      if (dive.seaAir) {
        const [r, g, b] = seaLight(dive.depth);
        FLOOD.sun.value.setRGB(r, g, b).multiplyScalar(SEA_SUN);
      } else FLOOD.sun.value.setRGB(0, 0, 0);
      sub.setDoor(dive.door);
      const f = dive.froth;
      sub.setFroth(f.level, f.thick, t);
      const k = 1 - Math.exp(-6 * dt);
      lever.down += ((dive.phase !== 'docked' && dive.rate > 0.02 ? 1 : 0) - lever.down) * k;
      lever.up += ((dive.rate < -0.02 ? 1 : 0) - lever.up) * k;
      lever.lamp += ((dive.lamp ? 1 : 0) - lever.lamp) * k;
      sub.setLever('down', lever.down);
      sub.setLever('up', -lever.up);
      sub.setLever('lamp', lever.lamp);

      // what the helm's levers offer just now
      const below = stopBelow(Math.max(dive.depth, dive.target));
      helmDown.prompt = !below ? 'Dive' : dive.phase === 'docked' ? `Shut the hatch and dive to the ${below.name.toLowerCase()}, ${below.depth} m` : `Dive to the ${below.name.toLowerCase()}, ${below.depth} m`;
      const above = stopAbove(Math.min(dive.depth, dive.target));
      helmUp.prompt = !above || above.depth === 0 ? 'Rise to the surface and open the hatch' : `Rise to the ${above.name.toLowerCase()}, ${above.depth} m`;
      helmLamp.prompt = dive.lamp ? 'Switch the floodlights off' : 'Switch the floodlights on';

      for (const part of placed) part.update(dt, t, view);
      extras.update(t, view);
    },
    setQuality(q) {
      for (const part of placed) part.setQuality(q);
      swim.setQuality(q);
    },
    dispose() {
      motor?.stop();
      for (const part of placed) part.dispose();
      extras.dispose();
      sub.dispose();
      seaScene.dispose();
      swim.dispose();
    },
  };
}
