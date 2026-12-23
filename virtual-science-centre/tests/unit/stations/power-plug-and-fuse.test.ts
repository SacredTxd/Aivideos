import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/power/power-plug-and-fuse';
import {
  FAULT_AMPS,
  KETTLE_AMPS,
  PLUG,
  PlugModel,
  RIGHT_FUSE,
  TERMINALS,
  TERMINAL_FOR,
  WIRES,
  WIRE_COLOUR,
  costCents,
  currentOf,
  energyKWh,
  faultCurrent,
  fuseFor,
  melts,
  whyNot,
  type Rating,
} from '../../../src/stations/sims/power/power-plug-and-fuse.model';

const run = (m: PlugModel, seconds: number) => {
  const events: string[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) events.push(...m.step(1 / 60));
  return events;
};
const wire = (m: PlugModel) => {
  for (const w of WIRES) expect(m.connect(w, TERMINAL_FOR[w])).toEqual({ ok: true });
};
/** a wired plug with a fuse in it, switched on */
const live = (rating: Rating, earth = true) => {
  const m = new PlugModel();
  wire(m);
  if (!earth) m.disconnect('earth');
  m.fit(rating);
  m.on = true;
  return m;
};

describe('plug and fuse: the figures', () => {
  it('the kettle is 2000 W on the 230 V mains', () => {
    expect(PLUG.kettleWatts).toBe(2000);
    expect(PLUG.volts).toBe(230);
    expect(PLUG.fuses).toEqual([3, 5, 10, 13]);
  });
  it('I = P / V: 2000 W / 230 V = 8.7 A', () => {
    expect(currentOf(2000, 230)).toBeCloseTo(8.6957, 4);
    expect(KETTLE_AMPS.toFixed(1)).toBe('8.7');
    expect(currentOf(460, 230)).toBe(2);
  });
  it('chooses the fuse rated just above the normal current: 10 A', () => {
    expect(fuseFor(KETTLE_AMPS)).toBe(10);
    expect(RIGHT_FUSE).toBe(10);
    expect(fuseFor(2, [1, 3, 5, 13])).toBe(3);
    expect(fuseFor(12.5)).toBe(13);
    expect(() => fuseFor(20)).toThrow();
  });
  it('a 3 A or 5 A fuse melts on the kettle’s current; a 10 A or 13 A fuse carries it', () => {
    expect(melts(3, KETTLE_AMPS)).toBe(true);
    expect(melts(5, KETTLE_AMPS)).toBe(true);
    expect(melts(10, KETTLE_AMPS)).toBe(false);
    expect(melts(13, KETTLE_AMPS)).toBe(false);
  });
  it('E = Pt: 2.0 kW for 0.25 h is 0.50 kWh, 15 cents at 30 cents per kWh', () => {
    expect(PLUG.hours).toBe(0.25);
    expect(PLUG.centsPerKWh).toBe(30);
    const kWh = energyKWh(PLUG.kettleWatts / 1000, PLUG.hours);
    expect(kWh).toBe(0.5);
    expect(costCents(kWh, PLUG.centsPerKWh)).toBe(15);
  });
  it('the fault current is 230 V / 2.0 ohms = 115 A, far above every fuse on the rack', () => {
    expect(faultCurrent(230, 2)).toBe(115);
    expect(FAULT_AMPS).toBe(115);
    for (const r of PLUG.fuses) expect(melts(r, FAULT_AMPS)).toBe(true);
  });
});

describe('plug and fuse: wiring the plug', () => {
  it('earth at the top, neutral bottom left, live bottom right', () => {
    expect(TERMINAL_FOR).toEqual({ earth: 'top', neutral: 'left', live: 'right' });
    expect(WIRE_COLOUR).toEqual({ live: 'brown', neutral: 'blue', earth: 'green-and-yellow' });
  });
  it('a terminal takes only its own wire, and says why it refuses another', () => {
    for (const w of WIRES)
      for (const t of TERMINALS) {
        const m = new PlugModel();
        const answer = m.connect(w, t);
        expect(answer.ok).toBe(TERMINAL_FOR[w] === t);
        expect(m.wires[w]).toBe(TERMINAL_FOR[w] === t ? t : null);
        if (!answer.ok) expect(answer.why).toBe(whyNot(w, t));
      }
    expect(whyNot('live', 'top')).toBe('Refused: the brown wire is the live wire, and that is the earth terminal. The live wire goes to the bottom right terminal, the one joined to the fuse.');
    expect(whyNot('earth', 'left')).toBe('Refused: the green-and-yellow wire is the earth wire, and that is the neutral terminal. The earth wire goes to the top terminal.');
  });
  it('counts as wired once all three are in', () => {
    const m = new PlugModel();
    m.connect('live', 'right');
    m.connect('neutral', 'left');
    expect(m.wired).toBe(false);
    expect(run(m, 0.1)).toEqual([]);
    m.connect('earth', 'top');
    expect(m.wired).toBe(true);
    expect(run(m, 0.1)).toEqual(['wired']);
    m.disconnect('earth');
    expect(m.wired).toBe(false);
    expect(m.wiredOnce).toBe(true);
  });
});

describe('plug and fuse: choosing the fuse', () => {
  it('no current without a fuse, or with the switch off', () => {
    const m = new PlugModel();
    wire(m);
    m.on = true;
    expect(m.amps).toBe(0);
    m.fit(10);
    m.on = false;
    expect(m.amps).toBe(0);
    expect(m.kettleRuns).toBe(false);
  });
  it('the 3 A and 5 A fuses melt as soon as the kettle is switched on', () => {
    for (const r of [3, 5] as const) {
      const m = live(r);
      expect(m.amps).toBeCloseTo(8.7, 1);
      expect(run(m, PLUG.meltTime - 0.1)).toEqual(['wired']);
      expect(m.blown).toBe(false);
      expect(run(m, 0.3)).toEqual(['overload']);
      expect(m.blown).toBe('overload');
      expect(m.amps).toBe(0);
      expect(m.kettleRuns).toBe(false);
      expect(m.meltedBy.has(r)).toBe(true);
      expect(m.fuseDone).toBe(false);
    }
  });
  it('the 10 A fuse carries the kettle’s 8.7 A', () => {
    const m = live(10);
    expect(run(m, PLUG.dwell + 0.2)).toEqual(['wired', 'running']);
    expect(m.blown).toBe(false);
    expect(m.amps).toBeCloseTo(8.7, 1);
    expect(m.earthAmps).toBe(0);
    expect(m.caseVolts).toBe(0);
    expect(m.fuseDone).toBe(true);
  });
  it('the 13 A fuse works too, but is not the one to choose', () => {
    const m = live(13);
    expect(run(m, PLUG.dwell + 0.2)).toEqual(['wired', 'running']);
    expect(m.ranWith.has(13)).toBe(true);
    expect(m.fuseDone).toBe(false);
  });
  it('a new fuse replaces a melted one', () => {
    const m = live(3);
    run(m, 1);
    expect(m.blown).toBe('overload');
    m.on = false;
    m.fit(10);
    expect(m.blown).toBe(false);
    m.on = true;
    expect(run(m, PLUG.dwell + 0.2)).toEqual(['running']);
  });
  it('the kettle needs the neutral wire to complete its circuit', () => {
    const m = live(10);
    m.disconnect('neutral');
    expect(m.kettleRuns).toBe(false);
    expect(m.amps).toBe(0);
  });
});

describe('plug and fuse: the fault', () => {
  it('with the earth wire: a large current to earth melts the fuse and the case is safe', () => {
    const m = live(10);
    run(m, 2);
    m.fault = true;
    expect(m.faultToEarth).toBe(true);
    expect(m.amps).toBe(115);
    expect(m.earthAmps).toBe(115);
    expect(m.caseVolts).toBe(0);
    expect(run(m, PLUG.meltTime + 0.1)).toEqual(['earth-fault']);
    expect(m.blown).toBe('fault');
    expect(m.amps).toBe(0);
    expect(m.earthAmps).toBe(0);
    expect(m.caseLive).toBe(false);
    expect(m.caseVolts).toBe(0);
    expect(m.earthedSeen).toBe(true);
    expect(m.unearthedSeen).toBe(false);
  });
  it('without the earth wire: the fuse does not melt and the case is at 230 V', () => {
    const m = live(10, false);
    m.fault = true;
    expect(m.faultToEarth).toBe(false);
    expect(m.caseLive).toBe(true);
    expect(m.caseVolts).toBe(230);
    expect(m.earthAmps).toBe(0);
    // the kettle goes on heating: only its own 8.7 A flows, so the 10 A fuse holds
    expect(m.amps).toBeCloseTo(8.7, 1);
    const events = run(m, 3);
    expect(events).toContain('case-live');
    expect(events).not.toContain('earth-fault');
    expect(m.blown).toBe(false);
    expect(m.unearthedSeen).toBe(true);
  });
  it('the case is not live with the switch off, or once the fuse has melted', () => {
    const m = live(10, false);
    m.fault = true;
    m.on = false;
    expect(m.caseLive).toBe(false);
    expect(m.caseVolts).toBe(0);
    const n = live(3, false);
    n.fault = true;
    run(n, 1);
    expect(n.blown).toBe('overload');
    expect(n.caseLive).toBe(false);
  });
  it('the whole goal: wired, the right fuse, the fault both ways', () => {
    const m = new PlugModel();
    expect(m.solved).toBe(false);
    wire(m);
    m.fit(10);
    m.on = true;
    run(m, 1.5);
    expect(m.solved).toBe(false);
    m.fault = true;
    run(m, 1);
    expect(m.earthedSeen).toBe(true);
    expect(m.solved).toBe(false);
    m.on = false;
    m.disconnect('earth');
    m.fit(10);
    m.on = true;
    run(m, PLUG.dwell + 0.2);
    expect(m.unearthedSeen).toBe(true);
    expect(m.solved).toBe(true);
  });
});

describe('plug and fuse: the station’s wording and checks', () => {
  it('prints the worked figures', () => {
    const text = station.explain.join(' ');
    expect(text).toContain('2000 W ÷ 230 V = 8.7 A');
    expect(text).toContain('2.0 kW × 0.25 h = 0.50 kWh');
    expect(text).toContain('0.50 × 30 = 15 cents');
    expect(text).toContain('230 V ÷ 2.0 Ω = 115 A');
    expect(text).toContain(`${PLUG.meltTime} s`);
  });
  it('check 1: 460 W at 230 V is 2.0 A, so the 3 A fuse', () => {
    const check = station.checks[0];
    if (check.kind !== 'number') throw new Error('check 1 should be a number check');
    expect(currentOf(460, 230)).toBe(2);
    expect(check.answer).toBe(fuseFor(currentOf(460, 230), [1, 3, 5, 13]));
    expect(check.unit).toBe('A');
    expect(melts(1, 2)).toBe(true);
  });
  it('check 2: the fuse is in the live wire', () => {
    const check = station.checks[1];
    if (check.kind !== 'mcq') throw new Error('check 2 should be multiple choice');
    expect(check.options[check.answer]).toContain('live wire');
    expect(check.options[check.answer]).toContain('cut off from the high voltage');
  });
});
