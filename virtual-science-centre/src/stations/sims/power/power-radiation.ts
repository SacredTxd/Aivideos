// What stops radiation. Everything is handled on the bench: the student takes a source out of the lead-lined
// box and stands it in the holder facing the GM tube (drag it: the long tongs fetch it and carry it, as a
// source is never picked up by hand), lifts an absorber out of the row and slides it into the slot between
// source and tube, and drags the cursor along the decay graph to read the half-life. A tap sends a source or
// an absorber across and back. The counter counts in one-minute runs, one after another, and starts again
// whenever the set-up changes. There is no slider. The buttons do the same as the hands for anyone who cannot
// drag. The dots that fly from the source to the tube are a picture of the radiation, not to scale or in true
// number. The model (power-radiation.model.ts) holds every figure.
import * as THREE from 'three';
import type { RadRig } from '../../../world/exhibits/power/power-radiation';
import { fittedShot } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { ABSORBERS, HELD, RAD, RadModel, SHEETS, SHEET_NAME, SOURCES, STOPPED_BY, expected, shortRate, through, type Absorber, type Held, type Setup, type Sheet, type Source } from './power-radiation.model';

const approach = (from: number, to: number, step: number): number => (Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step);
const Zn = new THREE.Vector3(0, 0, 1);
const NAME: Record<Held, string> = { alpha: 'alpha source', beta: 'beta source', gamma: 'gamma source', short: 'short-lived sample' };
const HOME: Record<Held, string> = { alpha: 'the box', beta: 'the box', gamma: 'the box', short: 'its pot' };
const cap = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
/** the order of the tally's bars: background, then each source with nothing, paper, aluminium and lead in the way */
const BAR_ORDER: Setup[] = ['background', ...SOURCES.flatMap((s) => ABSORBERS.map((a) => `${s}:${a}` as Setup))];
const DOTS = 28;
const DOT_HEX: Record<Held, number> = { alpha: 0xff6a5a, beta: 0x5ab4ff, gamma: 0xffe14a, short: 0xc79bff };
/** how the dots are drawn: alpha large and slow, beta small and fast, gamma a fast streak */
const DOT: Record<Held, { size: [number, number, number]; speed: number; perSecond: number }> = {
  alpha: { size: [0.028, 0.028, 0.028], speed: 0.4, perSecond: 12 },
  beta: { size: [0.016, 0.016, 0.016], speed: 0.8, perSecond: 12 },
  gamma: { size: [0.05, 0.01, 0.01], speed: 1.3, perSecond: 10 },
  short: { size: [0.016, 0.016, 0.016], speed: 0.8, perSecond: 18 },
};

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as RadRig;
  const model = new RadModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.3);
  const S = rig.spots;

  let running = false;
  let clock = 0;
  let notice: { text: string; until: number } | null = null;
  let lamp = 0;
  let lastTick = -1;
  let curveTo = 0;
  /** the source the button fetched last, so that the next press fetches the next one */
  let lastFetched: Held | null = null;
  const capsules = Object.fromEntries(HELD.map((s) => [s, { x: S.wells[s][0], y: S.wells[s][1], inHolder: false, held: false, hx: 0, hy: 0 }])) as Record<Held, { x: number; y: number; inHolder: boolean; held: boolean; hx: number; hy: number }>;
  const sheets = Object.fromEntries(SHEETS.map((s) => [s, { x: S.rack[s][0], y: S.rack[s][1], inSlot: false, held: false, hx: 0, hy: 0 }])) as Record<Sheet, { x: number; y: number; inSlot: boolean; held: boolean; hx: number; hy: number }>;
  /** the tongs, and the capsule they are fetching or carrying */
  const tongs = { x: S.tongs[0], y: S.tongs[1], grip: 0, job: null as { who: Held; gripped: boolean } | null };
  const grab = { dx: 0, dy: 0 };
  const bars: number[] = BAR_ORDER.map(() => -1);
  const tagAt = Array.from({ length: 4 }, () => new THREE.Vector3());
  let lastBar = -1;

  /* ---------- the dots that picture the radiation: made when the experiment starts, freed when it stops ---------- */
  const dots = Array.from({ length: DOTS }, () => ({ on: false, kind: 'alpha' as Held, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, passes: true }));
  let dotMesh: THREE.InstancedMesh | null = null;
  let dotDue = 0;
  const dotM = new THREE.Matrix4();
  const dotQ = new THREE.Quaternion();
  const dotP = new THREE.Vector3();
  const dotS = new THREE.Vector3();
  const dotC = new THREE.Color();

  /* ---------- the pointer, in the bench's own x and y ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const carry = new THREE.Vector3(0, 0, rig.carryZ);
  const board = new THREE.Vector3(0, 0, rig.boardZ);
  const onBench = (ray: THREE.Ray, plane = carry): THREE.Vector3 | null => {
    rig.root.updateWorldMatrix(true, false);
    return onPlane(local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert()), plane, Zn, hit);
  };
  const clampX = (x: number) => Math.max(S.bounds.minX, Math.min(S.bounds.maxX, x));
  const clampY = (y: number) => Math.max(S.bounds.minY, Math.min(S.bounds.maxY, y));
  const say = (text: string, wrong = true) => {
    notice = { text, until: clock + 8 };
    if (wrong) ctx.sound('wrong');
  };

  const inHolder = (): Held | null => HELD.find((s) => capsules[s].inHolder) ?? null;
  const inSlot = (): Sheet | null => SHEETS.find((s) => sheets[s].inSlot) ?? null;
  /** Send a source to the holder. Only one source is out of its box at a time. */
  const toHolder = (s: Held): boolean => {
    const there = inHolder();
    if (there && there !== s) {
      say(`One source at a time: put the ${NAME[there]} back in ${HOME[there]} first.`);
      return false;
    }
    if (s === 'short' && inSlot()) {
      say('Lift the absorber out of the slot first: the sample’s decay is followed with nothing in the way.');
      return false;
    }
    capsules[s].inHolder = true;
    lastFetched = s;
    notice = null;
    return true;
  };
  const toSlot = (s: Sheet | null) => {
    if (s && inHolder() === 'short') {
      for (const o of SHEETS) sheets[o].inSlot = false;
      say('Leave the slot empty while the short-lived sample is out: its decay is followed with nothing in the way.');
      return;
    }
    for (const o of SHEETS) sheets[o].inSlot = o === s;
    notice = null;
  };
  /** the source the button fetches next: alpha, beta, gamma, then the short-lived sample */
  const nextSource = (): Held => HELD[lastFetched ? (HELD.indexOf(lastFetched) + 1) % HELD.length : 0];
  const nextAbsorber = (): Absorber => ABSORBERS[(ABSORBERS.indexOf(inSlot() ?? 'none') + 1) % ABSORBERS.length];
  const busy = () => tongs.job !== null || HELD.some((s) => capsules[s].held);
  const moveCursor = (by: number) => {
    model.setCursor(Math.round((model.cursor + by) / 10) * 10);
    ctx.sound('tick');
  };

  for (const s of HELD) {
    const c = capsules[s];
    hands.add({
      object: rig.capsules[s],
      hint: true,
      enabled: () => tongs.job === null || tongs.job.who === s,
      onGrab(ray) {
        const p = onBench(ray);
        grab.dx = p ? c.x - p.x : 0;
        grab.dy = p ? c.y - p.y : 0;
        c.hx = c.x;
        c.hy = c.y;
        c.held = true;
      },
      onDrag(ray) {
        const p = onBench(ray);
        if (!p) return;
        c.hx = clampX(p.x + grab.dx);
        c.hy = clampY(p.y + grab.dy);
      },
      onRelease() {
        c.held = false;
        const near = Math.hypot(S.holder[0] - c.hx, S.holder[1] - c.hy) < 0.32;
        if (near) {
          if (!toHolder(s)) c.inHolder = false;
        } else c.inHolder = false;
      },
      onTap() {
        // a tap sends it across: to the holder, or back to where it is kept
        if (c.inHolder && Math.hypot(S.holder[0] - c.x, S.holder[1] - c.y) < 0.05) c.inHolder = false;
        else toHolder(s);
      },
    });
  }
  for (const s of SHEETS) {
    const a = sheets[s];
    let wasIn = false;
    hands.add({
      object: rig.sheets[s],
      hint: true,
      onGrab(ray) {
        const p = onBench(ray);
        grab.dx = p ? a.x - p.x : 0;
        grab.dy = p ? a.y - p.y : 0;
        a.hx = a.x;
        a.hy = a.y;
        a.held = true;
        wasIn = a.inSlot;
      },
      onDrag(ray) {
        const p = onBench(ray);
        if (!p) return;
        a.hx = clampX(p.x + grab.dx);
        a.hy = clampY(p.y + grab.dy);
      },
      onRelease() {
        a.held = false;
        if (Math.hypot(S.slot[0] - a.hx, S.slot[1] - a.hy) < 0.34) toSlot(s);
        else a.inSlot = false;
      },
      onTap() {
        toSlot(wasIn ? null : s);
      },
    });
  }
  hands.add({
    object: rig.cursor,
    hint: true,
    enabled: () => model.graphReady,
    onDrag(ray) {
      const p = onBench(ray, board);
      if (p) model.setCursor(((p.x - S.graph.x0) / (S.graph.x1 - S.graph.x0)) * S.graph.tMax);
    },
    onRelease() {
      // it settles on the nearest second
      model.setCursor(Math.round(model.cursor));
    },
  });

  /** Carry something along the bench: up to the carrying height, across, and down. True once it is there. */
  const carryTo = (o: { x: number; y: number }, tx: number, ty: number, step: number): boolean => {
    if (Math.abs(o.x - tx) > 1e-4) {
      if (o.y < S.travel - 1e-4) o.y = approach(o.y, S.travel, step);
      else o.x = approach(o.x, tx, step);
      return false;
    }
    o.y = approach(o.y, ty, step);
    return o.y === ty;
  };
  const glide = (o: { x: number; y: number }, tx: number, ty: number, step: number): boolean => {
    const d = Math.hypot(tx - o.x, ty - o.y);
    if (d <= step) {
      o.x = tx;
      o.y = ty;
      return true;
    }
    o.x += ((tx - o.x) / d) * step;
    o.y += ((ty - o.y) / d) * step;
    return false;
  };

  const emit = (kind: Held) => {
    const d = dots.find((x) => !x.on);
    if (!d) return;
    const B = S.beam;
    const style = DOT[kind];
    d.on = true;
    d.kind = kind;
    d.x = B.from;
    d.y = B.y + (Math.random() - 0.5) * 0.03;
    d.z = B.z + (Math.random() - 0.5) * 0.03;
    d.vx = -style.speed;
    d.vy = (Math.random() - 0.5) * 0.16 * style.speed;
    d.vz = (Math.random() - 0.5) * 0.16 * style.speed;
    // decided as it leaves: does this one get through whatever is in the slot?
    const sheet = model.absorber;
    d.passes = sheet === 'none' || Math.random() < through(kind === 'short' ? 'beta' : kind, sheet);
  };
  const moveDots = (dt: number) => {
    const source = model.holder;
    if (source) {
      const fraction = source === 'short' ? (model.run ? shortRate(model.run.t) / RAD.short.rate0 : 0) : 1;
      dotDue += dt * DOT[source].perSecond * fraction;
      while (dotDue >= 1) {
        dotDue -= 1;
        emit(source);
      }
    } else dotDue = 0;
    const sheet = model.absorber;
    const face = sheet === 'none' ? -Infinity : S.beam.face[sheet];
    dots.forEach((d, i) => {
      if (d.on) {
        const before = d.x;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        // stopped at the absorber's face, or arrived at the tube's window
        if ((!d.passes && before >= face && d.x < face) || d.x <= S.beam.to) d.on = false;
      }
      if (!dotMesh) return;
      const size = DOT[d.kind].size;
      dotMesh.setMatrixAt(i, d.on ? dotM.compose(dotP.set(d.x, d.y, d.z), dotQ, dotS.set(size[0], size[1], size[2])) : dotM.makeScale(0, 0, 0));
      dotMesh.setColorAt(i, dotC.setHex(DOT_HEX[d.kind]));
    });
    if (dotMesh) {
      dotMesh.instanceMatrix.needsUpdate = true;
      if (dotMesh.instanceColor) dotMesh.instanceColor.needsUpdate = true;
    }
  };

  const describe = (setup: Setup): string => {
    if (setup === 'background') return 'no source near the tube';
    const [source, absorber] = setup.split(':') as [Source, Absorber];
    return absorber === 'none' ? `${source} source, nothing in the way` : `${source} source behind ${SHEET_NAME[absorber]}`;
  };
  const verdict = (source: Source, got: number, bg: number): string => {
    if (source === 'gamma') return `Behind 5 cm of lead the gamma source still gives ${got} counts in a minute, well above the background (${bg}): thick lead reduces gamma radiation a great deal but does not stop all of it.`;
    return `Behind ${SHEET_NAME[STOPPED_BY[source]]} the count is ${got}, about the same as the background (${bg}): ${STOPPED_BY[source]} stops ${source} radiation.`;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      dotMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), DOTS);
      dotMesh.matrixAutoUpdate = false;
      dotMesh.frustumCulled = false;
      rig.root.updateWorldMatrix(true, false);
      dotMesh.matrix.copy(rig.root.matrixWorld);
      dotMesh.matrixWorldNeedsUpdate = true;
      for (let i = 0; i < DOTS; i++) dotMesh.setMatrixAt(i, dotM.makeScale(0, 0, 0));
      ctx.world.dynamic.add(dotMesh);
      hands.start();
    },
    update(dt) {
      clock += dt;
      const step = 2.6 * dt;

      /* the tongs fetch whichever source has to move, and carry it */
      const mover = HELD.find((s) => capsules[s].held) ?? HELD.find((s) => {
        const c = capsules[s];
        const [tx, ty] = c.inHolder ? S.holder : S.wells[s];
        return c.x !== tx || c.y !== ty;
      });
      if (!mover) {
        tongs.job = null;
        glide(tongs, S.tongs[0], S.tongs[1], step * 1.6);
        tongs.grip = approach(tongs.grip, 0, 6 * dt);
      } else {
        if (!tongs.job || tongs.job.who !== mover) tongs.job = { who: mover, gripped: false };
        const c = capsules[mover];
        if (!tongs.job.gripped) {
          // on their way to the source
          tongs.grip = approach(tongs.grip, 0, 6 * dt);
          if (glide(tongs, c.x, c.y + S.gripAbove, step * 2.4)) tongs.job.gripped = true;
        } else {
          tongs.grip = approach(tongs.grip, 1, 9 * dt);
          const [tx, ty] = c.inHolder ? S.holder : S.wells[mover];
          if (c.held) glide(c, c.hx, c.hy, step * 3);
          else if (tongs.grip === 1 && carryTo(c, tx, ty, step)) {
            tongs.job = null;
            ctx.sound('click');
          }
          tongs.x = c.x;
          tongs.y = c.y + S.gripAbove;
        }
      }
      const seatedSource = HELD.find((s) => capsules[s].inHolder && capsules[s].x === S.holder[0] && capsules[s].y === S.holder[1] && !capsules[s].held) ?? null;
      model.place(seatedSource);

      /* the absorbers */
      let seatedSheet: Absorber = 'none';
      for (const s of SHEETS) {
        const a = sheets[s];
        const [tx, ty] = a.inSlot ? S.slot : S.rack[s];
        if (a.held) glide(a, a.hx, a.hy, step * 3);
        else if (carryTo(a, tx, ty, step) && a.inSlot) seatedSheet = s;
      }
      if (seatedSheet !== model.absorber && seatedSheet !== 'none') ctx.sound('thud');
      model.slide(seatedSheet);

      /* the counter */
      const { counts, events } = model.step(dt);
      if (counts > 0) {
        lamp = 1;
        if (clock - lastTick > 0.07) {
          lastTick = clock;
          ctx.sound('tick');
        }
      }
      lamp = Math.max(0, lamp - dt * 9);
      for (const e of events) {
        if (e === 'minute' && model.last) {
          lastBar = BAR_ORDER.indexOf(model.last.setup);
          bars[lastBar] = model.last.count;
          ctx.sound('ping');
        } else if (e === 'run-done') ctx.sound('ping');
        else if (e === 'halving') ctx.sound(model.halfLifeDone ? 'right' : 'ping');
      }
      // the smooth curve is drawn once the points are all in
      curveTo = model.graphReady ? Math.min(RAD.short.runFor, curveTo + dt * 90) : model.following ? 0 : curveTo;

      rig.pose({ capsules, tongs, sheets, bars, points: model.run ? model.run.points : [], curveTo: model.run ? curveTo : 0, cursor: model.graphReady && curveTo >= RAD.short.runFor ? model.cursor : null, lamp });
      if (lastBar >= 0) rig.tagBar(lastBar, bars[lastBar]);
      moveDots(dt);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (notice && clock < notice.until) return notice.text;
      const table = model.table;
      const bg = table.background;
      const h = model.holder;
      const a = model.absorber;
      if (bg === undefined) {
        if (h || inHolder()) return 'First count the background: put the source back, so that nothing is near the tube.';
        return 'No source is near the tube, yet the counter still clicks: that is background radiation. Let it count for one full minute (a minute on this bench takes four seconds).';
      }
      const todo = SOURCES.find((s) => !model.matched(s));
      if (h && h !== 'short') {
        const bare = table[`${h}:none`];
        if (bare === undefined) {
          if (a === 'none') return `The ${h} source faces the tube. Let the counter run for a full minute.`;
          const behind = table[`${h}:${a}`];
          return behind === undefined ? 'Let the counter run for a full minute.' : `Behind ${SHEET_NAME[a]}: ${behind} counts in a minute. Now lift the absorber out and count the ${h} source alone, to compare.`;
        }
        if (a === 'none') {
          const stopper = table[`${h}:${STOPPED_BY[h]}`];
          if (stopper !== undefined) return `${verdict(h, stopper, bg)} Put the source back in the box with the tongs.`;
          const next = SHEETS.find((s) => table[`${h}:${s}`] === undefined) ?? STOPPED_BY[h];
          return `${cap(h)} source alone: ${bare} counts in a minute, against a background of ${bg}. Now slide the ${next} into the slot between the source and the tube.`;
        }
        const got = table[`${h}:${a}`];
        if (got === undefined) return 'Let the counter run for a full minute.';
        if (a === STOPPED_BY[h]) return `${verdict(h, got, bg)} Put the source back in the box with the tongs.`;
        if (expected(h, a) === RAD.background) return `Behind ${SHEET_NAME[a]} the count is ${got}, about the same as the background. Would something thinner stop it too? Try the ${STOPPED_BY[h]}.`;
        const next = SHEETS[SHEETS.indexOf(a) + 1];
        return `Behind ${SHEET_NAME[a]} the count is ${got}: ${a === 'paper' ? 'paper makes little or no difference' : 'nearly all of it still gets through'}. Try the ${next}.`;
      }
      if (h !== 'short' && todo) return `${todo === 'alpha' ? `Background: ${bg} counts in a minute. ` : ''}Now take the ${todo} source out of the lead-lined box (drag it: the tongs carry it) and stand it in the holder, facing the tube.`;
      if (!model.graphReady) {
        if (h !== 'short') return 'Now the short-lived sample: take the absorber out of the slot, stand the sample in the holder and watch the graph.';
        if (a !== 'none') return 'Lift the absorber out of the slot to follow the decay.';
        return 'The count rate falls as the sample decays. Each point is a ten-second count, given as a rate per minute with the background taken off. Decay is random, so the points scatter about the curve.';
      }
      if (!model.found.has(1)) return `The smooth curve starts at ${RAD.short.rate0} counts per minute. Drag the red cursor along the graph to the time when the count rate has fallen to half of that.`;
      if (!model.found.has(2)) return `${shortRate(30).toFixed(0)} counts per minute at 30 s. Now find the time when it has halved again, to ${shortRate(60).toFixed(0)}.`;
      const done = `From ${RAD.short.rate0} to 400 took 30 s, and from 400 to 200 took another 30 s: the half-life is ${RAD.short.halfLife} s.`;
      if (todo) return `${done} Put the sample back in its pot, then take the ${todo} source.`;
      return `${done} ${inHolder() ? 'Put the source back with the tongs: sources are kept shielded, and used for as short a time as possible.' : 'The sources are back in their lead-lined box.'}`;
    },
    readout() {
      const run = model.run;
      const counting =
        model.holder === 'short'
          ? model.following && run
            ? `Following the decay: ${Math.min(RAD.short.runFor, Math.floor(run.t))} s of ${RAD.short.runFor} s`
            : model.absorber !== 'none'
              ? 'Waiting: an absorber is in the slot'
              : `Decay followed for ${RAD.short.runFor} s`
          : `${model.count} counts in ${Math.floor(model.clock)} s`;
      const last = model.last;
      const average = last ? expected(last.setup === 'background' ? null : (last.setup.split(':')[0] as Source), last.setup === 'background' ? 'none' : (last.setup.split(':')[1] as Absorber)) : 0;
      return [
        { label: 'Counter', value: counting },
        { label: 'Last full minute', value: last ? `${last.count} counts: ${describe(last.setup)}. Many minutes would average ${average}.` : 'None yet' },
        {
          label: 'Decay graph',
          value: model.graphReady ? `At ${model.cursor.toFixed(0)} s the curve reads ${model.cursorRate.toFixed(0)} counts per minute` : model.following ? 'Being drawn' : 'Not drawn yet',
          tone: model.halfLifeDone ? ('ok' as const) : undefined,
        },
      ];
    },
    controls() {
      const there = inHolder();
      const next = nextSource();
      const sheet = nextAbsorber();
      const now = inSlot();
      const off = !model.graphReady;
      return [
        {
          id: 'source',
          label: there ? `Tongs: ${NAME[there]} back to ${HOME[there]}` : `Tongs: ${NAME[next]} to the holder`,
          disabled: busy(),
          run: () => {
            if (there) capsules[there].inHolder = false;
            else toHolder(next);
          },
        },
        { id: 'absorber', label: sheet === 'none' ? `Lift the ${now ?? 'absorber'} out` : now ? `Swap to the ${sheet}` : `Slide in the ${sheet}`, disabled: SHEETS.some((s) => sheets[s].held), run: () => toSlot(sheet === 'none' ? null : sheet) },
        { id: 'cursor-back', label: 'Cursor 10 s earlier', disabled: off || model.cursor <= 0, run: () => moveCursor(-10) },
        { id: 'cursor-on', label: 'Cursor 10 s later', disabled: off || model.cursor >= RAD.short.runFor, run: () => moveCursor(10) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      if (model.holder === 'short') out.push({ id: 'counter', position: rig.tags.counter.getWorldPosition(tagAt[0]), text: model.following && model.run ? `${Math.floor(model.run.t)} s` : '—', sub: model.following ? 'following the decay' : undefined });
      else out.push({ id: 'counter', position: rig.tags.counter.getWorldPosition(tagAt[0]), text: String(model.count), sub: `${Math.floor(model.clock)} s of 60 s` });
      const there = inHolder();
      if (there && model.holder === there) out.push({ id: 'holder', position: rig.tags.holder.getWorldPosition(tagAt[1]), text: cap(NAME[there]) });
      if (lastBar >= 0) out.push({ id: 'bar', position: rig.tags.bar.getWorldPosition(tagAt[2]), text: String(bars[lastBar]) });
      if (model.graphReady && curveTo >= RAD.short.runFor) out.push({ id: 'cursor', position: rig.tags.cursor.getWorldPosition(tagAt[3]), text: `${model.cursor.toFixed(0)} s`, sub: `${model.cursorRate.toFixed(0)} per minute` });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      if (dotMesh) {
        dotMesh.removeFromParent();
        dotMesh.geometry.dispose();
        (dotMesh.material as THREE.Material).dispose();
        dotMesh = null;
      }
      rig.setHighlight(false);
      rig.reset();
    },
  };
}
