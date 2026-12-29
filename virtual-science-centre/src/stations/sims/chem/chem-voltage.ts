// The voltage lock: the student puts the two leads on two half-cells and closes the switch. Each bolt of the safe opens for one
// cell only, and the electrode potentials on the screen say which.
import * as THREE from 'three';
import { beakerX, type LockRig } from '../../../world/exhibits/chem/chem-voltage';
import { fittedShot } from '../../arrows';
import { towards } from '../../bench';
import { Hands } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { cell, CELLS, DOORS, LockModel, volts } from './chem-voltage.model';

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as LockRig;
  const m = new LockModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.04);
  let running = false;
  let door = 0;
  let time = 0;

  CELLS.forEach((c, i) =>
    hands.add({
      object: rig.grips[`b${i}`],
      hint: true,
      onTap: () => {
        m.tap(c.id);
        ctx.sound('click');
      },
    }),
  );
  const close = (): void => {
    const r = m.close();
    if (r) ctx.sound(r === 'open' ? (m.solved ? 'right' : 'bell') : 'wrong');
  };
  const task = (): string => {
    const l = m.last;
    if (m.solved && l?.result === 'open') return `Open, with ${m.tries} tries for four bolts. ${m.tries === DOORS.length ? 'Not one too many!' : 'Four would do.'}`;
    if (m.solved) return l ? `This cell gives ${volts(l.v)}.` : 'The safe is open. Try any other pair you like.';
    if (l?.result === 'open') return `${volts(l.v)}: bolt ${m.bolts} is open. ${m.door!.clue}`;
    if (l?.result === 'reversed') return `${volts(l.v)}. The right pair, but the leads are the wrong way round. The black lead goes to the metal that gives electrons.`;
    if (l) return `${volts(l.v)} is not it. ${m.door!.clue}`;
    return m.door!.clue;
  };
  const show = (): void => rig.pose({ black: m.black, red: m.red, bolts: m.bolts, v: m.last?.v ?? null, door, time });

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      show();
    },
    update(dt) {
      time += dt;
      door = towards(door, m.solved ? 1 : 0, dt / 1.2);
      show();
      hands.update(dt);
    },
    get solved() {
      return m.solved;
    },
    hint: () => 'Tap one beaker for the black lead and another for the red lead.',
    readout: () => [
      { label: 'Voltmeter', value: m.last ? volts(m.last.v) : 'switch open' },
      { label: 'Your task', value: task(), tone: m.solved ? ('ok' as const) : ('plain' as const) },
    ],
    controls: () => [
      { id: 'black', label: `Black: ${m.black ?? 'none'}`, icon: 'right' as const, run: () => m.next('black') },
      { id: 'red', label: `Red: ${m.red ?? 'none'}`, icon: 'right' as const, run: () => m.next('red') },
      { id: 'swap', label: 'Swap the leads', icon: 'none' as const, disabled: !m.black || !m.red, run: () => m.swap() },
      { id: 'close', label: 'Close the switch', icon: 'none' as const, main: true, disabled: !m.ready, run: close },
    ],
    labels(): SimLabel[] {
      if (!running) return [];
      const at = (id: string): THREE.Vector3 => rig.toWorld(new THREE.Vector3(beakerX(CELLS.findIndex((c) => c.id === id)), 1.3, 0.08));
      const out: SimLabel[] = [];
      const v = m.last?.v ?? null;
      for (const [id, id2] of [[m.black, 'black'], [m.red, 'red']] as const) {
        if (!id) continue;
        const gives = v === null ? null : v > 0 === (id2 === 'black');
        out.push({ id: id2, position: at(id), text: gives === null ? cell(id).name : gives ? 'gives electrons' : 'takes electrons' });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      rig.setLive(false);
      rig.pose({ black: null, red: null, bolts: 0, v: null, door: 0, time: 0 });
    },
  };
}
