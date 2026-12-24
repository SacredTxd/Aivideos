// Flame-test bench: the student turns the collar of the burner to open the air hole, dips the wire into the acid to clean
// it, into a powder, and holds it at the edge of the flame, and hangs the cards of the two unknown powders over the
// salts that gave the same colours. The model (chem-flame-tests.model.ts) holds the rules; this file reads the hands
// and moves the exhibit. Every hand action has a button that does the same, and nothing needs a slider.
import * as THREE from 'three';
import { clamp, damp } from '../../../core/math';
import { BENCH, COLLAR_SHUT } from '../../../world/chem/glassware';
import { NAMED, SET as S, type FlameRig, type FlameSet } from '../../../world/exhibits/chem/chem-flame-tests';
import { FLAMES, SALTS, type Salt, type Unknown } from '../../data/chem/chem-flame-tests';
import type { SimContext, SimLabel, StationSim } from '../types';
import { Bench, benchShot, Mover, type Spot } from './bench';
import { FlameModel, POTS, UNKNOWNS, saltOf, type Powder, type Shown } from './chem-flame-tests.model';

/** seconds the colour lasts while the wire is in the flame */
const BURNS = 3.2;
type Place = Powder | 'acid' | 'flame';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FlameRig;
  const model = new FlameModel();
  const bench = new Bench(ctx, rig.root);
  const fitted = benchShot(ctx, 1.12);
  let set: FlameSet | null = null;
  /** the collar as it is drawn, 0 (shut) to 1 (open), and whether a hand is on it */
  let air = 0;
  let airHeld = false;
  /** the pot that the button would test next */
  let picked: Powder = POTS[0];
  /** what the flame shows now, for how long it has, and how strongly it is drawn */
  let shown: Shown | null = null;
  let burning = 0;
  let strength = 0;
  /** the wire has been in the flame since it was last taken out */
  let inFlame = false;
  let light: { hex: string; text: string } | null = null;
  let wasSolved = false;

  const wire = new Mover(S.rest, 0.05);
  const cards: Record<Unknown, Mover> = { X: new Mover(V(S.pots[6].x, S.card.y, S.card.z), 0.03), Y: new Mover(V(S.pots[7].x, S.card.y, S.card.z), 0.03) };
  /** a wire on its way: where it goes next, one place after another, with a pause and what happens there */
  let route: { to: THREE.Vector3; seconds: number; wait?: number; then?: () => void }[] = [];
  let wait = 0;
  const go = (list: typeof route): void => {
    route = list;
    wait = 0;
    next();
  };
  const next = (): void => {
    const r = route[0];
    if (r) wire.send(r.to, r.seconds);
  };
  const busy = (): boolean => route.length > 0;

  const place = (p: Place, up = 0): THREE.Vector3 => {
    if (p === 'flame') return S.edge.clone();
    if (p === 'acid') return V(S.acid.x, BENCH + S.inAcid + up, S.z);
    return V(S.pots[POTS.indexOf(p)].x, BENCH + S.inPowder + up, S.z);
  };
  const home = { to: S.rest as THREE.Vector3, seconds: 0.5 };

  /* ---------- the steps, by hand or by button ---------- */
  const openAir = (): void => {
    if (model.air) return;
    model.air = true;
    ctx.sound('whoosh');
  };
  const clean = (): boolean => {
    const first = !model.seen.size;
    const why = model.clean();
    if (why) return bench.refuse(why);
    const last = model.last;
    // the acid loosens what is on the wire, the flame burns it off, and the wire is wetted again
    go([
      { to: place('acid', 0.16), seconds: 0.3 },
      { to: place('acid'), seconds: 0.2, wait: 0.3, then: () => ctx.sound('splash') },
      { to: place('acid', 0.16), seconds: 0.2 },
      {
        to: place('flame'),
        seconds: 0.4,
        wait: 1.1,
        then: () => {
          shown = { kind: 'trace', salt: last };
          burning = 0;
        },
      },
      { to: place('acid', 0.16), seconds: 0.4 },
      { to: place('acid'), seconds: 0.2, wait: 0.2 },
      { to: place('acid', 0.16), seconds: 0.2 },
      home,
    ]);
    bench.say(first && last === 'sodium' ? 'The yellow comes from traces of sodium salts. When they have burnt off, the wire gives no colour: it is clean.' : 'What was left on the wire burns off. Then the wire gives no colour: it is clean.', 5);
    return true;
  };
  const dip = (p: Powder, on = false): boolean => {
    const why = model.dip(p);
    if (why) return bench.refuse(why);
    picked = p;
    go([
      { to: place(p, 0.07), seconds: 0.35 },
      { to: place(p), seconds: 0.15, wait: 0.15, then: () => ctx.sound('tick') },
      { to: place(p, 0.12), seconds: 0.25 },
      ...(on ? [{ to: place('flame'), seconds: 0.5, wait: BURNS - 0.5, then: () => void hold() }, home] : [home]),
    ]);
    return true;
  };
  /** The wire has come into the flame: what does it show? */
  const hold = (): void => {
    if (inFlame) return;
    inFlame = true;
    burning = 0;
    const p = model.powder;
    const soiled = model.soiled;
    shown = model.hold();
    if (shown.kind === 'yellow') return void bench.refuse('The flame is yellow itself, so no colour can be seen. Open the air hole.');
    if (shown.kind === 'none') return bench.say('The flame stays blue. The wire is clean.', 4);
    ctx.sound('whoosh');
    if (shown.kind === 'trace') return bench.say('There is still some of the last powder on the wire. Clean it in the acid.', 5);
    if (soiled) return bench.say(shown.kind === 'salt' && shown.salt === 'sodium' ? 'Yellow: sodium on the wire hides every other colour. Clean the wire and test again.' : 'Some of the last powder was still on the wire, so this test does not count. Clean the wire and test again.', 7);
    const f = FLAMES[saltOf(p!)];
    light = { hex: f.hex, text: `${f.colour} light` };
    bench.say(p === 'X' || p === 'Y' ? `Powder ${p} gives ${f.colour}.` : `${f.name[0].toUpperCase()}${f.name.slice(1)} gives ${f.colour}.`, 5);
  };
  const name = (u: Unknown, salt: Salt): boolean => {
    const why = model.name(u, salt);
    if (why) return bench.refuse(why);
    cards[u].send(V(S.pots[POTS.indexOf(salt)].x, NAMED, S.card.z), 0.4);
    ctx.sound('right');
    bench.say(`Right. ${u} is ${FLAMES[salt].name}: both give ${FLAMES[salt].colour}.`, 6);
    return true;
  };
  const back = (u: Unknown): void => cards[u].send(V(S.pots[POTS.indexOf(u)].x, S.card.y, S.card.z), 0.4);
  const known = (p: Powder): p is Salt => p !== 'X' && p !== 'Y';
  /** The known salt that the buttons have picked, if it is one. */
  const pickedSalt = (): Salt | null => (known(picked) ? picked : null);

  /* ---------- what the hands can take hold of ---------- */
  const register = (o: FlameSet): void => {
    let from = 0;
    let start = 0;
    bench.handle(
      {
        object: o.collar,
        enabled: () => !model.air || airHeld,
        onGrab(ray) {
          from = bench.at(ray, S.z)?.x ?? 0;
          start = air;
        },
        onDrag(ray) {
          const p = bench.at(ray, S.z);
          if (!p) return;
          airHeld = true;
          air = clamp(start + (p.x - from) / 0.1, 0, 1);
        },
        onRelease() {
          airHeld = false;
          if (air > 0.6) openAir();
        },
        onTap: openAir,
      },
      () => !model.air,
    );
    bench.part<Place>({
      object: o.wire,
      mover: wire,
      hint: () => ['clean', 'dip', 'hold'].includes(model.step) && !busy(),
      enabled: () => !busy() && !model.solved,
      spots: (): Spot<Place>[] => [
        { id: 'flame', at: V(S.edge.x - 0.01, S.edge.y + 0.03, 0), r: 0.11 },
        { id: 'acid', at: V(S.acid.x, BENCH + 0.13, 0), r: 0.15 },
        ...POTS.map((p, i) => ({ id: p as Place, at: V(S.pots[i].x, BENCH + 0.08, 0), r: 0.13 })),
      ],
      carry(at) {
        // the colour shows as soon as the loop is in the flame, while it is still in the hand
        const near = Math.abs(at.x - S.edge.x) < 0.045 && at.y > S.edge.y - 0.08 && at.y < S.edge.y + 0.13;
        if (near) hold();
        else if (inFlame) {
          inFlame = false;
          shown = null;
        }
      },
      drop(spot) {
        if (spot === 'flame') {
          const been = inFlame;
          go([{ to: place('flame'), seconds: 0.12, wait: been ? Math.max(0.2, BURNS - burning - 0.4) : BURNS - 0.4, then: () => void hold() }, home]);
          return;
        }
        if (spot === 'acid' ? clean() : spot ? dip(spot) : false) return;
        go([home]);
      },
      tap: () => bench.say(model.wire === 'loaded' ? 'Drag the wire to the edge of the blue flame.' : model.wire === 'dirty' ? 'Drag the wire into the acid to clean it.' : 'Drag the wire into one of the powders.', 4),
    });
    for (const u of UNKNOWNS)
      bench.part<Salt>({
        object: o.cards[u],
        mover: cards[u],
        hint: () => !model.named[u] && model.canName && model.seen.has(u) && !busy() && UNKNOWNS.find((x) => !model.named[x] && model.seen.has(x)) === u,
        enabled: () => !model.named[u],
        spots: () => SALTS.map((s, i) => ({ id: s, at: V(S.pots[i].x, BENCH + 0.07, 0), r: 0.12 })),
        drop(spot) {
          if (!spot || !name(u, spot)) back(u);
        },
        tap: () => bench.say(`When you have tested powder ${u}, drag its card to the salt that gave the same colour.`, 5),
      });
  };

  /* ---------- moving the exhibit ---------- */
  const tone = new THREE.Color();
  const other = new THREE.Color();
  const pose = (o: FlameSet, dt: number): void => {
    if (!airHeld) air += ((model.air ? 1 : 0) - air) * damp(9, dt);
    o.collar.rotation.y = COLLAR_SHUT * (1 - air);
    o.flame.set(0.8, air, dt, ctx.reducedMotion, 0.15);
    o.bead.visible = model.wire === 'loaded' && !(route.length && model.powder && route[0].to.equals(place(model.powder, 0.07)));
    if (model.powder) o.bead.material.color.set(FLAMES[saltOf(model.powder)].powder);
    // the colour in the flame
    let want = 0;
    if (shown && inFlameNow()) {
      burning += dt;
      if (shown.kind === 'salt') {
        tone.set(FLAMES[shown.salt].hex);
        want = burning < BURNS ? 1 : 0;
      } else if (shown.kind === 'trace') {
        tone.set(FLAMES[shown.salt].hex);
        want = burning < 0.8 ? 0.45 : 0;
      } else if (shown.kind === 'mixed') {
        tone.set(FLAMES[shown.first].hex).lerp(other.set(FLAMES[shown.second].hex), 0.5);
        want = burning < BURNS ? 0.8 : 0;
      }
    }
    strength += (want - strength) * damp(want > strength ? 7 : 5, dt);
    o.plume.set(tone, strength, dt, ctx.reducedMotion);
    o.draw({
      seen: POTS.filter((p) => model.seen.has(p)),
      named: { X: model.named.X && FLAMES[model.named.X].metal, Y: model.named.Y && FLAMES[model.named.Y].metal },
      light,
    });
  };
  const inFlameNow = (): boolean => Math.abs(wire.at.x - S.edge.x) < 0.05 && wire.at.y > S.edge.y - 0.09 && wire.at.y < S.edge.y + 0.14;

  const wireWords = (): string => {
    if (model.wire === 'loaded') return known(model.powder!) ? FLAMES[model.powder!].name : `powder ${model.powder}`;
    return model.wire === 'wet' ? 'clean, wet with acid' : 'not clean';
  };
  const task = (): string => {
    switch (model.step) {
      case 'air':
        return 'Turn the collar of the burner to open the air hole, until the flame is blue.';
      case 'clean':
        return model.seen.size ? 'Clean the wire in the acid before the next powder.' : 'The wire is not clean. Dip it into the acid, and it is heated until it gives no colour.';
      case 'dip':
        return model.seen.size ? 'Dip the wire into another powder.' : 'Dip the clean wire into one of the powders.';
      case 'hold':
        return 'Hold the wire at the edge of the blue flame.';
      case 'name':
        return 'Two colours match. Drag the card of X or Y to the salt with the same colour, or test more powders.';
      default:
        return 'X is calcium chloride and Y is potassium chloride.';
    }
  };

  const tags = new Map<string, THREE.Vector3>();
  const tag = (id: string, x: number, y: number, z: number, text: string, sub?: string): SimLabel => {
    let v = tags.get(id);
    if (!v) tags.set(id, (v = new THREE.Vector3()));
    return { id, position: bench.world(x, y, z, v), text, ...(sub ? { sub } : {}) };
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      set = rig.begin();
      register(set);
      bench.hands.start();
      pose(set, 0.001);
    },
    update(dt) {
      if (!set) return;
      if (route.length && wire.still) {
        const r = route[0];
        if (wait === 0) r.then?.();
        wait += dt;
        if (wait >= (r.wait ?? 0)) {
          route.shift();
          wait = 0;
          next();
        }
      }
      if (inFlame && !inFlameNow() && !wire.held) {
        inFlame = false;
        shown = null;
      }
      if (model.solved && !wasSolved) ctx.sound('bell');
      wasSolved = model.solved;
      set.screen.rise(dt);
      bench.step(dt);
      pose(set, dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      switch (model.step) {
        case 'air':
          return 'The small lever on the collar points at you. Turn it to the right.';
        case 'clean':
          return 'Drag the wire by its blue handle into the acid.';
        case 'dip':
          return 'Drag the loop of the wire into a powder. X and Y are the unknown ones.';
        case 'hold':
          return 'Drag the loop to the right-hand edge of the flame and watch the colour.';
        case 'name':
          return 'Look at the colours on the screen. Lithium and calcium are both red, but not the same red.';
        default:
          return 'You can go on and test the other powders.';
      }
    },
    readout() {
      return [
        { label: 'On the wire', value: wireWords() },
        { label: 'Your task', value: bench.note || task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const salt = pickedSalt();
      // the formulae on the cards in front of the powders: with these all the buttons stand in one row
      const label = known(picked) ? FLAMES[picked].formula : `powder ${picked}`;
      const loaded = model.wire === 'loaded';
      return [
        { id: 'air', label: 'Air hole', disabled: model.air, run: openAir },
        { id: 'clean', label: 'Clean', disabled: busy() || !model.air || model.wire === 'wet', run: () => void clean() },
        { id: 'pick', label: 'Next powder', disabled: busy() || loaded, run: () => void (picked = POTS[(POTS.indexOf(picked) + 1) % POTS.length]) },
        {
          id: 'test',
          label: loaded ? 'Hold in flame' : `Test ${label}`,
          disabled: busy() || !model.air,
          run: () => {
            if (loaded) go([{ to: place('flame'), seconds: 0.5, wait: BURNS - 0.5, then: () => void hold() }, home]);
            else dip(picked, true);
          },
        },
        ...UNKNOWNS.map((u) => ({ id: u.toLowerCase(), label: salt ? `${u} is ${FLAMES[salt].formula}` : `${u} is …`, disabled: !salt || !!model.named[u] || !model.seen.has(u), run: () => void name(u, salt!) })),
      ];
    },
    labels(): SimLabel[] {
      if (!set) return [];
      const list: SimLabel[] = [];
      if (strength > 0.5 && shown && shown.kind !== 'trace') {
        const text = shown.kind === 'mixed' ? 'mixed colours' : shown.kind === 'salt' ? FLAMES[shown.salt].colour : '';
        if (text) list.push(tag('colour', S.edge.x - 0.2, S.edge.y + 0.17, S.z, text));
      }
      return list;
    },
    stop() {
      bench.dispose();
      set = null;
      rig.end();
    },
  };
}
