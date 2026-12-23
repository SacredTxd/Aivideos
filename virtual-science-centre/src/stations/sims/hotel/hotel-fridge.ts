// The fridge of the pantry. The student turns the crank of the pump and follows one marked packet of refrigerant once
// round the circuit: in through the cold coils, through the pump, down the hot coils and back by the narrow tube. Then
// they pull the door open and crank on, each turn now ten minutes, while three thermometers show the air in front, the
// air behind and the kitchen. Buttons and keys do the same. All figures come from hotel-fridge.model.ts.
import * as THREE from 'three';
import { TAU, clamp } from '../../../core/math';
import { CIRCUIT, DOOR, PUMP, VIEWS, type FridgeRig } from '../../../world/exhibits/hotel/hotel-fridge';
import { Frames } from '../../../world/exhibits/hotel/kit/frames';
import { Hands, Turner, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { COLD_SIDE, DEGREES, FridgeModel, GOAL_MINUTES, HOT_SIDE, LOOP_TURNS, MOST_MINUTES, MOTOR, energy, type Part } from './hotel-fridge.model';

const C = (t: number) => `${t.toFixed(1).replace('-', '−')} °C`;
const J = (e: number) => `${Math.round(e)} J`;
/** what the packet is doing in each part */
const DOING: Record<Part, { text: string; sub: string }> = {
  cold: { text: 'Liquid turning to gas', sub: 'takes in energy from the inside' },
  suction: { text: 'Cold gas', sub: 'on its way to the pump' },
  pump: { text: 'Gas being squeezed', sub: 'the pump does work on it, so it gets hot' },
  line: { text: 'Hot gas', sub: 'on its way to the hot coils' },
  hot: { text: 'Gas turning to liquid', sub: 'gives out energy to the kitchen' },
  tube: { text: 'Liquid in a narrow tube', sub: 'its pressure drops and it gets cold' },
};

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FridgeRig;
  const model = new FridgeModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const tall = () => ctx.camera.aspect < 1;
  const frames = new Frames<keyof typeof VIEWS>(ctx.camera, rig.root, VIEWS, tall() ? 'circuit' : 'all');
  let running = false;
  /** the crank as it stands, in turns; `owed` is what a button has asked for and is still to come */
  let crank = 0;
  let owed = 0;
  let turner: Turner | null = null;
  /** the door as it is drawn, and where it is going when nobody holds it */
  let door = 0;
  let doorTo = 0;
  let held = false;
  /** how fast the crank has been turning lately, 0 to 1: it drives the air */
  let pace = 0;
  let before: Part = 'cold';
  /** the refrigerant's own way round goes on after the packet's lap */
  let flow = 0;
  let front = model.front;
  let back = model.back;

  const inverse = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const local = (world: THREE.Ray) => ray.copy(world).applyMatrix4(inverse);
  const centre = new THREE.Vector3(PUMP.x, PUMP.y, PUMP.z + 0.08);

  /** Turn the crank on by so many turns, clockwise. */
  const drive = (turns: number) => {
    if (turns <= 0) return;
    const was = Math.floor(crank * 2);
    const lap = model.looped;
    const done = model.solved;
    crank += turns;
    pace = Math.min(1, pace + turns * 2.5);
    model.crank(turns);
    flow += turns / LOOP_TURNS;
    if (Math.floor(crank * 2) !== was) ctx.sound('tick');
    if (model.looped && !lap) {
      owed = 0;
      ctx.sound('ping');
    }
    if (model.solved && !done) ctx.sound('ping');
  };
  hands.add({
    object: rig.grips.crank,
    hint: true,
    enabled: () => model.minutes < MOST_MINUTES,
    onGrab(world) {
      owed = 0;
      turner = new Turner(centre, new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
      turner.grab(local(world));
    },
    onDrag(world) {
      // the pump has valves that let the refrigerant through one way: turned backwards, the crank slips
      const turned = -turner!.drag(local(world)) / TAU;
      if (turned > 0) drive(Math.min(turned, 0.4));
    },
  });
  const doorPoint = new THREE.Vector3(DOOR.x, 1, DOOR.z + DOOR.wide);
  const aim = (world: THREE.Ray) => {
    const p = onPlane(local(world), doorPoint, new THREE.Vector3(0, 0, 1), new THREE.Vector3());
    return p ? Math.asin(clamp((DOOR.x - 0.06 - p.x) / DOOR.wide, 0, 1)) / (Math.PI / 2) : door;
  };
  hands.add({
    object: rig.grips.door,
    hint: true,
    enabled: () => model.looped,
    onGrab() {
      held = true;
    },
    onDrag(world) {
      doorTo = aim(world);
    },
    onRelease() {
      held = false;
      swing(doorTo > 0.4);
    },
  });
  const swing = (open: boolean) => {
    doorTo = open ? 1 : 0;
    ctx.sound(open ? 'open' : 'close');
  };

  const controls = (): SimControl[] => [
    {
      id: 'crank',
      label: model.looped && model.open ? 'Crank for 10 min' : 'Turn the crank',
      disabled: owed > 0.6 || model.minutes >= MOST_MINUTES,
      run: () => void (owed += model.looped ? 1 : 0.5),
    },
    { id: 'door', label: doorTo > 0.5 ? 'Shut the door' : 'Open the door', disabled: !model.looped, run: () => swing(doorTo <= 0.5) },
  ];
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const c = controls()[['Digit1', 'Digit2'].indexOf(e.code)];
    if (!c) return;
    if (!c.disabled && !(e.repeat && c.id === 'door')) c.run();
    e.preventDefault();
  };

  const spots = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const tag = (i: number, x: number, y: number, z: number) => rig.root.localToWorld(spots[i].set(x, y, z));

  return {
    get shot() {
      return frames.shot;
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      inverse.copy(rig.root.matrixWorld).invert();
      rig.begin();
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      const slow = ctx.reducedMotion;
      pace *= Math.exp(-dt * 0.9);
      if (owed > 0) {
        const step = Math.min(owed, dt * (model.looped ? 1.1 : 0.5));
        owed -= step;
        drive(step);
      }
      door += (doorTo - door) * (slow ? 1 : 1 - Math.exp(-dt * (held ? 18 : 5)));
      model.setDoor(door);
      const { part, u } = CIRCUIT.where(model.packet);
      if (part !== before) {
        before = part;
        if (!model.looped) ctx.sound(part === 'cold' || part === 'hot' ? 'whoosh' : 'pop');
      }
      const k = slow ? 1 : 1 - Math.exp(-dt * 3);
      front += (model.front - front) * k;
      back += (model.back - back) * k;
      rig.setCrank(0.08 + crank);
      rig.setFlow(flow, model.packet);
      rig.setDoor(door);
      rig.setMeters(front, back, model.room);
      const e = model.looped ? { taken: COLD_SIDE, work: MOTOR, given: HOT_SIDE } : energy(part, u);
      rig.setArrows(e.taken / COLD_SIDE, e.work / MOTOR, e.given / HOT_SIDE);
      rig.blow(dt * (slow ? 0.4 : 1), door * Math.min(1, 0.35 + pace), Math.min(1, pace * 1.4) * (model.looped || part === 'hot' || part === 'tube' ? 1 : 0));
      frames.view = !tall() ? 'all' : model.looped ? 'door' : 'circuit';
      frames.update(dt, slow);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return `The air in front is cold, but the kitchen is ${(model.room - 28).toFixed(1)} °C warmer. More energy comes out at the back than goes in at the front.`;
      if (!model.looped) {
        const { part } = CIRCUIT.where(model.packet);
        if (model.turns === 0) return 'Turn the crank clockwise and follow the yellow packet. Blue is cold and red is hot.';
        if (part === 'cold') return 'In the cold coils it turns to gas. The energy for this comes from the inside of the fridge.';
        if (part === 'suction' || part === 'pump') return 'You squeeze the gas. The work you do makes it hot.';
        if (part === 'line' || part === 'hot') return 'In the hot coils the gas turns back to liquid. All that energy goes into the kitchen.';
        return 'The narrow tube lets the liquid back a little at a time. Its pressure drops and it gets cold.';
      }
      if (!model.open) return 'Now try to cool the kitchen. Pull the door open by its handle, then turn the crank.';
      if (model.minutes === 0) return 'Turn the crank. Each turn now stands for 10 minutes. Will the kitchen get cooler?';
      return `${Math.round(model.minutes)} minutes gone. Go on to ${GOAL_MINUTES} minutes and watch the kitchen thermometer.`;
    },
    readout(): SimReadout[] {
      if (!model.looped) {
        const { part, u } = CIRCUIT.where(model.packet);
        const e = energy(part, u);
        return [
          { label: 'Taken from the inside', value: J(e.taken) },
          { label: 'Work done by the pump', value: J(e.work) },
          { label: 'Given out at the back', value: J(e.given) },
        ];
      }
      return [
        { label: 'In front of the fridge', value: C(front) },
        { label: 'Behind the fridge', value: C(back) },
        { label: `The kitchen after ${Math.round(model.minutes)} min`, value: C(model.room), tone: model.solved ? 'ok' : undefined },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running) return [];
      if (!model.looped) {
        const at = model.packet;
        const { part } = CIRCUIT.where(at);
        const [x, y, z] = CIRCUIT.point(at);
        return [{ id: 'packet', position: tag(0, clamp(x, -0.2, 0.8), y + 0.09, z), ...DOING[part] }];
      }
      return [
        { id: 'taken', position: tag(0, -0.2, 0.98, -0.76), text: J(COLD_SIDE), sub: 'taken in each second' },
        { id: 'work', position: tag(1, PUMP.x - 0.26, PUMP.y - 0.02, PUMP.z), text: J(MOTOR), sub: 'of work each second' },
        { id: 'given', position: tag(2, 0.62, 1.57, -0.76), text: J(HOT_SIDE), sub: `given out each second at ${DEGREES.hot} °C` },
      ];
    },
    stop() {
      if (running) removeEventListener('keydown', onKey);
      running = false;
      hands.dispose();
      rig.end();
    },
  };
}
