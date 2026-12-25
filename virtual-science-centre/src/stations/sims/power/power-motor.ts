// Open motor station: the student clips the two battery leads on to the terminals (drag each clip along the
// front; dropping one on a terminal that is taken swaps them), lifts the magnet round by its knob, puts the
// spare cell in the holder and can turn the coil by its hand wheel to watch the forces change over. Arrows show
// the field (north to south), the current in each side of the coil and the force on each side. Everything is
// handled on the exhibit; the buttons do the same for anyone who cannot drag. The one thing that is only on the
// panel is the answer to "what does a second cell do?": that is a question, and there is nothing on the motor
// to handle for it.
// The model (power-motor.model.ts) holds the physics and the directions.
import * as THREE from 'three';
import type { MotorRig } from '../../../world/exhibits/power/power-motor';
import { ARROW, fittedShot, ForceArrow } from '../../arrows';
import { alongLine, Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { MOTOR, MotorModel, currentInSide, forceOnSide, onGap, sideAt, spinDirection, steadySpeed, type Answer } from './power-motor.model';

const FIELD = 0xc792ff;
/** metres of sideways drag on the magnet's knob that turn it half way round */
const HALF_TURN_DRAG = 0.7;
/** how fast the hand-turn button moves the coil, in radians a second */
const SLOW = 0.7;

type Spot = 'left' | 'right' | null;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as MotorRig;
  const model = new MotorModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.9);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.axis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const O = new THREE.Vector3();
  const X = new THREE.Vector3();
  const Y = new THREE.Vector3();
  const Z = new THREE.Vector3();
  rig.frame(O, X, Y, Z);
  const railAt = new THREE.Vector3();
  const railDir = new THREE.Vector3();
  rig.rail(railAt, railDir);
  const S = rig.spots;
  const xOf = (spot: Spot, park: number) => (spot === 'left' ? S.left : spot === 'right' ? S.right : park);

  let running = false;
  // the leads: where each clip is now, where it is going, and which terminal it is on
  const red = { x: S.parkRed, on: null as Spot, park: S.parkRed, held: false };
  const black = { x: S.parkBlack, on: null as Spot, park: S.parkBlack, held: false };
  let grabOffset = 0;
  // the magnet: how far round it is, and the seat (a multiple of π) it is heading for
  let magTurn = 0;
  let magSeat = 0;
  let magHeld = false;
  let magStart = 0;
  let magGrab = 0;
  // the spare cell: 0 on its shelf, 1 in the holder
  let cellAt = 0;
  let cellTo = 0;
  let slow = false;
  let lastAnswer: Answer | null = null;

  const arrows: { field: ForceArrow | null; current: ForceArrow[]; force: ForceArrow[] } = { field: null, current: [], force: [] };
  let marker: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> | null = null;
  const p = new THREE.Vector3();
  const d = new THREE.Vector3();
  const tagAt = { ring: new THREE.Vector3(), battery: new THREE.Vector3(), field: new THREE.Vector3(), force: new THREE.Vector3(), current: new THREE.Vector3() };

  const wire = () => {
    model.leads = red.on && black.on && red.on !== black.on ? (red.on === 'left' ? 1 : -1) : 0;
  };
  /** Put a clip on a terminal. If the other clip is on it already, that one moves across: the leads are swapped. */
  const clip = (lead: typeof red, spot: Spot) => {
    const other = lead === red ? black : red;
    if (spot && other.on === spot) other.on = spot === 'left' ? 'right' : 'left';
    lead.on = spot;
    wire();
    if (spot) ctx.sound('click');
  };
  const unstick = () => {
    if (model.stuck) model.nudge();
  };
  const say = (a: Answer) => {
    if (!model.twoCellsRun) return;
    model.answer = a;
    lastAnswer = a;
    ctx.sound(a === 'faster' ? 'right' : 'wrong');
  };

  for (const lead of [red, black])
    hands.add({
      object: lead === red ? rig.redClip : rig.blackClip,
      hint: true,
      onGrab(ray) {
        lead.held = true;
        grabOffset = alongLine(ray, railAt, railDir) - lead.x;
        // lifting a clip off its terminal opens the circuit
        lead.on = null;
        wire();
      },
      onDrag(ray) {
        lead.x = Math.max(-1.3, Math.min(0.9, alongLine(ray, railAt, railDir) - grabOffset));
      },
      onRelease() {
        lead.held = false;
        const near = Math.abs(lead.x - S.left) < 0.24 ? 'left' : Math.abs(lead.x - S.right) < 0.24 ? 'right' : null;
        clip(lead, near);
      },
    });
  hands.add({
    object: rig.magnetKnob,
    hint: true,
    onGrab(ray) {
      magHeld = true;
      magStart = magTurn;
      magGrab = alongLine(ray, railAt, railDir);
    },
    onDrag(ray) {
      magTurn = magStart + ((alongLine(ray, railAt, railDir) - magGrab) / HALF_TURN_DRAG) * Math.PI;
    },
    onRelease() {
      magHeld = false;
      magSeat = Math.round(magTurn / Math.PI) * Math.PI;
    },
    onTap() {
      magSeat = Math.round(magTurn / Math.PI) * Math.PI + Math.PI;
    },
  });
  hands.add({
    object: rig.cell,
    hint: true,
    onRelease(meant) {
      if (meant) cellTo = cellTo ? 0 : 1;
    },
  });
  hands.add({
    object: rig.wheel,
    hint: true,
    onGrab(ray) {
      slow = false;
      turner.grab(ray);
      model.hold(model.angle);
    },
    onDrag(ray) {
      model.hold(model.angle + turner.drag(ray));
    },
    onRelease() {
      model.release();
    },
  });

  /** Where a side of the coil is, in world space, `out` metres further from the shaft than the coil itself. */
  const sidePoint = (side: 'A' | 'B', out: number, into: THREE.Vector3): THREE.Vector3 => {
    const s = sideAt(side, model.angle);
    return into.copy(O).addScaledVector(X, s.x * (rig.coil.radius + out)).addScaledVector(Y, s.y * (rig.coil.radius + out));
  };

  const draw = () => {
    if (!arrows.field) return;
    // field: from the north pole to the south pole, drawn above the coil between the poles
    if (model.magnet === 0) arrows.field.set(p, X, 0);
    else arrows.field.set(p.copy(O).addScaledVector(X, -0.27 * model.magnet).addScaledVector(Y, 0.44), d.copy(X).multiplyScalar(model.magnet), 0.54);
    (['A', 'B'] as const).forEach((side, i) => {
      const flow = currentInSide(side, model.angle, model.leads);
      // current: along the side, towards the visitor or away
      sidePoint(side, 0.1, p).addScaledVector(Z, -flow * 0.25);
      arrows.current[i].set(p, d.copy(Z).multiplyScalar(flow), flow === 0 ? 0 : 0.5);
      // force: up or down on the side, longer with a larger current
      const push = forceOnSide(side, model.angle, model.leads, model.magnet);
      arrows.force[i].set(sidePoint(side, 0, p), d.copy(Y).multiplyScalar(push), push === 0 ? 0 : 0.28 * model.amps);
    });
  };

  const coilWord = (): string => {
    if (model.held) return 'Turned by hand';
    if (model.stuck) return 'Stopped upright: the brushes are on the gaps';
    if (Math.abs(model.speed) < 0.3) return model.powered ? 'Starting to turn' : 'At rest';
    return `Turning ${model.speed > 0 ? 'anticlockwise' : 'clockwise'}, ${model.shown.toFixed(1)} turns each second`;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      const field = new ForceArrow(FIELD, 0.02);
      arrows.field = field;
      arrows.current = [new ForceArrow(ARROW.weight, 0.016), new ForceArrow(ARROW.weight, 0.016)];
      arrows.force = [new ForceArrow(ARROW.lift, 0.024), new ForceArrow(ARROW.lift, 0.024)];
      for (const a of [field, ...arrows.current, ...arrows.force]) ctx.world.dynamic.add(a.object);
      marker = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), new THREE.MeshBasicMaterial({ color: 0x2e9c5a, toneMapped: false }));
      marker.visible = false;
      ctx.world.dynamic.add(marker);
      hands.start();
    },
    update(dt) {
      /* the clips slide to where they belong */
      for (const lead of [red, black]) {
        if (lead.held) continue;
        const to = xOf(lead.on, lead.park);
        lead.x += (to - lead.x) * (1 - Math.exp(-dt * 12));
      }
      rig.setLeads(red.x, black.x);

      /* the magnet: lifted while it is off a seat, and no field at the coil until it is back on its rests */
      if (!magHeld && magTurn !== magSeat) {
        const step = 2.6 * dt;
        magTurn = Math.abs(magSeat - magTurn) <= step ? magSeat : magTurn + Math.sign(magSeat - magTurn) * step;
        if (magTurn === magSeat) ctx.sound('thud');
      }
      const seat = Math.round(magTurn / Math.PI) * Math.PI;
      const off = Math.abs(magTurn - seat);
      rig.setMagnet(magTurn, Math.min(1, off / 0.4));
      const seated = !magHeld && off < 0.001;
      model.magnet = seated ? (Math.cos(seat) > 0 ? 1 : -1) : 0;

      /* the spare cell */
      if (cellAt !== cellTo) {
        const step = 1.3 * dt;
        cellAt = Math.abs(cellTo - cellAt) <= step ? cellTo : cellAt + Math.sign(cellTo - cellAt) * step;
        if (cellAt === cellTo && cellTo === 1) ctx.sound('click');
      }
      rig.setCell(cellAt);
      model.cells = cellAt >= 1 ? 2 : 1;

      /* the coil */
      if (slow) model.hold(model.angle + (spinDirection(model.leads, model.magnet) || 1) * SLOW * dt * (ctx.reducedMotion ? 0.6 : 1));
      model.step(dt);
      rig.setAngle(model.angle);
      draw();
      if (marker) {
        marker.visible = lastAnswer !== null;
        if (lastAnswer) {
          marker.material.color.setHex(lastAnswer === 'faster' ? 0x2e9c5a : 0xc0392b);
          rig.tags.battery.getWorldPosition(marker.position);
          marker.position.addScaledVector(Y, 0.16);
        }
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.leads === 0 && model.seen.size === 0) return 'Drag the red clip and the black clip on to the two brass terminals at the front.';
      if (model.stuck) return 'The coil has stopped upright, with the brushes on the gaps of the split ring, so no current flows. Turn the yellow hand wheel a little.';
      if (model.seen.size === 0) return 'Watch which way it turns. The green arrows show the force on each side of the coil.';
      if (!model.byLeads && !model.byMagnet) return 'Now make it turn the other way. There are two ways: swap the two clips, or lift the magnet by its yellow knob and turn it round.';
      if (!model.byLeads) return 'Find the second way to reverse it: swap the two clips over and let it spin.';
      if (!model.byMagnet) return 'Find the second way to reverse it: lift the magnet by its yellow knob, turn it round and let the coil spin.';
      if (!model.twoCellsRun) return model.cells === 2 ? 'Clip the leads on and let it spin with two cells in.' : 'Put the spare cell into the holder beside the first one, and watch the coil.';
      if (!model.answerRight) return 'What does the second cell do? Choose one of the three answers. Take the cell out and put it back to compare.';
      return 'Turn the hand wheel slowly and watch the split ring change over as the coil passes the upright position.';
    },
    readout() {
      const found = [`Leads swapped: ${model.byLeads ? 'done' : 'not yet'}`, `Magnet turned: ${model.byMagnet ? 'done' : 'not yet'}`];
      return [
        {
          label: 'Current in the coil',
          value:
            model.leads === 0
              ? 'None: the circuit is open'
              : // stopped or held upright, the brushes rest on the gaps of the split ring and the circuit is broken there
                model.stuck || (model.held && onGap(model.angle))
                ? 'None: the brushes are on the gaps of the split ring'
                : `${model.amps.toFixed(1)} A from ${model.cells === 1 ? '1 cell' : '2 cells'} (${(model.cells * MOTOR.cellVolts).toFixed(1)} V)`,
        },
        { label: 'Coil', value: model.magnet === 0 ? 'Magnet lifted off: no field at the coil' : coilWord() },
        model.byLeads && model.byMagnet
          ? {
              label: 'A second cell',
              value: !model.twoCellsRun
                ? 'Not tried yet'
                : model.answerRight
                  ? `Larger current, larger forces: it turns faster (${steadySpeed(2).toFixed(1)} turns each second, not ${steadySpeed(1).toFixed(1)})`
                  : model.answer
                    ? 'Look again: compare the speed with one cell and with two'
                    : 'Tried: now say what it does',
              tone: model.answerRight ? ('ok' as const) : undefined,
            }
          : { label: 'Reversed by', value: found.join('. ') },
      ];
    },
    controls() {
      const moving = magTurn !== magSeat;
      // the panel keeps one button for each of these from start to finish, so the list never changes: only what is switched off
      const ask = !model.twoCellsRun || model.answerRight;
      return [
        {
          id: 'leads',
          label: model.leads === 0 ? 'Clip the leads on' : 'Swap the leads',
          run: () => {
            if (model.leads === 0) {
              // red goes to the left terminal unless it is already on one
              const redTo: Spot = red.on ?? (black.on === 'left' ? 'right' : 'left');
              clip(red, redTo);
              clip(black, redTo === 'left' ? 'right' : 'left');
            } else clip(red, red.on === 'left' ? 'right' : 'left');
            unstick();
          },
        },
        { id: 'magnet', label: 'Turn the magnet', disabled: moving || magHeld, run: () => (magSeat = Math.round(magTurn / Math.PI) * Math.PI + Math.PI) },
        { id: 'cell', label: cellTo ? 'Take the cell out' : 'Add the spare cell', disabled: cellAt !== cellTo, run: () => (cellTo = cellTo ? 0 : 1) },
        {
          id: 'slow',
          label: slow ? 'Let the coil go' : 'Turn coil by hand',
          run: () => {
            slow = !slow;
            if (!slow) {
              model.release();
              unstick();
            }
          },
        },
        { id: 'say-faster', label: 'Two cells: faster', disabled: ask, run: () => say('faster') },
        { id: 'say-reverse', label: 'Two cells: other way', disabled: ask || model.answer === 'reverse', run: () => say('reverse') },
        { id: 'say-same', label: 'Two cells: no change', disabled: ask || model.answer === 'same', run: () => say('same') },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [
        { id: 'ring', position: rig.tags.ring.getWorldPosition(tagAt.ring), text: 'Split-ring commutator', sub: 'reverses the current every half turn' },
        { id: 'battery', position: rig.tags.battery.getWorldPosition(tagAt.battery), text: `${(model.cells * MOTOR.cellVolts).toFixed(1)} V`, sub: model.cells === 1 ? '1 cell' : '2 cells in series' },
      ];
      if (model.magnet !== 0) out.push({ id: 'field', position: tagAt.field.copy(O).addScaledVector(X, -0.95).addScaledVector(Y, 0.5), text: 'Field', sub: 'north to south' });
      // name the arrows on whichever side of the coil is on the right just now
      const side = sideAt('A', model.angle).x >= 0 ? 'A' : 'B';
      if (forceOnSide(side, model.angle, model.leads, model.magnet) !== 0 && (model.held || Math.abs(model.speed) < 4)) {
        const push = forceOnSide(side, model.angle, model.leads, model.magnet);
        out.push({ id: 'force', position: sidePoint(side, 0.12, tagAt.force).addScaledVector(Y, push * 0.3 * model.amps), text: 'Force' });
        out.push({ id: 'current', position: sidePoint(side, 0.24, tagAt.current).addScaledVector(Z, 0.3), text: 'Current' });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      if (arrows.field) {
        for (const a of [arrows.field, ...arrows.current, ...arrows.force]) a.dispose();
        arrows.field = null;
        arrows.current = [];
        arrows.force = [];
      }
      if (marker) {
        marker.removeFromParent();
        marker.geometry.dispose();
        marker.material.dispose();
        marker = null;
      }
      rig.setHighlight(false);
      rig.setAngle(MOTOR.startAngle);
      rig.setMagnet(0, 0);
      rig.setLeads(S.parkRed, S.parkBlack);
      rig.setCell(0);
    },
  };
}
