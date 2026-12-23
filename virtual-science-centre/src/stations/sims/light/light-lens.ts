// Optical bench station: the student slides the lit arrow and the screen along the rail by hand (or with the
// buttons) until the picture on the screen is sharp, and taps the eye ring to look through the lens. The three
// rays of a ray diagram are drawn live from the top of the arrow. The model (light-lens.model.ts) holds the
// working; this file reads the hand, draws the rays and reports what is seen.
import * as THREE from 'three';
import type { LensRig } from '../../../world/exhibits/light/light-lens';
import { fittedShot } from '../../arrows';
import { alongLine, Hands, type Handle } from '../../hands';
import type { SimContext, SimControl, SimLabel, SimReadout, StationSim } from '../types';
import { afterLens, atLens, blur, describe, FINDS, LENS, LensModel, meetsLens, onScreen, RAYS, zone, type RayName } from './light-lens.model';

/** the rays are drawn no further than this above or below the principal axis, in cm, and no further along it than the rail */
const BAND = LENS.screenHalf;
const END = LENS.max + 2;
const BARS = 20;
const COLOURS: Record<RayName, number> = { parallel: 0xd92b2b, centre: 0x1f6fd6, focal: 0x1c9c4a };
const Z = new THREE.Vector3(0, 0, 1);

const cm = (v: number): string => `${v.toFixed(1)} cm`;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as LensRig;
  const model = new LensModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.1);
  const origin = new THREE.Vector3();
  const along = new THREE.Vector3();
  const tags = { object: new THREE.Vector3(), image: new THREE.Vector3() };
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  const white = new THREE.Color(0xffffff);
  let holder: THREE.Group | null = null;
  let bars: THREE.InstancedMesh | null = null;
  let running = false;
  let drawn = '';
  let offset = 0;
  let count = 0;

  const dropHint = (handle: Handle) => {
    if (!handle.hint) return;
    hands.remove(handle);
    handle.hint = false;
    hands.add(handle);
  };
  const objectHandle = hands.add({
    object: rig.object,
    hint: true,
    onGrab(ray) {
      offset = -model.u * rig.scale - alongLine(ray, origin, along);
    },
    onDrag(ray) {
      model.setObject(-(alongLine(ray, origin, along) + offset) / rig.scale);
    },
  });
  const screenHandle = hands.add({
    object: rig.screen,
    hint: true,
    onGrab(ray) {
      offset = model.s * rig.scale - alongLine(ray, origin, along);
    },
    onDrag(ray) {
      model.setScreen((alongLine(ray, origin, along) + offset) / rig.scale);
    },
  });
  const look = () => {
    model.view = model.view === 'screen' ? 'eye' : 'screen';
    ctx.sound('click');
  };
  const eyeHandle = hands.add({ object: rig.eye, onTap: look });

  /** a point of the ray diagram (cm along the axis, cm above it) in the exhibit's own space */
  const at = (x: number, y: number, out: THREE.Vector3): THREE.Vector3 => out.set(x * rig.scale, rig.axisY + y * rig.scale, 0);

  /** one straight piece of a ray, cut off where it leaves the band the rays are drawn in */
  const bar = (x0: number, y0: number, x1: number, y1: number, colour: number, thick: number, pale = 0): void => {
    if (!bars || count >= BARS) return;
    let t0 = 0;
    let t1 = 1;
    const dy = y1 - y0;
    if (Math.abs(dy) > 1e-9) {
      const a = (-BAND - y0) / dy;
      const b = (BAND - y0) / dy;
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    } else if (Math.abs(y0) > BAND) return;
    if (t1 - t0 < 1e-6) return;
    const ax = x0 + (x1 - x0) * t0;
    const ay = y0 + dy * t0;
    const bx = x0 + (x1 - x0) * t1;
    const by = y0 + dy * t1;
    const len = Math.hypot(bx - ax, by - ay) * rig.scale;
    q.setFromAxisAngle(Z, Math.atan2(by - ay, bx - ax));
    m.compose(at((ax + bx) / 2, (ay + by) / 2, p), q, s.set(Math.max(len, 1e-4), thick, thick));
    bars.setMatrixAt(count, m);
    bars.setColorAt(count, c.setHex(colour).lerp(white, pale));
    count++;
  };

  /** Draw the principal axis, the three rays from the top of the object, and the image where they meet. */
  const draw = (): void => {
    if (!bars) return;
    const { u } = model;
    const h = LENS.objectHeight;
    const v = model.v;
    const stop = model.view === 'screen' ? model.s : END;
    count = 0;
    bar(-END, 0, END, 0, 0x3a434f, 0.004);
    for (const ray of RAYS) {
      if (!meetsLens(ray, u)) continue;
      const y = atLens(ray, u);
      // inside F, the third ray travels as if it had come from F: that part is drawn pale
      if (ray === 'focal' && u < LENS.f) bar(-LENS.f, 0, -u, h, COLOURS[ray], 0.005, 0.35);
      bar(-u, h, 0, y, COLOURS[ray], 0.009);
      bar(0, y, stop, afterLens(ray, stop, u), COLOURS[ray], 0.009);
      // the refracted rays spread apart: followed backwards, as virtual rays, they meet at the virtual image
      if (u < LENS.f) bar(0, y, v, afterLens(ray, v, u), COLOURS[ray], 0.005, 0.35);
    }
    // the image: where the rays meet
    if (Number.isFinite(v) && Math.abs(v) <= END) bar(v, 0, v, afterLens('centre', v, u), 0xb8791a, v > 0 ? 0.014 : 0.012, v > 0 ? 0 : 0.25);
    bars.count = count;
    bars.instanceMatrix.needsUpdate = true;
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;

    rig.setObject(u);
    rig.setScreen(model.s);
    rig.showScreen(model.view === 'screen');
    rig.setEye(model.view === 'eye');
    if (model.view === 'screen') rig.draw({ view: 'screen', height: onScreen(u, model.s), blur: model.sharp ? 0 : blur(u, model.s), clear: true });
    else rig.draw({ view: 'eye', height: u < LENS.f ? atLens('focal', u) : 0, blur: 0, clear: u < LENS.f });
  };

  const move = (what: 'object' | 'screen', way: 1 | -1) => {
    dropHint(what === 'object' ? objectHandle : screenHandle);
    model.nudge(what, way);
    ctx.sound('tick');
  };
  const screenText = (): string => {
    if (model.view === 'eye') return 'Lifted off: looking through the lens';
    const where = `${cm(model.s)} from the lens`;
    if (model.sharp) return `${where}: sharp image, ${cm(Math.abs(afterLens('centre', model.v, model.u)))} tall`;
    return `${where}: blurred`;
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      origin.set(0, rig.axisY, 0).applyMatrix4(rig.root.matrixWorld);
      along.set(1, 0, 0).transformDirection(rig.root.matrixWorld);
      // the rays: thin bars in the exhibit's own space, made here and freed in stop()
      holder = new THREE.Group();
      rig.root.getWorldPosition(holder.position);
      rig.root.getWorldQuaternion(holder.quaternion);
      bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fog: false }), BARS);
      bars.frustumCulled = false;
      bars.renderOrder = 5;
      holder.add(bars);
      ctx.world.dynamic.add(holder);
      drawn = '';
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      const found = model.step(dt);
      if (found) ctx.sound('ping');
      const now = `${model.u},${model.s},${model.view}`;
      if (now !== drawn) {
        drawn = now;
        draw();
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Beyond 2F the image is diminished. Between F and 2F it is magnified. Inside F no real image forms: the lens is a magnifying glass.';
      if (model.view === 'eye') {
        if (model.magnifier) return 'An upright, magnified image: a magnifying glass. It is virtual, so it cannot be caught on a screen.';
        return 'From here the lens is not working as a magnifying glass. With the arrow beyond F the image is real and inverted, and you catch it on the screen. Slide the lit arrow closer to the lens than F, or put the screen back.';
      }
      if (model.u <= LENS.f) return 'This close, no place on the rail gives a sharp picture: the refracted rays no longer come together. Tap the eye ring at the end of the rail to look through the lens.';
      if (model.offRail) return 'The rays meet beyond the end of the rail. Slide the lit arrow a little further from the lens.';
      if (model.sharp) {
        const next = FINDS.find((k) => !model.found[k]);
        const todo = next === 'diminished' ? 'Now slide the arrow out beyond 2F and find the picture again.' : next === 'magnified' ? 'Now slide the arrow in between F and 2F and find the picture again.' : 'Now slide the arrow closer to the lens than F.';
        return `Sharp: the three rays meet on the screen. ${todo}`;
      }
      return 'Drag the lit arrow and the screen along the rail, or use the buttons. The picture is sharp where the three rays meet. The monitor shows the face of the screen.';
    },
    readout(): SimReadout[] {
      const got = FINDS.filter((k) => model.found[k]).length;
      return [
        { label: 'Object', value: `${cm(model.u)} from the lens, ${zone(model.u)}` },
        { label: 'Screen', value: screenText() },
        model.solved ? { label: 'Found', value: 'All three pictures', tone: 'ok' as const } : { label: 'Found', value: `${got} of 3 pictures` },
      ];
    },
    controls(): SimControl[] {
      const eye = model.view === 'eye';
      return [
        { id: 'object-in', label: 'Object 5 cm closer', disabled: model.u <= LENS.min, run: () => move('object', -1) },
        { id: 'object-out', label: 'Object 5 cm further', disabled: model.u >= LENS.max, run: () => move('object', 1) },
        { id: 'screen-in', label: 'Screen 5 cm closer', disabled: eye || model.s <= LENS.min, run: () => move('screen', -1) },
        { id: 'screen-out', label: 'Screen 5 cm further', disabled: eye || model.s >= LENS.max, run: () => move('screen', 1) },
        { id: 'eye', label: eye ? 'Put the screen back' : 'Look through the lens', run: () => (dropHint(eyeHandle), look()) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const { u } = model;
      const v = model.v;
      const kind = describe(u);
      // the names stand clear of the rays: the object's below the principal axis, a real image's above it (the
      // rays meet below), a virtual image's above its tip
      const out: SimLabel[] = [{ id: 'object', position: at(-u, -6, tags.object).applyMatrix4(rig.root.matrixWorld), text: 'Object' }];
      if (kind && Math.abs(v) <= LENS.max + 1) {
        const tip = afterLens('centre', v, u);
        at(v, v > 0 ? 1.5 : Math.min(BAND, tip) + 1.5, tags.image).applyMatrix4(rig.root.matrixWorld);
        if (v > 0) out.push({ id: 'image', position: tags.image, text: model.sharp ? 'Image' : 'The rays meet here', sub: `${kind.nature}, ${kind.way}, ${kind.size}` });
        else out.push({ id: 'image', position: tags.image, text: 'Virtual image', sub: `${kind.way}, ${kind.size}` });
      }
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      if (bars) {
        bars.geometry.dispose();
        (bars.material as THREE.Material).dispose();
        bars.dispose();
        bars = null;
      }
      holder?.removeFromParent();
      holder = null;
      rig.setObject(LENS.startObject);
      rig.setScreen(LENS.startScreen);
      rig.showScreen(true);
      rig.setEye(false);
      rig.draw({ view: 'screen', height: onScreen(LENS.startObject, LENS.startScreen), blur: blur(LENS.startObject, LENS.startScreen), clear: true });
      rig.setHighlight(false);
    },
  };
}
