// The diver's swim at the Deep sea dock. The student takes the ladder on the north arm of the dive platform,
// puts on a mask and an air cylinder, climbs down into the water and swims freely over the reef under the dock,
// with the depth and the liquid pressure on screen all the while, then climbs out again by the same ladder.
//
// The rules of the water (where the sand lies, what cannot be swum through, how deep is too deep) are plain
// numbers in swim.model.ts. This file runs the swim: the ladder, the kit, the picture under water, the things
// to find, and every way the swim can end.
import * as THREE from 'three';
import { merge, place } from '../../core/geo';
import { clamp, smooth } from '../../core/math';
import type { Atmosphere, Host, Interactable, Quality, SwimWater, ViewInfo } from '../../core/types';
import type { HallCtx } from '../hall';
import { SEA } from './layout';
import { buildReef } from './reef';
import { part } from './sea';
import { FINDS, LADDER, SWIM, SWIM_VISIT, confine, confineCamera, diverDepth, eyeGain, floorY, inWater, seaLight, solids, swimGauge, type Turned } from './swim.model';

export interface Swim {
  /** the reef and everything in the water: drawn only while the camera is under the surface */
  object: THREE.Group;
  interactables: Interactable[];
  /** true while the picture is the one under water: the land, the dock and the sky are not drawn then */
  readonly under: boolean;
  attach(host: Host): void;
  atmosphere(): Partial<Atmosphere>;
  gauge(): { label: string; value: string } | null;
  update(dt: number, t: number, view: ViewInfo): void;
  setQuality(q: Quality): void;
  dispose(): void;
}

/** brightness of the light from above on the diver and the dock's own parts: the same figure the reef is lit by */
const SUN = 2.6;
/** how much of the daylight reflections is left on shiny things under water */
const DIM = 0.05;

/** A diving mask for the head and an air cylinder for the back, each in its bone's own space (metres, +z ahead). */
function buildKit(): { mask: THREE.Mesh; tank: THREE.Mesh; dispose(): void } {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 });
  const dark = 0x1d2a31;
  const mask = new THREE.Mesh(
    merge([
      part(place(new THREE.BoxGeometry(0.142, 0.062, 0.03), 0, 0.09, 0.108), dark),
      part(place(new THREE.BoxGeometry(0.122, 0.044, 0.006), 0, 0.09, 0.126), 0x9fd8ea),
      part(place(new THREE.BoxGeometry(0.032, 0.03, 0.03), 0, 0.064, 0.112), dark),
      // the strap round the head
      part(place(new THREE.TorusGeometry(0.086, 0.007, 4, 14), 0, 0.092, 0.012, Math.PI / 2, 0, 0, [1, 1.16, 1]), dark),
      // the mouthpiece
      part(place(new THREE.CylinderGeometry(0.026, 0.026, 0.032, 8), 0, 0.03, 0.106, Math.PI / 2), 0x3b4a52),
    ]),
    material,
  );
  mask.name = 'diver-mask';
  const yellow = 0xe8c12c;
  const tank = new THREE.Mesh(
    merge([
      part(place(new THREE.CylinderGeometry(0.068, 0.068, 0.4, 10), 0, -0.04, -0.19), yellow),
      part(place(new THREE.SphereGeometry(0.068, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.16, -0.19), yellow),
      part(place(new THREE.CylinderGeometry(0.02, 0.024, 0.07, 6), 0, 0.26, -0.19), 0x30393e),
      // the back plate and the band that holds it on
      part(place(new THREE.BoxGeometry(0.2, 0.3, 0.03), 0, -0.02, -0.118), dark),
      part(place(new THREE.TorusGeometry(0.13, 0.012, 4, 14), 0, -0.03, 0.006, Math.PI / 2, 0, 0, [1.12, 0.86, 1]), dark),
    ]),
    material,
  );
  tank.name = 'diver-air-cylinder';
  return {
    mask,
    tank,
    dispose() {
      mask.geometry.dispose();
      tank.geometry.dispose();
      material.dispose();
    },
  };
}

type Phase = 'dry' | 'down' | 'swim' | 'up';
/** a place on the way down or up the ladder: seconds from the start, feet, and the way the student faces */
type Step = { t: number; x: number; y: number; z: number; yaw: number };

export function buildSwim(h: HallCtx): Swim {
  const reef = buildReef(h);
  reef.setQuality(h.ctx.quality);
  const kit = buildKit();
  const shapes = solids();

  let host: Host | null = null;
  let phase: Phase = 'dry';
  let clock = 0;
  let path: Step[] = [];
  let under = false;
  let camDepth = 0;
  let scene: THREE.Scene | null = null;
  let dimmed = false;
  // what the water did to the swimmer this frame, and when a note was last shown about it
  let turned: Turned = null;
  let warned = -100;
  let breath = 0;
  let reached = false;
  const found = new Set<string>();
  const last = new THREE.Vector3();
  const v = new THREE.Vector3();
  const middle = new THREE.Vector3();
  const colour = new THREE.Color();

  const water: SwimWater = {
    speed: SWIM.speed,
    fast: SWIM.fast,
    rise: SWIM.rise,
    drag: SWIM.drag,
    middle: SWIM.middle,
    confine(p, tilt) {
      const t = confine(p, shapes, tilt);
      if (t) turned = t;
    },
    confineCamera(p) {
      confineCamera(p, shapes);
    },
  };

  /** on dry land again, whatever happened: kit off, the student free to walk */
  const finish = (): void => {
    kit.mask.removeFromParent();
    kit.tank.removeFromParent();
    if (host) {
      if (host.player.swim === water) host.player.swim = null;
      if (phase === 'down' || phase === 'up') {
        host.player.kinematic = false;
        host.hold(false);
      }
    }
    phase = 'dry';
  };

  const yawTo = (a: number, b: number, k: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  /** where the student is on a path of steps at a time */
  const along = (steps: Step[], t: number, out: THREE.Vector3): number => {
    let i = 0;
    while (i < steps.length - 2 && t > steps[i + 1].t) i++;
    const a = steps[i];
    const b = steps[i + 1];
    const k = smooth(a.t, b.t, t);
    out.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);
    return yawTo(a.yaw, b.yaw, k);
  };
  /** the rungs are just outside the platform's edge: the student goes down them facing the platform */
  const RUNG_Z = LADDER.z - 0.42;

  const diveIn: Interactable = {
    id: 'ocean-swim-dive',
    kind: 'use',
    position: new THREE.Vector3(LADDER.top.x, LADDER.top.y, LADDER.top.z - 0.3),
    radius: 1.5,
    prompt: 'Dive in',
    enabled: () => phase === 'dry',
    onInteract() {
      if (!host || phase !== 'dry') return;
      const p = host.player.position;
      host.hold(true);
      host.player.kinematic = true;
      host.wear('head', kit.mask);
      host.wear('chest', kit.tank);
      host.sound('click');
      path = [
        { t: 0, x: p.x, y: p.y, z: p.z, yaw: host.player.facing },
        { t: 0.8, x: LADDER.x, y: LADDER.top.y, z: LADDER.z + 0.5, yaw: 0 },
        { t: 1.5, x: LADDER.x, y: LADDER.top.y, z: RUNG_Z, yaw: 0 },
        { t: 4.1, x: LADDER.x, y: LADDER.foot.y, z: RUNG_Z, yaw: 0 },
        { t: 4.9, x: LADDER.foot.x, y: LADDER.foot.y, z: LADDER.foot.z, yaw: 0 },
      ];
      clock = 0;
      last.copy(p);
      phase = 'down';
      // each dive reports afresh, so a quest taken after an earlier dive can still be done without reloading
      reached = false;
      found.clear();
    },
  };
  const climbOut: Interactable = {
    id: 'ocean-swim-climb',
    kind: 'use',
    position: new THREE.Vector3(LADDER.foot.x, LADDER.foot.y, LADDER.foot.z),
    radius: 2.4,
    prompt: 'Climb out',
    enabled: () => phase === 'swim',
    onInteract() {
      if (!host || phase !== 'swim') return;
      const p = host.player.position;
      host.hold(true);
      host.player.kinematic = true;
      path = [
        { t: 0, x: p.x, y: p.y, z: p.z, yaw: host.player.facing },
        { t: 0.9, x: LADDER.x, y: LADDER.foot.y, z: RUNG_Z, yaw: 0 },
        { t: 3.3, x: LADDER.x, y: LADDER.top.y, z: RUNG_Z, yaw: 0 },
        { t: 4.2, x: LADDER.top.x, y: LADDER.top.y, z: LADDER.top.z, yaw: 0 },
      ];
      clock = 0;
      last.copy(p);
      phase = 'up';
    },
  };

  return {
    object: reef.object,
    interactables: [diveIn, climbOut],
    get under() {
      return under;
    },
    attach(next) {
      host = next;
    },
    atmosphere() {
      const [r, g, b] = seaLight(camDepth);
      const fillSky = colour.setRGB(r, g, b).getHex();
      const fillGround = colour.multiplyScalar(0.25).getHex();
      // looking sideways, the water is the colour of the light scattered in it (the same recipe as the submarine's sea)
      const fog = colour.setRGB(r * 0.2, g * 0.55, b * 0.7).getHex();
      return { fog, background: fog, fogDensity: 0.036 + 0.012 * Math.min(1, camDepth / SWIM.deep), sun: 0, fill: SUN, fillSky, fillGround, sky: false };
    },
    gauge() {
      return host && host.player.swim === water ? swimGauge(host.player.position.y) : null;
    },
    update(dt, t, view) {
      if (!host) return;
      const player = host.player;
      const p = player.position;

      if (phase === 'down' || phase === 'up') {
        // moved by something else in the middle of the climb (a fresh start, say): let go at once
        if (p.distanceTo(last) > 2.5) finish();
        else {
          clock += dt;
          const end = path[path.length - 1].t;
          player.facing = along(path, Math.min(clock, end), p);
          last.copy(p);
          // the water takes the student once the chest is under, and lets go when it is out again
          const wet = p.y < SEA - 1.25;
          if (wet !== (player.swim === water)) {
            player.swim = wet ? water : null;
            host.sound('splash');
          }
          if (clock >= end) {
            player.kinematic = false;
            host.hold(false);
            if (phase === 'down') {
              phase = 'swim';
              breath = 1.2;
              host.note('Swimming', 'W A S D or the joystick to swim. Space or the up button rises, C or the down button sinks.');
            } else finish();
          }
        }
      } else if (phase === 'swim') {
        // taken out of the water by anything else: the swim is over, and the kit comes off
        if (player.swim !== water || !inWater(p)) finish();
        else {
          const depth = diverDepth(p.y);
          if (!reached && depth >= SWIM.deep - 2) {
            reached = true;
            host.did(SWIM_VISIT);
            host.note('The foot of the reef', 'The sand at the foot of the reef is about 18 m below the surface. Beyond the buoy line the sea bed falls away.');
          }
          if (turned && t - warned > 20) {
            warned = t;
            if (turned === 'deep') host.note('Deep water', 'The deep water is for the submarine. Turn back at the buoy line.');
            else host.note('The edge of the reef', 'Turn back towards the dock.');
          }
          // things to find: swim close to one and it is noted
          middle.set(p.x, p.y + SWIM.middle, p.z);
          for (const f of FINDS) {
            if (found.has(f.id)) continue;
            if (f.id === 'reef-turtle') v.copy(reef.turtle);
            else if (f.id === 'reef-ray') v.copy(reef.ray);
            else v.set(f.x, floorY(f.x, f.z) + 0.6, f.z);
            if (v.distanceTo(middle) > f.within) continue;
            found.add(f.id);
            host.did(f.id);
            host.sound('find');
            host.note(f.name, 'Found on the reef.');
          }
          // a breath of bubbles every few seconds
          breath -= dt;
          if (breath <= 0) {
            breath = 3.4;
            reef.breathe(kit.mask.localToWorld(v.set(0, 0.03, 0.14)));
          }
        }
      }
      turned = null;

      // the picture: under water as soon as the camera is, and only during a swim
      camDepth = clamp(SEA - view.camera.position.y, 0, 40);
      under = phase !== 'dry' && view.camera.position.y < SEA;
      reef.object.visible = under;
      if (under) reef.update(dt, t, view.camera, eyeGain(camDepth));
      // the daylight reflected in shiny things has no place down here
      if (under !== dimmed) {
        if (!scene) reef.object.traverseAncestors((o) => {
          if ((o as THREE.Scene).isScene) scene = o as THREE.Scene;
        });
        if (scene) {
          (scene as THREE.Scene).environmentIntensity = under ? DIM : 1;
          dimmed = under;
        }
      }
    },
    setQuality(q) {
      reef.setQuality(q);
    },
    dispose() {
      finish();
      if (dimmed && scene) (scene as THREE.Scene).environmentIntensity = 1;
      reef.dispose();
      kit.dispose();
    },
  };
}
