// Prism station: the student turns the prism's turntable by its yellow knob until light comes out of the other
// side, slides the white card round its rail to catch the colours, and carries the second prism to one of two
// places: beside the first, the other way round, where it puts the colours back together, or behind the slot in
// the card, where it gets one colour at a time. Everything is handled on the bench, and the buttons do the same.
// The model (light-prism.model.ts) follows every colour through the glass.
import * as THREE from 'three';
import { secondAt, type PrismRig } from '../../../world/exhibits/light/light-prism';
import { fittedShot } from '../../arrows';
import { Hands, onPlane, Turner, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { COLOURS, PRISM, PrismModel, RAD, RED, VIOLET, behindAt, besideAt, onCarriage, type P2, type Second } from './light-prism.model';

/** how near a place the second prism has to be let go of to settle there, in m */
const NEAR = 0.24;
/** how long the second prism takes to move by itself, in s */
const MOVE = 0.6;

const list = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PrismRig;
  const model = new PrismModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.2);
  const inv = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const centre = new THREE.Vector3();
  const zero = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const plane = new THREE.Vector3();
  const tags = { red: new THREE.Vector3(), violet: new THREE.Vector3(), one: new THREE.Vector3(), back: new THREE.Vector3() };
  let turner: Turner | null = null;
  let running = false;
  let drawn = '';
  let said = '';
  let saidFor = 0;
  // the second prism on its way: where it is, and how far through its move
  const now = { at: { ...rig.rest } as P2, angle: 0, lift: 0 };
  let from = { ...now };
  let moving = 1;
  let carried = false;
  const grab: P2 = { x: 0, y: 0 };

  const say = (text: string): void => {
    said = text;
    saidFor = 10;
  };
  /** a button has done a handle's job: its glowing ring is no longer needed */
  const used = (handle: Handle): void => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };
  /** the pointer's place on the bench, in the model's coordinates */
  const onBench = (ray: THREE.Ray, above: number): P2 | null => {
    plane.set(0, rig.top + above, 0).applyMatrix4(rig.root.matrixWorld);
    const p = onPlane(ray, plane, up, hit)?.applyMatrix4(inv);
    return p ? { x: p.x - rig.origin.x, y: rig.origin.z - p.z } : null;
  };
  const world = (p: P2, y: number, out: THREE.Vector3): THREE.Vector3 => out.set(rig.origin.x + p.x, y, rig.origin.z - p.y).applyMatrix4(rig.root.matrixWorld);

  const put = (second: Second): void => {
    if (model.second !== second) ctx.sound('click');
    model.put(second);
    saidFor = 0;
    from = { at: { ...now.at }, angle: now.angle, lift: now.lift };
    moving = 0;
  };
  const noted = (): void => {
    const what = model.note();
    if (!what) return;
    ctx.sound(model.solved ? 'right' : 'ping');
    if (what === 'band') say('All seven colours are on the card, in order from red to violet. Which end is nearer to the broken line that shows where the light would go with no prism?');
    else if (what === 'white') say('White again. The second prism bends each colour back by as much as the first one bent it, and the colours come together.');
    else {
      const seen = [...model.single];
      const last = COLOURS[seen[seen.length - 1]].name;
      say(seen.length < 2 ? `Only ${last} goes through the slot. The second prism bends it again, but it stays ${last}. Slide the card a little and try another colour.` : `${upper(last)} stays ${last} too. The second prism bends a single colour, but it does not split it.`);
    }
  };

  const wheel = hands.add({
    object: rig.grips.wheel,
    hint: true,
    onGrab(ray) {
      turner?.grab(ray);
    },
    onDrag(ray) {
      if (turner) model.turnTo(model.angle + turner.drag(ray) / RAD);
    },
  });
  let offset = 0;
  const card = hands.add({
    object: rig.grips.card,
    hint: true,
    onGrab(ray) {
      const p = onBench(ray, 0.1);
      offset = p ? Math.atan2(p.y, p.x) / RAD - model.card : 0;
    },
    onDrag(ray) {
      const p = onBench(ray, 0.1);
      if (p) model.slideTo(Math.atan2(p.y, p.x) / RAD - offset);
    },
  });
  const second = hands.add({
    object: rig.grips.second,
    hint: true,
    onGrab(ray) {
      const p = onBench(ray, 0.1);
      if (!p) return;
      grab.x = p.x - now.at.x;
      grab.y = p.y - now.at.y;
    },
    onDrag(ray) {
      const p = onBench(ray, 0.1);
      if (!p) return;
      carried = true;
      moving = 1;
      // off its place, it no longer stands in the light
      if (model.second !== 'rest') model.put('rest');
      now.at = { x: Math.max(-0.95, Math.min(1.2, p.x - grab.x)), y: Math.max(-0.25, Math.min(1.0, p.y - grab.y)) };
      now.lift = 0.09;
    },
    onRelease() {
      if (!carried) return;
      carried = false;
      const far = (p: P2): number => Math.hypot(p.x - now.at.x, p.y - now.at.y);
      const beside = far(besideAt(model.angle));
      const behind = far(behindAt(model.card));
      put(Math.min(beside, behind) > NEAR ? 'rest' : beside < behind ? 'beside' : 'behind');
    },
    // a tap sends it on to its next place
    onTap() {
      put(model.second === 'rest' ? 'beside' : model.second === 'beside' ? 'behind' : 'rest');
    },
  });

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      inv.copy(rig.root.matrixWorld).invert();
      world({ x: 0, y: 0 }, rig.top + 0.05, centre);
      zero.set(1, 0, 0).transformDirection(rig.root.matrixWorld);
      turner = new Turner(centre, up, zero);
      drawn = '';
      hands.start();
    },
    update(dt) {
      saidFor = Math.max(0, saidFor - dt);
      if (!carried) {
        const to = secondAt(model);
        moving = Math.min(1, moving + dt / MOVE);
        if (moving < 1) {
          const k = moving * moving * (3 - 2 * moving);
          now.at = { x: from.at.x + (to.at.x - from.at.x) * k, y: from.at.y + (to.at.y - from.at.y) * k };
          now.angle = from.angle + (to.angle - from.angle) * k;
          now.lift = from.lift * (1 - k) + Math.sin(Math.PI * k) * 0.12;
        } else {
          now.at = to.at;
          now.angle = to.angle;
          now.lift = 0;
        }
      }
      rig.setSecond(now.at, now.angle, now.lift);
      // the light takes the second prism's new place into account only once it has got there
      const settled = moving >= 1 && !carried;
      const look = `${model.angle.toFixed(2)},${model.card.toFixed(2)},${settled ? model.second : 'rest'}`;
      if (look !== drawn) {
        drawn = look;
        const place = model.second;
        if (!settled) model.second = 'rest';
        rig.set(model);
        model.second = place;
        if (settled) noted();
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (saidFor > 0 && said) return said;
      if (model.solved) return 'White light is a mixture of colours. Glass bends violet light most and red light least, so the prism spreads them out.';
      if (!model.band) {
        if (!model.split) return 'Turn the prism by its yellow knob. At some angles the light is reflected inside the glass. Keep turning until colours come out.';
        const { colours } = model.look();
        if (!colours.length) return 'Colours come out of the prism. Slide the white card round its rail until they fall on it.';
        return 'Some of the colours miss the card. Slide it until all seven are on it.';
      }
      if (!model.white) {
        if (model.second !== 'beside') return 'Now carry the second prism from its stand and put it right beside the first one, on the side where the colours come out. It turns the other way round.';
        if (!model.split) return 'Turn the turntable until light goes through both prisms.';
        if (!model.through) return 'Some of the colours slip past the second prism. Turn the turntable a little, one way or the other, until every colour goes through both prisms.';
        return 'The light comes out of the second prism along a new line. Slide the card towards the broken line to catch it. What colour is it?';
      }
      if (model.second !== 'behind') return 'Next, stand the second prism behind the card. The slot in the card opens and lets one colour through to it.';
      if (!model.split) return 'Turn the turntable until colours come out of the first prism.';
      return model.single.size ? 'Slide the card a little so that a different colour goes through the slot.' : 'Slide the card until the colours fall on the slot, and look at the small card behind the second prism.';
    },
    readout(): SimReadout[] {
      const look = model.look();
      const names = look.colours.map((k) => COLOURS[k].name);
      const onIt = look.kind === 'none' ? 'Nothing yet' : look.kind === 'white' ? 'White light' : look.kind === 'band' ? 'All seven: red, orange, yellow, green, blue, indigo, violet' : upper(list(names));
      const t = model.turned;
      const slot = look.slot === null ? '' : COLOURS[look.slot].name;
      return [
        { label: 'On the white card', value: onIt },
        model.second === 'behind'
          ? { label: 'Through the slot', value: slot ? `${upper(slot)}, and it is still ${slot} after the second prism` : 'No colour: slide the card into the light' }
          : { label: 'The first prism bends', value: t ? `red by ${Math.abs(t.red).toFixed(1)}°, violet by ${Math.abs(t.violet).toFixed(1)}° (drawn ${PRISM.spread} times as spread out)` : 'No light comes straight through at this angle' },
        {
          label: 'Found',
          value: `${model.band ? 'Band of colours caught' : 'Band not caught yet'}, ${model.white ? 'white put together again' : 'white not put together yet'}, ${Math.min(2, model.single.size)} of 2 single colours tried`,
          tone: model.solved ? ('ok' as const) : undefined,
        },
      ];
    },
    controls(): SimControl[] {
      const turn = (by: number) => () => (used(wheel), model.turnTo(Math.round(model.angle + by)));
      const slide = (by: number) => () => (used(card), model.slideTo(Math.round(model.card + by)));
      const place = (to: Second) => () => (used(second), put(to));
      return [
        { id: 'turn-back', label: 'Turn prism clockwise', run: turn(-PRISM.turnStep) },
        { id: 'turn-on', label: 'Turn prism anticlockwise', run: turn(PRISM.turnStep) },
        { id: 'card-near', label: 'Card nearer', disabled: model.card <= PRISM.arcFrom, run: slide(-PRISM.cardStep) },
        { id: 'card-away', label: 'Card further', disabled: model.card >= PRISM.arcTo, run: slide(PRISM.cardStep) },
        { id: 'beside', label: '2nd prism beside the 1st', disabled: model.second === 'beside', run: place('beside') },
        { id: 'behind', label: '2nd prism behind the card', disabled: model.second === 'behind', run: place('behind') },
        { id: 'rest', label: '2nd prism away', disabled: model.second === 'rest', run: place('rest') },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      const y = rig.top + 0.24;
      const settled = moving >= 1 && !carried;
      if (!settled) return out;
      const rays = model.rays();
      const look = model.look(rays);
      const spot = (u: number, into: THREE.Vector3): THREE.Vector3 => world(onCarriage(model.card, 0, u), y, into);
      if (look.kind === 'white') out.push({ id: 'one', position: spot(rays[0].card!, tags.one), text: 'white' });
      else {
        // behind the slotted card these two tags would cover the one colour on the back card
        const ends = model.second !== 'behind';
        if (ends && rays[RED].card !== null) out.push({ id: 'red', position: spot(rays[RED].card! - 0.04, tags.red), text: 'red' });
        if (ends && rays[VIOLET].card !== null) out.push({ id: 'violet', position: spot(rays[VIOLET].card! + 0.04, tags.violet), text: 'violet' });
        if (look.slot !== null) {
          const at = behindAt(model.card);
          out.push({ id: 'back', position: world({ x: at.x + 0.2 * Math.cos((model.card + 41) * RAD), y: at.y + 0.2 * Math.sin((model.card + 41) * RAD) }, y, tags.back), text: `still ${COLOURS[look.slot].name}` });
        }
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      const shown = new PrismModel();
      shown.turnTo(18);
      shown.slideTo(41);
      rig.set(shown);
      rig.setSecond(rig.rest, 0, 0);
    },
  };
}
