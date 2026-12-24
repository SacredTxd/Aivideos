// The campfire station: the student pushes a steel poker and a wooden stick into the embers and watches the beads
// drop, swings a paper spiral over the fire and away from it, hangs three cards on stands beside the fire and reads
// the thermometers behind them, and then hangs four wooden tags at the evidence they belong to. Everything is handled
// on the exhibit; the buttons do the same. The model (beach-campfire.model.ts) holds the temperatures and the matches.
import * as THREE from 'three';
import { clamp, TAU } from '../../../core/math';
import { ARM, PULL, type CampfireRig } from '../../../world/exhibits/beach/beach-campfire';
import { nearest } from '../../../world/camp/parts';
import { localView, Views } from '../../../world/fair/views';
import { alongLine, Hands, onPlane, type Handle } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { AIR, BEADS, CampfireModel, CARDS, cardTemp, LAPSE, MELT, rodTemp, ROD_STOP, spin, TAGS, type Card, type Evidence, type Rod, type Tag } from './beach-campfire.model';

const RODS: Rod[] = ['steel', 'wood'];
const CARD_NAME: Record<Card, string> = { black: 'dull black', white: 'white', foil: 'shiny foil' };
const BELONGS: Record<Evidence, string> = { beads: 'Conduction', spiral: 'Convection', cards: 'Radiation' };
const capital = (text: string): string => text[0].toUpperCase() + text.slice(1);
const TAG_NAME: Record<Tag, string> = { conduction: 'Conduction', convection: 'Convection', radiation: 'Radiation', face: 'Your face' };
const PLACES: Evidence[] = ['beads', 'spiral', 'cards'];
const NOT_THERE: Record<Tag, string> = {
  conduction: 'Conduction passes thermal energy on through a material, from its hot end. Which evidence showed thermal energy moving along something?',
  convection: 'Convection is hot fluid rising while cooler fluid takes its place. Which evidence moved only above the fire?',
  radiation: 'Radiation travels out in all directions and needs nothing to carry it. Which evidence got warm beside the fire, with nothing touching it?',
  face: 'Your face is beside the fire. The hot air goes up past it, and nothing solid joins it to the fire. Which evidence was warmed in the same place?',
};

/** Waves of infrared going out from the fire: ribbons that ripple outwards, one to each card and two towards the benches. */
function makeWaves(targets: THREE.Vector3[]): { mesh: THREE.Mesh; set(time: number, strength: number): void; dispose(): void } {
  const SEG = 48;
  const pos: number[] = [];
  const dir: number[] = [];
  const at: number[] = [];
  const idx: number[] = [];
  const from = new THREE.Vector3();
  for (const t of targets) {
    const flat = new THREE.Vector3(t.x, 0, t.z).normalize();
    from.set(flat.x * 0.42, 0.55, flat.z * 0.42);
    const d = t.clone().sub(from);
    const len = d.length();
    d.normalize();
    const base = at.length / 2;
    for (let i = 0; i <= SEG; i++)
      for (const s of [-1, 1]) {
        const k = i / SEG;
        pos.push(from.x + d.x * len * k, from.y + d.y * len * k, from.z + d.z * len * k);
        dir.push(k, len, s);
        at.push(0, 0);
      }
    for (let i = 0; i < SEG; i++) idx.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aWave', new THREE.Float32BufferAttribute(dir, 3));
  g.setIndex(idx);
  const uniforms = { time: { value: 0 }, strength: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: `attribute vec3 aWave; uniform float time; varying float vA;
      void main(){ float k = aWave.x; float s = k * aWave.y;
        float env = smoothstep(0.0, 0.12, k) * (1.0 - smoothstep(0.93, 1.0, k));
        vec3 p = position + vec3(0.0, sin((s - time * 0.55) * 38.0) * 0.042 * env + aWave.z * 0.011, 0.0);
        vA = env; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float strength; varying float vA; void main(){ gl_FragColor = vec4(1.0, 0.24, 0.13, 0.85 * vA * strength); }`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    mesh,
    set(time, strength) {
      uniforms.time.value = time;
      uniforms.strength.value = strength;
      mesh.visible = strength > 0.01;
    },
    dispose() {
      mesh.removeFromParent();
      g.dispose();
      material.dispose();
    },
  };
}

/** The convection current: dots of cool air that come in along the ground, are heated and rise over the fire. */
function makeAir(): { mesh: THREE.Points; set(time: number, strength: number, height: number): void; dispose(): void } {
  const N = 110;
  const seed: number[] = [];
  for (let i = 0; i < N; i++) seed.push((i * 0.618034) % 1, (i * 0.754877) % 1, (i * 0.56984) % 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(seed, 3));
  const uniforms = { time: { value: 0 }, strength: { value: 0 }, height: { value: 720 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: `uniform float time; uniform float height; varying float vHot; varying float vA;
      void main(){
        float t = fract(position.x + time * 0.085);
        // in along the ground from every side but the back, then up over the fire
        float a = mix(-0.35, 3.5, position.y);
        float in01 = smoothstep(0.0, 0.5, t); float up = max(0.0, t - 0.42) / 0.58;
        float r = mix(1.75, 0.2 + 0.16 * position.z, in01) + up * up * 0.16;
        vec3 p = vec3(cos(a) * r, 0.2 + position.z * 0.16 + up * up * (2.6 - 0.8 * up) * 1.35, sin(a) * r);
        vHot = smoothstep(0.4, 0.62, t); vA = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.88, 1.0, t));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = 0.062 * projectionMatrix[1][1] * height * 0.5 / -mv.z;
      }`,
    fragmentShader: `uniform float strength; varying float vHot; varying float vA;
      void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
        vec3 c = mix(vec3(0.25, 0.62, 1.0), vec3(1.0, 0.45, 0.16), vHot);
        gl_FragColor = vec4(c * (r > 0.7 ? 0.45 : 1.0), vA * strength * 0.9); }`,
  });
  const mesh = new THREE.Points(g, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    mesh,
    set(time, strength, height) {
      uniforms.time.value = time;
      uniforms.strength.value = strength;
      uniforms.height.value = height;
      mesh.visible = strength > 0.01;
    },
    dispose() {
      mesh.removeFromParent();
      g.dispose();
      material.dispose();
    },
  };
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as CampfireRig;
  const model = new CampfireModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const views = new Views<'all' | 'close'>(ctx.camera, { all: { shot: ctx.shot, halfWidth: 2.95 }, close: { shot: localView(rig.root, rig.close), halfWidth: 0.72 } }, 'all');
  rig.root.updateWorldMatrix(true, false);
  const toWorld = (v: THREE.Vector3): THREE.Vector3 => v.clone().applyMatrix4(rig.root.matrixWorld);
  const inverse = rig.root.matrixWorld.clone().invert();
  const facing = new THREE.Vector3();
  const hit = new THREE.Vector3();

  let time = 0;
  let running = false;
  let note = '';
  let noteFor = 0;
  /** how far each rod is pulled back, and where it is going */
  const rods: Record<Rod, { back: number; to: number; held: boolean; grab: number; fell: (number | null)[] }> = {
    steel: { back: PULL, to: PULL, held: false, grab: 0, fell: BEADS.map(() => null) },
    wood: { back: PULL, to: PULL, held: false, grab: 0, fell: BEADS.map(() => null) },
  };
  const arm = { angle: ARM.rest, to: ARM.rest, held: false, off: 0, turn: 0, speed: 0 };
  /** things that are carried by hand and otherwise glide to their place */
  interface Carried {
    at: THREE.Vector3;
    yaw: number;
    held: boolean;
    off: THREE.Vector3;
  }
  const carried = (at: THREE.Vector3, yaw = 0): Carried => ({ at: at.clone(), yaw, held: false, off: new THREE.Vector3() });
  const cards = Object.fromEntries(CARDS.map((c) => [c, carried(rig.places.crate(c).at, rig.places.crate(c).yaw)])) as Record<Card, Carried>;
  const tags = Object.fromEntries(TAGS.map((t) => [t, carried(rig.places.rack(t))])) as Record<Tag, Carried>;
  let waves: ReturnType<typeof makeWaves> | null = null;
  let air: ReturnType<typeof makeAir> | null = null;
  let waveLevel = 0;
  let airLevel = 0;
  let stepBack = 0;

  const say = (text: string) => {
    note = text;
    noteFor = 7;
  };
  const pushRod = (rod: Rod, inside: boolean) => {
    rods[rod].to = inside ? 0 : PULL;
  };
  /** the angle of the arm that points at where the pointer meets the level of the spiral */
  const armAt = (ray: THREE.Ray): number | null => {
    const post = toWorld(rig.places.post);
    const y = post.y - 0.4;
    if (!onPlane(ray, hit.set(post.x, y, post.z).clone(), new THREE.Vector3(0, 1, 0), hit)) return null;
    hit.applyMatrix4(inverse);
    return Math.atan2(hit.z - rig.places.post.z, hit.x - rig.places.post.x);
  };
  /** Carry a thing in a plane that faces the camera. */
  const grabThing = (c: Carried, ray: THREE.Ray) => {
    c.held = true;
    ctx.camera.getWorldDirection(facing);
    const p = toWorld(c.at);
    if (onPlane(ray, p, facing, hit)) c.off.copy(p).sub(hit);
    else c.off.set(0, 0, 0);
  };
  const moveThing = (c: Carried, ray: THREE.Ray) => {
    if (onPlane(ray, toWorld(c.at), facing, hit)) c.at.copy(hit.add(c.off)).applyMatrix4(inverse);
  };
  /** which of some places in the exhibit's own space a held thing is over, as the camera sees it */
  const over = (c: Carried, spots: THREE.Vector3[], reach: number): number | null => {
    const p = toWorld(c.at);
    const ray = new THREE.Ray(ctx.camera.position, p.sub(ctx.camera.position).normalize());
    let best: number | null = null;
    let d = reach;
    spots.forEach((s, i) => {
      const far = ray.distanceToPoint(toWorld(s));
      if (far < d) {
        d = far;
        best = i;
      }
    });
    return best;
  };
  const hangCard = (card: Card, stand: number | null) => {
    if (model.cards[card].stand !== stand) ctx.sound(stand === null ? 'tick' : 'click');
    model.hang(card, stand);
  };
  const hangTag = (tag: Tag, e: Evidence) => {
    if (model.tag(tag, e)) {
      ctx.sound('right');
      noteFor = 0;
    } else {
      ctx.sound('wrong');
      say(NOT_THERE[tag]);
    }
  };

  /** the handles of the three experiments: their rings go once it is the tags' turn */
  const evidence: Handle[] = [];
  const handle = (h: Handle) => evidence.push(hands.add(h));
  const grabRod = (rod: Rod, ray: THREE.Ray) => {
    const line = rig.places.rod(rod);
    rods[rod].held = true;
    rods[rod].grab = alongLine(ray, toWorld(line.from), line.along.clone().transformDirection(rig.root.matrixWorld)) - rods[rod].back;
  };
  const dragRod = (rod: Rod, ray: THREE.Ray) => {
    const line = rig.places.rod(rod);
    rods[rod].back = clamp(alongLine(ray, toWorld(line.from), line.along.clone().transformDirection(rig.root.matrixWorld)) - rods[rod].grab, 0, PULL + 0.06);
  };
  const letGoRod = (rod: Rod) => {
    rods[rod].held = false;
    pushRod(rod, rods[rod].back < PULL * 0.6);
  };
  const tapRod = (rod: Rod) => pushRod(rod, !model.rods[rod].inside);
  // from the benches the two handles lie close together: one ring, and the hand takes the nearer one
  let taken: Rod = 'steel';
  handle({
    object: rig.grips.both,
    hint: true,
    enabled: () => views.view === 'all',
    onGrab(ray) {
      taken = nearest(ray, RODS.map((rod) => [rod, rig.grips.rods[rod]] as const)) ?? 'steel';
      grabRod(taken, ray);
    },
    onDrag: (ray) => dragRod(taken, ray),
    onRelease: () => letGoRod(taken),
    onTap: () => tapRod(taken),
  });
  for (const rod of RODS)
    handle({
      object: rig.grips.rods[rod],
      hint: true,
      enabled: () => views.view === 'close',
      onGrab: (ray) => grabRod(rod, ray),
      onDrag: (ray) => dragRod(rod, ray),
      onRelease: () => letGoRod(rod),
      onTap: () => tapRod(rod),
    });
  handle({
    object: rig.grips.spiral,
    hint: true,
    enabled: () => views.view === 'all',
    onGrab(ray) {
      const a = armAt(ray);
      arm.held = true;
      arm.off = a === null ? 0 : a - arm.angle;
    },
    onDrag(ray) {
      const a = armAt(ray);
      if (a !== null) arm.angle = arm.to = clamp(a - arm.off, ARM.rest - 0.1, ARM.over + 0.12);
    },
    onRelease() {
      arm.held = false;
    },
  });
  // the cards lie close together, and so do the tags: the hand takes the one nearest to it
  let card: Card = 'black';
  for (const c of CARDS)
    handle({
      object: rig.grips.cards[c],
      hint: true,
      enabled: () => views.view === 'all',
      onGrab(ray) {
        card = nearest(ray, CARDS.map((x) => [x, rig.grips.cards[x]] as const)) ?? c;
        grabThing(cards[card], ray);
      },
      onDrag: (ray) => moveThing(cards[card], ray),
      onRelease() {
        cards[card].held = false;
        hangCard(card, over(cards[card], [0, 1, 2].map((i) => rig.places.stand(i).at), 0.42));
      },
    });
  let tag: Tag = 'conduction';
  for (const t of TAGS)
    hands.add({
      object: rig.grips.tags[t],
      hint: true,
      enabled: () => views.view === 'all' && model.allSeen && model.tags[t] === null,
      onGrab(ray) {
        tag = nearest(ray, TAGS.filter((x) => model.tags[x] === null).map((x) => [x, rig.grips.tags[x]] as const)) ?? t;
        grabThing(tags[tag], ray);
      },
      onDrag: (ray) => moveThing(tags[tag], ray),
      onRelease() {
        tags[tag].held = false;
        const i = over(tags[tag], PLACES.map((e) => rig.places.board(e)), 0.5);
        if (i !== null) hangTag(tag, PLACES[i]);
      },
    });

  const glide = (c: Carried, to: THREE.Vector3, yaw: number, dt: number) => {
    if (c.held) return;
    const k = 1 - Math.exp(-dt * 9);
    c.at.lerp(to, k);
    c.yaw += (yaw - c.yaw) * k;
  };
  const clock = (s: number): string => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;
  const nextCard = (): Card | null => CARDS.find((c) => model.cards[c].stand === null) ?? null;

  return {
    get shot() {
      return views.shot;
    },
    start() {
      running = true;
      const stands = [0, 1, 2].map((i) => {
        const s = rig.places.stand(i).at;
        return s.clone().multiplyScalar(0.98).setY(s.y);
      });
      waves = makeWaves([...stands, new THREE.Vector3(-0.75, 0.95, 1.9), new THREE.Vector3(0.62, 0.95, 1.95)]);
      air = makeAir();
      rig.root.add(waves.mesh, air.mesh);
      hands.start();
    },
    update(dt) {
      time += dt;
      noteFor = Math.max(0, noteFor - dt);
      if (model.allSeen && !hands.held)
        for (const h of evidence.splice(0)) {
          hands.remove(h);
          hands.add({ ...h, hint: false });
        }
      /* the rods slide in or out, and the beads drop */
      for (const rod of RODS) {
        const r = rods[rod];
        if (!r.held && r.back !== r.to) {
          const step = 0.7 * dt;
          r.back = Math.abs(r.to - r.back) <= step ? r.to : r.back + Math.sign(r.to - r.back) * step;
        }
        const inside = r.back < 0.03 && !r.held;
        if (inside !== model.rods[rod].inside && (inside || r.back > 0.08)) {
          model.push(rod, inside);
          if (inside) {
            ctx.sound('hiss');
            views.look('close');
            stepBack = 0;
          }
        }
      }
      model.away = Math.hypot(rig.places.spiral(arm.angle).x, rig.places.spiral(arm.angle).z);
      model.step(dt);
      for (const rod of RODS) {
        const r = rods[rod];
        const t = model.rods[rod].t;
        MELT[rod].forEach((m, i) => {
          if (t < m) r.fell[i] = null;
          else {
            if (r.fell[i] === null) ctx.sound('tick');
            r.fell[i] = (r.fell[i] ?? 0) + dt;
          }
        });
        rig.setRod(rod, r.back);
        rig.setBeads(rod, r.fell);
      }
      // back to the whole fire once both rods have been watched to the end
      if (views.view === 'close' && RODS.every((r) => model.rods[r].t >= ROD_STOP) && (stepBack += dt) > 1.6) views.look('all');

      /* the spiral on its arm */
      if (!arm.held && arm.angle !== arm.to) {
        const step = 1.1 * dt;
        arm.angle = Math.abs(arm.to - arm.angle) <= step ? arm.to : arm.angle + Math.sign(arm.to - arm.angle) * step;
      }
      arm.speed += (spin(model.away) - arm.speed) * (1 - Math.exp(-dt * 2.2));
      arm.turn = (arm.turn + arm.speed * TAU * dt * (ctx.reducedMotion ? 0.35 : 1)) % TAU;
      rig.setArm(arm.angle, arm.turn);

      /* the cards, their thermometers and the tags */
      for (const c of CARDS) {
        const s = model.cards[c].stand;
        const to = s === null ? rig.places.crate(c) : rig.places.stand(s);
        glide(cards[c], to.at, to.yaw, dt);
        if (cards[c].held) cards[c].yaw += (0.5 - cards[c].yaw) * (1 - Math.exp(-dt * 9));
        rig.setCard(c, cards[c].at.x, cards[c].at.y, cards[c].at.z, cards[c].yaw);
      }
      for (let i = 0; i < 3; i++) {
        const c = CARDS.find((x) => model.cards[x].stand === i);
        rig.setDial(i, c ? cardTemp(c, model.cards[c].t) : AIR);
      }
      for (const t of TAGS) {
        const e = model.tags[t];
        glide(tags[t], e ? rig.places.hook(t, e) : rig.places.rack(t), 0, dt);
        rig.setTag(t, tags[t].at.x, tags[t].at.y, tags[t].at.z);
      }

      /* what cannot be seen: the infrared and the air */
      const ease = 1 - Math.exp(-dt * 3);
      waveLevel += ((CARDS.some((c) => model.cards[c].stand !== null) && views.view === 'all' ? 1 : 0) - waveLevel) * ease;
      airLevel += ((spin(model.away) > 0.3 && views.view === 'all' ? 1 : 0) - airLevel) * ease;
      const flow = ctx.reducedMotion ? time * 0.3 : time;
      waves?.set(flow, waveLevel);
      air?.set(flow, airLevel, ctx.canvas.height);
      views.update(dt, ctx.reducedMotion);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (noteFor > 0) return note;
      if (model.solved) return 'All four tags hang where they belong. Beside the fire, radiation brings you the thermal energy.';
      if (!model.seen('beads')) {
        const [s, w] = [model.rods.steel.inside, model.rods.wood.inside];
        if (!s && !w) return 'Five beads are stuck to each rod with wax. Take the poker and the stick by their handles and push their ends into the embers.';
        if (!w) return 'Now push the wooden stick into the embers beside the poker, to compare them.';
        if (!s) return 'Now push the steel poker into the embers beside the stick, to compare them.';
        return `The wax melts at 60 °C. Watch which beads drop, and in which order. One second here is ${LAPSE === 60 ? 'one minute' : `${LAPSE} seconds`} at the fire.`;
      }
      if (!model.seen('spiral')) return 'The paper spiral hangs still beside the fire. Swing it over the flames and watch it.';
      if (!model.seen('cards')) {
        const c = nextCard();
        return c ? 'Hang the three cards on the stands beside the fire. All three stands are the same distance from it.' : 'Wait until the three thermometers behind the cards stop rising, then compare them.';
      }
      const t = model.next!;
      if (t === 'face') return 'Last tag: you sit on a bench beside the fire. Which evidence shows how the thermal energy reaches your face?';
      return `Now hang the tags on the left where they belong. Where does “${TAG_NAME[t]}” go: at the beads, the spiral or the cards?`;
    },
    readout() {
      const t = Math.max(model.rods.steel.t, model.rods.wood.t);
      const hung = CARDS.filter((c) => model.cards[c].stand !== null);
      if (model.allSeen)
        return [
          { label: 'Beads', value: 'Fell from the steel, stayed on the wood', tone: 'ok' as const },
          { label: 'Spiral', value: 'Turned over the fire, still beside it', tone: 'ok' as const },
          { label: 'Cards', value: capital(CARDS.map((c) => `${CARD_NAME[c]} ${cardTemp(c, model.cards[c].stand === null ? 0 : model.cards[c].t).toFixed(0)} °C`).join(', ')), tone: 'ok' as const },
        ];
      return [
        {
          label: 'Beads dropped',
          value: t === 0 ? 'None yet' : `Steel ${model.down('steel')} of 5, wood ${model.down('wood')} of 5, after ${clock(t)}`,
          tone: model.seen('beads') ? ('ok' as const) : undefined,
        },
        { label: 'Paper spiral', value: spin(model.away) > 0.3 ? 'Over the fire: it turns' : model.away > 1.2 ? 'Beside the fire: it hangs still' : 'At the edge of the rising air', tone: model.seen('spiral') ? ('ok' as const) : undefined },
        {
          label: 'Behind the cards',
          value: hung.length ? capital(hung.map((c) => `${CARD_NAME[c]} ${cardTemp(c, model.cards[c].t).toFixed(0)} °C`).join(', ')) : 'No card on a stand yet',
          tone: model.seen('cards') ? ('ok' as const) : undefined,
        },
      ];
    },
    controls() {
      // one button for each piece of evidence: first it sets the evidence up, and once all three are seen it hangs the tag there
      const t = model.next;
      const tagAt = (e: Evidence, where: string) => ({ id: e, label: `${t ? TAG_NAME[t] : BELONGS[e]}: ${where}`, disabled: !t, run: () => (views.look('all'), t && hangTag(t, e)) });
      if (model.allSeen) return [tagAt('beads', 'at the beads'), tagAt('spiral', 'at the spiral'), tagAt('cards', 'at the cards')];
      const c = nextCard();
      const inside = RODS.every((rod) => rods[rod].to === 0);
      const over = arm.to > (ARM.rest + ARM.over) / 2;
      return [
        { id: 'beads', label: inside ? 'Pull both rods out' : 'Push both rods in', disabled: RODS.some((rod) => rods[rod].held || rods[rod].back !== rods[rod].to), run: () => RODS.forEach((rod) => pushRod(rod, !inside)) },
        { id: 'spiral', label: over ? 'Swing the spiral to the side' : 'Swing the spiral over the fire', run: () => (views.look('all'), (arm.to = over ? ARM.rest : ARM.over)) },
        { id: 'cards', label: c ? `Hang the ${c} card` : 'All three cards hang', disabled: !c, run: () => (views.look('all'), c && hangCard(c, model.freeStand())) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      if (views.view === 'close')
        for (const rod of RODS) {
          const at = toWorld(rig.places.bead(rod, 4).addScaledVector(rig.places.rod(rod).along, 0.28));
          at.y += 0.03;
          out.push({ id: rod, position: at, text: rod === 'steel' ? 'Steel poker' : 'Wooden stick', sub: `5 cm from the embers: ${Math.round(rodTemp(rod, BEADS[0], model.rods[rod].t))} °C` });
        }
      else if (!model.allSeen)
        // once all is seen the temperatures stand in the readout, and the tags need the room
        for (let i = 0; i < 3; i++) {
          const c = CARDS.find((x) => model.cards[x].stand === i);
          if (c && !cards[c].held) out.push({ id: `card${i}`, position: toWorld(rig.places.stand(i).dial), text: `${cardTemp(c, model.cards[c].t).toFixed(0)} °C`, sub: CARD_NAME[c] });
        }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      waves?.dispose();
      air?.dispose();
      waves = air = null;
      // the exhibit goes back to how the next student will find it
      for (const rod of RODS) {
        rig.setRod(rod, PULL);
        rig.setBeads(rod, BEADS.map(() => null));
      }
      rig.setArm(ARM.rest, 0);
      for (const c of CARDS) {
        const w = rig.places.crate(c);
        rig.setCard(c, w.at.x, w.at.y, w.at.z, w.yaw);
      }
      for (let i = 0; i < 3; i++) rig.setDial(i, AIR);
      for (const t of TAGS) {
        const w = rig.places.rack(t);
        rig.setTag(t, w.x, w.y, w.z);
      }
    },
  };
}
