// Greenhouse station: the student lifts big models of a carbon dioxide molecule out of the tray and hangs them on
// a wire in the air over a slice of the Earth, and watches three things: sunlight (yellow rays) reaches the
// ground just the same; more of the infrared (red rays) that the ground gives out is taken in by the molecules,
// which send half of it back down; so less energy leaves than comes in, and the ground warms until the two are
// equal again. Everything is handled on the exhibit; the two buttons do the same for anyone who cannot drag.
// The model (power-greenhouse.model.ts) holds the energy balance. The rays are drawn from its figures: every ray
// is the same amount of energy, and of the infrared rays the model's share is taken in and half of that comes back.
import * as THREE from 'three';
import type { GreenhouseRig } from '../../../world/exhibits/power/power-greenhouse';
import { fittedShot } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { GH, GreenhouseModel, absorbed, given } from './power-greenhouse.model';

/** joules that one ray stands for, and how fast rays travel in metres a second */
const RAY = { energy: 50, speed: 0.95, most: 44 } as const;
const SUN = 0xffd21f;
const INFRARED = 0xff3d1f;

interface Molecule {
  at: THREE.Vector3;
  /** the clip it hangs on, or null while it is in the tray or in the hand */
  clip: number | null;
  held: boolean;
  /** 1 just after it has taken in infrared, falling to 0 */
  shaking: number;
}
interface Ray {
  alive: boolean;
  x: number;
  y: number;
  /** direction of travel */
  dx: number;
  dy: number;
  /** the molecule that will take it in, or null */
  by: Molecule | null;
}

/** A wavy ribbon with an arrow head, `length` long, that travels along its own +y. */
function waveGeometry(length: number, waves: number, amplitude: number, thick: number): THREE.BufferGeometry {
  const steps = waves * 8;
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (t - 0.5) * length;
    const x = Math.sin(t * waves * Math.PI * 2) * amplitude;
    // the ribbon keeps its thickness: it is moved out along the curve's own sideways direction
    const slope = (Math.cos(t * waves * Math.PI * 2) * amplitude * waves * Math.PI * 2) / length;
    const n = 1 / Math.hypot(1, slope);
    pos.push(x - thick * n, y + thick * slope * n, 0, x + thick * n, y - thick * slope * n, 0);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const k = pos.length / 3;
  pos.push(-0.03, length / 2, 0, 0.03, length / 2, 0, 0, length / 2 + 0.055, 0);
  index.push(k, k + 1, k + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as GreenhouseRig;
  const model = new GreenhouseModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.58);
  const mols: Molecule[] = rig.grips.map((_, i) => ({ at: rig.tray(i, new THREE.Vector3()), clip: null, held: false, shaking: 0 }));
  let clock = 0;
  let moved = -10;
  let told: string | null = null;

  /* ---- the rays and the ice: made in start(), freed in stop() ---- */
  let sunMesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null;
  let redMesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null;
  let ice: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null = null;
  const sunRays: Ray[] = Array.from({ length: RAY.most }, () => ({ alive: false, x: 0, y: 0, dx: 0, dy: 0, by: null }));
  const redRays: Ray[] = Array.from({ length: RAY.most }, () => ({ alive: false, x: 0, y: 0, dx: 0, dy: 0, by: null }));
  // what is owed but not yet drawn, in rays: sunlight, infrared from the ground, the part of it to be taken in, and the part of that sent down
  const owed = { sun: 0, red: 0, taken: 0.5, down: 0.5 };
  let sunPlace = 0;
  let redPlace = 0;

  const M = new THREE.Matrix4();
  const P = new THREE.Vector3();
  const Q = new THREE.Quaternion();
  const ONE = new THREE.Vector3(1, 1, 1);
  const Z = new THREE.Vector3(0, 0, 1);
  const goal = new THREE.Vector3();
  const origin = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const grabbed = new THREE.Vector3();

  const send = (list: Ray[], x: number, y: number, dx: number, dy: number, by: Molecule | null) => {
    const r = list.find((k) => !k.alive);
    if (!r) return;
    const l = Math.hypot(dx, dy);
    Object.assign(r, { alive: true, x, y, dx: dx / l, dy: dy / l, by });
  };

  const hung = () => mols.filter((m) => m.clip !== null);
  /** The molecules close up from the middle of the wire outwards. */
  const ORDER = [3, 2, 4, 1, 5, 0, 6];
  const freeClip = () => ORDER.find((k) => !mols.some((m) => m.clip === k)) ?? null;
  const hang = (m: Molecule) => {
    m.clip = freeClip();
    count();
    ctx.sound('click');
  };
  const drop = (m: Molecule) => {
    m.clip = null;
    count();
    ctx.sound('thud');
  };
  const count = () => {
    model.put(hung().length);
    moved = clock;
  };

  mols.forEach((m, i) =>
    hands.add({
      object: rig.grips[i],
      hint: i === 3,
      onGrab(ray) {
        m.held = true;
        grabbed.set(0, 0, 0);
        if (at(ray)) grabbed.copy(m.at).sub(hit);
      },
      onDrag(ray) {
        if (!at(ray)) return;
        m.at.set(Math.max(-1.35, Math.min(1.35, hit.x + grabbed.x)), Math.max(rig.tray(i, goal).y, Math.min(2.2, hit.y + grabbed.y)), 0);
        // it swings from the tray's depth to the wire's as it is lifted
        const t = Math.max(0, Math.min(1, (m.at.y - rig.tray(i, goal).y) / 0.5));
        m.at.z = rig.tray(i, goal).z * (1 - t) + 0.12 * t;
      },
      onRelease() {
        m.held = false;
        const up = m.at.y > rig.catchAbove;
        if (up && m.clip === null) hang(m);
        else if (!up && m.clip !== null) drop(m);
      },
    }),
  );
  /** where the pointer is on the upright plane through the exhibit's middle, in its own space */
  function at(ray: THREE.Ray): boolean {
    rig.root.localToWorld(origin.set(0, 1, 0.2));
    normal.set(0, 0, 1).transformDirection(rig.root.matrixWorld);
    if (!onPlane(ray, origin, normal, hit)) return false;
    rig.root.worldToLocal(hit);
    return true;
  }

  const drawRays = (list: Ray[], mesh: THREE.InstancedMesh) => {
    let n = 0;
    for (const r of list) {
      if (!r.alive) continue;
      Q.setFromAxisAngle(Z, Math.atan2(-r.dx, r.dy));
      mesh.setMatrixAt(n++, M.compose(P.set(r.x, r.y, rig.rayZ), Q, ONE));
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
  };

  const stepRays = (dt: number) => {
    const step = RAY.speed * dt;
    // sunlight comes in at the same rate whatever hangs on the wire, spread over the slice
    owed.sun += (GH.sun / RAY.energy) * dt;
    while (owed.sun >= 1) {
      owed.sun--;
      sunPlace = (sunPlace + 0.618) % 1;
      send(sunRays, -rig.half * 0.98 + sunPlace * rig.half * 1.62, rig.space, 0.26, -1, null);
    }
    // infrared leaves the ground at the rate its temperature sets
    owed.red += (given(model.ground) / RAY.energy) * dt;
    const up = hung().filter((m) => !m.held);
    while (owed.red >= 1) {
      owed.red--;
      owed.taken += absorbed(up.length);
      if (owed.taken >= 1 && up.length) {
        owed.taken--;
        const m = up[Math.floor(redPlace * 97) % up.length];
        redPlace = (redPlace + 0.618) % 1;
        send(redRays, m.at.x, rig.groundAt(m.at.x) + 0.1, 0, 1, m);
      } else {
        // the ones that are not taken in go up between the molecules
        redPlace = (redPlace + 0.618) % 1;
        const gap = Math.floor(redPlace * 6);
        send(redRays, (gap - 2.5) * 0.275 + (redPlace * 6 - gap - 0.5) * 0.05, rig.groundAt(0) + 0.06, 0, 1, null);
      }
    }
    for (const r of sunRays) {
      if (!r.alive) continue;
      r.x += r.dx * step;
      r.y += r.dy * step;
      if (r.y < rig.groundAt(r.x) + 0.1) r.alive = false;
    }
    for (const r of redRays) {
      if (!r.alive) continue;
      r.x += r.dx * step;
      r.y += r.dy * step;
      if (r.by && r.y > r.by.at.y - 0.12) {
        // taken in: the molecule shakes, and sends out as much infrared again, half of it up and half of it down
        const m = r.by;
        r.by = null;
        r.alive = false;
        m.shaking = 1;
        owed.down += 0.5;
        const down = owed.down >= 1;
        if (down) owed.down--;
        send(redRays, m.at.x + (down ? 0.09 : -0.02), m.at.y + (down ? -0.16 : 0.16), (redPlace - 0.5) * 0.5, down ? -1 : 1, null);
      } else if (r.y > rig.space - 0.06 || r.y < rig.groundAt(r.x) + 0.1 || Math.abs(r.x) > rig.half) r.alive = false;
    }
    if (sunMesh) drawRays(sunRays, sunMesh);
    if (redMesh) drawRays(redRays, redMesh);
  };

  const degrees = (t: number) => `${Math.round(t) < 0 ? '−' : ''}${Math.abs(Math.round(t))} °C`;
  const tags: SimLabel[] = [
    { id: 'in', position: new THREE.Vector3(), text: 'Sunlight in' },
    { id: 'gas', position: new THREE.Vector3(), text: '' },
  ];

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      const make = (g: THREE.BufferGeometry, colour: number) => {
        const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide, toneMapped: false }), RAY.most);
        m.count = 0;
        m.frustumCulled = false;
        rig.root.add(m);
        return m;
      };
      // sunlight has the shorter waves, infrared the longer ones
      sunMesh = make(waveGeometry(0.17, 5, 0.017, 0.0055), SUN);
      redMesh = make(waveGeometry(0.17, 2, 0.022, 0.0065), INFRARED);
      ice = new THREE.Mesh(rig.iceGeometry(), new THREE.MeshStandardMaterial({ color: 0xf1f7fb, roughness: 0.6, transparent: true, opacity: 0 }));
      rig.root.add(ice);
      mols.forEach((m, i) => {
        rig.tray(i, m.at);
        m.clip = null;
        m.held = false;
      });
      count();
      // the rays are already on their way when the student arrives
      for (let i = 0; i < 40; i++) stepRays(0.05);
      hands.start();
    },
    update(dt) {
      clock += dt;
      model.step(dt);
      mols.forEach((m, i) => {
        if (!m.held) {
          if (m.clip === null) rig.tray(i, goal);
          else rig.wire(m.clip, goal);
          m.at.lerp(goal, 1 - Math.exp(-9 * dt));
        }
        m.shaking = Math.max(0, m.shaking - dt * 1.6);
        const k = ctx.reducedMotion ? 0 : m.shaking;
        rig.setMolecule(i, m.at, Math.sin(clock * 34 + i) * 0.13 * k, 1 + Math.sin(clock * 41 + i) * 0.1 * k);
      });
      rig.moleculesMoved();
      stepRays(dt);
      rig.setColumns(model.in, model.out, model.ground);
      if (ice) {
        // white when frozen: gone by 5 °C
        ice.material.opacity = Math.max(0, Math.min(0.92, (5 - model.ground) / 20));
        ice.visible = ice.material.opacity > 0.01;
      }
      const stage = model.solved ? 'done' : model.tipped ? 'tipped' : model.mild ? 'mild' : model.bare ? 'bare' : '';
      if (stage !== told) {
        if (told !== null && stage && stage !== 'done') ctx.sound('ping');
        told = stage;
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const n = model.n;
      if (model.solved) return `Balanced again at ${degrees(model.ground)}, warmer than before. The ground had to warm up until as much energy left for space as came in.`;
      if (!model.bare) {
        if (n > 0) return 'First see the Earth with no greenhouse gases: put every molecule back in the tray.';
        return 'No greenhouse gases: all the infrared (red) that the ground gives out goes straight to space. As much leaves as comes in, and the ground is frozen at −18 °C.';
      }
      if (!model.mild) {
        if (n === 0) return 'With no greenhouse gases all the infrared (red) goes straight out to space, and the ground is frozen at −18 °C. Lift a molecule out of the tray and hang it on the wire. What changes: the yellow rays or the red ones?';
        if (!model.balanced && clock - moved < 9) return model.out < model.in ? 'The molecules take in some of the infrared and send half of it back down. Less energy leaves than comes in, so the ground is warming.' : 'More energy leaves than comes in, so the ground is cooling.';
        if (model.ground > GH.want[1]) return `Too warm: the Earth’s average is about 15 °C and this is ${degrees(model.ground)}. Take a molecule out.`;
        return `Balanced at ${degrees(model.ground)}. The Earth’s average is about 15 °C. How many molecules does it take to reach that?`;
      }
      if (!model.tipped) return n >= GH.most ? 'Watch the two columns on the left.' : `${n} molecules hold the ground at ${degrees(model.ground)}, with as much energy going out as coming in. Now add one more and watch the two columns on the left.`;
      if (n < GH.most) return 'Put the last molecule back on the wire and wait for the two columns to come level.';
      return 'Less energy leaves than comes in, so the ground is warming. Wait for the two columns to come level: what brings the energy going out back up?';
    },
    readout() {
      return [
        { label: 'Sunlight taken in', value: `${Math.round(model.in)} J each second` },
        { label: 'Infrared out to space', value: `${Math.round(model.out)} J each second`, tone: model.balanced ? 'ok' : 'plain' },
        { label: 'Ground', value: `${degrees(model.ground)} with ${model.n === 1 ? '1 molecule' : `${model.n} molecules`}` },
      ];
    },
    controls() {
      return [
        {
          id: 'less',
          label: 'Take one out',
          disabled: model.n === 0,
          run: () => {
            const on = hung();
            const m = [...ORDER].reverse().map((k) => on.find((x) => x.clip === k)).find((x) => x && !x.held);
            if (m) drop(m);
          },
        },
        {
          id: 'more',
          label: 'Hang one in the air',
          disabled: model.n >= GH.most,
          run: () => {
            const m = mols.find((x) => x.clip === null && !x.held);
            if (m) hang(m);
          },
        },
      ];
    },
    labels() {
      rig.root.localToWorld(tags[0].position.set(-0.52, rig.space - 0.1, rig.rayZ));
      const m = hung().find((x) => x.clip === 3);
      tags[1].text = 'Infrared';
      tags[1].sub = m ? 'taken in, half sent back down' : 'from the ground';
      rig.root.localToWorld(m ? tags[1].position.set(0.7, 1.36, rig.rayZ) : tags[1].position.set(0.7, 1.5, rig.rayZ));
      return tags;
    },
    stop() {
      hands.dispose();
      for (const m of [sunMesh, redMesh]) {
        if (!m) continue;
        m.removeFromParent();
        m.geometry.dispose();
        m.material.dispose();
        m.dispose();
      }
      sunMesh = redMesh = null;
      if (ice) {
        ice.removeFromParent();
        ice.geometry.dispose();
        ice.material.dispose();
        ice = null;
      }
      rig.grips.forEach((_, i) => rig.setMolecule(i, rig.tray(i, P).clone(), 0, 1));
      rig.moleculesMoved();
      rig.setColumns(GH.sun, GH.sun, -18);
    },
  };
}
