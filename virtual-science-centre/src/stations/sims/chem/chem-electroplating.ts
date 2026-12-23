// Electroplating: the student builds the circuit by hand. Each lead's clip is dragged to the hook the copper
// strip or the key hangs from; the knob on the d.c. supply is turned to set the current; the switch is thrown;
// the strip and the key are lifted onto the balance and hung back; the spare beaker is dragged under the
// electrodes to swap it in; and a tap on the card on the bench shows the arrows. There is no slider:
// everything that changes is a thing on the bench. Each hand action also has a button.
//
// Time is speeded up: the stop-clock runs 60 times as fast as real time (one second is one minute), and the
// screen says so. The supply's timer ends a run after 10 minutes.
import * as THREE from 'three';
import type { ArrowSpec, ElectrodeId, LeadId, PlatingRig, PlatingRow } from '../../../world/exhibits/chem/chem-electroplating';
import { fittedShot } from '../../arrows';
import { PLATING } from '../../data/chem/chem-electroplating';
import { Hands, Turner, onPlane } from '../../hands';
import type { SimContext, SimControl, StationSim } from '../types';
import { LIQUID, NAME, PlatingModel, amps, grams, type Electrode, type Lead, type Spot } from './chem-electroplating.model';

const LEADS: Lead[] = ['red', 'black'];
const ELECTRODES: Electrode[] = ['strip', 'key'];
/** the knob's stops, in degrees clockwise from straight up */
const STOPS = [-60, 0, 60];
/** how much copper turns the key fully copper-coloured, in g, and how much loss the strip is drawn to its thinnest at */
const FULL_COAT = 0.1;
const THINNEST = 0.4;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as PlatingRig;
  const model = new PlatingModel();
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.62);
  const hands = new Hands(ctx, ctx.world.dynamic);
  const hit = new THREE.Vector3();
  const S = rig.spots;
  let running = false;
  let clock = 0;
  let drawn = '';
  /** where each clip is drawn (depth 0 at the hooks, 1 on its peg), and the lead a hand is holding */
  const clipAt: Record<Lead, { x: number; y: number; d: number }> = { red: { ...S.park.red, d: 1 }, black: { ...S.park.black, d: 1 } };
  let heldLead: Lead | null = null;
  /** where each electrode's top is drawn, how far it leans, and the one a hand is holding */
  const pose: Record<Electrode, { x: number; y: number; a: number }> = { strip: { ...S.hang.strip, a: 0 }, key: { ...S.hang.key, a: 0 } };
  let heldElectrode: Electrode | null = null;
  /** the beakers: 0 with the copper(II) sulfate under the electrodes, 1 with the sugar solution there */
  let beakers = 0;
  let heldBeaker = false;
  let knobAngle = STOPS[0];
  let turner: Turner | null = null;
  /** a hand tried to move something while the current was on: said once, when it lets go */
  let blocked = false;

  const local = (ray: THREE.Ray): THREE.Vector3 | null => {
    const p = rig.plane();
    if (!onPlane(ray, p.point, p.normal, hit)) return null;
    return rig.toLocal(hit);
  };

  const signed = (v: number): string => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`;
  const rows = (): PlatingRow[] =>
    model.stages.slice(-PLATING.keep).map((s) => {
      const cell = (e: Electrode): string => {
        const m = s.read[e];
        if (m === null) return '–';
        const d = model.change(s.n, e);
        return d === null ? grams(m) : `${grams(m)}  (${signed(d)})`;
      };
      return { label: s.n === 0 ? 'start' : `run ${s.n}`, current: s.n === 0 ? '' : `${amps(s.current)} A`, time: s.n === 0 ? '' : `${s.minutes} min`, key: cell('key'), strip: cell('strip') };
    });

  const redraw = (): void => {
    const view = { ammeter: model.current, minutes: model.minutes, balance: model.balance, rows: rows(), cathode: model.cathode === 'key' ? ', the key' : '', anode: model.anode === 'strip' ? ', the strip' : '', arrows: model.arrows, message: model.message };
    const key = JSON.stringify(view);
    if (key === drawn) return;
    drawn = key;
    rig.draw(view);
  };

  const refused = (): void => {
    ctx.sound('wrong');
  };

  const clip = (lead: Lead, to: Spot): void => {
    if (model.clip(lead, to)) ctx.sound('click');
    else refused();
  };
  const setKnob = (index: number): boolean => {
    const value = PLATING.settings[index];
    if (value === model.setting) return true;
    if (!model.setCurrent(value)) {
      refused();
      return false;
    }
    ctx.sound('tick');
    return true;
  };
  const throwSwitch = (): void => {
    if (model.toggle()) ctx.sound('click');
    else refused();
  };
  const swap = (): void => {
    if (model.swap()) ctx.sound('thud');
    else refused();
  };
  const weigh = (e: Electrode): void => {
    if (model.onPan === e) {
      model.hangBack();
      ctx.sound('click');
    } else if (model.weigh(e)) ctx.sound('ping');
    else refused();
  };
  const toggleArrows = (): void => {
    model.toggleArrows();
    ctx.sound('click');
  };

  // ---- the leads' clips: drag one to a hook, or let go anywhere else to hang it back on its peg ----
  for (const lead of LEADS) {
    hands.add({
      object: rig.grips.clips[lead],
      hint: true,
      onDrag: (ray) => {
        blocked = model.on;
        if (model.on) return;
        const p = local(ray);
        if (!p) return;
        heldLead = lead;
        clipAt[lead] = { x: Math.min(1.4, Math.max(-1.4, p.x)), y: Math.min(2.1, Math.max(1.15, p.y)), d: 0 };
      },
      onRelease: () => {
        if (blocked) clip(lead, 'park');
        blocked = false;
        if (heldLead !== lead) return;
        heldLead = null;
        const at = clipAt[lead];
        const near = ELECTRODES.map((e) => ({ e, far: Math.hypot(at.x - S.hook[e].x, at.y - S.hook[e].y) })).sort((a, b) => a.far - b.far)[0];
        clip(lead, near.far < 0.3 ? near.e : 'park');
      },
      // a tap moves the clip on: from its peg to its usual electrode, then to the other one
      onTap: () => clip(lead, nextSpot(lead)),
    });
  }
  /** where a tap or the button sends a lead next: red goes to the strip first, black to the key */
  const nextSpot = (lead: Lead): Electrode => {
    const first: Electrode = lead === 'red' ? 'strip' : 'key';
    const second: Electrode = lead === 'red' ? 'key' : 'strip';
    return model.leads[lead] === first ? second : first;
  };

  // ---- the knob: turn it round to its stops ----
  hands.add({
    object: rig.grips.knob,
    onGrab: (ray) => {
      const k = rig.knobAxis();
      turner = new Turner(k.centre, k.axis, k.zero);
      turner.grab(ray);
    },
    onDrag: (ray) => {
      if (!turner) return;
      if (model.on) {
        // the knob is locked while a run is going: say so once
        model.setCurrent(model.setting);
        refused();
        turner = null;
        return;
      }
      // the Turner counts anticlockwise as positive; the dial reads clockwise
      knobAngle = Math.min(STOPS[STOPS.length - 1], Math.max(STOPS[0], knobAngle - (turner.drag(ray) * 180) / Math.PI));
      const index = Math.round((knobAngle - STOPS[0]) / (STOPS[1] - STOPS[0]));
      if (!setKnob(index)) knobAngle = STOPS[PLATING.settings.indexOf(model.setting as (typeof PLATING.settings)[number])];
    },
    onRelease: () => {
      turner = null;
      knobAngle = STOPS[PLATING.settings.indexOf(model.setting as (typeof PLATING.settings)[number])];
    },
    onTap: () => knobOn(),
  });
  const knobOn = (): void => {
    const i = PLATING.settings.indexOf(model.setting as (typeof PLATING.settings)[number]);
    const index = (i + 1) % PLATING.settings.length;
    if (setKnob(index)) knobAngle = STOPS[index];
  };

  // ---- the switch: tap it, or push it up or down ----
  let pushed: boolean | null = null;
  hands.add({
    object: rig.grips.lever,
    onDrag: (ray) => {
      const p = local(ray);
      if (p) pushed = p.y > S.lever.y;
    },
    onRelease: () => {
      if (pushed !== null && pushed !== model.on) throwSwitch();
      pushed = null;
    },
    onTap: throwSwitch,
  });

  // ---- the strip and the key: lift one onto the balance, or back to its hook ----
  for (const e of ELECTRODES) {
    hands.add({
      object: rig.grips.electrodes[e],
      onDrag: (ray) => {
        blocked = model.on;
        if (model.on) return;
        const p = local(ray);
        if (!p) return;
        heldElectrode = e;
        // held by its middle, upright
        pose[e] = { x: Math.min(1.4, Math.max(-1.4, p.x)), y: Math.min(2.25, Math.max(1.75, p.y + 0.3)), a: 0 };
      },
      onRelease: () => {
        if (blocked) weigh(e);
        blocked = false;
        if (heldElectrode !== e) return;
        heldElectrode = null;
        const overPan = Math.abs(pose[e].x - S.panCentre.x) < 0.42;
        if (overPan && model.onPan !== e) weigh(e);
        else if (!overPan && model.onPan === e) weigh(e);
      },
      onTap: () => weigh(e),
    });
  }
  // ---- the spare beaker: drag it under the electrodes to swap the two ----
  hands.add({
    object: rig.grips.beaker,
    onDrag: (ray) => {
      blocked = model.on;
      if (model.on) return;
      const p = local(ray);
      if (!p) return;
      heldBeaker = true;
      const frac = Math.min(1, Math.max(0, (S.spare - p.x) / (S.spare - S.cell)));
      beakers = model.liquid === 'copper' ? frac : 1 - frac;
    },
    onRelease: () => {
      if (blocked) swap();
      blocked = false;
      if (!heldBeaker) return;
      heldBeaker = false;
      const target = model.liquid === 'copper' ? 0 : 1;
      if (Math.abs(beakers - target) > 0.5) swap();
    },
    onTap: swap,
  });
  hands.add({ object: rig.grips.card, onTap: toggleArrows });

  /** which way the arrows point, from the model's flows and where the leads are clipped */
  const arrowSpec = (): ArrowSpec | null => {
    const f = model.flows();
    if (!f || !model.arrows) return null;
    // electrons leave the supply along the lead that is clipped to the electrode they flow to
    const outward = LEADS.find((l) => model.leads[l] === f.electrons[0].to) as LeadId;
    const towards = (e: ElectrodeId): 1 | -1 => (S.hook[e].x > S.hook[e === 'key' ? 'strip' : 'key'].x ? 1 : -1);
    return { outward, cations: towards(f.cations.towards), anions: towards(f.anions.towards) };
  };

  const ease = (from: number, to: number, dt: number): number => (Math.abs(to - from) < 0.002 ? to : from + (to - from) * Math.min(1, dt * 9));

  const lay = (dt: number): void => {
    // the beakers settle to the one the model says is under the electrodes
    const target = model.liquid === 'copper' ? 0 : 1;
    if (!heldBeaker && beakers !== target) {
      const step = dt * 1.6;
      beakers = Math.abs(target - beakers) <= step ? target : beakers + Math.sign(target - beakers) * step;
    }
    rig.setBeakers(beakers);
    // while a beaker is on its way, the electrodes are lifted clear of it
    const lifted = Math.min(1, Math.sin(Math.PI * beakers) * 4) * S.lift;
    for (const e of ELECTRODES) {
      if (heldElectrode !== e) {
        const on = model.onPan === e;
        const to = on ? { ...S.pan[e], a: Math.PI / 2 } : { x: S.hang[e].x, y: S.hang[e].y + lifted, a: 0 };
        pose[e] = { x: ease(pose[e].x, to.x, dt), y: ease(pose[e].y, to.y, dt), a: ease(pose[e].a, to.a, dt) };
      }
      rig.setElectrode(e, pose[e].x, pose[e].y, pose[e].a);
    }
    for (const lead of LEADS) {
      if (heldLead !== lead) {
        const spot = model.leads[lead];
        const to = spot === 'park' ? { ...S.park[lead], d: 1 } : { ...S.hook[spot], d: 0 };
        clipAt[lead] = { x: ease(clipAt[lead].x, to.x, dt), y: ease(clipAt[lead].y, to.y, dt), d: ease(clipAt[lead].d, to.d, dt) };
      }
      rig.setClip(lead, clipAt[lead].x, clipAt[lead].y, clipAt[lead].d);
    }
    rig.setKnob(knobAngle);
    rig.setLever(model.on);
    rig.setNeedle(model.current);
    rig.setCopper(model.deposited / FULL_COAT, 1 - Math.min(1, (PLATING.stripMass - model.mass.strip) / THINNEST));
    rig.setArrows(arrowSpec(), ctx.reducedMotion ? 0.4 : clock);
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.effects(true);
      drawn = '';
      lay(1);
      redraw();
      hands.start();
    },
    update(dt) {
      if (!running) return;
      clock += dt;
      const { ticked, ended } = model.update(dt);
      if (ended) ctx.sound('bell');
      else if (ticked) ctx.sound('tick');
      lay(dt);
      redraw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'What the cathode gains, the anode loses, and the mass deposited is proportional to the current and to the time.';
      if (model.on && model.current > 0) return 'A model bench: the stop-clock runs 60 times as fast as real time, and the timer switches off after 10 min.';
      if (model.on) return 'The ammeter reads 0.00 A. Tap the switch to switch off.';
      if (model.onPan) return `Tap the ${NAME[model.onPan]} to hang it back on its hook.`;
      if (model.stage.read.key === null || model.stage.read.strip === null) return 'Drag the key, then the copper strip, onto the balance to weigh it; tap it to hang it back.';
      if (!model.complete) return 'Drag each clip to the hook of the strip or the key. Red is the positive terminal, black the negative.';
      if (model.setting === 0) return 'Turn the knob on the d.c. supply to 0.5 A, then tap the switch.';
      if (model.measured.length >= 1) return 'One more run: change the current, or run for another 10 min, then weigh the key again.';
      return 'Tap the switch on the d.c. supply to start a timed run.';
    },
    readout() {
      const balance = model.balance === null ? 'empty' : `${grams(model.balance)} g`;
      const done = model.balanced !== null;
      return [
        { label: 'Ammeter, clock, balance', value: `${amps(model.current)} A · ${model.minutes} min · ${balance}` },
        // the beaker is named only when it is not the usual one
        { label: 'Results', value: `gain = loss ${done ? '✓' : '–'} · runs measured: ${Math.min(2, model.measured.length)} of 2${model.liquid === 'sugar' ? ` · ${LIQUID.sugar} in` : ''}`, tone: model.solved ? 'ok' : 'plain' },
        { label: 'The bench says', value: model.note },
      ];
    },
    controls(): SimControl[] {
      const on = model.on;
      const name = (e: Electrode): string => (e === 'key' ? 'key' : 'strip');
      return [
        { id: 'red', label: `Red (+) to the ${name(nextSpot('red'))}`, disabled: on, run: () => clip('red', nextSpot('red')) },
        { id: 'black', label: `Black (−) to the ${name(nextSpot('black'))}`, disabled: on, run: () => clip('black', nextSpot('black')) },
        { id: 'knob', label: `Knob: ${amps(model.setting)} A`, disabled: on, run: knobOn },
        { id: 'switch', label: on ? 'Switch off' : 'Switch on', disabled: !on && model.onPan !== null, run: throwSwitch },
        { id: 'swap', label: 'Swap the beakers', disabled: on, run: swap },
        { id: 'key', label: model.onPan === 'key' ? 'Hang key back' : 'Weigh the key', disabled: on, run: () => weigh('key') },
        { id: 'strip', label: model.onPan === 'strip' ? 'Hang strip back' : 'Weigh the strip', disabled: on, run: () => weigh('strip') },
        { id: 'arrows', label: model.arrows ? 'Hide arrows' : 'Show arrows', run: toggleArrows },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setArrows(null, 0);
      rig.effects(false);
      // leave the bench as the next visitor should find it
      rig.setBeakers(0);
      for (const lead of LEADS) rig.setClip(lead, S.park[lead].x, S.park[lead].y, 1);
      for (const e of ELECTRODES) rig.setElectrode(e, S.hang[e].x, S.hang[e].y, 0);
      rig.setCopper(0, 1);
      rig.setKnob(STOPS[0]);
      rig.setLever(false);
      rig.setNeedle(0);
    },
  };
}
