// The sea breeze station: the student swings the lamp for the Sun round the hoop and watches the thermometers in the sand and in
// the water, holds the smoke stick in the tank and sees its smoke carried round by the air, by day and by night, and
// then hangs four wooden arrows on the two pictures of the beach. Everything is handled on the exhibit; the buttons do
// the same. The model (beach-breeze.model.ts) holds the temperatures, the breeze, the flow of the air and the matches.
import * as THREE from 'three';
import { clamp } from '../../../core/math';
import { clockText } from '../../../game/clock';
import { nearest } from '../../../world/camp/parts';
import { type BreezeRig } from '../../../world/exhibits/beach/beach-breeze';
import { localView, Views } from '../../../world/fair/views';
import { Hands, onPlane, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { AIR_BOX, airAt, ARROWS, BreezeModel, HOOKS, MINUTES, type Arrow, type Hook } from './beach-breeze.model';

const degrees = (t: number): string => `${Math.round(t)} °C`;
const ARROW_NAME: Record<Arrow, string> = { sea: 'Sea breeze', land: 'Land breeze', rise1: 'Rising air', rise2: 'Rising air' };

/** Puffs of smoke from the end of the stick, each carried along by the air where it is. One draw call. */
class Smoke {
  readonly mesh: THREE.InstancedMesh;
  private readonly life: number;
  private readonly list: { x: number; y: number; z: number; age: number; seed: number }[];
  private next = 0;
  private wait = 0;
  private readonly material: THREE.ShaderMaterial;

  constructor(private readonly calm: boolean, private readonly air: { x: number; y: number; z: number }) {
    const N = 230;
    this.life = calm ? 20 : 13;
    this.list = Array.from({ length: N }, (_, i) => ({ x: 0, y: 0, z: 0, age: Infinity, seed: (i * 0.618034) % 1 }));
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2));
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: `attribute vec2 aPuff; varying vec2 vUv; varying float vA; varying float vS;
        void main(){ vUv = uv - 0.5; vS = aPuff.y; float t = aPuff.x;
          vA = smoothstep(0.0, 0.03, t) * pow(max(0.0, 1.0 - t), 1.15) * step(t, 0.999);
          vec4 mv = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
          mv.xy += vUv * (0.045 + 0.13 * sqrt(t)); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vUv; varying float vA; varying float vS;
        void main(){ float r = length(vUv) * 2.0; float a = pow(max(0.0, 1.0 - r), 1.6) * vA * 0.42;
          gl_FragColor = vec4(mix(vec3(0.93, 0.95, 0.98), vec3(0.78, 0.82, 0.88), vS), a); }`,
    });
    this.mesh = new THREE.InstancedMesh(g, this.material, N);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.write();
  }

  /** `from`: the end of the stick in the exhibit's own space, or null while it gives off no smoke; `w`: the breeze in the tank */
  step(dt: number, from: THREE.Vector3 | null, w: number, t: number): void {
    const slow = this.calm ? 0.5 : 1;
    const { half, height } = AIR_BOX;
    this.wait -= dt;
    while (from && this.wait <= 0) {
      this.wait += this.life / this.list.length;
      const p = this.list[this.next++ % this.list.length];
      Object.assign(p, { x: from.x - this.air.x + (p.seed - 0.5) * 0.012, y: from.y - this.air.y, z: from.z + (((p.seed * 7) % 1) - 0.5) * 0.03, age: 0 });
    }
    if (!from) this.wait = 0;
    for (const p of this.list) {
      if (p.age >= this.life) continue;
      p.age += dt;
      const [u, v] = airAt(p.x / half, p.y / height, w);
      // it spreads a little by itself, and in still air it rises slowly, warm from the stick
      const still = 0.05 * Math.max(0, 1 - Math.abs(w) * 4) * Math.max(0, 1 - p.age / 5);
      const wander = 0.02 * Math.sin(p.seed * 40 + t * (0.8 + p.seed));
      p.x = clamp(p.x + (u + wander) * dt * slow, -half + 0.02, half - 0.02);
      p.y = clamp(p.y + (v + still + 0.018 * Math.sin(p.seed * 71 + t * (0.7 + p.seed))) * dt * slow, 0.015, height - 0.03);
      p.z += (p.seed - 0.5) * 0.012 * dt;
    }
    this.write();
  }

  private write(): void {
    const puff = this.mesh.geometry.attributes.aPuff as THREE.InstancedBufferAttribute;
    const m = this.mesh.instanceMatrix.array as Float32Array;
    this.list.forEach((p, i) => {
      m[i * 16] = m[i * 16 + 5] = m[i * 16 + 10] = m[i * 16 + 15] = 1;
      m[i * 16 + 12] = p.x + this.air.x;
      m[i * 16 + 13] = p.y + this.air.y;
      m[i * 16 + 14] = p.z;
      puff.setXY(i, Math.min(1, p.age / this.life), p.seed);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    puff.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.material.dispose();
  }
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as BreezeRig;
  const model = new BreezeModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  // (on a phone held sideways the panel stands beside the exhibit, which then has the whole height of the screen)
  const whole = (): 'all' | 'beside' => (ctx.canvas.clientHeight < 480 && ctx.camera.aspect > 1.5 ? 'beside' : 'all');
  const views = new Views<'all' | 'beside' | 'board'>(ctx.camera, { all: { shot: ctx.shot, halfWidth: 1.62 }, beside: { shot: localView(rig.root, rig.beside), halfWidth: 1.62 }, board: { shot: localView(rig.root, rig.board), halfWidth: 1.2 } }, whole());
  const atBoard = (): boolean => views.view === 'board';
  rig.root.updateWorldMatrix(true, false);
  const toWorld = (v: THREE.Vector3): THREE.Vector3 => v.clone().applyMatrix4(rig.root.matrixWorld);
  const inverse = rig.root.matrixWorld.clone().invert();
  const axis = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).transformDirection(rig.root.matrixWorld);
  const [out, right] = [axis(0, 0, 1), axis(1, 0, 0)];
  const hit = new THREE.Vector3();

  let time = 0;
  let running = false;
  let note = '';
  let noteFor = 0;
  let smoke: Smoke | null = null;
  /** an hour the lamp is on its way to, with the buttons: how many minutes are left to go */
  let going = 0;
  const S = rig.places.stick;
  const stick = { at: S.rest.clone(), to: null as THREE.Vector3 | null, lit: false, held: false, off: new THREE.Vector3() };
  const turner = new Turner(toWorld(rig.places.hoop), out, right);
  const arrows = Object.fromEntries(ARROWS.map((a) => [a, { at: rig.places.rack(a), held: false, off: new THREE.Vector3() }])) as Record<Arrow, { at: THREE.Vector3; held: boolean; off: THREE.Vector3 }>;

  const say = (text: string): void => {
    note = text;
    noteFor = 8;
  };
  const turnLamp = (minutes: number): void => {
    const hour = Math.floor(model.minutes / 60);
    model.turn(model.minutes + minutes);
    if (Math.floor(model.minutes / 60) !== hour) ctx.sound('tick');
  };
  const swing = (to: number): void => {
    // round the hoop the way the Sun goes
    going = (((to - model.minutes) % MINUTES) + MINUTES) % MINUTES;
  };
  const light = (): void => {
    if (!stick.lit) ctx.sound('hiss');
    stick.lit = true;
  };

  hands.add({
    object: rig.grips.lamp,
    hint: true,
    enabled: () => !atBoard(),
    onGrab(ray) {
      going = 0;
      turner.grab(ray);
    },
    onDrag: (ray) => turnLamp((turner.drag(ray) / (2 * Math.PI)) * MINUTES),
  });
  const handleAt = (p: THREE.Vector3): THREE.Vector3 => p.clone().add(S.grip);
  hands.add({
    object: rig.grips.stick,
    hint: true,
    enabled: () => !atBoard(),
    onGrab(ray) {
      stick.held = true;
      stick.to = null;
      light();
      const p = toWorld(handleAt(stick.at));
      if (onPlane(ray, p, out, hit)) stick.off.copy(p).sub(hit);
    },
    onDrag(ray) {
      if (!onPlane(ray, toWorld(handleAt(stick.at)), out, hit)) return;
      hit.add(stick.off).applyMatrix4(inverse).sub(S.grip);
      stick.at.set(clamp(hit.x, S.minX, S.maxX), clamp(hit.y, S.minY, S.maxY), S.z);
    },
    onRelease() {
      stick.held = false;
    },
  });

  const WHY_NOT: Record<'sea' | 'land' | 'rise', string> = {
    sea: 'A breeze is named after the place it comes from, so this arrow shows wind from the sea. Look at the tank again: at which time of day does the smoke near the ground drift from the water to the sand?',
    land: 'A breeze is named after the place it comes from, so this arrow shows wind from the land. Look at the tank again: at which time does the smoke near the ground drift from the sand to the water?',
    rise: 'Warm air is less dense and rises. Read the two thermometers for that time of day: is the sand warmer, or the water?',
  };
  const hang = (a: Arrow, h: Hook): void => {
    const how = model.hang(a, h);
    if (how === 'right') {
      ctx.sound('right');
      noteFor = 0;
      return;
    }
    ctx.sound('wrong');
    // which place an arrow is meant for shows from its shape, so say that first
    const lies = a === 'sea' || a === 'land';
    if (how === 'taken') say('An arrow for rising air hangs there already. The other picture needs one too.');
    else if (lies !== h.endsWith('wind')) say(lies ? 'This arrow is for the wind near the ground: hang it in the long place, low in one of the pictures.' : 'This arrow is for rising air: hang it in one of the upright places, over the sea or over the land.');
    else say(WHY_NOT[lies ? (a as 'sea' | 'land') : 'rise']);
  };
  let taken: Arrow = 'sea';
  for (const a of ARROWS)
    hands.add({
      object: rig.grips.arrows[a],
      hint: rig.grips.heads[a],
      enabled: () => model.allSeen && model.hung[a] === null,
      onGrab(ray) {
        taken = nearest(ray, ARROWS.filter((x) => model.hung[x] === null).map((x) => [x, rig.grips.arrows[x]] as const)) ?? a;
        const c = arrows[taken];
        c.held = true;
        const p = toWorld(c.at);
        if (onPlane(ray, p, out, hit)) c.off.copy(p).sub(hit);
        else c.off.set(0, 0, 0);
      },
      onDrag(ray) {
        const c = arrows[taken];
        if (onPlane(ray, toWorld(c.at), out, hit)) c.at.copy(hit.add(c.off)).applyMatrix4(inverse);
      },
      onRelease() {
        const c = arrows[taken];
        c.held = false;
        let best: Hook | null = null;
        let d = 0.2;
        for (const h of HOOKS) {
          const p = rig.places.hook(h);
          const far = Math.hypot(p.x - c.at.x, p.y - c.at.y);
          if (far < d) [best, d] = [h, far];
        }
        if (best) hang(taken, best);
      },
    });

  /** which part of the day is still to be watched */
  const missing = (): 'day' | 'night' | null => (!model.seen('day') ? 'day' : !model.seen('night') ? 'night' : null);
  let wasSeen = false;

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      rig.busy = true;
      smoke = new Smoke(ctx.reducedMotion, rig.places.air);
      rig.root.add(smoke.mesh);
      hands.start();
    },
    update(dt) {
      time += dt;
      noteFor = Math.max(0, noteFor - dt);
      if (going > 0) {
        // a quarter of a turn a second
        const step = Math.min(going, (MINUTES / 4) * dt);
        turnLamp(step);
        going -= step;
        if (going < 0.01) going = 0;
      }
      if (stick.to && !stick.held) {
        stick.at.lerp(stick.to, 1 - Math.exp(-dt * 5));
        if (stick.at.distanceTo(stick.to) < 0.004) stick.to = null;
      }
      // the smoke has to be in view to count as watched, and the lamp left alone for a moment
      model.step(dt, stick.lit && !atBoard());
      if (model.allSeen && !wasSeen) {
        wasSeen = true;
        ctx.sound('find');
        views.look('board');
      }
      rig.setTime(model.minutes);
      rig.setWind(model.flow, ctx.reducedMotion ? time * 0.2 : time);
      rig.setStick(stick.at.x, stick.at.y, stick.lit);
      smoke?.step(dt, stick.lit ? stick.at : null, model.flow, time);
      for (const a of ARROWS) {
        const h = model.hung[a];
        const c = arrows[a];
        if (!c.held) c.at.lerp(h ? rig.places.hook(h) : rig.places.rack(a), 1 - Math.exp(-dt * 9));
        rig.setArrow(a, c.at.x, c.at.y, c.at.z + (c.held ? 0.05 : 0));
      }
      // (the phone may be turned round while the student works)
      if (!atBoard()) views.look(whole());
      views.update(dt, ctx.reducedMotion);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (noteFor > 0) return note;
      if (model.solved) return 'Both pictures are right. Warm air rises over the warmer side, and near the ground cooler air flows in from the other side to take its place.';
      if (!model.warmed) return 'The lamp is the Sun: over the tank it is day, under the table it is night. Swing it to the early afternoon and watch the thermometers.';
      if (!stick.lit) return `${model.sand - model.sea > 5 ? 'Now the sand is much hotter than the water. ' : ''}Take the smoke stick by its red handle and hold it in the tank.`;
      if (!model.seen('day')) return model.flow > 0.6 ? 'Watch the smoke. Hold the stick in other places too: near the ground, over the sand, under the lid.' : 'Swing the lamp to the early afternoon and see where the smoke drifts.';
      if (!model.cooled) return 'So the air moves this way by day. Now swing the lamp under the table, to the middle of the night, and read the thermometers again.';
      if (!model.seen('night')) return model.flow < -0.25 ? 'Now the sand is the cooler side. Watch the smoke: which way does it drift near the ground?' : 'Swing the lamp to the middle of the night and see where the smoke drifts.';
      const a = model.next!;
      if (a === 'sea' || a === 'land') return `Now hang the arrows on the pictures. A breeze is named after the place it comes from. Does “${ARROW_NAME[a]}” belong to the day or to the night?`;
      return model.hung.rise1 === null ? 'Hang one red arrow in each picture: over which side does the warm air rise, the sea or the land?' : 'One red arrow is left, for the other picture. Over which side does the air rise there?';
    },
    readout() {
      const night = model.minutes < 6 * 60 + 30 || model.minutes >= 19 * 60 + 30;
      return [
        { label: 'Time', value: clockText(Math.round(model.minutes / 10) * 10) },
        { label: 'Sand and water', value: `${degrees(model.sand)} and ${degrees(model.sea)}`, tone: model.warmed && model.cooled ? ('ok' as const) : undefined },
        {
          label: 'Smoke watched',
          value: model.allSeen ? 'By day and by night' : model.seen('day') ? 'By day' : model.seen('night') ? 'By night' : stick.lit ? (night ? 'Night: keep watching' : 'Day: keep watching') : 'Not yet',
          tone: model.allSeen ? ('ok' as const) : undefined,
        },
      ];
    },
    controls() {
      const look = { id: 'look', label: atBoard() ? 'See the tank' : 'See the pictures', icon: 'none' as const, run: () => views.look(atBoard() ? whole() : 'board') };
      if (model.allSeen && atBoard()) {
        const a = model.next;
        if (!a) return [look];
        if (a === 'sea' || a === 'land')
          return [
            { id: 'day', label: `${ARROW_NAME[a]}: day`, icon: 'none' as const, run: () => hang(a, 'day-wind') },
            { id: 'night', label: `${ARROW_NAME[a]}: night`, icon: 'none' as const, run: () => hang(a, 'night-wind') },
            look,
          ];
        // the two red arrows are alike: the picture that has none yet, the one by day first
        const when = model.hung.rise1 === 'day-land' || model.hung.rise2 === 'day-land' ? 'night' : 'day';
        return [
          { id: 'sea', label: `${when === 'day' ? 'Day' : 'Night'}: over the sea`, icon: 'none' as const, run: () => hang(a, `${when}-sea`) },
          { id: 'land', label: `${when === 'day' ? 'Day' : 'Night'}: over the land`, icon: 'none' as const, run: () => hang(a, `${when}-land`) },
          look,
        ];
      }
      const spots: [number, number][] = [[0, S.minY + 0.06], [0.55, S.minY + 0.2], [0.1, S.maxY - 0.04], [-0.6, S.minY + 0.25]];
      const m = missing();
      return [
        { id: 'back', label: '3 hours back', disabled: going > 0, run: () => (views.look(whole()), turnLamp(-180)) },
        { id: 'on', label: '3 hours on', disabled: going > 0, run: () => (views.look(whole()), swing(model.minutes + 180)) },
        {
          id: 'smoke',
          label: stick.lit ? 'Move the smoke' : 'Smoke in the tank',
          icon: 'none' as const,
          main: !!m && !stick.lit && model.warmed,
          run() {
            views.look(whole());
            if (stick.lit) {
              const i = spots.findIndex(([x, y]) => Math.hypot(x - (stick.to ?? stick.at).x, y - (stick.to ?? stick.at).y) < 0.06);
              stick.to = new THREE.Vector3(...spots[(i + 1) % spots.length], S.z);
            } else stick.to = new THREE.Vector3(...spots[0], S.z);
            light();
          },
        },
        ...(model.allSeen ? [look] : []),
      ];
    },
    labels(): SimLabel[] {
      if (!running || atBoard()) return [];
      const g = rig.places.gauge;
      return [
        { id: 'sea', position: toWorld(g.sea), text: degrees(model.sea), sub: 'Water' },
        { id: 'sand', position: toWorld(g.sand), text: degrees(model.sand), sub: 'Sand' },
      ];
    },
    // (nothing of its own on the panel; named here so that the panel draws the buttons again when they change)
    panel: null,
    stop() {
      running = false;
      rig.busy = false;
      hands.dispose();
      smoke?.dispose();
      smoke = null;
      // the stick goes back; the arrows stay where they hang once they are right, and the next start takes them down
      rig.setStick(S.rest.x, S.rest.y, false);
      if (!model.solved) for (const a of ARROWS) {
        const p = rig.places.rack(a);
        rig.setArrow(a, p.x, p.y, p.z);
      }
    },
  };
}
