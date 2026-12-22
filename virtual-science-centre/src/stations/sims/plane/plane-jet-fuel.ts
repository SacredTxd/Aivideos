// The jet fuel station: the student slides the lever of the burner's air collar (open: a clean blue flame;
// closed: a yellow, smoky one) and lifts number tiles off the rack into the boxes of the equation. A tap on
// the lever swings it across; a tap on a tile sends it to the next empty box, or back to the rack. The
// buttons do the same: two for the air hole, and one for each box that steps it through the tiles.
// The model (plane-jet-fuel.model.ts) holds the chemistry; this file reads the hand and moves the exhibit.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import type { JetFuelRig } from '../../../world/exhibits/plane/plane-jet-fuel';
import { FUEL as F } from '../../data/plane/plane-jet-fuel';
import { fittedShot } from '../../arrows';
import { alongLine, Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { atoms, FuelModel, type Slots } from './plane-jet-fuel.model';

const NAMES = ['C₁₂H₂₆', 'O₂', 'CO₂', 'H₂O'];
const IDS = ['n-fuel', 'n-oxygen', 'n-co2', 'n-water'];
const NONE: Slots = [null, null, null, null];
/** how many puffs of smoke the yellow flame gives off */
const PUFFS = 26;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as JetFuelRig;
  const model = new FuelModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.6);
  const stage = new THREE.Group();
  stage.matrixAutoUpdate = false;
  const origin = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const top = new THREE.Vector3();
  const tagAt = { flame: new THREE.Vector3(), plate: new THREE.Vector3(), detector: new THREE.Vector3() };
  /** where each tile is now, and which one the hand has */
  const at = rig.homes.map((h) => ({ x: h.x, y: h.y, lift: 0 }));
  let held = -1;
  let carried = false;
  const grab = { x: 0, y: 0 };
  let leverFrom = 0;
  let leverGrab = 0;
  let time = 0;
  let running = false;
  let beep = 0;
  let wasBalanced = false;
  let drawn = '';
  let smoke: THREE.Points | null = null;
  let smokeTex: THREE.Texture | null = null;
  const puffs = Array.from({ length: PUFFS }, (_, i) => ({ age: i / PUFFS, drift: Math.sin(i * 7.31) * 0.5, depth: Math.cos(i * 3.7) * 0.5 }));

  /** the lever's knob: metres to the right of the middle, for an air hole this far open */
  const knobAt = (air: number) => rig.leverReach * (2 * air - 1);

  hands.add({
    object: rig.lever,
    hint: true,
    onGrab(ray) {
      rig.leverLine(origin, direction);
      leverGrab = alongLine(ray, origin, direction);
      leverFrom = knobAt(model.air);
    },
    onDrag(ray) {
      const x = leverFrom + alongLine(ray, origin, direction) - leverGrab;
      model.setAir((x / rig.leverReach + 1) / 2);
    },
    onTap() {
      model.swing(model.air < 0.5 ? 1 : 0);
      ctx.sound('click');
    },
  });

  /** where the pointer's ray meets the board, in the exhibit's space */
  const onBoard = (ray: THREE.Ray): THREE.Vector3 | null => {
    rig.boardPlane(origin, direction);
    return onPlane(ray, origin, direction, hit) ? rig.root.worldToLocal(hit) : null;
  };
  F.tiles.forEach((tile, i) => {
    hands.add({
      object: rig.tiles[i],
      onGrab(ray) {
        held = i;
        carried = false;
        const p = onBoard(ray);
        grab.x = p ? at[i].x - p.x : 0;
        grab.y = p ? at[i].y - p.y : 0;
      },
      onDrag(ray) {
        const p = onBoard(ray);
        if (!p) return;
        carried = true;
        at[i].x = THREE.MathUtils.clamp(p.x + grab.x, rig.reach.x0, rig.reach.x1);
        at[i].y = THREE.MathUtils.clamp(p.y + grab.y, rig.reach.y0, rig.reach.y1);
      },
      onRelease() {
        held = -1;
        if (!carried) return;
        // let go over a box: the tile goes in; anywhere else, it goes back to the rack
        let best = -1;
        let near = 0.2;
        rig.slots.forEach((s, k) => {
          const d = Math.hypot(s.x - at[i].x, s.y - at[i].y);
          if (d < near) {
            near = d;
            best = k;
          }
        });
        if (best >= 0) model.place(tile, best);
        else model.take(tile);
        ctx.sound(best >= 0 ? 'click' : 'tick');
      },
      onTap() {
        if (model.where(tile) >= 0) model.take(tile);
        else if (model.firstEmpty() >= 0) model.place(tile, model.firstEmpty());
        ctx.sound('click');
      },
    });
  });

  const rows = (slots: Slots) => {
    const n = atoms(slots);
    return [
      { name: 'Carbon, C', ...n.C },
      { name: 'Hydrogen, H', ...n.H },
      { name: 'Oxygen, O', ...n.O },
    ];
  };
  const equation = () => NAMES.map((name, i) => `${model.slots[i] ?? '□'}${name}`).join(' + ').replace('O₂ + ', 'O₂ → ');
  const toWorld = (p: THREE.Vector3, out: THREE.Vector3) => out.copy(p).applyMatrix4(rig.root.matrixWorld);

  const show = (dt: number) => {
    rig.setAir(model.air);
    rig.setFlame(true, model.air, time);
    rig.setPlate(model.mist, model.soot);
    rig.setLamp(model.alarm ? (Math.floor(time * 4) % 2 ? 'alarm' : 'off') : 'ok');
    // each tile eases to its box or to its place on the rack, unless the hand is carrying it
    const ease = 1 - Math.exp(-dt * 12);
    F.tiles.forEach((tile, i) => {
      const slot = model.where(tile);
      const to = slot >= 0 ? rig.slots[slot] : rig.homes[i];
      const p = at[i];
      if (held === i && carried) p.lift += (0.07 - p.lift) * ease;
      else {
        p.x = Math.abs(to.x - p.x) < 0.001 ? to.x : p.x + (to.x - p.x) * ease;
        p.y = Math.abs(to.y - p.y) < 0.001 ? to.y : p.y + (to.y - p.y) * ease;
        p.lift = p.lift < 0.001 ? 0 : p.lift * (1 - ease);
      }
      rig.setTile(i, p.x, p.y, p.lift);
    });
    const key = model.slots.join(',');
    if (key !== drawn) {
      drawn = key;
      rig.drawBoard(rows(model.slots), model.balanced);
    }
  };

  const drift = (dt: number) => {
    if (!smoke) return;
    const sooty = model.flame === 'yellow' ? 1 : model.flame === 'mixed' ? 0.25 : 0;
    const mat = smoke.material as THREE.PointsMaterial;
    mat.opacity += (0.55 * sooty - mat.opacity) * (1 - Math.exp(-dt * 3));
    smoke.visible = mat.opacity > 0.01;
    if (!smoke.visible) return;
    rig.flameTop(model.air, top);
    const p = smoke.geometry.attributes.position as THREE.BufferAttribute;
    puffs.forEach((puff, i) => {
      puff.age = (puff.age + dt * (ctx.reducedMotion ? 0.12 : 0.3)) % 1;
      const rise = puff.age * 1.1;
      // the smoke climbs from the tip of the flame and spreads as it goes round the plate
      p.setXYZ(i, top.x + puff.drift * (0.12 + rise * 0.5) + Math.sin(time * 1.7 + i) * 0.03, top.y - 0.08 + rise, top.z + puff.depth * (0.1 + rise * 0.3));
    });
    p.needsUpdate = true;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      stage.matrix.copy(rig.root.matrixWorld);
      stage.matrixWorldNeedsUpdate = true;
      ctx.world.dynamic.add(stage);
      smokeTex = glowTex(64, [
        [0, 'rgba(255,255,255,1)'],
        [0.5, 'rgba(255,255,255,.5)'],
        [1, 'rgba(255,255,255,0)'],
      ]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3));
      smoke = new THREE.Points(geo, new THREE.PointsMaterial({ map: smokeTex, color: 0x77716a, size: 0.2, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true }));
      smoke.frustumCulled = false;
      smoke.renderOrder = 4;
      stage.add(smoke);
      rig.setHighlight(true);
      hands.start();
      ctx.sound('hiss');
      show(0);
    },
    update(dt) {
      time += dt;
      model.step(dt);
      show(dt);
      drift(dt);
      // the detector beeps while it senses carbon monoxide
      beep -= dt;
      if (model.alarm && beep <= 0) {
        ctx.sound('ping');
        beep = 0.9;
      }
      if (model.balanced && !wasBalanced) ctx.sound('bell');
      wasBalanced = model.balanced;
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Plenty of oxygen: carbon dioxide and water. Too little: carbon monoxide and soot, as well as water. And the equation balances with 24 C, 52 H and 74 O on each side.';
      if (!model.seenYellow) return 'The air hole is closed, so the fuel gets too little oxygen. Look at the flame, the glass plate above it and the carbon monoxide detector.';
      if (!model.seenBlue) return 'Now slide the red lever to the right to open the air hole. What happens to the flame, the plate and the detector?';
      if (!model.balanced) {
        const n = atoms(model.slots);
        if (n.C.left === n.C.right && n.H.left === n.H.right && model.slots[0] === null) return 'Carbon and hydrogen balance, but the right has an odd number of oxygen atoms and O₂ comes in twos. Try starting with 2C₁₂H₂₆.';
        return 'Now balance the equation: lift a number tile into each box until the board shows the same number of C, H and O atoms on both sides.';
      }
      return 'The equation is balanced. Go back to the burner: have you seen both flames?';
    },
    readout() {
      const flame = model.flame;
      const hole = model.air < 0.02 ? 'closed' : model.air > 0.98 ? 'open' : flame === 'mixed' ? 'half open' : flame === 'blue' ? 'nearly open' : 'nearly closed';
      const what =
        flame === 'yellow'
          ? 'yellow, smoky flame. Carbon monoxide and soot, as well as water'
          : flame === 'blue'
            ? 'clean blue flame. Carbon dioxide and water'
            : 'flame part blue, part yellow';
      const seen = Number(model.seenYellow) + Number(model.seenBlue);
      const n = atoms(model.slots);
      return [
        { label: `Burner (flames seen: ${seen} of 2)`, value: `Air hole ${hole}: ${what}`, tone: seen === 2 ? ('ok' as const) : undefined },
        { label: 'Equation', value: `${equation()}${model.balanced ? ' (balanced)' : ''}`, tone: model.balanced ? ('ok' as const) : undefined },
        { label: 'Atoms, left | right', value: `C ${n.C.left} | ${n.C.right},  H ${n.H.left} | ${n.H.right},  O ${n.O.left} | ${n.O.right}`, tone: model.balanced ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      return [
        { id: 'air', label: model.air < 0.5 ? 'Open the air hole' : 'Close the air hole', disabled: model.moving, run: () => model.swing(model.air < 0.5 ? 1 : 0) },
        ...IDS.map((id, i) => ({ id, label: `${NAMES[i]}: ${model.slots[i] ?? 'none'}`, run: () => model.cycle(i) })),
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const flame = model.flame;
      const out: SimLabel[] = [
        {
          id: 'flame',
          position: toWorld(rig.flameTag, tagAt.flame),
          text: flame === 'yellow' ? 'Incomplete combustion' : flame === 'blue' ? 'Complete combustion' : 'Part blue, part yellow',
          sub: flame === 'yellow' ? 'carbon monoxide + soot + water' : flame === 'blue' ? 'carbon dioxide + water' : 'open or close the air hole fully',
        },
        { id: 'detector', position: toWorld(rig.detectorTag, tagAt.detector), text: model.alarm ? 'Carbon monoxide!' : 'No alarm', sub: 'carbon monoxide detector' },
      ];
      const plate = model.mist > 0.3 ? (model.soot > 0.3 ? 'Soot, and a mist of water' : 'Mist of water') : model.soot > 0.3 ? 'Soot (carbon)' : 'Cold glass plate';
      out.push({ id: 'plate', position: toWorld(rig.plateTag, tagAt.plate), text: plate });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      if (smoke) {
        smoke.geometry.dispose();
        (smoke.material as THREE.Material).dispose();
        smoke = null;
      }
      smokeTex?.dispose();
      smokeTex = null;
      stage.removeFromParent();
      rig.setHighlight(false);
      // leave the exhibit as it was found: burner out, plate clean, tiles on the rack
      rig.setAir(0);
      rig.setFlame(false, 0, 0);
      rig.setPlate(0, 0);
      rig.setLamp('off');
      rig.homes.forEach((h, i) => rig.setTile(i, h.x, h.y, 0));
      rig.drawBoard(rows(NONE), false);
    },
  };
}
