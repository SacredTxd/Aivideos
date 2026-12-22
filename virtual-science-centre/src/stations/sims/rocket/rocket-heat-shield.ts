// Heat shield station: the student lifts a tile from the rack and drops it into the slot (drag it, or tap it),
// pushes the hot block against it by its handle, and watches the cabin wall's thermometer for 15 seconds. After
// three tiles they drag the best one onto the model capsule. Buttons do the same. The model
// (rocket-heat-shield.model.ts) holds the physics; this file reads the hand and moves the rig.
import * as THREE from 'three';
import type { ShieldRig } from '../../../world/exhibits/rocket/rocket-heat-shield';
import { fittedShot } from '../../arrows';
import { SHIELD } from '../../data/rocket/rocket-heat-shield';
import { alongLine, Hands, onPlane, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { BEST, MATERIAL_IDS, materialOf, ShieldModel, type MaterialId } from './rocket-heat-shield.model';

/** how close to the slot or the capsule a tile must be let go to drop into place, in metres */
const NEAR = 0.3;
const deg = (t: number) => `${t.toFixed(1)} °C`;
const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

interface TileState {
  at: THREE.Vector3;
  turned: number;
  /** where the tile was when it was picked up */
  from: 'rack' | 'slot' | 'seat';
  tag: THREE.Vector3;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as ShieldRig;
  let model = new ShieldModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.75);
  const tiles = Object.fromEntries(MATERIAL_IDS.map((id) => [id, { at: new THREE.Vector3(...rig.rack(id)), turned: 0, from: 'rack', tag: new THREE.Vector3() }])) as unknown as Record<MaterialId, TileState>;
  const planePoint = new THREE.Vector3();
  const front = new THREE.Vector3();
  const along = new THREE.Vector3();
  const blockOrigin = new THREE.Vector3();
  const dialTag = new THREE.Vector3();
  const capsuleTag = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const goal = new THREE.Vector3();
  let held: MaterialId | null = null;
  let running = false;
  /** the hot block: 0 drawn back, 1 against the tile */
  let push = 0;
  let handleHeld = false;
  let grabOffset = 0;
  /** the student has pushed the block on: the test starts as soon as the wall has cooled and the block has arrived */
  let pressOwed = false;
  let burner: ReturnType<SimContext['voice']> | null = null;
  let clock = 0;
  /** a short remark in the hint line, e.g. when the block is pushed with no tile in the slot */
  let remark = '';
  let remarkFor = 0;

  const say = (text: string) => {
    remark = text;
    remarkFor = 4;
  };
  const whereIs = (id: MaterialId): 'rack' | 'slot' | 'seat' => (model.slot === id ? 'slot' : model.fitted === id ? 'seat' : 'rack');
  const near = (id: MaterialId, spot: readonly [number, number, number]) => Math.hypot(tiles[id].at.x - spot[0], tiles[id].at.y - spot[1]) < NEAR;

  const toSlot = (id: MaterialId) => {
    if (model.place(id)) ctx.sound('click');
  };
  const tryPress = () => {
    if (model.heating) return;
    if (model.slot === null) {
      say('Put a tile in the slot first.');
      ctx.sound('wrong');
      return;
    }
    pressOwed = true;
  };
  const fit = (id: MaterialId) => {
    if (!model.fit(id)) return;
    ctx.sound(model.solved ? 'ping' : 'thud');
  };

  const tileHandles: Handle[] = [];
  for (const id of MATERIAL_IDS) {
    const t = tiles[id];
    tileHandles.push(hands.add({
      object: rig.tiles[id],
      hint: id === 'steel',
      enabled: () => !(model.heating && model.slot === id) && !(pressOwed && model.slot === id),
      onGrab() {
        t.from = whereIs(id);
        held = id;
        if (model.slot === id) model.place(null);
        if (model.fitted === id) model.fit(null);
      },
      onDrag(ray) {
        if (!onPlane(ray, planePoint, front, hit)) return;
        rig.toLocal(hit);
        t.at.set(Math.max(-1.45, Math.min(1.3, hit.x)), Math.max(rig.rack(id)[1], Math.min(1.85, hit.y)), rig.slot[2]);
      },
      onRelease() {
        held = null;
        if (near(id, rig.slot)) toSlot(id);
        else if (near(id, rig.seat)) fit(id);
      },
      // a tap sends a tile from the rack to the slot, and from the slot or the capsule back to the rack
      onTap() {
        if (t.from === 'rack') toSlot(id);
        else if (model.slot === id) model.place(null);
        else if (model.fitted === id) model.fit(null);
      },
    }));
  }
  const blockHandle = hands.add({
    object: rig.handle,
    hint: true,
    enabled: () => !model.heating && !pressOwed,
    onGrab(ray) {
      handleHeld = true;
      grabOffset = alongLine(ray, blockOrigin, along) - push * rig.travel;
    },
    onDrag(ray) {
      push = Math.max(0, Math.min(1, (alongLine(ray, blockOrigin, along) - grabOffset) / rig.travel));
    },
    onRelease() {
      handleHeld = false;
      if (push > 0.6) tryPress();
    },
    onTap() {
      tryPress();
    },
  });

  /** A button has done a handle's job: its glowing ring is no longer needed. */
  const used = (handle: Handle) => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      model = new ShieldModel();
      held = null;
      push = 0;
      handleHeld = false;
      pressOwed = false;
      remarkFor = 0;
      for (const id of MATERIAL_IDS) {
        const [x, y, z] = rig.rack(id);
        tiles[id].at.set(x, y, z);
        tiles[id].turned = 0;
        rig.toWorld(x, y + 0.11, z, tiles[id].tag);
      }
      rig.toWorld(...rig.slot, planePoint);
      rig.front(front);
      rig.along(along);
      rig.toWorld(0, rig.slot[1], rig.slot[2], blockOrigin);
      rig.toWorld(...rig.tags.dial, dialTag);
      rig.toWorld(...rig.tags.capsule, capsuleTag);
      burner = ctx.voice('noise', 700);
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      clock += dt;
      remarkFor = Math.max(0, remarkFor - dt);

      /* the hot block: follows the hand, or slides on for a test and back when the clock stops */
      if (!handleHeld) {
        const to = model.heating || pressOwed ? 1 : 0;
        const stepBy = dt * 5;
        push = Math.abs(to - push) <= stepBy || ctx.reducedMotion ? to : push + Math.sign(to - push) * stepBy;
      }
      if (pressOwed) {
        if (model.slot === null) pressOwed = false;
        else if (push >= 1 && model.press()) {
          pressOwed = false;
          ctx.sound('hiss');
        }
      }
      model.step(dt);
      if (model.justFinished) {
        ctx.sound('bell');
        say(`${materialOf(model.justFinished).name}: the cabin wall reached ${deg(model.results.get(model.justFinished)!)} in ${SHIELD.seconds} s. The fan cools it again.`);
      }

      /* the exhibit follows */
      rig.setBlock(push);
      rig.setGlow(model.heating && !ctx.reducedMotion ? 1.25 + 0.2 * Math.sin(clock * 9) : 1);
      rig.setNeedle(model.wall);
      burner?.set(model.heating ? 0.07 : 0);
      const ease = ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 12);
      for (const id of MATERIAL_IDS) {
        const t = tiles[id];
        if (held === id) {
          // in the hand: it turns edge-on as it nears the rig
          t.turned += ((t.at.x > -0.15 ? 1 : 0) - t.turned) * ease;
        } else {
          const where = whereIs(id);
          goal.set(...(where === 'slot' ? rig.slot : where === 'seat' ? rig.seat : rig.rack(id)));
          t.at.lerp(goal, ease);
          t.turned += ((where === 'rack' ? 0 : 1) - t.turned) * ease;
        }
        rig.setTile(id, t.at.x, t.at.y, t.at.z, t.turned);
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return `The ${lower(materialOf(BEST).name)} is the heat shield: the poorest conductor kept the cabin wall coolest.`;
      if (model.heating) return `The hot block holds one face of the tile at ${SHIELD.hot} °C. Watch the cabin wall on the other side.`;
      if (remarkFor > 0) return remark;
      const done = model.results.size;
      const f = model.fitted;
      if (f && !model.results.has(f)) return `You have not tested the ${lower(materialOf(f).name)} yet. Test it before you trust it with the crew.`;
      if (f && f !== model.coolest) return `${materialOf(f).name} let the cabin wall reach ${deg(model.results.get(f)!)}. Another tile did better.`;
      if (f && f !== BEST) return `${materialOf(f).name} is the best so far, but one tile is still untested.`;
      if (model.slot && !model.results.has(model.slot)) return `Now push the hot block against the ${lower(materialOf(model.slot).name)}: slide its handle to the right, or tap it.`;
      if (done === 0) return 'Drag a tile from the rack into the slot, then push the hot block against it by its handle. Or use the buttons.';
      if (done < SHIELD.need) return `Take the tile out and test another: ${SHIELD.need - done} more before you choose.`;
      return 'Now drag the tile that kept the cabin wall coolest onto the capsule.';
    },
    readout(): SimReadout[] {
      const results = MATERIAL_IDS.filter((id) => model.results.has(id)).map((id) => `${materialOf(id).name} ${deg(model.results.get(id)!)}`);
      const f = model.fitted;
      return [
        { label: 'Tile in the slot', value: model.slot ? materialOf(model.slot).name : 'None' },
        { label: 'Hot face of the tile', value: model.heating ? `${SHIELD.hot} °C` : 'Hot block drawn back' },
        { label: 'Cabin wall', value: model.heating ? `${deg(model.wall)} after ${Math.floor(model.time)} s` : deg(model.wall) },
        { label: `Cabin wall after ${SHIELD.seconds} s (model)`, value: results.length ? results.join(', ') : 'No tile tested yet' },
        model.solved
          ? { label: 'Heat shield on the capsule', value: materialOf(BEST).name, tone: 'ok' as const }
          : { label: 'Heat shield on the capsule', value: f ? `${materialOf(f).name}: not settled yet` : `Test ${SHIELD.need} tiles, then choose` },
      ];
    },
    controls(): SimControl[] {
      const busy = model.heating || pressOwed;
      const out: SimControl[] = MATERIAL_IDS.map((id) => ({
        id,
        label: `${materialOf(id).name} into the slot`,
        disabled: busy || model.slot === id,
        run: () => (tileHandles.forEach(used), toSlot(id)),
      }));
      out.push({
        id: 'heat',
        label: model.heating ? `Heating: ${Math.ceil(SHIELD.seconds - model.time)} s left` : 'Push the hot block on',
        disabled: busy || model.slot === null,
        run: () => (used(blockHandle), tryPress()),
      });
      out.push({
        id: 'fit',
        label: model.slot ? `Fit the ${lower(materialOf(model.slot).name)} to the capsule` : 'Fit the tile to the capsule',
        disabled: busy || model.slot === null,
        run: () => model.slot && fit(model.slot),
      });
      return out;
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [{ id: 'wall', position: dialTag, text: deg(model.wall), sub: model.heating ? `${Math.floor(model.time)} s of ${SHIELD.seconds} s` : 'cabin wall' }];
      for (const id of MATERIAL_IDS) if (model.results.has(id)) out.push({ id: `result-${id}`, position: tiles[id].tag, text: deg(model.results.get(id)!), sub: `after ${SHIELD.seconds} s` });
      if (model.fitted) out.push({ id: 'capsule', position: capsuleTag, text: materialOf(model.fitted).name, sub: model.solved ? 'heat shield' : 'on trial' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      burner?.stop();
      burner = null;
      for (const id of MATERIAL_IDS) rig.setTile(id, ...rig.rack(id), 0);
      rig.setBlock(0);
      rig.setGlow(1);
      rig.setNeedle(SHIELD.start);
      rig.setHighlight(false);
    },
  };
}
