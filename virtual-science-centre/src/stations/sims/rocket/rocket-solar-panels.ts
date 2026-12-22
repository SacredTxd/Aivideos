// Solar panels station: the student turns the panel wing about its axle (drag its edge round) and watches the
// rays of the Sun lamp land on it, the power meter and the bulb. Then they flip the change-over switch on the
// board, drag the hydrogen and oxygen hoses to their ports on the fuel cell and turn the gas valve; the cell
// lights the bulb and water drips into the beaker. Buttons do the same. The model
// (rocket-solar-panels.model.ts) holds the physics and chemistry; this file reads the hand and moves the rig.
//
// The drops and the water in the beaker are drawn larger than life: the cell makes about 0.0025 g of water a
// second, and the readout gives the true mass.
import * as THREE from 'three';
import type { Gas, SolarRig } from '../../../world/exhibits/rocket/rocket-solar-panels';
import { fittedShot } from '../../arrows';
import { SOLAR } from '../../data/rocket/rocket-solar-panels';
import { Hands, onPlane, Turner, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { MAX_POWER, RAY_OFFSETS, rayMeets, raysLanding, SolarModel, wrap, type Source } from './rocket-solar-panels.model';

const RAD = Math.PI / 180;
const GASES: readonly Gas[] = ['hydrogen', 'oxygen'];
/** how fast the buttons turn the wing, in degrees a second, and the valve, in radians a second */
const WING_RATE = 90;
const VALVE_RATE = 4;
/** the valve's wheel goes a quarter of a turn from shut to open */
const VALVE_OPEN = Math.PI / 2;
/** a drop is drawn for each of these many grams of water */
const DROP = 0.01;
/** how close to its port a plug must be let go to click in, in metres */
const NEAR = 0.22;
/** the plane the plugs are carried in, in front of the fuel cell: z in the exhibit's own space */
const CARRY_Z = 0.14;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SolarRig;
  let model = new SolarModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.5);
  const wingTurner = new Turner(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const valveTurner = new Turner(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const front = new THREE.Vector3();
  const boardPoint = new THREE.Vector3();
  const carryPoint = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const tags = { meter: new THREE.Vector3(), wing: new THREE.Vector3(), beaker: new THREE.Vector3(), cell: new THREE.Vector3() };
  const plugAt: Record<Gas, THREE.Vector3> = { hydrogen: new THREE.Vector3(...rig.rest('hydrogen')), oxygen: new THREE.Vector3(...rig.rest('oxygen')) };
  /** whether a plug was in its port when it was picked up */
  const plugWas: Record<Gas, boolean> = { hydrogen: false, oxygen: false };
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  let rays: THREE.InstancedMesh | null = null;
  let holder: THREE.Group | null = null;
  let running = false;
  let heldPlug: Gas | null = null;
  let wingGoal: number | null = null;
  let valveAngle = 0;
  let valveGoal: number | null = null;
  let lean = -1;
  let shownWatts = 0;
  let dropsSeen = 0;
  let fall: number | null = null;
  let waterShown = 0;
  let wasBest = false;

  const setSource = (to: Source) => {
    if (model.source === to) return;
    model.source = to;
    ctx.sound('click');
  };
  const setGas = (gas: Gas, on: boolean) => {
    if (model[gas] === on) return;
    model[gas] = on;
    ctx.sound(on ? 'click' : 'tick');
  };
  const setValve = (angle: number) => {
    const before = model.valve;
    valveAngle = Math.max(0, Math.min(VALVE_OPEN, angle));
    model.valve = valveAngle > VALVE_OPEN / 2;
    if (!before && model.valve && (model.hydrogen || model.oxygen)) ctx.sound('hiss');
  };

  const wingHandle = hands.add({
    object: rig.wing,
    hint: true,
    onGrab(ray) {
      rig.frame('wing', wingTurner.centre, wingTurner.axis, wingTurner.zero);
      wingTurner.grab(ray);
      wingGoal = null;
    },
    onDrag(ray) {
      model.turn(wingTurner.drag(ray) / RAD);
    },
  });
  const leverHandle = hands.add({
    object: rig.lever,
    hint: true,
    // push the lever over to one side or the other
    onDrag(ray) {
      if (!onPlane(ray, boardPoint, front, hit)) return;
      const x = rig.toLocal(hit).x - rig.pivot[0];
      if (x < -0.04) setSource('panel');
      else if (x > 0.04) setSource('cell');
    },
    onTap() {
      setSource(model.source === 'panel' ? 'cell' : 'panel');
    },
  });
  const plugHandles: Handle[] = [];
  for (const gas of GASES) {
    plugHandles.push(hands.add({
      object: rig.plugs[gas],
      hint: gas === 'hydrogen',
      onGrab() {
        heldPlug = gas;
        plugWas[gas] = model[gas];
        setGas(gas, false);
      },
      onDrag(ray) {
        if (!onPlane(ray, carryPoint, front, hit)) return;
        rig.toLocal(hit);
        plugAt[gas].set(Math.max(1.5, Math.min(2.75, hit.x)), Math.max(rig.rest(gas)[1], Math.min(1.95, hit.y)), CARRY_Z);
      },
      onRelease() {
        heldPlug = null;
        const port = rig.port(gas);
        if (Math.hypot(plugAt[gas].x - port[0], plugAt[gas].y - port[1]) < NEAR) setGas(gas, true);
      },
      // a tap plugs a hose in, or pulls it out
      onTap() {
        setGas(gas, !plugWas[gas]);
      },
    }));
  }
  hands.add({
    object: rig.valve,
    onGrab(ray) {
      rig.frame('valve', valveTurner.centre, valveTurner.axis, valveTurner.zero);
      valveTurner.grab(ray);
      valveGoal = null;
    },
    onDrag(ray) {
      setValve(valveAngle + valveTurner.drag(ray));
    },
    onTap() {
      valveGoal = model.valve ? 0 : VALVE_OPEN;
    },
  });

  /** A button has done a handle's job: its glowing ring is no longer needed. */
  const used = (handle: Handle) => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };
  const turnBy = (direction: 1 | -1) => {
    used(wingHandle);
    const from = wingGoal ?? model.angle;
    wingGoal = wrap(Math.round(from / SOLAR.step) * SOLAR.step + direction * SOLAR.step);
    ctx.sound('tick');
  };

  /** Draw the lamp's rays: each ends on the wing if it meets it, or on the screen beyond. */
  const drawRays = () => {
    if (!rays) return;
    const b = rig.beam;
    const tan = Math.tan(model.angle * RAD);
    const lit = Math.cos(model.angle * RAD) > 1e-9;
    let n = 0;
    for (const z of b.z) {
      for (const u of RAY_OFFSETS) {
        const meets = rayMeets(u, model.angle);
        const x1 = meets ? b.px - u * tan : b.x1;
        m.compose(p.set((b.x0 + x1) / 2, b.y + u, z), q.identity(), s.set(x1 - b.x0, 0.007, 0.007));
        rays.setMatrixAt(n, m);
        // rays that land on the cells are bright; those that miss, or meet the back of the wing, are dim
        rays.setColorAt(n, c.setHex(0xffd95a).multiplyScalar(meets && lit ? 1 : 0.32));
        n++;
      }
    }
    rays.instanceMatrix.needsUpdate = true;
    if (rays.instanceColor) rays.instanceColor.needsUpdate = true;
  };

  /** what the fuel cell is doing, in a few words */
  const cellText = (): string => {
    if (model.cellRunning) return 'Running: 20 W';
    if (model.source !== 'cell') return 'Not switched in';
    if (!model.hydrogen && !model.oxygen) return 'No gas connected';
    if (!model.hydrogen) return 'Needs hydrogen too';
    if (!model.oxygen) return 'Needs oxygen too';
    return 'Gas valve shut';
  };
  /** the gas volumes as shown: the oxygen to 0.1 cm³, and the hydrogen as exactly twice that, as the equation says */
  const oxygenShown = () => Math.round(model.oxygenUsed * 10) / 10;

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      model = new SolarModel();
      heldPlug = null;
      wingGoal = null;
      valveAngle = 0;
      valveGoal = null;
      lean = -1;
      shownWatts = 0;
      dropsSeen = 0;
      fall = null;
      waterShown = 0;
      wasBest = false;
      for (const gas of GASES) plugAt[gas].set(...rig.rest(gas));
      rig.front(front);
      rig.toWorld(...rig.pivot, boardPoint);
      rig.toWorld(rig.port('hydrogen')[0], rig.port('hydrogen')[1], CARRY_Z, carryPoint);
      rig.toWorld(...rig.tags.meter, tags.meter);
      rig.toWorld(...rig.tags.wing, tags.wing);
      rig.toWorld(...rig.tags.beaker, tags.beaker);
      rig.toWorld(...rig.tags.cell, tags.cell);
      // the lamp's rays: thin bars in the exhibit's own space, made here and freed in stop()
      holder = new THREE.Group();
      rig.root.getWorldPosition(holder.position);
      rig.root.getWorldQuaternion(holder.quaternion);
      const mat = new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
      rays = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, RAY_OFFSETS.length * rig.beam.z.length);
      rays.frustumCulled = false;
      rays.renderOrder = 5;
      holder.add(rays);
      ctx.world.dynamic.add(holder);
      drawRays();
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      /* the buttons turn the wing and the valve a step at a time */
      if (wingGoal !== null) {
        const left = wrap(wingGoal - model.angle);
        const stepBy = dt * WING_RATE;
        if (Math.abs(left) <= stepBy || ctx.reducedMotion) {
          model.angle = wingGoal;
          wingGoal = null;
        } else model.turn(Math.sign(left) * stepBy);
      }
      if (valveGoal !== null) {
        const stepBy = dt * VALVE_RATE;
        if (Math.abs(valveGoal - valveAngle) <= stepBy) {
          setValve(valveGoal);
          valveGoal = null;
        } else setValve(valveAngle + Math.sign(valveGoal - valveAngle) * stepBy);
      }
      model.step(dt);
      if (model.bestFound && !wasBest) {
        wasBest = true;
        ctx.sound('ping');
      }

      /* the exhibit follows */
      const ease = ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 12);
      rig.setWing(model.angle * RAD);
      drawRays();
      shownWatts += (model.watts - shownWatts) * ease;
      rig.setMeter(shownWatts);
      rig.setBulb(shownWatts / MAX_POWER);
      lean += ((model.source === 'panel' ? -1 : 1) - lean) * ease;
      rig.setSwitch(lean);
      rig.setValve(valveAngle);
      for (const gas of GASES) {
        if (heldPlug !== gas) plugAt[gas].lerp(goal.set(...(model[gas] ? rig.port(gas) : rig.rest(gas))), ease);
        rig.setPlug(gas, plugAt[gas].x, plugAt[gas].y, plugAt[gas].z);
      }
      /* water: a drop for every hundredth of a gram */
      const drops = Math.floor(model.water / DROP + 1e-9);
      if (drops > dropsSeen && fall === null) {
        dropsSeen += 1;
        fall = 0;
      }
      if (fall !== null) {
        fall += dt / 0.4;
        if (fall >= 1) {
          fall = null;
          waterShown = dropsSeen * DROP;
          ctx.sound('tick');
        }
      }
      rig.setDrop(fall);
      rig.setWater(waterShown);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Two supplies for a spacecraft: light on a solar panel, or hydrogen and oxygen in a fuel cell.';
      if (!model.bestFound) {
        if (model.source !== 'panel') return model.cellDone ? 'Now flip the switch back to the solar panel and find the angle that gives the most power.' : 'The meter is on the fuel cell. Flip the switch back to the solar panel to see its power.';
        return 'Drag the edge of the panel wing round its axle and watch the rays and the meter. Find the angle that gives the most power.';
      }
      if (model.source === 'panel') return 'Most power with the light at right angles to the panel. Now flip the switch on the board over to the fuel cell.';
      if (!model.hydrogen && !model.oxygen) return 'Drag each hose to its port on top of the fuel cell: red for hydrogen, blue for oxygen.';
      if (!model.hydrogen || !model.oxygen) return `The cell needs both gases. Plug in the ${model.hydrogen ? 'oxygen' : 'hydrogen'} hose as well.`;
      if (!model.valve) return 'Both hoses are in. Turn the yellow gas valve to let the gases flow.';
      return 'The cell is running: hydrogen and oxygen in, electricity and water out. Watch the beaker.';
    },
    readout(): SimReadout[] {
      const todo = [model.bestFound ? '' : 'best angle', model.cellDone ? '' : 'fuel cell'].filter(Boolean).join(', then ');
      return [
        { label: 'Panel turned from the lamp', value: `${Math.round(model.away)}°: ${raysLanding(model.angle)} of ${SOLAR.rays} rays land` },
        { label: `Power to the bulb (${model.source === 'panel' ? 'solar panel' : 'fuel cell'})`, value: `${model.watts.toFixed(1)} W` },
        { label: 'Fuel cell', value: cellText() },
        { label: 'Gas used', value: `H₂ ${(oxygenShown() * 2).toFixed(1)} cm³, O₂ ${oxygenShown().toFixed(1)} cm³` },
        { label: 'Water made', value: `${model.water.toFixed(2)} g` },
        model.solved ? { label: 'Both supplies', value: 'Tried and working', tone: 'ok' as const } : { label: 'Still to do', value: todo.charAt(0).toUpperCase() + todo.slice(1) },
      ];
    },
    controls(): SimControl[] {
      return [
        { id: 'turn-a', label: 'Panel anticlockwise', run: () => turnBy(1) },
        { id: 'turn-c', label: 'Panel clockwise', run: () => turnBy(-1) },
        { id: 'switch', label: model.source === 'panel' ? 'Switch to fuel cell' : 'Switch to solar panel', run: () => (used(leverHandle), setSource(model.source === 'panel' ? 'cell' : 'panel')) },
        { id: 'hydrogen', label: model.hydrogen ? 'Unplug hydrogen' : 'Plug in hydrogen', run: () => (plugHandles.forEach(used), setGas('hydrogen', !model.hydrogen)) },
        { id: 'oxygen', label: model.oxygen ? 'Unplug oxygen' : 'Plug in oxygen', run: () => (plugHandles.forEach(used), setGas('oxygen', !model.oxygen)) },
        {
          id: 'valve',
          label: (valveGoal ?? valveAngle) > VALVE_OPEN / 2 ? 'Shut gas valve' : 'Open gas valve',
          run: () => {
            valveGoal = (valveGoal ?? valveAngle) > VALVE_OPEN / 2 ? 0 : VALVE_OPEN;
            ctx.sound('click');
          },
        },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [
        { id: 'meter', position: tags.meter, text: `${model.watts.toFixed(1)} W` },
        { id: 'wing', position: tags.wing, text: `${Math.round(model.away)}°`, sub: 'from facing the lamp' },
      ];
      if (model.cellRunning) out.push({ id: 'cell', position: tags.cell, text: '2H₂ + O₂ → 2H₂O', sub: 'electricity out' });
      if (model.water > 0) out.push({ id: 'water', position: tags.beaker, text: `${model.water.toFixed(2)} g`, sub: 'water' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      if (rays) {
        rays.geometry.dispose();
        (rays.material as THREE.Material).dispose();
        rays.dispose();
        rays = null;
      }
      holder?.removeFromParent();
      holder = null;
      rig.setWing(SOLAR.startAngle * RAD);
      rig.setMeter(0);
      rig.setBulb(0);
      rig.setSwitch(-1);
      rig.setValve(0);
      rig.setDrop(null);
      rig.setWater(0);
      for (const gas of GASES) rig.setPlug(gas, ...rig.rest(gas));
      rig.setHighlight(false);
    },
  };
}
