// Balloon molecules: the student ties a balloon on for every bond and every lone pair of a molecule, sees them push apart, and names
// the shape. A clock runs over six molecules, and a wrong answer costs five seconds.
import type { BalloonRig } from '../../../world/exhibits/chem/chem-balloons';
import { fittedShot } from '../../arrows';
import type { SimContext, SimControl, StationSim } from '../types';
import { BalloonModel, clock, MOST, PENALTY, ROUND, ROUNDS } from './chem-balloons.model';

const big = (s: string): string => s[0].toUpperCase() + s.slice(1);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as BalloonRig;
  const m = new BalloonModel();
  const fitted = fittedShot(ctx.shot, ctx.camera, 0.8);
  let running = false;
  const pose = (dt: number): void => rig.pose({ molecule: m.now, bonds: m.bonds, lone: m.lone, atoms: m.phase === 'named', named: m.phase === 'named', time: clock(m.time), dt: Math.min(dt, 0.05) });
  const tie = (kind: 'bonds' | 'lone', by: 1 | -1) => (): void => {
    m.add(kind, by);
    ctx.sound(by > 0 ? 'pop' : 'click');
  };
  const task = (): string => {
    const q = m.now;
    if (m.phase === 'end') return `Six molecules in ${clock(m.time)}${m.slips ? `, with ${m.slips} wrong ${m.slips === 1 ? 'answer' : 'answers'}` : ' and no wrong answer'}. ${m.round ? 'Can you be faster?' : 'The second set is harder.'}`;
    if (m.nudge) return `${m.nudge} ${PENALTY} seconds more.`;
    if (m.phase === 'tie') return `Molecule ${m.at + 1} of ${ROUND}. Tie on a blue balloon for each bond and a yellow one for each lone pair of the central atom.`;
    if (m.phase === 'shape') return 'Right. They have pushed each other apart. Look at the blue ones: what is the shape of the molecule?';
    return `${big(q.shape)}, ${q.angle}.${!q.lone ? ' All the pairs are bonds, as far apart as they can be.' : q.bonds === 4 ? ' The lone pairs sit on opposite sides, as far apart as they can.' : ` ${q.lone > 1 ? 'The lone pairs push' : 'The lone pair pushes'} harder and ${q.lone > 1 ? 'squeeze' : 'squeezes'} the bonds together a little.`}`;
  };
  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      pose(0);
    },
    update(dt) {
      m.step(dt);
      pose(dt);
    },
    get solved() {
      return m.solved;
    },
    hint: () => 'Use the buttons. The card on the screen says how many outer electrons the central atom has.',
    readout: () => [
      { label: 'Time', value: `${clock(m.time)}${m.times[m.round] === null ? '' : `, best ${clock(m.times[m.round]!)}`}` },
      { label: 'Your task', value: task(), tone: m.phase === 'named' || m.phase === 'end' ? ('ok' as const) : ('plain' as const) },
    ],
    controls(): SimControl[] {
      if (m.phase === 'tie')
        return [
          { id: 'bond', label: 'Add a bond', icon: 'up', disabled: m.bonds + m.lone >= MOST, run: tie('bonds', 1) },
          { id: 'lone', label: 'Add a lone pair', icon: 'up', disabled: m.bonds + m.lone >= MOST, run: tie('lone', 1) },
          { id: 'unbond', label: 'Take a bond off', icon: 'down', disabled: !m.bonds, run: tie('bonds', -1) },
          { id: 'unlone', label: 'Take a lone pair off', icon: 'down', disabled: !m.lone, run: tie('lone', -1) },
          { id: 'check', label: 'Check it', icon: 'none', main: true, disabled: !(m.bonds + m.lone), run: () => ctx.sound(m.check() ? 'ping' : 'wrong') },
        ];
      if (m.phase === 'shape') return m.choices.map((s, i) => ({ id: `s${i}`, label: big(s), icon: 'none' as const, run: () => ctx.sound(m.name(s) ? 'right' : 'wrong') }));
      if (m.phase === 'named') return [{ id: 'next', label: m.at < ROUND - 1 ? 'Next molecule' : 'Stop the clock', icon: 'none', main: true, run: () => m.next() }];
      return Array.from({ length: ROUNDS }, (_, i) => ({ id: `round${i}`, label: i === m.round ? 'This set again' : i ? 'The harder set' : 'The first set', icon: 'none' as const, main: i !== m.round, run: () => m.begin(i) }));
    },
    labels: () => (running && m.phase === 'named' ? [{ id: 'shape', position: rig.hub(), text: big(m.now.shape), sub: m.now.angle }] : []),
    stop() {
      running = false;
      rig.setLive(false);
      rig.clear();
    },
  };
}
