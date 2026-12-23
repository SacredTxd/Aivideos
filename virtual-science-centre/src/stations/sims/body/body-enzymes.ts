// The amylase station. The student presses the red plunger to add amylase to three tubes of starch solution
// (the clock starts), then carries the dropper from a tube to the spotting tile to test for starch: drag the
// dropper to a tube's mouth and on up to the tile, or tap a tube and the dropper makes the trip. When the
// clock has stopped they lift the cold and the hot tube into the 37 °C bath (drag, or tap) and test again.
// On the lock-and-key model they drag the starch piece and the protein piece up to an active site.
// The panel keeps the buttons it is given at the start and only changes what they say, so three buttons do
// for the three tubes and then for the three things to offer.
// The model (body-enzymes.model.ts) holds the rules; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { CARRY_Z, PIECE_Z, type BoardView, type EnzymeRig } from '../../../world/exhibits/body/body-enzymes';
import { ENZYME } from '../../data/body/body-enzymes';
import { fittedShot } from '../../arrows';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { EnzymeModel, TUBES, TUBE_NAMES, type Iodine, type Piece, type Refusal, type Site, type Tube } from './body-enzymes.model';

interface Flight {
  p: THREE.Vector3;
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  seconds: number;
  /** how high it lifts on the way */
  arc: number;
  then?: () => void;
}

const SAYS: Record<Iodine, string> = { 'blue-black': 'blue-black: starch is still there', 'yellow-brown': 'yellow-brown: the starch has gone' };
const REFUSED: Record<Refusal, string> = {
  'not-started': 'There is no amylase in the tubes yet. Press the red plunger first.',
  tested: 'You have tested this tube in this minute. Wait for the clock, or test another tube.',
  'move-both': 'Lift both tubes into the 37 °C bath before you test them.',
  finished: 'The tube that was at 37 °C all along has finished: its starch has gone.',
};

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as EnzymeRig;
  const model = new EnzymeModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.6);
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const tags = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const normal = new THREE.Vector3(0, 0, 1);
  const carry = new THREE.Vector3(0, 0, CARRY_Z);
  const pieceCarry = new THREE.Vector3(0, 0, PIECE_Z);
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  const quick = ctx.reducedMotion;

  /* ---- where everything is ---- */
  const tubeAt = { cold: rig.tubeHome('cold', false, new THREE.Vector3()), warm: rig.tubeHome('warm', false, new THREE.Vector3()), hot: rig.tubeHome('hot', false, new THREE.Vector3()) };
  const dropperAt = rig.dropperHome(new THREE.Vector3());
  const pieceAt = { starch: rig.pieceHome('starch', new THREE.Vector3()), protein: rig.pieceHome('protein', new THREE.Vector3()) };
  const flights: Flight[] = [];
  const busy = (p: THREE.Vector3): boolean => flights.some((f) => f.p === p);
  const fly = (p: THREE.Vector3, to: THREE.Vector3, seconds: number, arc = 0, then?: () => void) => {
    flights.push({ p, from: p.clone(), to: to.clone(), t: 0, seconds: quick ? 0.1 : seconds, arc, then });
  };
  /** the sample in the dropper */
  let load: Tube | null = null;
  let held: 'dropper' | Tube | Piece | null = null;
  let dragged = false;
  let warned = false;
  let plunger = 0;
  /** the lock-and-key model's show: a piece in the active site, then the products leaving, or a piece that will not go in */
  let show: { piece: Piece; site: Site; stage: 'in' | 'apart' | 'rattle'; t: number } | null = null;
  let note = '';
  let nudge = '';
  let running = false;
  let wasSolved = false;
  let drawn = '';
  let dirty = true;

  const view = (): BoardView => ({
    started: model.started,
    minute: model.minute,
    stopped: model.clock >= ENZYME.end,
    minuteMoved: model.minuteMoved,
    stoppedMoved: model.clockMoved >= ENZYME.endMoved,
    tile: model.tile,
    tileMoved: model.moved.cold || model.moved.hot ? model.tileMoved : null,
    note,
    digested: model.digested,
  });

  /* ---- the plunger ---- */
  const addAmylase = () => {
    if (!running || model.started) return;
    model.start();
    plunger = 1;
    nudge = 'Amylase is in all three tubes and the clock is running. Test each tube: carry the dropper to the tile.';
    ctx.sound('hiss');
    dirty = true;
  };

  /* ---- the dropper ---- */
  const drop = (tube: Tube) => {
    const r = model.test(tube);
    load = null;
    dirty = true;
    if (!r.ok) {
      nudge = REFUSED[r.why];
      return;
    }
    ctx.sound(r.colour === 'yellow-brown' ? 'ping' : 'tick');
    const which = r.stage === 'moved' ? `The tube that was at ${TUBE_NAMES[tube]}, after ${r.minute} min at ${ENZYME.optimum} °C` : `${TUBE_NAMES[tube]} tube at ${r.minute} min`;
    nudge = `${which}: the iodine is ${SAYS[r.colour]}.`;
  };
  /** A tap or a button: the dropper goes to the tube, takes a sample, puts it on the tile and comes back. */
  const testTube = (tube: Tube) => {
    if (!running || held === 'dropper' || busy(dropperAt)) return;
    const why = model.refusal(tube);
    if (why) {
      nudge = REFUSED[why];
      ctx.sound('wrong');
      return;
    }
    ctx.sound('click');
    const mouth = tmp.copy(tubeAt[tube]);
    mouth.y += 0.1;
    fly(dropperAt, mouth, 0.35, 0.25, () => {
      load = tube;
      const moved = model.bothMoved && tube !== 'warm';
      fly(dropperAt, rig.wellAt(tube, moved, moved ? model.minuteMoved : model.minute, hit), 0.45, 0.05, () => {
        drop(tube);
        fly(dropperAt, rig.dropperHome(hit), 0.4, 0.1);
      });
    });
  };
  hands.add({
    object: rig.grips.dropper,
    hint: true,
    enabled: () => model.started && !busy(dropperAt),
    onGrab() {
      held = 'dropper';
      dragged = false;
      warned = false;
    },
    onDrag(ray) {
      if (held !== 'dropper') return;
      const p = onPlane(toLocal(ray), carry, normal, hit);
      if (!p) return;
      dragged = true;
      // held by its rubber bulb: the tip hangs below the hand
      dropperAt.set(THREE.MathUtils.clamp(p.x, -1.46, 0.3), THREE.MathUtils.clamp(p.y - 0.16, 1.08, 2.3), CARRY_Z);
      if (load) return;
      const tube = rig.tubeUnder(dropperAt.x, dropperAt.y, tubeAt);
      if (!tube) return;
      const why = model.refusal(tube);
      if (why) {
        if (!warned) {
          nudge = REFUSED[why];
          ctx.sound('wrong');
        }
        warned = true;
      } else {
        load = tube;
        nudge = `A sample from the ${TUBE_NAMES[tube]} tube. Carry it up to the spotting tile and let go.`;
        ctx.sound('pop');
      }
    },
    onRelease() {
      if (held !== 'dropper') return;
      held = null;
      if (!dragged) return;
      if (load && rig.overTile(dropperAt.x, dropperAt.y)) {
        const tube = load;
        const moved = model.bothMoved && tube !== 'warm';
        fly(dropperAt, rig.wellAt(tube, moved, moved ? model.minuteMoved : model.minute, hit), 0.2, 0, () => {
          drop(tube);
          fly(dropperAt, rig.dropperHome(hit), 0.4, 0.1);
        });
      } else {
        if (load) nudge = 'The drop was not put on the tile. Carry it up to the spotting tile before you let go.';
        load = null;
        fly(dropperAt, rig.dropperHome(hit), 0.35, 0.1);
      }
    },
  });

  /* ---- the tubes ---- */
  const liftAcross = (tube: 'cold' | 'hot') => {
    if (!model.move(tube)) return;
    ctx.sound('splash');
    nudge = model.bothMoved ? `Both tubes are at ${ENZYME.optimum} °C now and a new clock is running. Test them each minute.` : 'Now lift the other tube across as well.';
    fly(tubeAt[tube], rig.tubeHome(tube, true, hit), 0.6, 0.3);
    dirty = true;
  };
  const tapTube = (tube: Tube) => {
    if (!running) return;
    if (tube !== 'warm' && model.canMove && !model.moved[tube]) liftAcross(tube);
    else testTube(tube);
  };
  for (const tube of TUBES) {
    hands.add({
      object: rig.grips[tube],
      onGrab() {
        held = tube !== 'warm' && model.canMove && !model.moved[tube] && !busy(tubeAt[tube]) ? tube : null;
        dragged = false;
        warned = false;
      },
      onDrag(ray) {
        if (held !== tube && !warned && model.started && model.step < 3) {
          // pulled at too soon: say why it stays where it is
          warned = true;
          nudge = `The tubes stay in their baths until you have found the fastest one and the clock has stopped at ${ENZYME.end} min.`;
        }
        if (held !== tube) return;
        const p = onPlane(toLocal(ray), carry, normal, hit);
        if (!p) return;
        dragged = true;
        tubeAt[tube].set(THREE.MathUtils.clamp(p.x, -1.44, 0.05), THREE.MathUtils.clamp(p.y, 1.19, 1.75), CARRY_Z);
      },
      onRelease() {
        if (held !== tube) return;
        held = null;
        if (!dragged || tube === 'warm') return;
        if (rig.inWarmBath(tubeAt[tube].x, tubeAt[tube].y)) liftAcross(tube);
        else {
          nudge = `Let go of the tube over the ${ENZYME.optimum} °C bath, the wide one in the middle.`;
          fly(tubeAt[tube], rig.tubeHome(tube, false, hit), 0.4, 0.1);
        }
      },
      onTap() {
        tapTube(tube);
      },
    });
  }

  /* ---- the lock-and-key model ---- */
  const offer = (piece: Piece, site: Site) => {
    if (!running || show || busy(pieceAt[piece])) return;
    const ok = model.offer(piece, site);
    const to = rig.siteAt(site, hit);
    if (!ok) to.y -= 0.085;
    show = { piece, site, stage: ok ? 'in' : 'rattle', t: -1 };
    fly(pieceAt[piece], to, 0.45, 0.04, () => {
      if (show) show.t = 0;
      ctx.sound(ok ? 'pop' : 'wrong');
    });
    if (ok) note = 'Starch fits the active site: an enzyme-substrate complex.';
    else if (piece === 'protein') note = site === 'amylase' ? 'Protein does not fit the active site of amylase: enzymes are specific.' : 'Nothing fits this active site now.';
    else note = 'Starch no longer fits: heat has changed the shape of the active site.';
    nudge = note;
    dirty = true;
  };
  const tapPiece = (piece: Piece) => {
    if (piece === 'protein') offer('protein', 'amylase');
    else offer('starch', model.tried.starch && !model.tried.heated ? 'heated' : 'amylase');
  };
  for (const piece of ['starch', 'protein'] as Piece[]) {
    hands.add({
      object: rig.grips[piece],
      enabled: () => !show && !busy(pieceAt[piece]),
      onGrab() {
        held = piece;
        dragged = false;
      },
      onDrag(ray) {
        if (held !== piece) return;
        const p = onPlane(toLocal(ray), pieceCarry, normal, hit);
        if (!p) return;
        dragged = true;
        pieceAt[piece].set(THREE.MathUtils.clamp(p.x, 0.3, 1.42), THREE.MathUtils.clamp(p.y + 0.05, 1.25, 1.66), PIECE_Z);
      },
      onRelease() {
        if (held !== piece) return;
        held = null;
        if (!dragged) return;
        const site = rig.siteNear(pieceAt[piece].x, pieceAt[piece].y);
        if (site) offer(piece, site);
        else fly(pieceAt[piece], rig.pieceHome(piece, hit), 0.35, 0.05);
      },
      onTap() {
        tapPiece(piece);
      },
    });
  }
  hands.add({ object: rig.grips.plunger, hint: true, enabled: () => !model.started, onTap: addAmylase, onGrab: () => (held = null) });

  const pose = (dt: number) => {
    // the lock-and-key model's show
    let tilt = 0;
    let apart = 0;
    let fade = 0;
    if (show && show.t >= 0) {
      show.t += dt;
      if (show.stage === 'in' && show.t > (quick ? 0.3 : 1.0)) {
        show.stage = 'apart';
        show.t = 0;
        note = 'The products, maltose, leave. The amylase is unchanged and ready for the next starch molecule.';
        nudge = note;
        dirty = true;
      } else if (show.stage === 'apart') {
        const k = Math.min(1, show.t / (quick ? 0.2 : 0.9));
        apart = k * 0.17;
        fade = Math.max(0, (k - 0.55) / 0.45);
        if (k >= 1) {
          // another starch molecule is on the shelf
          rig.pieceHome('starch', pieceAt.starch);
          show = null;
          ctx.sound('ping');
        }
      } else if (show.stage === 'rattle') {
        tilt = Math.sin(show.t * 36) * 0.14;
        if (show.t > (quick ? 0.2 : 0.6)) {
          const piece = show.piece;
          show = null;
          fly(pieceAt[piece], rig.pieceHome(piece, hit), 0.4, 0.05);
        }
      }
    }
    const moving = show?.piece;
    rig.setStarch(pieceAt.starch, moving === 'starch' ? tilt : 0, moving === 'starch' ? apart : 0, moving === 'starch' ? fade : 0);
    rig.setProtein(pieceAt.protein, moving === 'protein' ? tilt : 0);
    for (const t of TUBES) rig.setTube(t, tubeAt[t]);
    rig.setDropper(dropperAt, load !== null);
    plunger = Math.max(0, plunger - dt * 3);
    rig.setPlunger(plunger);
  };

  const tileSays = (): string => {
    if (model.step >= 5) {
      const t = model.tried;
      const mark = (done: boolean, text: string): string => (done ? text : 'not tried');
      return `Starch: ${mark(t.starch, 'fits')} · protein: ${mark(t.protein, 'does not fit')} · heated amylase: ${mark(t.heated, 'starch does not fit')}`;
    }
    const last = (row: (Iodine | null)[]): string => {
      for (let i = row.length - 1; i >= 0; i--) if (row[i]) return `${row[i] === 'blue-black' ? 'starch' : 'no starch'} at ${i} min`;
      return 'not tested';
    };
    if (model.bothMoved) return `Was ${TUBE_NAMES.cold}: ${last(model.tileMoved.cold)} · was ${TUBE_NAMES.hot}: ${last(model.tileMoved.hot)}`;
    return TUBES.map((t) => `${TUBE_NAMES[t]}: ${last(model.tile[t])}`).join(' · ');
  };
  const task = (): string => {
    switch (model.step) {
      case 0:
        return 'Press the red plunger to add the amylase and start the clock.';
      case 1:
        return model.tile.warm.includes('yellow-brown') ? `The ${TUBE_NAMES.warm} tube has no starch left. Test the other two now, to compare all three after the same time.` : 'Test each tube every minute. Which one loses its starch first?';
      case 2:
        return `The ${TUBE_NAMES.warm} tube was fastest. Keep testing until the clock stops at ${ENZYME.end} min: do the other two lose their starch?`;
      case 3:
        return `Lift the cold tube and the hot tube into the ${ENZYME.optimum} °C bath.`;
      case 4:
        return 'Test the two tubes each minute. Does the amylase in either of them work now?';
      case 5:
        return 'Now the model: offer starch and protein to the amylase, and starch to the heated amylase.';
      default:
        return 'Cold only slowed the amylase down. Heat changed the shape of its active site, and cooling did not change it back.';
    }
  };
  const clockSays = (): string => {
    if (!model.started) return 'Not started';
    if (model.bothMoved) return `${model.minuteMoved} min with both tubes at ${ENZYME.optimum} °C${model.clockMoved >= ENZYME.endMoved ? ' (stopped)' : ''}`;
    return model.clock >= ENZYME.end ? `${ENZYME.end} min: stopped` : `${model.minute} min since the amylase was added`;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setLive(true);
      hands.start();
      dirty = true;
    },
    update(dt) {
      model.advance(dt);
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i];
        f.t = Math.min(1, f.t + dt / f.seconds);
        const s = THREE.MathUtils.smootherstep(f.t, 0, 1);
        f.p.lerpVectors(f.from, f.to, s);
        f.p.y += Math.sin(s * Math.PI) * f.arc;
        if (f.t >= 1) {
          flights.splice(i, 1);
          f.then?.();
        }
      }
      pose(dt);
      const key = `${model.started}|${model.minute}|${model.clock >= ENZYME.end}|${model.minuteMoved}|${model.clockMoved >= ENZYME.endMoved}`;
      if (dirty || key !== drawn) {
        drawn = key;
        dirty = false;
        rig.draw(view());
      }
      if (model.solved && !wasSolved && !show && flights.length === 0) {
        wasSolved = true;
        ctx.sound('right');
      }
      hands.update(dt);
    },
    get solved() {
      return wasSolved;
    },
    hint() {
      if (nudge) return nudge;
      return 'Drag the dropper to the mouth of a tube and on up to the spotting tile, or tap a tube to test it.';
    },
    readout(): SimReadout[] {
      return [
        { label: 'Clock (speeded up)', value: clockSays() },
        { label: model.step >= 5 ? 'Lock and key' : 'On the tile', value: tileSays() },
        { label: 'Your task', value: task(), tone: wasSolved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls(): SimControl[] {
      const step = model.step;
      const dropping = busy(dropperAt) || held === 'dropper';
      const three = (id: string, tube: Tube, piece: Piece, site: Site, offering: string): SimControl => {
        if (step >= 5) return { id, label: offering, disabled: !!show || busy(pieceAt[piece]), run: () => offer(piece, site) };
        if (step >= 3) {
          if (tube === 'warm') return { id, label: `The ${TUBE_NAMES.warm} tube has finished`, disabled: true, run: () => undefined };
          if (!model.moved[tube]) return { id, label: `Lift the ${TUBE_NAMES[tube]} tube into the ${ENZYME.optimum} °C bath`, run: () => liftAcross(tube) };
          return { id, label: `Test the tube that was at ${TUBE_NAMES[tube]}`, disabled: !model.bothMoved || dropping || busy(tubeAt[tube]), run: () => testTube(tube) };
        }
        return { id, label: `Test the ${TUBE_NAMES[tube]} tube`, disabled: !model.started || dropping, run: () => testTube(tube) };
      };
      return [
        { id: 'clock', label: !model.started ? 'Add the amylase' : model.clock < ENZYME.end || (model.bothMoved && model.clockMoved < ENZYME.endMoved) ? 'Clock running' : 'Clock stopped', disabled: model.started, run: addAmylase },
        three('one', 'cold', 'starch', 'amylase', 'Offer starch to the amylase'),
        three('two', 'warm', 'protein', 'amylase', 'Offer protein to the amylase'),
        three('three', 'hot', 'starch', 'heated', 'Offer starch to the heated amylase'),
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      if (load) {
        tmp.copy(dropperAt);
        tmp.y += 0.34;
        out.push({ id: 'load', position: rig.toWorld(tmp, tags[0]), text: `Sample: ${TUBE_NAMES[load]} tube` });
      }
      if (show && show.t >= 0 && show.stage !== 'rattle') {
        rig.siteAt(show.site, tmp);
        tmp.y -= 0.3;
        out.push({ id: 'complex', position: rig.toWorld(tmp, tags[1]), text: show.stage === 'in' ? 'Enzyme-substrate complex' : 'Products: maltose' });
      }
      if (model.step === 3 && !held) {
        const tube = !model.moved.cold ? 'cold' : 'hot';
        tmp.copy(tubeAt[tube]);
        tmp.y += 0.24;
        out.push({ id: 'lift', position: rig.toWorld(tmp, tags[2]), text: 'Lift me across', sub: `into the ${ENZYME.optimum} °C bath` });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      held = null;
      flights.length = 0;
      show = null;
      rig.setLive(false);
      rig.reset();
    },
  };
}
