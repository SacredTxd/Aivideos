// The singing station: the student pulls the string of a one-string guitar aside and lets go, watches the sound go
// through the air to a listening owl, slides the clamp along the neck to shorten the string until the note is an
// octave higher, then swings the clap boards shut, reads how long the echo took and hangs the right distance on the
// post. Everything is handled on the exhibit; the buttons do the same. The model (camp-singing.model.ts) holds the numbers.
import * as THREE from 'three';
import { clamp, TAU } from '../../../core/math';
import { RIBBON_X, STRING, type Sign, type SingingRig } from '../../../world/exhibits/camp/camp-singing';
import { nearest } from '../../../world/camp/parts';
import { localView, Views } from '../../../world/fair/views';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { frequency, lengthAt, LISTENER, loudness, OPEN, ROCK, SHORTEST, SIGNS, SingingModel, SLOW, SOUND, wavelength } from './camp-singing.model';

/** the furthest the string can be pulled aside, in metres */
const PULL = 0.28;
/** how wide the string and the air are drawn to swing at the loudest (both much wider than life) */
const SWING = 0.085;
const CROWD = 0.8;
/** the clap boards stand this far open, in radians */
const AJAR = 0.5;
/** the note dies away in this many seconds of the picture */
const FADE = 15;

/** Dots of air between the string and the owl. Each moves to and fro about its own place; the pattern travels. */
function makeAir(): { points: THREE.Points; set(o: { k: number; phase: number; front: number; amp: number; height: number }): void; dispose(): void } {
  const N = 1500;
  const at: number[] = [];
  for (let i = 0; i < N; i++) {
    // evenly spread along the way, and scattered over a band 0.75 m high and 0.3 m deep
    at.push(0.08 + ((i + 0.5) / N) * (LISTENER - 0.2), 0.72 + ((i * 0.618034) % 1) * 0.76, -0.15 + ((i * 0.754877) % 1) * 0.3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  const uniforms = { k: { value: 1 }, phase: { value: 0 }, front: { value: 0 }, amp: { value: 0 }, height: { value: 720 }, x0: { value: STRING.x } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: `uniform float k; uniform float phase; uniform float front; uniform float amp; uniform float height; uniform float x0; varying float vCrowd;
      void main(){
        float on = 1.0 - smoothstep(front - 0.3, front, position.x);
        // displacement along the way the wave travels, and how much closer together the dots are for it
        float s = amp * sin(phase - k * position.x) * on;
        vCrowd = amp * k * cos(phase - k * position.x) * on;
        vec4 mv = modelViewMatrix * vec4(x0 + position.x + s, position.y, position.z, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(2.0, 0.021 * projectionMatrix[1][1] * height * 0.5 / -mv.z);
      }`,
    fragmentShader: `varying float vCrowd;
      void main(){ if (length(gl_PointCoord - 0.5) > 0.5) discard;
        vec3 c = mix(vec3(0.03, 0.16, 0.5), vec3(0.95, 0.42, 0.06), clamp(0.5 + vCrowd * 1.4, 0.0, 1.0));
        gl_FragColor = vec4(c, 0.5 + 0.45 * clamp(0.5 + vCrowd, 0.0, 1.0)); }`,
  });
  const points = new THREE.Points(g, material);
  points.frustumCulled = false;
  points.renderOrder = 4;
  return {
    points,
    set(o) {
      uniforms.k.value = o.k;
      uniforms.phase.value = o.phase;
      uniforms.front.value = o.front;
      uniforms.amp.value = o.amp;
      uniforms.height.value = o.height;
    },
    dispose() {
      points.removeFromParent();
      g.dispose();
      material.dispose();
    },
  };
}

/** The front of the clap as it goes out to the rock face and comes back: a low curved band that grows as it travels. */
function makePulse(): { group: THREE.Group; set(seconds: number | null): void; dispose(): void } {
  const arc = (half: number, towards: number): THREE.BufferGeometry => {
    const pos: number[] = [];
    const idx: number[] = [];
    const N = 24;
    for (let i = 0; i <= N; i++) {
      const a = -half + (2 * half * i) / N;
      for (const y of [0, 1]) pos.push(Math.sin(a), y, Math.cos(a) * towards);
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    return g;
  };
  const material = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const out = new THREE.Mesh(arc(0.26, -1), material);
  const back = new THREE.Mesh(arc(0.12, 1), material);
  const group = new THREE.Group();
  group.add(out, back);
  for (const m of [out, back]) {
    m.frustumCulled = false;
    m.renderOrder = 4;
    m.visible = false;
  }
  const z = -0.9;
  return {
    group,
    set(seconds) {
      const r = seconds === null ? 0 : seconds * SOUND;
      const there = r <= ROCK;
      out.visible = seconds !== null && r > 0.3 && there;
      back.visible = seconds !== null && !there && r < 2 * ROCK - 1;
      const high = 0.5 + Math.min(r, ROCK) * 0.06;
      // the echo spreads as if it came from as far behind the rock face as the boards are in front of it
      (there ? out : back).position.set(0, 0.8, there ? z : z - 2 * ROCK);
      (there ? out : back).scale.set(Math.max(r, 0.01), high, Math.max(r, 0.01));
    },
    dispose() {
      group.removeFromParent();
      out.geometry.dispose();
      back.geometry.dispose();
      material.dispose();
    },
  };
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SingingRig;
  const model = new SingingModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const views = new Views<'near' | 'far'>(ctx.camera, { near: { shot: ctx.shot, halfWidth: 2.95 }, far: { shot: localView(rig.root, rig.far), halfWidth: 1.55 } }, 'near');
  rig.root.updateWorldMatrix(true, false);
  const inverse = rig.root.matrixWorld.clone().invert();
  const toWorld = (v: THREE.Vector3): THREE.Vector3 => v.clone().applyMatrix4(rig.root.matrixWorld);
  const facing = new THREE.Vector3(0, 0, 1).transformDirection(rig.root.matrixWorld);
  const hit = new THREE.Vector3();
  /** where the pointer meets the plane of something that faces the visitor, in the exhibit's own space */
  const inPlane = (ray: THREE.Ray, at: THREE.Vector3): THREE.Vector3 | null => (onPlane(ray, toWorld(at), facing, hit) ? hit.applyMatrix4(inverse) : null);

  let running = false;
  let note = '';
  let noteFor = 0;
  const say = (text: string) => {
    note = text;
    noteFor = 7;
  };
  /** the string while a hand (or a button) pulls it */
  const pull = { held: false, bend: 0, peak: 0.5, off: 0, auto: 0, amp: 0 };
  const slide = { held: false, off: 0, y: lengthAt(OPEN), shown: lengthAt(OPEN) };
  const boards = { open: AJAR, held: false, off: 0, struck: false, closing: false, rest: 0 };
  const signs = Object.fromEntries(SIGNS.map((m) => [m, { at: rig.places.rack(m), held: false, off: new THREE.Vector3() }])) as Record<Sign, { at: THREE.Vector3; held: boolean; off: THREE.Vector3 }>;
  let onward = 0;
  let air: ReturnType<typeof makeAir> | null = null;
  let pulse: ReturnType<typeof makePulse> | null = null;
  let tone: { v: ReturnType<SimContext['voice']>; t: number; level: number } | null = null;
  let clapSound: { v: ReturnType<SimContext['voice']>; t: number } | null = null;

  const damp = () => {
    model.note = null;
    model.heard = null;
    tone?.v.stop();
    tone = null;
  };
  const release = (amp: number) => {
    model.pluck(amp);
    tone?.v.stop();
    tone = { v: ctx.voice('triangle', frequency(model.length)), t: 0, level: 0.12 + 0.38 * amp };
  };
  const setMarks = (n: number) => {
    const m = clamp(n, SHORTEST, OPEN);
    if (m === model.marks) return;
    model.marks = m;
    ctx.sound('tick');
    damp();
  };
  const strike = () => {
    model.strike();
    boards.struck = true;
    boards.rest = 0.45;
    clapSound?.v.stop();
    clapSound = { v: ctx.voice('noise', 2600), t: 0 };
  };
  const hang = (sign: Sign) => {
    if (model.hang(sign)) {
      ctx.sound('right');
      noteFor = 0;
      return;
    }
    ctx.sound('wrong');
    say(sign === 170 ? '340 m/s × 0.50 s = 170 m is how far the sound travelled. It went to the rock face and back.' : 'Distance is speed multiplied by time, not divided by it. And the sound went there and back.');
  };
  const far = () => views.view === 'far';

  /** the clamp sits on the string, and a finger covers both: below it the hand takes the string, at it and above it the clamp */
  let taken: 'string' | 'clamp' = 'string';
  const grab = (at: 'string' | 'clamp') => (ray: THREE.Ray) => {
    const p = inPlane(ray, rig.places.bridge);
    const y = p ? p.y - rig.places.bridge.y : 0;
    taken = p ? (y < model.length - 0.12 ? 'string' : 'clamp') : at;
    if (taken === 'clamp') {
      slide.held = true;
      slide.y = model.length;
      slide.off = p ? y - slide.y : 0;
    } else if (p) {
      damp();
      pull.held = true;
      pull.off = p.x;
      pull.peak = clamp(y / model.length, 0.15, 0.85);
      pull.bend = 0;
    }
  };
  const drag = (ray: THREE.Ray) => {
    const p = inPlane(ray, rig.places.bridge);
    if (!p) return;
    if (taken === 'string') pull.bend = clamp(p.x - pull.off, -PULL, PULL);
    else {
      slide.y = clamp(p.y - rig.places.bridge.y - slide.off, lengthAt(SHORTEST), lengthAt(OPEN));
      setMarks(Math.round(slide.y / lengthAt(1)));
    }
  };
  const letGo = () => {
    slide.held = false;
    if (!pull.held) return;
    pull.held = false;
    if (Math.abs(pull.bend) > 0.015) release(Math.abs(pull.bend) / PULL);
    pull.bend = 0;
  };
  for (const at of ['string', 'clamp'] as const)
    hands.add({
      object: rig.grips[at],
      hint: true,
      enabled: () => !far() && pull.auto === 0,
      onGrab: grab(at),
      onDrag: drag,
      onRelease: letGo,
      // a tap on the string plucks it softly
      onTap: () => taken === 'string' && release(0.4),
    });
  hands.add({
    object: rig.grips.boards,
    hint: true,
    enabled: far,
    onGrab(ray) {
      const p = inPlane(ray, rig.places.clap);
      boards.held = true;
      boards.struck = false;
      boards.closing = false;
      boards.off = p?.x ?? 0;
    },
    onDrag(ray) {
      const p = inPlane(ray, rig.places.clap);
      if (!p || boards.struck) return;
      boards.open = clamp(AJAR - Math.abs(p.x - boards.off) * 3.2, 0, AJAR);
      if (boards.open === 0) strike();
    },
    onRelease() {
      boards.held = false;
    },
    onTap() {
      boards.closing = true;
    },
  });
  // three signs, one under the other: the hand takes the one nearest to it
  let sign: Sign = 85;
  for (const m of SIGNS)
    hands.add({
      object: rig.grips.signs[m],
      enabled: () => far() && model.timed && model.sign === null,
      onGrab(ray) {
        sign = nearest(ray, SIGNS.map((x) => [x, rig.grips.signs[x]] as const)) ?? m;
        const s = signs[sign];
        s.held = true;
        const p = inPlane(ray, s.at);
        if (p) s.off.copy(s.at).sub(p);
      },
      onDrag(ray) {
        const s = signs[sign];
        const p = inPlane(ray, s.at);
        if (p) s.at.copy(p.add(s.off));
      },
      onRelease() {
        const s = signs[sign];
        s.held = false;
        const h = rig.places.hook;
        if (Math.hypot(s.at.x - h.x, s.at.y - h.y) < 0.4) hang(sign);
      },
    });

  /** how strongly the string still swings, 0 to 1 */
  const ringing = (): number => (model.note ? model.note.amp * Math.exp((-model.note.t * SLOW) / FADE) : 0);
  const hz = (f: number): string => `${Math.round(f)} Hz`;

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      air = makeAir();
      pulse = makePulse();
      rig.root.add(air.points, pulse.group);
      hands.start();
      rig.showSigns(false);
    },
    update(dt) {
      noteFor = Math.max(0, noteFor - dt);
      /* a button's pluck: pulled aside, then let go */
      if (pull.auto > 0) {
        pull.auto = Math.max(0, pull.auto - dt);
        pull.bend = -PULL * pull.amp * (1 - pull.auto / 0.4);
        if (pull.auto === 0) {
          pull.bend = 0;
          release(pull.amp);
        }
      }
      model.step(dt);

      /* the string, the clamp, the air and what stands in it */
      const n = model.note;
      const ring = ringing();
      const phase = n ? TAU * n.hz * n.t : 0;
      const k = n ? TAU / wavelength(n.hz) : 1;
      const held = pull.held || pull.auto > 0;
      rig.setString(model.length, held ? pull.bend : SWING * ring * (model.marks / OPEN) * Math.sin(phase), held ? pull.peak : 0.5, held);
      slide.shown += ((slide.held ? slide.y : model.length) - slide.shown) * (1 - Math.exp(-dt * 16));
      rig.setClamp(slide.shown);
      const front = n ? n.t * SOUND : 0;
      const reach = (CROWD * ring) / k;
      if (air) {
        air.points.visible = !far();
        air.set({ k, phase, front, amp: reach, height: ctx.canvas.height });
      }
      const ribbonAt = RIBBON_X - STRING.x;
      rig.setRibbon(front > ribbonAt ? reach * Math.sin(phase - k * ribbonAt) * Math.min(1, (front - ribbonAt) / 0.3) : 0);
      rig.setEyes(model.heard ? ring * (0.8 + 0.2 * Math.sin(phase - k * LISTENER)) : 0);

      /* the sound itself, at its real pitch: it starts at once and dies away in about two seconds */
      if (tone) {
        tone.t += dt;
        tone.v.set(tone.level * Math.exp(-tone.t / 0.8));
        if (tone.t > 4) {
          tone.v.stop();
          tone = null;
        }
      }

      /* on to the echo once the string is done with */
      if (model.sung && !far() && !held && (onward += dt) > 2.4) {
        views.look('far');
        rig.showSigns(true);
      }

      /* the clap boards: struck, held shut for a moment, then opened again */
      if (boards.closing) {
        boards.open = Math.max(0, boards.open - dt * 5);
        if (boards.open === 0) {
          boards.closing = false;
          strike();
        }
      } else if (!boards.held) {
        boards.rest = Math.max(0, boards.rest - dt);
        if (boards.rest === 0) boards.open += (AJAR - boards.open) * (1 - Math.exp(-dt * 6));
      }
      rig.setBoards(boards.open);
      pulse?.set(model.clap !== null && !model.timed ? model.clap : null);
      if (clapSound) {
        const t = (clapSound.t += dt);
        const back = t - (2 * ROCK) / SOUND;
        clapSound.v.set(t < 0.07 ? 0.5 : back >= 0 && back < 0.09 ? 0.16 : 0);
        if (t > 1.2) {
          clapSound.v.stop();
          clapSound = null;
        }
      }

      /* the signs */
      for (const m of SIGNS) {
        const s = signs[m];
        if (!s.held) s.at.lerp(model.sign === m ? rig.places.hook : rig.places.rack(m), 1 - Math.exp(-dt * 9));
        rig.setSign(m, s.at.x, s.at.y, s.at.z);
      }
      views.update(dt, ctx.reducedMotion);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (noteFor > 0) return note;
      if (model.solved) return 'The rock face is 340 m/s × 0.50 s ÷ 2 = 85 m away.';
      if (far()) {
        if (model.claps === 0) return 'The camp can also send a sound back. Swing the two clap boards shut and listen for the echo from the rock face.';
        if (!model.timed) return 'The clap is on its way.';
        return 'The timer stopped when the echo came back. Sound travels at 340 m/s here. Hang the sign with the distance to the rock face on the post.';
      }
      if (!model.note && !model.open) return 'Take hold of the string, pull it aside and let go.';
      if (model.note && !model.heard) return `Watch the air. The picture runs ${SLOW} times slower than the real sound.`;
      if (!model.open) return 'Slide the orange clamp back up to the top of the neck and pluck the whole string.';
      if (!model.soft) return 'The owl hears you. Now pluck the same string again, more softly, and compare the string, the air and the owl’s eyes.';
      if (!model.loud) return 'Now pull the string further aside for a louder sound. Does the frequency change?';
      if (!model.octave) {
        const h = model.heard;
        if (h && Math.abs(h.hz - frequency(lengthAt(OPEN))) > 1) return `${hz(h.hz)} is ${h.hz < 220 ? 'less' : 'more'} than twice 110 Hz. Move the clamp and pluck again.`;
        return 'The next note of the song is one octave higher, with twice the frequency. Slide the orange clamp down the neck to shorten the string, and pluck again.';
      }
      return 'Half the length gives twice the frequency: one octave higher.';
    },
    readout() {
      const h = model.heard;
      if (far())
        return [
          { label: 'Speed of sound in the air here', value: `${SOUND} m/s` },
          { label: 'Clap to echo', value: model.clap === null ? 'Not timed yet' : `${model.clap.toFixed(2)} s`, tone: model.timed ? ('ok' as const) : undefined },
          { label: 'To the rock face', value: model.sign ? '340 m/s × 0.50 s ÷ 2 = 85 m' : 'Which sign?', tone: model.sign ? ('ok' as const) : undefined },
        ];
      return [
        { label: 'Part of the string that vibrates', value: `${model.length.toFixed(2)} m` },
        { label: 'The owl hears', value: h ? `${hz(h.hz)}, ${loudness(h.amp) === 'medium' ? 'neither soft nor loud' : loudness(h.amp)}` : model.note ? 'Nothing yet' : 'Nothing', tone: h && model.octave ? ('ok' as const) : undefined },
        { label: 'One octave above 110 Hz', value: model.octave ? '220 Hz, with half the length' : 'Not found yet', tone: model.octave ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      // the same four buttons serve both halves of the station
      if (far())
        return [
          { id: 'one', label: 'Strike the clap boards', disabled: boards.closing || (model.clap !== null && !model.timed), run: () => (boards.closing = true) },
          ...SIGNS.map((m, i) => ({ id: ['two', 'three', 'four'][i], label: `Hang “${m}\u00a0m”`, disabled: !model.timed || model.sign !== null, run: () => hang(m) })),
        ];
      const busy = pull.held || pull.auto > 0;
      const pluck = (amp: number) => () => {
        damp();
        pull.amp = amp;
        pull.peak = 0.5;
        pull.auto = 0.4;
      };
      return [
        { id: 'one', label: 'Pluck softly', disabled: busy, run: pluck(0.4) },
        { id: 'two', label: 'Pluck hard', disabled: busy, run: pluck(1) },
        { id: 'three', label: 'Make the string shorter', disabled: busy || model.marks === SHORTEST, run: () => setMarks(model.marks - 1) },
        { id: 'four', label: 'Make the string longer', disabled: busy || model.marks === OPEN, run: () => setMarks(model.marks + 1) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      if (far()) {
        if (model.clap !== null) out.push({ id: 'timer', position: toWorld(rig.places.timer), text: `${model.clap.toFixed(2)} s`, sub: model.timed ? 'there and back' : 'timer' });
        out.push({ id: 'rock', position: toWorld(new THREE.Vector3(0, 12, -0.9 - ROCK)), text: 'Rock face' });
        return out;
      }
      if (model.heard) out.push({ id: 'owl', position: toWorld(rig.places.owl), text: hz(model.heard.hz), sub: loudness(model.heard.amp) === 'medium' ? undefined : loudness(model.heard.amp) });
      const n = model.note;
      if (n && ringing() > 0.12) {
        // follow the first compression, and the rarefaction half a wave behind it, for as long as they are on their way
        const wave = wavelength(n.hz);
        const front = n.t * SOUND;
        const tag = (id: string, text: string, behind: number) => {
          let x = front - behind * wave;
          while (x > LISTENER - 0.5) x -= wave;
          if (x > 0.45) out.push({ id, position: toWorld(new THREE.Vector3(STRING.x + x, 1.5, 0)), text });
        };
        // the string first moves towards the owl, so a compression leads the way
        tag('comp', 'Compression', 0);
        tag('rare', 'Rarefaction', 0.5);
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      tone?.v.stop();
      clapSound?.v.stop();
      tone = clapSound = null;
      air?.dispose();
      pulse?.dispose();
      air = pulse = null;
      rig.setString(lengthAt(OPEN), 0, 0.5, false);
      rig.setClamp(lengthAt(OPEN));
      rig.setEyes(0);
      rig.setRibbon(0);
      rig.setBoards(AJAR);
      rig.showSigns(true);
      for (const m of SIGNS) {
        const at = rig.places.rack(m);
        rig.setSign(m, at.x, at.y, at.z);
      }
    },
  };
}
