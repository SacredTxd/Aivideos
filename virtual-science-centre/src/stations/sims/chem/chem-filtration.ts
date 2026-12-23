// Filtration bench: the student carries the funnel, the paper, the flask and the glass rod to their places, folds
// the paper by drawing its edge over, tips the beaker by hand (lift its foot and it turns about its lip), washes the
// sand with the wash bottle, hangs a name on the residue and on the filtrate, pours the filtrate into the dish and
// turns the gas tap. The model (chem-filtration.model.ts) holds the volumes and the rules; this file reads the hands
// and moves the exhibit. Every hand action has a button that does the same, and nothing needs a slider.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../../../core/math';
import { SET as S, type FiltrationRig, type FiltrationSet } from '../../../world/exhibits/chem/chem-filtration';
import { FILTRATION } from '../../data/chem/chem-filtration';
import { onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { Bench, benchShot, Mover, type Spot } from './bench';
import { FiltrationModel, SATURATED, pourRate, type Label } from './chem-filtration.model';

const RAD = Math.PI / 180;
type At = 'ring' | 'base' | 'dish' | 'beaker';

const SPOTS: Record<At, Spot<At>> = {
  ring: { id: 'ring', at: new THREE.Vector3(S.funnel.ring.x, S.funnel.ring.y + 0.12, 0), r: 0.24 },
  base: { id: 'base', at: new THREE.Vector3(S.flask.base.x, S.flask.base.y + 0.12, 0), r: 0.2 },
  dish: { id: 'dish', at: new THREE.Vector3(S.dish.x, S.dish.y + 0.08, 0), r: 0.24 },
  beaker: { id: 'beaker', at: new THREE.Vector3(S.beaker.home.x, S.beaker.home.y + 0.14, 0), r: 0.2 },
};
/** seconds the flask takes to be emptied into the dish */
const DECANT = 2.4;
const SQUIRT = 1.5;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FiltrationRig;
  const model = new FiltrationModel();
  const bench = new Bench(ctx, rig.root);
  const fitted = benchShot(ctx, 1.12);
  let set: FiltrationSet | null = null;
  let time = 0;

  /* ---------- the parts and where they are ---------- */
  const sin = Math.sin(S.board.lean);
  const cos = Math.cos(S.board.lean);
  const boardOut = new THREE.Vector3(0, sin, cos);
  const boardUp = new THREE.Vector3(0, cos, -sin);
  const paperHome = S.board.at.clone().addScaledVector(boardOut, 0.013);
  const paperIn = S.funnel.ring.clone();
  paperIn.y += S.paper.up;
  const at = {
    paper: new Mover(paperHome, 0.12),
    funnel: new Mover(S.funnel.home, 0.1),
    flask: new Mover(S.flask.home),
    rod: new Mover(S.rod.home, 0.05),
    beaker: new Mover(S.beaker.home, 0.1),
    wash: new Mover(S.wash.home, 0.1),
    residue: new Mover(S.labels.residue.home),
    filtrate: new Mover(S.labels.filtrate.home),
  };
  /** how far each fold has gone, and the edge being drawn over */
  const angle = [0, 0];
  let folding = false;
  let open = 0;
  let docked = false;
  let shownTilt = 0;
  let squirt = -1;
  let decant = -1;
  let decanted = 0;
  let lever = 0;
  let leverHeld = false;
  let wasSpilled = false;
  let wasDry = false;

  /* ---------- the steps, by hand or by button ---------- */
  const foldOnce = () => {
    if (model.fold()) ctx.sound('click');
  };
  const install = (part: 'funnel' | 'paper' | 'flask' | 'rod', place: 'ring' | 'base' | 'dish' = part === 'flask' ? 'base' : 'ring'): boolean => {
    const why = model.put(part, place);
    if (why) return bench.refuse(why);
    at[part].send(part === 'funnel' ? S.funnel.ring : part === 'paper' ? paperIn : part === 'flask' ? S.flask.base : S.rod.ring);
    ctx.sound('click');
    return true;
  };
  const wash = (): boolean => {
    if (squirt >= 0) return false;
    const why = model.whyNoWash();
    if (why) return bench.refuse(why);
    at.wash.send(S.wash.over, 0.6);
    squirt = 0;
    return true;
  };
  const name = (label: Label, on: 'paper' | 'flask'): boolean => {
    const why = model.label(label, on);
    if (why) {
      at[label].send(S.labels[label].home);
      return bench.refuse(why);
    }
    at[label].send(S.labels[label].at);
    ctx.sound('ping');
    return true;
  };
  const toDish = (): void => {
    if (decant >= 0 || model.step !== 'dish') return;
    decanted = model.filtrate;
    decant = 0;
    at.flask.send(new THREE.Vector3(S.dish.x - 0.24, S.dish.y + 0.17, S.flask.base.z), 0.7);
  };
  const light = (): void => {
    const why = model.light();
    if (why) {
      bench.refuse(why);
      return;
    }
    ctx.sound('whoosh');
  };
  const again = (): void => {
    if (!model.again()) return;
    docked = false;
    at.beaker.send(S.beaker.home);
    ctx.sound('splash');
    bench.say('The mixture is back in the beaker and there is a fresh paper in the funnel. Pour more slowly this time.', 7);
  };
  const next = (): void => {
    switch (model.step) {
      case 'fold':
        return foldOnce();
      case 'set-up': {
        const part = model.nextPart;
        if (part) install(part);
        return;
      }
      case 'spilled':
        return again();
      case 'wash':
        return void wash();
      case 'label':
        return void (model.labels.residue ? name('filtrate', 'flask') : name('residue', 'paper'));
      case 'dish':
        return toDish();
      case 'heat':
        return light();
      default:
        return;
    }
  };
  const nextLabel = (): string => {
    switch (model.step) {
      case 'fold':
        return model.folds ? 'Fold it in half again' : 'Fold the paper in half';
      case 'set-up':
        return { funnel: 'Put the funnel in the ring', paper: 'Open the paper in the funnel', flask: 'Stand the flask under it', rod: 'Lean the rod in the funnel' }[model.nextPart ?? 'rod'];
      case 'spilled':
        return 'Filter it again';
      case 'label':
        return model.labels.residue ? 'Name the filtrate' : 'Name the residue';
      case 'dish':
        return 'Pour the filtrate into the dish';
      case 'heat':
      case 'boil':
        return 'Turn on the gas and light it';
      case 'done':
        return 'All done';
      default:
        return 'Wash the residue';
    }
  };
  const dock = (): boolean => {
    if (docked) return true;
    const why = model.put('beaker', 'ring');
    if (why) return bench.refuse(why);
    docked = true;
    return true;
  };
  const tiltMore = (): void => {
    if (!dock()) return;
    if (model.tilt === 0) ctx.sound('splash');
    model.tiltMore();
  };

  /* ---------- the hands ---------- */
  const register = (o: FiltrationSet): void => {
    const hands = bench.hands;
    // the flat paper: draw its top edge down, then its right edge across
    const up = new THREE.Vector3();
    let grab = 0;
    const alongFold = (ray: THREE.Ray): number | null => {
      const p = onPlane(bench.local(ray), S.board.at, boardOut, up);
      if (!p) return null;
      p.sub(S.board.at);
      return model.folds === 0 ? p.dot(boardUp) : p.x;
    };
    hands.add({
      object: o.paper,
      hint: true,
      enabled: () => model.folds < 2 && o.paper.visible,
      onGrab(ray) {
        grab = alongFold(ray) ?? 0;
      },
      onDrag(ray) {
        const v = alongFold(ray);
        if (v === null) return;
        folding = true;
        angle[model.folds] = Math.acos(clamp(1 + (v - grab) / S.paper.slant, -1, 1));
      },
      onRelease() {
        if (!folding) return;
        folding = false;
        if (angle[model.folds] > 1.5) foldOnce();
      },
      onTap: foldOnce,
    });
    bench.part<At>({
      object: o.paper,
      mover: at.paper,
      enabled: () => model.folds >= 2 && !model.set.paper,
      spots: () => [SPOTS.ring, SPOTS.base, SPOTS.dish],
      drop(spot) {
        if (!spot || spot === 'beaker' || !install('paper', spot)) at.paper.send(paperHome);
      },
      tap: () => void install('paper'),
    });
    bench.part<At>({
      object: o.funnel,
      mover: at.funnel,
      hint: true,
      enabled: () => !model.set.funnel,
      tip: new THREE.Vector3(0, 0.12, 0),
      spots: () => [SPOTS.ring, SPOTS.base, SPOTS.dish],
      drop(spot) {
        if (!spot || spot === 'beaker' || !install('funnel', spot)) at.funnel.send(S.funnel.home);
      },
      tap: () => void install('funnel'),
    });
    bench.part<At>({
      object: o.flask,
      mover: at.flask,
      enabled: () => decant < 0 && model.dish === null && (!model.set.flask || model.step === 'dish' || model.step === 'spilled'),
      tip: new THREE.Vector3(0, 0.14, 0),
      spots: () => (model.spilled ? [SPOTS.beaker] : [SPOTS.base, SPOTS.ring, SPOTS.dish]),
      drop(spot) {
        const back = model.set.flask ? S.flask.base : S.flask.home;
        if (spot === 'beaker') {
          again();
          at.flask.send(S.flask.base);
        } else if (spot === 'dish' && model.step === 'dish') toDish();
        else if (model.set.flask) at.flask.send(back);
        else if (!spot || !install('flask', spot)) at.flask.send(back);
      },
      tap() {
        if (model.spilled) again();
        else if (model.step === 'dish') toDish();
        else install('flask');
      },
    });
    bench.part<At>({
      object: o.rod,
      mover: at.rod,
      enabled: () => !model.set.rod,
      tip: new THREE.Vector3(0, 0.1, 0),
      spots: () => [SPOTS.ring, SPOTS.base, SPOTS.dish],
      drop(spot) {
        if (!spot || spot === 'beaker' || !install('rod', spot)) at.rod.send(S.rod.home);
      },
      tap: () => void install('rod'),
    });

    // the beaker: carried to the funnel, it hangs by its lip there and turns about it as its foot is lifted
    const off = new THREE.Vector3();
    let ref = 0;
    let tiltAt = 0;
    let warned = false;
    bench.follow(at.beaker, o.beaker);
    const about = (p: THREE.Vector3): number => Math.atan2(p.y - S.beaker.low.y, p.x - S.beaker.low.x);
    hands.add({
      object: o.beaker,
      hint: true,
      enabled: () => model.left > 0 && !model.spilled,
      onGrab(ray) {
        const p = bench.at(ray, S.beaker.home.z);
        if (!p) return;
        off.copy(at.beaker.at).sub(p);
        ref = about(p);
        tiltAt = model.tilt;
        warned = false;
      },
      onDrag(ray) {
        const p = bench.at(ray, S.beaker.home.z);
        if (!p) return;
        if (docked) {
          let d = ref - about(p);
          if (d > Math.PI) d -= Math.PI * 2;
          if (d < -Math.PI) d += Math.PI * 2;
          model.setTilt(tiltAt + d / RAD);
          return;
        }
        at.beaker.held = true;
        at.beaker.at.set(clamp(p.x + off.x, -1, 1), clamp(p.y + off.y, S.beaker.home.y, 2), S.beaker.home.z);
        // near enough to the funnel: hang it there and go on with the same drag
        if (Math.hypot(at.beaker.at.x - (S.beaker.high.x - S.beaker.lip.x), at.beaker.at.y - (S.beaker.high.y - S.beaker.lip.y)) < 0.17) {
          const why = model.put('beaker', 'ring');
          if (!why) {
            docked = true;
            at.beaker.held = false;
            ref = about(p);
            tiltAt = 0;
          } else if (!warned) {
            warned = true;
            bench.refuse(why);
          }
        }
      },
      onRelease() {
        if (docked) {
          model.setTilt(0);
          return;
        }
        if (!at.beaker.held) return;
        at.beaker.held = false;
        const b = at.beaker.at;
        for (const place of ['base', 'dish'] as const) if (!warned && Math.hypot(b.x - SPOTS[place].at.x, b.y + 0.05 - SPOTS[place].at.y) < 0.24) bench.refuse(model.put('beaker', place) ?? '');
        at.beaker.send(S.beaker.home);
      },
      onTap: tiltMore,
    });
    bench.part<At>({
      object: o.wash,
      mover: at.wash,
      enabled: () => squirt < 0 && !model.washed,
      tip: S.wash.tip,
      spots: () => [{ ...SPOTS.ring, r: 0.34 }, SPOTS.base, SPOTS.dish, SPOTS.beaker],
      drop(spot) {
        if (spot === 'ring' && wash()) return;
        if (spot && spot !== 'ring') bench.refuse(model.put('wash', 'base') ?? '');
        at.wash.send(S.wash.home);
      },
      tap: () => void wash(),
    });
    for (const label of ['residue', 'filtrate'] as const)
      bench.part<'paper' | 'flask'>({
        object: o.cards[label],
        mover: at[label],
        hint: label === 'residue',
        enabled: () => model.step === 'label' && !model.labels[label],
        spots: () => [
          { id: 'paper', at: SPOTS.ring.at, r: 0.26 },
          { id: 'flask', at: SPOTS.base.at, r: 0.2 },
        ],
        drop(on) {
          if (on) name(label, on);
          else at[label].send(S.labels[label].home);
        },
        tap: () => void name(label, label === 'residue' ? 'paper' : 'flask'),
      });
    hands.add({
      object: o.lever,
      hint: true,
      enabled: () => model.step === 'heat',
      onDrag(ray) {
        const p = bench.at(ray, S.gas.z);
        if (!p) return;
        leverHeld = true;
        // straight up it is shut; laid along the outlet, to the left, it is open
        lever = clamp(Math.atan2(-(p.x - S.gas.x), Math.max(0.001, p.y - S.gas.y)) / (Math.PI / 2), 0, 1);
      },
      onRelease() {
        if (!leverHeld) return;
        leverHeld = false;
        if (lever > 0.45) light();
      },
      onTap: light,
    });
  };

  /* ---------- moving the exhibit ---------- */
  const lip = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const spin = new THREE.Vector3(0, 0, 1);
  const share = (x: THREE.Vector3, home: THREE.Vector3, there: THREE.Vector3): number => {
    const d = home.distanceTo(there);
    return smooth(0.1, 0.9, clamp(1 - Math.hypot(x.x - there.x, x.y - there.y) / d, 0, 1));
  };

  const pose = (o: FiltrationSet, dt: number): void => {
    /* the paper and the funnel */
    for (const i of [0, 1]) {
      const goal = model.folds > i ? Math.PI : 0;
      if (!(folding && model.folds === i)) angle[i] += (goal - angle[i]) * damp(9, dt);
    }
    o.fold(angle[0], angle[1]);
    const k = share(at.paper.at, paperHome, paperIn);
    o.paper.rotation.set(-S.board.lean * (1 - k), 0, -0.75 * Math.PI * k);
    const inside = model.set.paper && at.paper.still;
    open = inside ? Math.min(1, open + dt / 0.35) : 0;
    o.paper.visible = !inside;
    o.cone.visible = inside;
    o.cone.scale.set(0.3 + 0.7 * open, 1, 0.3 + 0.7 * open);
    o.funnel.rotation.z = Math.PI * (1 - (model.set.funnel ? Math.max(share(at.funnel.at, S.funnel.home, S.funnel.ring), at.funnel.still ? 1 : 0) : share(at.funnel.at, S.funnel.home, S.funnel.ring)));

    /* the beaker, which turns about its lip, and the rod that waits in it */
    const goal = docked ? model.tilt : 0;
    shownTilt += (goal - shownTilt) * damp(14, dt);
    const turn = -shownTilt * RAD;
    if (docked) {
      const low = smooth(0, 50, shownTilt);
      lip.lerpVectors(S.beaker.high, S.beaker.low, low);
      a.copy(S.beaker.lip).applyAxisAngle(spin, turn);
      b.copy(lip).sub(a);
      at.beaker.at.lerp(b, damp(shownTilt > 5 ? 30 : 9, dt));
      if (model.left <= 0 && shownTilt < 8) {
        docked = false;
        at.beaker.put(at.beaker.at);
        at.beaker.send(S.beaker.home, 0.7);
      }
    }
    o.beaker.position.copy(at.beaker.at);
    o.beaker.rotation.z = turn;
    if (!model.set.rod && !at.rod.held && at.rod.still) at.rod.put(a.copy(at.beaker.at).add(S.rod.home).sub(S.beaker.home));
    const r = model.set.rod ? 1 : 0;
    o.rod.rotation.z += ((r ? S.rod.lean : S.rod.leanHome) - o.rod.rotation.z) * damp(8, dt);
    const share60 = model.left / FILTRATION.solution;
    o.fills.mixture.set(0.008 + 0.018 * share60, 0.008 + 0.092 * share60, turn);
    o.fills.bed.set(0.008, 0.008 + 0.022 * share60, turn * 0.35);

    /* what stands in the paper, and what comes through */
    const sand = 0.56 * Math.cbrt(model.sand) * S.paper.h;
    o.fills.sand.set(0.002, model.sand > 0 ? sand : 0.002);
    const top = Math.min(1.03, model.level) * S.paper.h;
    o.fills.paper.set(Math.min(sand, top), top);
    o.fills.paper.mesh.material.color.setHex(model.left > 0 && model.inPaper > 0 ? 0xa39566 : 0x5aa6c8);
    const rate = docked ? pourRate(model.tilt, model.left) : 0;
    if (rate > 0.4) {
      a.copy(S.beaker.lip).applyAxisAngle(spin, turn).add(at.beaker.at);
      b.set(S.rod.ring.x, S.funnel.ring.y + S.paper.up + Math.max(top, 0.03), S.rod.ring.z);
      o.stream.set(a, b, 0.006 + 0.0002 * rate);
    } else o.stream.hide();
    const flows = model.inPaper > 0;
    let held = model.filtrate;
    if (decant >= 0) held = decanted * (1 - smooth(0.9, 2.0, decant));
    const surface = o.fills.flask.setShare(held / 72, 0.13, o.flask.rotation.z);
    o.fills.flask.mesh.material.color.setHex(model.spilled ? 0xa38a55 : 0x5aa6c8);
    o.fills.grit.set(0.008, model.spilled ? 0.022 : 0.008);
    if (flows) {
      a.set(S.funnel.ring.x, S.funnel.ring.y - 0.17, S.funnel.ring.z);
      b.set(S.funnel.ring.x, S.flask.base.y + surface, S.funnel.ring.z);
      o.drip.set(a, b, 0.0028 + 0.002 * model.level);
    } else if (decant < 0) o.drip.hide();

    /* the wash bottle */
    if (squirt >= 0) {
      const was = squirt;
      squirt += dt;
      if (was < 0.7 && squirt >= 0.7) {
        const why = model.put('wash', 'ring');
        if (why) bench.refuse(why);
        else ctx.sound('splash');
      }
      if (squirt > 0.7 && squirt < 0.7 + SQUIRT) {
        a.copy(at.wash.at).add(S.wash.tip);
        b.set(S.funnel.ring.x + 0.02, S.funnel.ring.y + Math.max(0.06, top), S.funnel.ring.z);
        o.squirt.set(a, b, 0.0035);
      } else o.squirt.hide();
      if (squirt > 0.8 + SQUIRT) {
        squirt = -1;
        at.wash.send(S.wash.home, 0.7);
        bench.say('The water has rinsed the last of the salt solution off the sand, into the flask.', 6);
      }
    }

    /* the filtrate goes into the dish */
    if (decant >= 0) {
      decant += dt;
      const tip = smooth(0.6, 1.1, decant) * (1 - smooth(2.1, DECANT, decant));
      o.flask.rotation.z = -1.75 * tip;
      if (decant > 0.95 && decant < 2.0) {
        a.set(0.03, 0.28, 0).applyAxisAngle(spin, o.flask.rotation.z).add(at.flask.at);
        b.copy(S.dish).y += 0.02;
        b.z = 0.01;
        o.drip.set(a, b, 0.006);
      } else o.drip.hide();
      o.fills.dish.setShare((decanted / 72) * smooth(1, 2.1, decant), 0.058);
      if (decant >= DECANT) {
        decant = -1;
        o.flask.rotation.z = 0;
        model.fillDish();
        ctx.sound('splash');
        at.flask.send(S.flask.base, 0.7);
      }
    }
    const boiling = model.lit && model.dish !== null;
    if (model.dish !== null && decant < 0) o.fills.dish.setShare(model.dish / 72, 0.058);
    for (let i = 0; i < o.steam.count; i++) {
      const f = (time * 0.5 + i / o.steam.count) % 1;
      const w = i * 2.4;
      o.steam.set(i, S.dish.x + Math.cos(w) * 0.07 * (1 - f * 0.4) + Math.sin(time * 1.7 + i) * 0.02 * f, S.dish.y + 0.06 + f * 0.3, Math.sin(w) * 0.05, 0.75 * Math.sin(f * Math.PI));
    }
    o.steam.done(boiling);
    const grown = model.crystals;
    for (let i = 0; i < o.salt.count; i++) {
      const w = i * 2.39996;
      const q = Math.sqrt((i + 0.5) / o.salt.count);
      const s = grown <= 0 ? 0 : 0.012 * clamp(grown * 1.6 - (i / o.salt.count) * 0.6, 0, 1) * (0.7 + ((i * 7) % 5) * 0.12);
      o.salt.set(i, S.dish.x + Math.cos(w) * q * 0.072, S.dish.y + 0.03 + 0.045 * (1 - q) + s * 0.4, Math.sin(w) * q * 0.072, s);
    }
    o.salt.done();
    if (!leverHeld) lever += ((model.lit ? 1 : 0) - lever) * damp(10, dt);
    o.lever.rotation.z = (lever * Math.PI) / 2;
    o.flame.set(model.lit ? 0.8 : 0, 1, dt, ctx.reducedMotion, 0.07);
    for (const label of ['residue', 'filtrate'] as const) o.cards[label].visible = model.step === 'label' || (model.labels[label] && (label === 'residue' || model.dish === null));
    o.copper.visible = model.dry;
    o.draw({ through: model.left <= 0, phase: model.dry ? 'done' : model.dish !== null ? 'evaporate' : 'filter', level: model.level, sand: model.sand, spilled: model.spilled, pouring: model.left > 0 && model.inPaper > 0, dish: model.dish ?? 0, saturated: SATURATED, start: FILTRATION.solution - FILTRATION.held + FILTRATION.wash, salt: FILTRATION.salt.toFixed(1) });
  };

  const task = (): string => {
    switch (model.step) {
      case 'fold':
        return 'Fold the filter paper in half, and in half again.';
      case 'set-up':
        return 'Set up the funnel, the paper, the flask and the rod.';
      case 'pour':
        return 'Pour the mixture down the rod. Stay below the edge of the paper.';
      case 'spilled':
        return 'It went over the edge and took sand with it. Filter it again, more slowly.';
      case 'drain':
        return 'Let the last of the liquid drain through.';
      case 'wash':
        return 'Wash the sand: some salt solution still clings to it.';
      case 'label':
        return 'Which is the residue, and which is the filtrate? Name them.';
      case 'dish':
        return 'Pour the filtrate into the evaporating dish.';
      case 'heat':
        return 'Light the burner and evaporate the filtrate to dryness.';
      case 'boil':
        return 'Watch what is left as the water evaporates.';
      default:
        return `You have the sand and all ${FILTRATION.salt.toFixed(1)} g of the salt, apart.`;
    }
  };
  const tagAt = { mixture: new THREE.Vector3(), salt: new THREE.Vector3(), blue: new THREE.Vector3(), white: new THREE.Vector3(), wash: new THREE.Vector3() };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      set = rig.begin();
      set.rod.rotation.z = S.rod.leanHome;
      register(set);
      bench.hands.start();
      pose(set, 0.001);
    },
    update(dt) {
      if (!set) return;
      time += dt;
      model.update(dt);
      set.screen.rise(dt);
      if (model.spilled && !wasSpilled) {
        ctx.sound('wrong');
        docked = false;
        at.beaker.send(S.beaker.home, 0.7);
      }
      wasSpilled = model.spilled;
      if (model.dry && !wasDry) ctx.sound('bell');
      wasDry = model.dry;
      bench.step(dt);
      pose(set, dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Salt is evaporated to dryness. Look at the two dishes in front to see why copper(II) sulfate is not.';
      switch (model.step) {
        case 'fold':
          return model.folds ? 'Draw the right edge of the paper across to the left.' : 'Draw the top edge of the paper down over the bottom half.';
        case 'set-up':
          return 'Drag each part to its place: funnel in the ring, folded paper in the funnel, flask under it, glass rod in the funnel.';
        case 'pour':
          return docked ? 'Lift the foot of the beaker to pour, and lower it to stop. Watch the level inside the funnel.' : 'Drag the beaker to the funnel, then lift its foot to pour.';
        case 'spilled':
          return 'Drag the flask to the beaker to pour it back. The funnel gets a fresh paper.';
        case 'drain':
          return 'The liquid is still passing through the paper.';
        case 'wash':
          return 'Drag the wash bottle over the funnel.';
        case 'label':
          return 'Drag each name to what it belongs to.';
        case 'dish':
          return 'Drag the flask to the evaporating dish.';
        case 'heat':
          return 'Turn the yellow lever of the gas tap until it lies along the pipe.';
        default:
          return 'Crystals form once the solution is saturated.';
      }
    },
    readout() {
      return [
        { label: 'On the filter paper', value: model.levelText },
        { label: model.dish === null ? 'In the flask' : 'In the dish', value: model.flaskText },
        { label: 'Your task', value: bench.note || task(), tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls: () => [
      { id: 'next', label: nextLabel(), disabled: ['pour', 'drain', 'boil', 'done'].includes(model.step) || squirt >= 0 || decant >= 0, run: next },
      { id: 'tilt', label: 'Tip the beaker further', disabled: model.step !== 'pour', run: tiltMore },
      { id: 'back', label: 'Set the beaker upright', disabled: model.tilt === 0, run: () => model.setTilt(0) },
    ],
    labels(): SimLabel[] {
      if (!set) return [];
      const list: SimLabel[] = [];
      if (model.left === FILTRATION.solution && !docked && !model.spilled) {
        const p = at.beaker.at;
        list.push({ id: 'mixture', position: bench.world(p.x, p.y + 0.44, p.z, tagAt.mixture), text: 'Mixture', sub: 'sand in salt solution' });
      }
      if (model.step === 'wash') list.push({ id: 'wash', position: bench.world(S.wash.home.x - 0.05, S.wash.home.y + 0.32, 0, tagAt.wash), text: 'Distilled water' });
      if (model.dry) {
        list.push({ id: 'salt', position: bench.world(S.dish.x, S.dish.y + 0.09, S.dish.z, tagAt.salt), text: 'Salt', sub: `${FILTRATION.salt.toFixed(1)} g of crystals` });
        const [c, w] = [S.copper.crystals, S.copper.powder];
        list.push({ id: 'blue', position: bench.world(c.x - 0.05, c.y + 0.05, c.z, tagAt.blue), text: 'Crystallised', sub: 'blue crystals' });
        list.push({ id: 'white', position: bench.world(w.x + 0.03, w.y + 0.05, w.z, tagAt.white), text: 'Heated dry', sub: 'white powder' });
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
