// Electromagnetic spectrum station: the student carries a thermometer with a blackened bulb along a band of
// colours and on past its red end, where the reading is highest although no light is seen (infrared); carries
// a fluorescent card past the violet end, where it glows (ultraviolet); and then lifts seven objects from a
// shelf and hangs each on the part of the spectrum that it uses. A wrong hook refuses the object and says why.
// The model (light-spectrum.model.ts) holds the working; its thermometer readings are a model.
import * as THREE from 'three';
import type { SpectrumRig } from '../../../world/exhibits/light/light-spectrum';
import { fittedShot } from '../../arrows';
import { Hands, onPlane, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { COLOURS, GLOW, PARTS, STRIP, SpectrumModel, THINGS, colourAt, partIndex, placeOf, zoneOf } from './light-spectrum.model';

/** how far under its hook an object is held before it is hung, in m */
const UNDER = 0.07;
/** an object let go within this far below its hanging height is tried on the hook above it, in m */
const NEAR = 0.14;
/** the light from the prism to the screen, and the glow round the card: how many corners the mesh has */
const FAN = COLOURS.length * 2 * 3;
const HALO = 4 * 3;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SpectrumRig;
  const model = new SpectrumModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.62);
  const inv = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const tags = { thermometer: new THREE.Vector3(), card: new THREE.Vector3(), held: new THREE.Vector3() };
  /** where each object is now, and where it is going (its base, in the exhibit's own space) */
  const at = THINGS.map((_, k) => new THREE.Vector3(...rig.shelfAt(k)));
  const to = THINGS.map((_, k) => new THREE.Vector3(...rig.shelfAt(k)));
  let dragging: number | null = null;
  let running = false;
  let drawn = '';
  let chart = '';
  /** a line that answers the last thing the student did, and how long it stays */
  let said = '';
  let saidFor = 0;
  /** the light from the prism and the card's glow: made when the station starts */
  let lights: THREE.Mesh | null = null;

  const say = (text: string, seconds = 10): void => {
    said = text;
    saidFor = seconds;
  };
  /** a button has done a handle's job: its glowing ring is no longer needed */
  const used = (handle: Handle): void => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };

  /** the pointer's place on an upright plane that faces the visitor, z from the exhibit's middle, in the exhibit's own space */
  const onUpright = (ray: THREE.Ray, z: number): THREE.Vector3 | null => {
    point.set(0, 0, z).applyMatrix4(rig.root.matrixWorld);
    return onPlane(ray, point, normal, hit)?.applyMatrix4(inv) ?? null;
  };

  /** what trying an object on a part of the chart did */
  const tried = (thing: number, part: number, result: 'right' | 'wrong' | 'nothing'): void => {
    if (result === 'right') {
      ctx.sound('right');
      say(THINGS[thing].right, 12);
    } else if (result === 'wrong') {
      ctx.sound('wrong');
      say(`Not there: a ${THINGS[thing].name.toLowerCase()} does not use ${PARTS[part].inText}. ${THINGS[thing].clue}`, 14);
    }
  };

  let grab = 0;
  const thermometerHandle = hands.add({
    object: rig.grips.thermometer,
    hint: true,
    onGrab(ray) {
      const p = onUpright(ray, rig.planes.thermometer);
      grab = p ? p.x - (rig.screen.x0 + model.thermometer) : 0;
    },
    onDrag(ray) {
      const p = onUpright(ray, rig.planes.thermometer);
      if (p) model.carryThermometer(p.x - grab - rig.screen.x0);
    },
  });
  const cardHandle = hands.add({
    object: rig.grips.card,
    hint: true,
    onGrab(ray) {
      const p = onUpright(ray, rig.planes.card);
      grab = p ? p.x - (rig.screen.x0 + model.card) : 0;
    },
    onDrag(ray) {
      const p = onUpright(ray, rig.planes.card);
      if (p) model.carryCard(p.x - grab - rig.screen.x0);
    },
  });
  const lead = new THREE.Vector2();
  const thingHandles = THINGS.map((_, k) =>
    hands.add({
      object: rig.grips.things[k],
      hint: true,
      enabled: () => !model.hung[k],
      onGrab(ray) {
        if (!model.lift(k)) return;
        dragging = k;
        // the object comes forward off the shelf into the plane of the hooks, and keeps its place under the hand
        const p = onUpright(ray, rig.planes.hang);
        if (p) lead.set(at[k].x - p.x, at[k].y - p.y);
        else lead.set(0, 0);
        ctx.sound('click');
      },
      onDrag(ray) {
        if (dragging !== k) return;
        const p = onUpright(ray, rig.planes.hang);
        if (!p) return;
        const top = rig.hookAt(k, 0)[1];
        at[k].set(Math.max(-rig.reach.side, Math.min(rig.reach.side, p.x + lead.x)), Math.max(rig.reach.low, Math.min(top, p.y + lead.y)), rig.planes.hang);
        to[k].copy(at[k]);
      },
      onRelease() {
        if (dragging !== k) return;
        dragging = null;
        // let go high enough under a part of the chart, the object is tried on that hook; anywhere else it goes back to the shelf
        const part = rig.partAt(at[k].x);
        if (part !== null && at[k].y >= rig.hookAt(k, part)[1] - NEAR) {
          const result = model.hang(part);
          tried(k, part, result);
          if (result !== 'right') model.putBack();
        } else model.putBack();
      },
    }),
  );

  /** where each object belongs now: on its hook, under the hook the hand is at, or on the shelf */
  const aim = (): void => {
    THINGS.forEach((thing, k) => {
      if (dragging === k) return;
      if (model.hung[k]) to[k].set(...rig.hookAt(k, partIndex(thing.part)));
      else if (model.held === k) {
        const [x, y, z] = rig.hookAt(k, model.hook);
        to[k].set(x, y - UNDER, z);
      } else to[k].set(...rig.shelfAt(k));
    });
  };

  /* ---- the light from the prism, and the glow of the card ---- */
  const shade = new THREE.Color();
  const makeLights = (): THREE.Mesh => {
    const positions = new Float32Array((FAN + HALO) * 3);
    const colours = new Float32Array((FAN + HALO) * 3);
    const [px, py, pz] = rig.prism;
    const slice = (STRIP.violet - STRIP.red) / COLOURS.length;
    let n = 0;
    const corner = (x: number, y: number, z: number, c: THREE.Color, level: number): void => {
      positions.set([x, y, z], n * 3);
      colours.set([c.r * level, c.g * level, c.b * level], n * 3);
      n++;
    };
    // each colour leaves the prism as a thin wedge that ends on its part of the band: its upper and lower faces
    for (let k = 0; k < COLOURS.length; k++) {
      const x0 = rig.screen.x0 + STRIP.red + slice * k;
      rig.bandColour(STRIP.red + slice * (k + 0.5), shade);
      for (const edge of [0.36, -0.36]) {
        const y = rig.screen.y + rig.screen.height * edge;
        corner(px, py, pz, shade, 0.34);
        corner(x0, y, rig.screen.z + 0.004, shade, 0.2);
        corner(x0 + slice, y, rig.screen.z + 0.004, shade, 0.2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(rig.root.matrixWorld);
    return mesh;
  };
  const GLOWING = new THREE.Color(0x7dff9a);
  /** the glow round the card: brightest at its middle, fading to nothing at the corners */
  const halo = (): void => {
    if (!lights) return;
    const positions = lights.geometry.attributes.position as THREE.BufferAttribute;
    const colours = lights.geometry.attributes.color as THREE.BufferAttribute;
    const x = rig.screen.x0 + model.card;
    const y = rig.screen.y + 0.02;
    const z = rig.planes.card + 0.012;
    const level = 0.55 * model.glow;
    const corners: Array<[number, number]> = [[-0.13, -0.15], [0.13, -0.15], [0.13, 0.15], [-0.13, 0.15]];
    for (let k = 0; k < 4; k++) {
      const a = corners[k];
      const b = corners[(k + 1) % 4];
      const i = FAN + k * 3;
      positions.setXYZ(i, x, y, z);
      positions.setXYZ(i + 1, x + a[0], y + a[1], z);
      positions.setXYZ(i + 2, x + b[0], y + b[1], z);
      colours.setXYZ(i, GLOWING.r * level, GLOWING.g * level, GLOWING.b * level);
      colours.setXYZ(i + 1, 0, 0, 0);
      colours.setXYZ(i + 2, 0, 0, 0);
    }
    positions.needsUpdate = true;
    colours.needsUpdate = true;
  };

  const cardSays = (): string => {
    if (model.glow >= GLOW.enough) return 'Glowing, past the violet end, where no light is seen';
    if (model.glow > 0) return 'A faint glow, at the very end of the violet';
    if (zoneOf(model.card) === 'band') return `Lit ${colourAt(model.card)} by the band, not glowing`;
    return 'Not glowing, past the red end';
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      inv.copy(rig.root.matrixWorld).invert();
      normal.set(0, 0, 1).transformDirection(rig.root.matrixWorld);
      drawn = '';
      chart = '';
      lights = makeLights();
      ctx.world.dynamic.add(lights);
      hands.start();
    },
    update(dt) {
      const before = { infrared: model.infrared, ultraviolet: model.ultraviolet };
      model.step(dt);
      if (model.infrared && !before.infrared) {
        ctx.sound('find');
        say('This is the highest reading, and it is past the red end, where you see no light. Radiation that you cannot see arrives here and heats the bulb: infrared.', 12);
      }
      if (model.ultraviolet && !before.ultraviolet) {
        ctx.sound('find');
        say('The card glows here, past the violet end, where you see no light. Ultraviolet arrives here: the card absorbs it and gives out light that you can see.', 12);
      }
      saidFor = Math.max(0, saidFor - dt);
      // the objects glide to where they belong
      aim();
      const k = ctx.reducedMotion ? 1 : 1 - Math.exp(-dt * 12);
      THINGS.forEach((_, i) => {
        if (at[i].distanceToSquared(to[i]) < 1e-8) {
          if (!at[i].equals(to[i])) {
            at[i].copy(to[i]);
            rig.place(i, at[i].x, at[i].y, at[i].z);
          }
          return;
        }
        if (dragging !== i) at[i].lerp(to[i], k);
        rig.place(i, at[i].x, at[i].y, at[i].z);
      });
      const now = `${model.thermometer},${model.reading},${model.card}`;
      if (now !== drawn) {
        drawn = now;
        rig.setThermometer(model.thermometer, model.warmth);
        rig.setCard(model.card, model.glow);
        halo();
      }
      const print = model.hung.join();
      if (print !== chart) {
        chart = print;
        rig.draw(PARTS.map((part) => THINGS.some((thing, i) => thing.part === part.id && model.hung[i])));
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'The band of colours is only the part of the spectrum that the eye can see. Infrared lies past the red and ultraviolet past the violet, and every part of the spectrum has its uses.';
      if (saidFor > 0 && said) return said;
      if (!model.infrared) {
        if (zoneOf(model.thermometer) === 'past-red') return 'The thermometer is past the red end now. Give its reading time to settle, and try a little further along and a little nearer too: where is the reading highest?';
        return 'Take hold of the thermometer and carry it slowly along the band of colours, from the violet towards the red. Watch its reading rise. Then carry it on, past the end of the red.';
      }
      if (!model.ultraviolet) return 'Now take the fluorescent card. Carry it along the band and on past the violet end, and watch the card.';
      if (model.held !== null) return `You are holding the ${THINGS[model.held].name.toLowerCase()}. Which part of the spectrum does it use? Hang it on the hook under that part.`;
      return 'Now lift each object from the shelf and hang it on the hook under the part of the spectrum that it uses.';
    },
    readout(): SimReadout[] {
      const found = `Infrared: ${model.infrared ? 'found' : 'not yet'}. Ultraviolet: ${model.ultraviolet ? 'found' : 'not yet'}. Uses hung: ${model.count} of ${THINGS.length}`;
      return [
        { label: 'Thermometer', value: `${model.reading.toFixed(1)} °C, ${placeOf(model.thermometer)}` },
        { label: 'Fluorescent card', value: cardSays() },
        model.solved ? { label: 'Found', value: found, tone: 'ok' as const } : { label: 'Found', value: found },
      ];
    },
    controls(): SimControl[] {
      const carry = (handle: Handle, move: () => void) => () => {
        used(handle);
        move();
      };
      const none = model.held === null;
      return [
        { id: 'thermoL', label: 'Thermometer left', disabled: model.thermometer <= 0, run: carry(thermometerHandle, () => model.carryThermometer(model.thermometer - STRIP.button)) },
        { id: 'thermoR', label: 'Thermometer right', disabled: model.thermometer >= STRIP.length, run: carry(thermometerHandle, () => model.carryThermometer(model.thermometer + STRIP.button)) },
        { id: 'cardL', label: 'Card left', disabled: model.card <= 0, run: carry(cardHandle, () => model.carryCard(model.card - STRIP.button)) },
        { id: 'cardR', label: 'Card right', disabled: model.card >= STRIP.length, run: carry(cardHandle, () => model.carryCard(model.card + STRIP.button)) },
        {
          id: 'take',
          label: 'Next object',
          disabled: model.count === THINGS.length,
          run: () => {
            for (const handle of thingHandles) used(handle);
            if (model.take() !== null) ctx.sound('click');
            said = '';
          },
        },
        { id: 'hookL', label: 'Hook left', disabled: none || model.hook <= 0, run: () => model.aim(-1) },
        { id: 'hookR', label: 'Hook right', disabled: none || model.hook >= PARTS.length - 1, run: () => model.aim(1) },
        {
          id: 'hang',
          label: 'Hang it here',
          disabled: none,
          run: () => {
            const thing = model.held;
            if (thing !== null) tried(thing, model.hook, model.hang());
          },
        },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const world = rig.root.matrixWorld;
      const out: SimLabel[] = [
        { id: 'thermometer', position: tags.thermometer.set(rig.screen.x0 + model.thermometer, rig.screen.y + 0.31, rig.planes.thermometer).applyMatrix4(world), text: `${model.reading.toFixed(1)} °C`, sub: 'thermometer' },
        { id: 'card', position: tags.card.set(rig.screen.x0 + model.card, rig.screen.y - 0.19, rig.planes.card + 0.06).applyMatrix4(world), text: model.glow >= GLOW.enough ? 'glowing' : 'not glowing', sub: 'fluorescent card' },
      ];
      const held = dragging ?? model.held;
      if (held !== null) out.push({ id: 'held', position: tags.held.set(at[held].x, at[held].y - 0.06, at[held].z + 0.05).applyMatrix4(world), text: THINGS[held].name });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      if (lights) {
        ctx.world.dynamic.remove(lights);
        lights.geometry.dispose();
        (lights.material as THREE.Material).dispose();
        lights = null;
      }
      THINGS.forEach((_, k) => rig.place(k, ...rig.shelfAt(k)));
      rig.setThermometer(STRIP.thermometer, 25);
      rig.setCard(STRIP.card, 0);
      rig.draw(PARTS.map(() => false));
    },
  };
}
