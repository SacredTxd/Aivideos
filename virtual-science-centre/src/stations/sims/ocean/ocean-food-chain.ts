// Deep sea food chain station: the student lifts picture tiles off the ledge (drag with the mouse or a
// finger) and sets them in the spaces of the wall board, first the chain from the sunlit surface to the deep
// sea floor, then the chain at a hot vent. A tap on a tile sets it in the next empty space, or takes it back.
// The model (ocean-food-chain.model.ts) holds the chains and the energy figures; this file reads the hands
// and moves the tiles. Everything is handled directly, so there is no slider. The three buttons pick a tile,
// set it down and take one back, for anyone who cannot drag.
import * as THREE from 'three';
import { clamp, damp } from '../../../core/math';
import type { FoodChainRig } from '../../../world/exhibits/ocean/ocean-food-chain';
import { fittedShot } from '../../arrows';
import { FOOD } from '../../data/ocean/ocean-food-chain';
import { Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { CHAINS, FoodChainModel, NAMES, TRAY, chainOf, pyramid, spaced, type ChainId, type Organism } from './ocean-food-chain.model';

const Zn = new THREE.Vector3(0, 0, 1);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FoodChainRig;
  const model = new FoodChainModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.36);
  /** seconds until a full row is checked, or -1 */
  let checkIn = -1;
  /** bars of the energy pyramid built so far, and seconds until the next one */
  let bars = 0;
  let barIn = 0;
  let shown = -1;
  /** the tile in the hand, and the tile the buttons act on */
  let held: Organism | null = null;
  let cursor: Organism | null = model.waiting[0] ?? null;
  let buttons = false;

  /* ---------- the pointer's ray in the exhibit's own space ---------- */
  const inverse = new THREE.Matrix4();
  const local = new THREE.Ray();
  const hit = new THREE.Vector3();
  const toLocal = (ray: THREE.Ray): THREE.Ray => {
    rig.root.updateWorldMatrix(true, false);
    return local.copy(ray).applyMatrix4(inverse.copy(rig.root.matrixWorld).invert());
  };
  const carryPlane = new THREE.Vector3(0, 0, rig.carry.z);
  const heldAt = new THREE.Vector3();
  const want = new THREE.Vector3();

  const afterPlacing = () => {
    ctx.sound('thud');
    if (model.full) checkIn = 0.7;
  };
  const toggle = (o: Organism) => {
    if (model.slotOf(o) >= 0) {
      model.takeBack(o);
      checkIn = -1;
      ctx.sound('click');
    } else if (model.place(o) >= 0) afterPlacing();
    cursor = model.waiting[0] ?? null;
  };
  for (const o of TRAY) {
    hands.add({
      object: rig.tiles[o],
      hint: o === CHAINS.deep[0],
      enabled: () => model.usable(o),
      onDrag(ray) {
        const p = onPlane(toLocal(ray), carryPlane, Zn, hit);
        if (!p) return;
        held = o;
        heldAt.set(clamp(p.x, rig.carry.minX, rig.carry.maxX), clamp(p.y, rig.carry.minY, rig.carry.maxY), rig.carry.z);
      },
      onRelease() {
        if (held !== o) return;
        held = null;
        // let go over a space of its row and it goes in; anywhere else it goes back to the ledge
        const row = rig.slots[chainOf(o)];
        const placed = model.placed[chainOf(o)];
        let best = -1;
        let near = 0.3;
        row.forEach((s, i) => {
          const d = Math.hypot(heldAt.x - s.x, heldAt.y - s.y);
          if (d < near && (placed[i] === null || placed[i] === o)) {
            near = d;
            best = i;
          }
        });
        checkIn = -1;
        if (best >= 0 && model.place(o, best) >= 0) afterPlacing();
        else {
          model.takeBack(o);
          ctx.sound('click');
        }
        cursor = model.waiting[0] ?? null;
      },
      onTap: () => toggle(o),
    });
  }

  /** the last tile set down in the row being built */
  const lastPlaced = (): Organism | null => {
    const chain = model.chain;
    if (!chain) return null;
    const row = model.placed[chain];
    for (let i = row.length - 1; i >= 0; i--) if (row[i]) return row[i];
    return null;
  };
  const redraw = () => {
    if (shown === bars) return;
    shown = bars;
    rig.draw({ bars });
  };
  const chainText = (chain: ChainId): string =>
    pyramid(chain)
      .map((l, k) => `${k === 0 ? NAMES[l.organism] : NAMES[l.organism].toLowerCase()} ${spaced(l.energy)}`)
      .join(' → ');

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      // every tile back on the ledge, whatever the last visit left on the board
      for (const o of TRAY) {
        rig.tiles[o].position.copy(rig.tray[o]);
        rig.setLit(o, chainOf(o) === 'deep');
      }
      rig.setRight('deep', false);
      rig.setRight('vent', false);
      rig.draw({ bars: 0 });
      hands.start();
    },
    update(dt) {
      if (checkIn >= 0) {
        checkIn -= dt;
        if (checkIn < 0) {
          const chain = model.chain;
          const result = model.check();
          if (result === 'right' && chain) {
            ctx.sound('right');
            rig.setRight(chain, true);
            // the vent chain's tiles can be handled once the first chain is built
            if (chain === 'deep') for (const o of CHAINS.vent) rig.setLit(o, true);
            barIn = 0.5;
          } else if (result === 'wrong') ctx.sound('wrong');
          cursor = model.waiting[0] ?? null;
        }
      }
      // the pyramid builds a bar at a time, from the producers up
      if (model.right('deep') && bars < FOOD.levels.deep.length) {
        barIn -= dt;
        if (barIn <= 0) {
          bars++;
          barIn = 0.55;
          ctx.sound('ping');
        }
      }
      redraw();
      // each tile slides to where it belongs: the hand, its space on the board, or the ledge
      const k = damp(16, dt);
      for (const o of TRAY) {
        const slot = model.slotOf(o);
        if (held === o) want.copy(heldAt);
        else if (slot >= 0) want.copy(rig.slots[chainOf(o)][slot]);
        else {
          want.copy(rig.tray[o]);
          // the tile the buttons will set down stands a little proud of the others
          if (buttons && cursor === o) want.set(want.x, want.y + 0.05, want.z + 0.06);
        }
        rig.tiles[o].position.lerp(want, k);
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      return 'Drag a tile into a space on the board, or tap it to set it in the next empty space.';
    },
    readout() {
      const o = held ?? (buttons ? cursor : null);
      const task = model.message ? model.message : 'Build the chain from the sunlit surface down to the dark sea floor.';
      // three tiles only: the panel must leave the board in view
      return [
        { label: 'Tile in hand', value: o ? `${NAMES[o]}: ${FOOD.organisms[o].does.join(' ')}` : 'None. Lift a tile off the ledge.' },
        { label: 'Energy passed on', value: model.right('deep') ? `${chainText('deep')} units of energy` : 'Build the chain to see' },
        { label: 'Your task', value: task, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls() {
      const waiting = model.waiting;
      const busy = checkIn >= 0;
      return [
        {
          id: 'next',
          label: 'Next tile',
          disabled: waiting.length < 2 || busy,
          run: () => {
            buttons = true;
            const list = model.waiting;
            if (list.length === 0) return;
            cursor = list[(list.indexOf(cursor as Organism) + 1) % list.length];
            ctx.sound('tick');
          },
        },
        {
          id: 'place',
          label: 'Set it on the board',
          disabled: waiting.length === 0 || busy,
          run: () => {
            buttons = true;
            const list = model.waiting;
            if (list.length === 0) return;
            const o = cursor && list.includes(cursor) ? cursor : list[0];
            if (model.place(o) >= 0) afterPlacing();
            cursor = model.waiting[0] ?? null;
          },
        },
        {
          id: 'back',
          label: 'Take one back',
          disabled: lastPlaced() === null || busy,
          run: () => {
            buttons = true;
            const o = lastPlaced();
            if (!o) return;
            model.takeBack(o);
            checkIn = -1;
            cursor = o;
            ctx.sound('click');
          },
        },
      ];
    },
    labels(): SimLabel[] {
      // the tiles carry their own names, so nothing needs a tag
      return [];
    },
    stop() {
      hands.dispose();
      // a finished board stays up while the explanation is read; the next visit clears it
      if (model.solved) return;
      for (const o of TRAY) {
        rig.tiles[o].position.copy(rig.tray[o]);
        rig.setLit(o, chainOf(o) === 'deep');
      }
      rig.setRight('deep', false);
      rig.setRight('vent', false);
      rig.draw({ bars: 0 });
    },
  };
}
