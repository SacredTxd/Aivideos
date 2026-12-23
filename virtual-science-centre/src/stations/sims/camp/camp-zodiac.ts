// The zodiac station. The student turns the ring to a birthday and taps the Sun to mark it, turns the ring of stars back
// until the names of signs and constellations fit, finds the thirteenth constellation, and then puts the character
// sketch that fits best into the frame and sees what all three have in common. The buttons do the same. The birthday
// lives only in this simulation: nothing keeps it and nothing sends it. The model (camp-zodiac.model.ts) works the sky.
import * as THREE from 'three';
import { Follow } from '../../../world/camp/glow';
import { DESK, RING, type ZodiacRig } from '../../../world/exhibits/camp/camp-zodiac';
import { localView } from '../../../world/fair/views';
import { nearest } from '../../../world/camp/parts';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { agree, CARDS, dateOf, dayOf, FIT, PER_YEAR, SIGNS, SKY, sunAt, THIRTEENTH, ZodiacModel } from './camp-zodiac.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as ZodiacRig;
  const model = new ZodiacModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const follow = new Follow(ctx.camera, ctx.shot, 1.12);
  rig.root.updateWorldMatrix(true, false);
  const inverse = rig.root.matrixWorld.clone().invert();
  const toWorld = (v: THREE.Vector3): THREE.Vector3 => v.clone().applyMatrix4(rig.root.matrixWorld);
  const facing = new THREE.Vector3(0, 0, 1).transformDirection(rig.root.matrixWorld);
  const middle = rig.desk(0, 0.185);
  const deskView = localView(rig.root, { position: [0, middle.y + 1.32, middle.z + 1.05], target: [middle.x, middle.y, middle.z], fov: 37 });
  const slope = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(1, 0, 0), DESK.tilt).transformDirection(rig.root.matrixWorld);

  let running = false;
  /** where the ring is turning by itself: days to go, or years of the stars to go back to */
  let days = 0;
  let years: number | null = null;
  let since = 0;
  let step = model.step;
  let flip = 0;
  const cards = CARDS.map(() => ({ dx: 0, dy: 0, lift: 0, held: false }));

  /* ---- the rings ---- */
  const wall = toWorld(new THREE.Vector3(0, 1.4, RING.z - RING.r * 0.9));
  const hit = new THREE.Vector3();
  let last = 0;
  /** how far to the right the pointer is on the ring's wall, as an angle in degrees */
  const angle = (ray: THREE.Ray): number => {
    const p = onPlane(ray, wall, facing, hit)?.applyMatrix4(inverse);
    return p ? Math.asin(THREE.MathUtils.clamp(p.x / RING.r, -0.98, 0.98)) * (180 / Math.PI) : last;
  };
  const turning = {
    enabled: () => days === 0 && years === null && (model.step === 'birthday' || (model.step === 'thirteenth' && model.ago === 0)),
    onGrab: (ray: THREE.Ray) => void (last = angle(ray)),
    onDrag(ray: THREE.Ray) {
      const a = angle(ray);
      // the Sun moves on by 360 degrees in 365 days
      model.turn(((a - last) * 365) / 360);
      last = a;
    },
    onRelease: () => model.settle(),
  };
  const shifting = {
    enabled: () => years === null && model.step === 'time',
    onGrab: (ray: THREE.Ray) => void (last = angle(ray)),
    onDrag(ray: THREE.Ray) {
      const a = angle(ray);
      model.back(model.ago + (a - last) / PER_YEAR);
      last = a;
    },
    onRelease: () => void model.fit(),
  };
  hands.add({ object: rig.grips.ringKnob, hint: true, ...turning });
  hands.add({ object: rig.grips.ring, ...turning });
  hands.add({ object: rig.grips.starKnob, hint: true, ...shifting });
  hands.add({
    object: rig.grips.stars,
    // before and after, the two rings turn together
    enabled: () => turning.enabled() || shifting.enabled(),
    onGrab: (ray) => void (last = angle(ray)),
    onDrag: (ray) => (model.step === 'time' ? shifting : turning).onDrag(ray),
    onRelease: () => (model.step === 'time' ? shifting : turning).onRelease(),
  });
  hands.add({ object: rig.grips.sun, enabled: () => model.step === 'birthday', onTap: () => mark() });
  const mark = () => {
    if (model.mark()) ctx.sound('click');
  };

  /* ---- the cards ---- */
  const desk = toWorld(rig.desk(0, 0));
  const onDesk = (ray: THREE.Ray): THREE.Vector3 | null => onPlane(ray, desk, slope, hit)?.applyMatrix4(inverse) ?? null;
  /** across the desk and up its slope */
  const spot = (p: THREE.Vector3): [number, number] => [p.x, (p.y - DESK.y) / Math.cos(DESK.tilt)];
  let taken = 0;
  let from: [number, number] = [0, 0];
  const read = (i: number) => {
    if (model.card !== i) ctx.sound('pop');
    model.card = i;
  };
  const put = (i: number) => {
    if (model.choose(i)) ctx.sound('thud');
  };
  CARDS.forEach((_, i) =>
    hands.add({
      object: rig.grips.cards[i],
      enabled: () => model.step === 'cards',
      onGrab(ray) {
        taken = nearest(ray, rig.grips.cards.map((o, k) => [k, o] as const)) ?? i;
        read(taken);
        const p = onDesk(ray);
        if (p) {
          const [x, y] = spot(p);
          from = [x - cards[taken].dx, y - cards[taken].dy];
        }
        cards[taken].held = true;
      },
      onDrag(ray) {
        const p = onDesk(ray);
        if (!p) return;
        const [x, y] = spot(p);
        cards[taken].dx = x - from[0];
        cards[taken].dy = y - from[1];
      },
      onRelease() {
        const c = cards[taken];
        c.held = false;
        if (Math.abs((taken - 1) * DESK.step + c.dx) < 0.26 && c.dy > 0.14) put(taken);
      },
    }),
  );

  const signOf = () => SIGNS[model.sign];
  const skyName = () => SKY[model.sky].name;

  return {
    get shot() {
      return follow.shot;
    },
    start() {
      running = true;
      hands.start();
    },
    update(dt) {
      since += dt;
      if (days !== 0) {
        const go = Math.sign(days) * Math.min(Math.abs(days), dt * Math.max(20, Math.abs(days) * 4));
        model.turn(go);
        days -= go;
        if (Math.abs(days) < 1e-6) {
          days = 0;
          model.settle();
        }
      }
      if (years !== null) {
        const go = Math.min(Math.abs(years - model.ago), dt * 700) * Math.sign(years - model.ago);
        if (model.step === 'time') model.back(model.ago + go);
        else model.ago += go;
        if (Math.abs(model.ago - years) < 1e-6) {
          years = null;
          model.fit();
        }
      }
      if (model.step !== step) {
        ctx.sound(model.solved ? 'right' : model.step === 'time' ? 'ping' : 'find');
        step = model.step;
        since = 0;
        // from the old sky the stars turn back to today by themselves
        if (step === 'thirteenth') years = null;
      }
      if (step === 'thirteenth' && years === null && model.ago > 0 && since > 3.4) years = 0;

      // between two days the ring moves smoothly
      const d = model.day;
      const [a, b] = [sunAt(Math.floor(d)), sunAt(Math.floor(d) + 1)];
      const lon = a + ((((b - a) % 360) + 360) % 360) * (d - Math.floor(d));
      rig.setRings(lon, model.ago * PER_YEAR, model.mine === null ? null : sunAt(model.mine));

      if (model.solved) flip = ctx.reducedMotion ? 1 : Math.min(1, flip + dt * (since > 0.7 ? 1.6 : 0));
      const ease = 1 - Math.exp(-dt * 9);
      cards.forEach((c, i) => {
        const put = model.chosen === i;
        if (!c.held) {
          c.dx += ((put ? -(i - 1) * DESK.step : 0) - c.dx) * ease;
          c.dy += ((put ? DESK.frame : 0) - c.dy) * ease;
        }
        const up = model.step === 'cards' && model.card === i ? 0.1 : 0;
        c.lift += (up + Math.sin(flip * Math.PI) * 0.18 - c.lift) * ease;
        rig.setCard(i, c.dx, c.dy, c.lift, flip);
      });
      const atDesk = (model.step === 'cards' && since > 3.6) || model.solved;
      follow.update(atDesk ? deskView : ctx.shot, atDesk ? 0.6 : 1.12, dt, ctx.reducedMotion, 3);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      const s = SKY[model.sky];
      switch (model.step) {
        case 'birthday': {
          const { day, month } = dateOf(model.day);
          if ((day === 28 && month === 2) || (day === 1 && month === 3)) return 'Born on 29 February? Take 28 February or 1 March. The answer is the same.';
          return 'Turn the ring to your birthday, or to any day you like. Then tap the Sun to mark the day. Nobody keeps the date.';
        }
        case 'time':
          if (since < 5 && model.ago === 0)
            return SKY[model.sky].sign === model.sign ? `On this day sign and constellation agree. That is true for only ${agree(0)} days a year.` : `The horoscope says ${signOf()}, but the Sun really stands in front of ${s.name}.`;
          return model.ago < 60 ? 'Why do most names not fit? Take the upper ring, with the stars, and turn it back through time.' : 'The stars shift slowly against the seasons. When did the names fit best?';
        case 'thirteenth':
          if (model.ago > 0 || years !== null) return 'About 2000 years ago the names fitted. Since then the slow swing of the Earth’s axis has moved the stars on by almost one sign.';
          return 'Back to today. The Sun passes in front of 13 constellations, not 12. Turn the ring and find the one that is not a sign.';
        case 'cards':
          if (since < 3.6) return `Ophiuchus, the Serpent Bearer. The Sun stands there for ${days13} days a year, longer than in Scorpius.`;
          return model.card === null ? 'Do the stars tell what somebody is like? Read the three cards and pull the one that fits you best into the frame.' : `Card ${CARDS[model.card].id}: ${CARDS[model.card].lines.join(' ')}`;
        default:
          return 'All three were written to fit almost everybody. That is one reason why a horoscope can feel so true.';
      }
    },
    readout() {
      if (model.step === 'cards' || model.solved)
        return [
          { label: 'Card in your hand', value: model.card === null ? 'None' : `Card ${CARDS[model.card].id}` },
          { label: 'Fits you best', value: model.chosen === null ? 'Not chosen yet' : `Card ${CARDS[model.chosen].id}` },
          { label: 'Fits other people', value: model.solved ? 'Almost everybody' : 'Find out', tone: model.solved ? ('ok' as const) : undefined },
        ];
      if (model.step === 'time' || model.ago > 0)
        return [
          { label: 'Stars as they stood', value: model.ago < 10 ? 'Today' : `${Math.round(model.ago / 10) * 10} years ago` },
          { label: 'Names fit on', value: `${agree(model.ago)} of 365 days`, tone: model.step === 'thirteenth' ? ('ok' as const) : undefined },
          { label: `${dateOf(model.day).text}: sign, constellation`, value: `${signOf()}, ${skyName()}` },
        ];
      return [
        { label: 'Day', value: dateOf(model.day).text },
        { label: 'Sign in a horoscope', value: signOf() },
        { label: 'Constellation behind the Sun', value: skyName(), tone: SKY[model.sky].sign === model.sign ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      const busy = days !== 0 || years !== null || hands.held !== null;
      const turn = !busy && (model.step === 'birthday' || (model.step === 'thirteenth' && model.ago === 0));
      const s = model.step;
      const third =
        s === 'time'
          ? { label: 'Turn the stars back', disabled: busy, run: () => void (years = FIT.best) }
          : s === 'cards' || s === 'done'
            ? { label: 'Next card', disabled: s !== 'cards' || busy || since < 3.6, run: () => read(((model.card ?? -1) + 1) % 3) }
            : { label: 'Mark the day', disabled: s !== 'birthday' || busy, run: mark };
      return [
        { id: 'one', label: 'Turn one month on', disabled: !turn, run: () => void (days = model.monthOn()) },
        { id: 'two', label: 'Turn one day on', disabled: !turn, run: () => void (days = 1) },
        { id: 'three', ...third },
        { id: 'four', label: 'Take this card', disabled: s !== 'cards' || busy || model.card === null, run: () => put(model.card!) },
      ];
    },
    labels(): SimLabel[] {
      if (!running || model.step === 'cards' || model.solved) return [];
      const at = (y: number) => toWorld(new THREE.Vector3(0, y, RING.z - RING.r));
      return [{ id: 'sky', position: at(RING.high + 0.03), text: skyName() }];
    },
    stop() {
      running = false;
      hands.dispose();
      model.mine = null;
      rig.setRings(sunAt(dayOf(23, 12)), 0, null);
      CARDS.forEach((_, i) => rig.setCard(i, 0, 0, 0, 0));
    },
  };
}
/** days a year that the Sun spends in the thirteenth constellation */
const days13 = Array.from({ length: 365 }, (_, d) => d).filter((d) => SKY.findIndex((p) => (((sunAt(d) - p.from) % 360) + 360) % 360 < p.width) === THIRTEENTH).length;

