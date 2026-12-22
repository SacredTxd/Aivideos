// Hot bench station: the student picks up the two thermometers and stands one on each bench, slides the
// model Sun up its hoop from morning to noon, and lifts a cover across to the other bench to swap them.
// All three are handled in the world with the mouse or a finger; the buttons and keys do the same.
// The model (campus-hot-bench.model.ts) holds the physics; this file reads the hand, moves the exhibit and
// reports the figures. The arrows show radiation, not forces: what reaches each bench and what it reflects.
import * as THREE from 'three';
import type { HotBenchRig } from '../../../world/exhibits/campus/campus-hot-bench';
import { ForceArrow, fittedShot } from '../../arrows';
import { BENCH } from '../../data/campus/campus-hot-bench';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { type Cover, HotBenchModel, absorbing, clock, reaching, reflecting, sunAngle } from './campus-hot-bench.model';

/** radiation is drawn in its own colour, so it is not taken for one of the force arrows */
const RADIATION = 0xff4d3d;
/** metres of arrow for the radiation that reaches a bench when the Sun is overhead */
const ARROW_FULL = 1.0;
const COVERS: Cover[] = ['black', 'white'];
const NAME: Record<Cover, string> = { black: 'dull black cover', white: 'shiny white cover' };
const ease = (t: number) => t * t * (3 - 2 * t);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as HotBenchRig;
  const model = new HotBenchModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 3.1);
  const toLocal = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const FACING = new THREE.Vector3(0, 0, 1);
  const benchTop = rig.spots.bench[0].y;
  let running = false;

  /* the Sun: the angle shown follows the model's hour */
  let shown = sunAngle(model.hour);
  let sunHeld = false;
  let sunOffset = 0;

  /* the thermometers: where each is, and whether the hand has it */
  const thermoAt = [rig.spots.rack[0].clone(), rig.spots.rack[1].clone()];
  const thermoOffset = new THREE.Vector3();
  let thermoHeld = -1;
  let thermoDragged = false;
  /** how far the thermometers on the benches are lifted clear while a cover moves, 0 to 1 */
  let lift = 0;

  /* the covers (0 black, 1 white): where each is, and its flight to the other bench */
  const coverAt = [rig.spots.cover[0].clone(), rig.spots.cover[1].clone()];
  const coverFrom = [new THREE.Vector3(), new THREE.Vector3()];
  const flight = [1, 1];
  const arc = [0, 0];
  let coverHeld = -1;
  let coverDragged = false;
  let coverOffset = 0;

  /* drawn while the station runs: the liquid above the air mark, and the radiation arrows */
  let liquid: THREE.InstancedMesh | null = null;
  let liquidMaterial: THREE.MeshBasicMaterial | null = null;
  let arrows: { reaching: ForceArrow; reflected: ForceArrow }[] = [];
  const m = new THREE.Matrix4();
  const from = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const tagAt = { thermo: [new THREE.Vector3(), new THREE.Vector3()], reflected: new THREE.Vector3(), rack: new THREE.Vector3(), cue: new THREE.Vector3() };
  const reflectedTip = new THREE.Vector3();

  /** the pointer's ray in the exhibit's own frame */
  const local = (world: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    toLocal.copy(rig.root.matrixWorld).invert();
    return ray.copy(world).applyMatrix4(toLocal);
  };
  /** the bench a cover lies on */
  const benchOf = (cover: number): 0 | 1 => model.benchWith(COVERS[cover]);
  /** where a thermometer belongs when the hand does not have it */
  const home = (i: number): THREE.Vector3 => {
    const at = model.placed[i];
    return at === null ? rig.spots.rack[i] : rig.spots.bench[at];
  };

  /* ---- the Sun on its hoop ---- */
  const pointerAngle = (world: THREE.Ray): number | null => {
    const p = onPlane(local(world), rig.hoop.centre, FACING, hit);
    if (!p) return null;
    const a = THREE.MathUtils.radToDeg(Math.atan2(p.y - rig.hoop.centre.y, p.x - rig.hoop.centre.x));
    // below the horizon counts as the horizon on that side
    return a >= 0 ? a : p.x < rig.hoop.centre.x ? 180 : 0;
  };
  hands.add({
    object: rig.sun,
    hint: true,
    onGrab(world) {
      sunHeld = true;
      const a = pointerAngle(world);
      sunOffset = a === null ? 0 : shown - a;
    },
    onDrag(world) {
      const a = pointerAngle(world);
      if (a !== null) model.setHour(6 + (a + sunOffset) / BENCH.degreesPerHour);
    },
    onRelease() {
      sunHeld = false;
      // settle on the hour
      model.setHour(Math.round(model.hour));
    },
  });

  /* ---- the thermometers ---- */
  rig.grips.forEach((grip, i) => {
    hands.add({
      object: grip,
      hint: true,
      onGrab(world) {
        thermoHeld = i;
        thermoDragged = false;
        const p = onPlane(local(world), thermoAt[i], FACING, hit);
        thermoOffset.copy(thermoAt[i]);
        if (p) thermoOffset.sub(p);
      },
      onDrag(world) {
        if (!thermoDragged) {
          thermoDragged = true;
          model.place(i as 0 | 1, null);
        }
        const p = onPlane(local(world), thermoAt[i], FACING, hit);
        if (!p) return;
        thermoAt[i].x = THREE.MathUtils.clamp(p.x + thermoOffset.x, -1.7, 1.7);
        thermoAt[i].y = THREE.MathUtils.clamp(p.y + thermoOffset.y, benchTop, 1.9);
      },
      onRelease() {
        thermoHeld = -1;
        if (!thermoDragged) return;
        // set down on the bench it is over, if that bench is free; otherwise back to the rack
        const x = thermoAt[i].x;
        if (Math.abs(x) > 0.2 && model.place(i as 0 | 1, x < 0 ? 0 : 1)) ctx.sound('tick');
      },
      onTap() {
        if (model.placed[i] === null && model.freeBench !== null && model.place(i as 0 | 1, model.freeBench)) ctx.sound('tick');
      },
    });
  });
  const placeNext = () => {
    const i = model.placed.indexOf(null);
    if (i >= 0 && model.freeBench !== null && model.place(i as 0 | 1, model.freeBench)) ctx.sound('tick');
  };

  /* ---- the covers ---- */
  const swap = () => {
    model.swap();
    for (const c of [0, 1]) {
      coverFrom[c].copy(coverAt[c]);
      flight[c] = ctx.reducedMotion ? 1 : 0;
      // the black cover goes over the top, the white one underneath
      arc[c] = c === 0 ? 0.5 : 0.1;
    }
    ctx.sound('whoosh');
  };
  rig.covers.forEach((cover, c) => {
    // no glowing ring on the covers: two rings that size would hide the benches. The hint line says when to lift one.
    hands.add({
      object: cover,
      onGrab(world) {
        coverHeld = c;
        coverDragged = false;
        const p = onPlane(local(world), coverAt[c], FACING, hit);
        coverOffset = p ? coverAt[c].x - p.x : 0;
      },
      onDrag(world) {
        coverDragged = true;
        const p = onPlane(local(world), rig.spots.cover[benchOf(c)], FACING, hit);
        if (!p) return;
        coverAt[c].x = THREE.MathUtils.clamp(p.x + coverOffset, -1.1, 1.1);
        coverAt[c].y = rig.spots.cover[0].y + 0.3;
      },
      onRelease() {
        coverHeld = -1;
        if (!coverDragged) return;
        // carried past the rack: the covers change places. Otherwise it goes back down.
        const rest = rig.spots.cover[benchOf(c)].x;
        if (Math.sign(coverAt[c].x) !== Math.sign(rest) || Math.abs(coverAt[c].x) < 0.2) swap();
        else {
          coverFrom[c].copy(coverAt[c]);
          flight[c] = ctx.reducedMotion ? 1 : 0;
          arc[c] = 0;
        }
      },
      onTap() {
        swap();
      },
    });
  });

  const later = () => model.setHour(Math.round(model.hour) + 1);
  const earlier = () => model.setHour(Math.round(model.hour) - 1);
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // the Sun moves to the left, towards the west, as the day goes on
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') later();
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') earlier();
    else if (e.code === 'KeyW' || e.code === 'ArrowUp') placeNext();
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') swap();
    else return;
    e.preventDefault();
  };

  const degrees = (t: number) => `${t.toFixed(1)} °C`;
  const bench = (cover: Cover) => {
    const t = model.reads(cover);
    return t === null ? 'No thermometer yet' : `${degrees(t)}, taking in ${Math.round(absorbing(cover, model.hour))} J each second on each m²`;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      liquidMaterial = new THREE.MeshBasicMaterial({ color: 0xd8342b, toneMapped: false });
      liquid = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), liquidMaterial, 2);
      liquid.frustumCulled = false;
      rig.root.add(liquid);
      arrows = [0, 1].map(() => ({ reaching: new ForceArrow(RADIATION, 0.016), reflected: new ForceArrow(RADIATION, 0.016) }));
      for (const a of arrows) rig.root.add(a.reaching.object, a.reflected.object);
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      model.step(dt);
      const k = 1 - Math.exp(-dt * 12);

      // the Sun follows the hand at once, and the buttons smoothly
      const want = sunAngle(model.hour);
      shown = sunHeld || ctx.reducedMotion ? want : shown + (want - shown) * k;
      rig.setSun(shown);

      // the covers: in the hand, in flight to a bench, or at rest on it
      let moving = false;
      for (const c of [0, 1] as const) {
        const rest = rig.spots.cover[benchOf(c)];
        if (coverHeld === c && coverDragged) moving = true;
        else if (flight[c] < 1) {
          flight[c] = Math.min(1, flight[c] + dt / 0.75);
          const e = ease(flight[c]);
          coverAt[c].lerpVectors(coverFrom[c], rest, e);
          coverAt[c].y += arc[c] * Math.sin(Math.PI * e);
          moving = moving || flight[c] < 1;
        } else coverAt[c].copy(rest);
        rig.setCover(c, coverAt[c]);
      }

      // the thermometers on the benches are lifted clear while a cover moves
      lift = ctx.reducedMotion ? (moving ? 1 : 0) : lift + ((moving ? 1 : 0) - lift) * k;
      for (const i of [0, 1] as const) {
        if (thermoHeld !== i || !thermoDragged) {
          const to = home(i);
          const up = model.placed[i] === null ? 0 : lift * 0.62;
          thermoAt[i].x += (to.x - thermoAt[i].x) * k;
          thermoAt[i].y += (to.y + up - thermoAt[i].y) * k;
          thermoAt[i].z = to.z;
          if (ctx.reducedMotion) thermoAt[i].set(to.x, to.y + up, to.z);
        }
        rig.setThermometer(i, thermoAt[i]);
        if (liquid) {
          const height = Math.max(0.0005, (model.readings[i] - BENCH.air) * rig.scale.perDegree);
          liquid.setMatrixAt(i, m.makeScale(rig.scale.width, height, 0.006).setPosition(thermoAt[i].x + rig.scale.x, thermoAt[i].y + rig.scale.air, thermoAt[i].z + rig.scale.z));
        }
      }
      if (liquid) liquid.instanceMatrix.needsUpdate = true;

      // radiation: what reaches each bench, and what its cover reflects
      const a = THREE.MathUtils.degToRad(sunAngle(model.hour));
      const side = Math.cos(a) >= 0 ? 1 : -1;
      arrows.forEach((arrow, b) => {
        const centre = rig.spots.cover[b];
        const x = centre.x - Math.sign(centre.x) * 0.3;
        const cover = model.covers[b];
        const inLength = (reaching(model.hour) / BENCH.overhead) * ARROW_FULL;
        dir.set(Math.cos(a), Math.sin(a), 0);
        from.set(x + side * 0.09, benchTop + 0.01, centre.z).addScaledVector(dir, inLength);
        arrow.reaching.set(from, dir.negate(), inLength);
        const outLength = (reflecting(cover, model.hour) / BENCH.overhead) * ARROW_FULL;
        dir.set(-Math.cos(a), Math.sin(a), 0);
        from.set(x - side * 0.09, benchTop + 0.01, centre.z);
        // nothing is shown reflected while the cover is off the bench
        arrow.reflected.set(from, dir, moving ? 0 : outLength);
        if (cover === 'white') reflectedTip.copy(from).addScaledVector(dir, outLength);
      });
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'The bench under the dull black cover is the hotter one, whichever bench that is. The dull black surface takes in energy from the Sun at a greater rate.';
      const on = model.placed.filter((p) => p !== null).length;
      // the panel shows the hint it is given when the station opens, so the first one sets out the whole task
      if (on === 0) return 'Stand a thermometer on each bench and slide the Sun up to 12 noon. Then lift a cover across to the other bench to swap them. Or use the buttons.';
      if (on === 1) return 'Stand the other thermometer on the other bench, so that you can compare.';
      const swapped = model.compared && model.benchWith('black') !== model.firstBlack;
      if (!model.atNoon) return model.hour < 12 ? 'Slide the Sun up its path towards 12 noon and watch the two thermometers.' : 'Bring the Sun back to 12 noon, when it is overhead.';
      if (!model.compared) return 'The benches are warming up. Watch each thermometer level off.';
      if (!swapped) return `The bench under the dull black cover reads ${Math.round(model.gap ?? 0)} °C hotter. Is it the bench or the cover? Lift a cover across to the other bench to swap them.`;
      return 'The covers have changed places. Watch both thermometers.';
    },
    readout() {
      return [
        { label: 'Model Sun', value: `${clock(model.hour)}: ${Math.round(reaching(model.hour))} J reaches each m² every second` },
        { label: 'Bench with the dull black cover', value: bench('black'), ...(model.solved ? { tone: 'ok' as const } : {}) },
        { label: 'Bench with the shiny white cover', value: bench('white') },
      ];
    },
    controls() {
      const flying = flight[0] < 1 || flight[1] < 1;
      // three buttons, so the row fits a phone held upright. The Sun's button goes on an hour and, after 5 pm, starts
      // the next morning; the keys and the hand move it both ways. The soft hyphen lets the long word break on a narrow screen.
      return [
        { id: 'place', label: 'Place a thermo\u00admeter', disabled: model.freeBench === null || !model.placed.includes(null), run: placeNext },
        { id: 'sun', label: 'Sun on an hour', run: () => (model.hour >= BENCH.lastHour ? model.setHour(BENCH.firstHour) : later()) },
        { id: 'swap', label: 'Swap the covers', disabled: flying, run: swap },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      const racked = model.placed[0] === null && model.placed[1] === null && thermoHeld < 0;
      if (racked) {
        // side by side in the rack, the two share one tag
        rig.root.localToWorld(tagAt.rack.copy(rig.spots.rack[0]).lerp(rig.spots.rack[1], 0.5).setY(rig.spots.rack[0].y + rig.thermometerHeight + 0.05));
        out.push({ id: 'thermo-0', position: tagAt.rack, text: degrees(model.readings[0]), sub: 'the air: stand one on each bench' });
      } else {
        for (const i of [0, 1] as const) {
          const at = model.placed[i];
          rig.root.localToWorld(tagAt.thermo[i].copy(thermoAt[i]).setY(thermoAt[i].y + rig.thermometerHeight + 0.05));
          out.push({ id: `thermo-${i}`, position: tagAt.thermo[i], text: degrees(model.readings[i]), sub: at === null ? 'the air' : NAME[model.covers[at]] });
        }
      }
      // what to handle next, said where it is
      const both = model.placed[0] !== null && model.placed[1] !== null;
      const settled = flight[0] >= 1 && flight[1] >= 1 && coverHeld < 0;
      if (both && !model.solved && !model.atNoon && !sunHeld) {
        const a = THREE.MathUtils.degToRad(shown);
        const r = rig.hoop.radius + 0.95;
        rig.root.localToWorld(tagAt.cue.set(rig.hoop.centre.x + Math.cos(a) * r, rig.hoop.centre.y + Math.sin(a) * r - 0.12, rig.hoop.centre.z));
        out.push({ id: 'cue', position: tagAt.cue, text: 'Slide the Sun', sub: 'to 12 noon' });
      } else if (model.compared && !model.solved && model.benchWith('black') === model.firstBlack && settled) {
        rig.root.localToWorld(tagAt.cue.copy(coverAt[0]).setY(coverAt[0].y - 0.42));
        out.push({ id: 'cue', position: tagAt.cue, text: 'Now swap the covers', sub: 'lift one across' });
      }
      if (reflecting('white', model.hour) / BENCH.overhead > 0.3 && settled) {
        rig.root.localToWorld(tagAt.reflected.copy(reflectedTip).setY(reflectedTip.y + 0.04));
        out.push({ id: 'reflected', position: tagAt.reflected, text: 'reflected' });
      }
      return out;
    },
    stop() {
      running = false;
      removeEventListener('keydown', onKey);
      hands.dispose();
      for (const a of arrows) {
        a.reaching.dispose();
        a.reflected.dispose();
      }
      arrows = [];
      liquid?.removeFromParent();
      liquid?.geometry.dispose();
      liquidMaterial?.dispose();
      liquid = null;
      liquidMaterial = null;
      // leave the exhibit as it was found: morning, covers on their own benches, thermometers in the rack
      rig.setSun(sunAngle(BENCH.firstHour));
      for (const i of [0, 1] as const) {
        rig.setCover(i, rig.spots.cover[i]);
        rig.setThermometer(i, rig.spots.rack[i]);
      }
      rig.setHighlight(false);
    },
  };
}
