// The telescope station. The student takes hold of the tube and swings it over the real sky of the hour until each of
// three stars stands in the ring: a cool red one, a hot blue one and one that is close to us. The lines of its
// constellation then light up. After that the mount is locked and a hand wheel runs the sky on by two hours, which
// shows how fast it turns. The buttons do the same. The model (camp-stargazing.model.ts) works the places.
import * as THREE from 'three';
import { glowTex } from '../../../core/textures';
import { clockText } from '../../../game/clock';
import { figures, Follow, halo } from '../../../world/camp/glow';
import { constellationLines, skyPath, skyRing, turned, type SkyMesh } from '../../../world/camp/skylines';
import { skyTurn, starAt } from '../../../world/daylight';
import { skyward, type StargazingRig } from '../../../world/exhibits/camp/camp-stargazing';
import { Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { apart, english, HOURS, latin, StargazingModel, wind, type StarId, type Target } from './camp-stargazing.model';

/** "3600 K", "12 000 K", kept on one line */
const kelvins = (t: Target): string => `${figures(t.kelvin)}\u00a0K`;
/** degrees the tube swings for a drag of one screen height */
const GAIN = 78;
const TINT = { 'orange-red': 0xff7a3c, 'blue-white': 0x8fb8ff, white: 0xf4f7ff } as const;
/** seconds without a find before a small arrow on the ring shows the way */
const LOST = 14;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as StargazingRig;
  const model = new StargazingModel(rig.clock());
  const hands = new Hands(ctx, ctx.world.dynamic);
  const follow = new Follow(ctx.camera, ctx.shot, 0);
  const layer = ctx.world.dynamic;

  let running = false;
  let note = '';
  let noteFor = 0;
  /** seconds since the last star was found, and since the ring has held the next one */
  let searching = 0;
  let steady = 0;
  /** a button swings the tube to the star, or turns the wheel by some hours */
  let auto: { to: Target } | { hours: number } | null = null;
  let sky: THREE.Object3D | null = null;
  let ring: (SkyMesh & { arrow: THREE.Mesh }) | null = null;
  let path: ReturnType<typeof skyPath> | null = null;
  let map: THREE.Texture | null = null;
  const lines: { mesh: SkyMesh; star: Target; glow: THREE.Sprite }[] = [];
  const turn = new THREE.Matrix4();
  const v = new THREE.Vector3();

  const take = () => {
    const t = model.take();
    if (!t) return;
    ctx.sound('find');
    searching = steady = 0;
    auto = null;
    const mesh = constellationLines([t.constellation]);
    const glow = halo(TINT[t.colour], map!);
    glow.scale.setScalar(22);
    layer.add(mesh.mesh, glow);
    lines.push({ mesh, star: t, glow });
    note = found(t);
    noteFor = 6;
    if (!model.next) {
      path = skyPath(Array.from({ length: 41 }, (_, i) => starAt(t.ra, t.dec, model.start + (i / 40) * HOURS * 60)), 0xffd98a);
      layer.add(path.mesh);
    }
  };
  const found = (t: Target): string => {
    const k = `about ${kelvins(t)}`;
    const [name, meaning] = [latin(t.constellation), english(t.constellation)];
    const where = `${t.name} is in ${name}${name === meaning ? '' : `, the ${meaning}`}.`;
    if (t.colour === 'orange-red') return `${where} It glows orange-red: its surface is ${k}, cool for a star.`;
    if (t.colour === 'blue-white') return `${where} It glows blue-white: its surface is ${k}, far hotter than the red star.`;
    return `${where} It is only ${t.lightYears} light years away, one of our near neighbours.`;
  };
  const turnWheel = (hours: number) => {
    const was = model.solved;
    const half = Math.floor(model.hours * 2);
    model.turnWheel(hours);
    if (Math.floor(model.hours * 2) !== half) ctx.sound('tick');
    if (model.solved && !was) {
      ctx.sound('right');
      auto = null;
    }
  };

  /* ---- the hands: the tube follows the pointer's move over the screen, for the eye moves with the tube ---- */
  const at = { x: 0, y: 0 };
  const onScreen = (ray: THREE.Ray): { x: number; y: number } => {
    v.copy(ray.direction).transformDirection(ctx.camera.matrixWorldInverse);
    const f = 2 * Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov / 2));
    return { x: v.x / -v.z / f, y: v.y / -v.z / f };
  };
  hands.add({
    object: rig.grips.tube,
    enabled: () => !!model.next && auto === null,
    onGrab: (ray) => Object.assign(at, onScreen(ray)),
    onDrag(ray) {
      const p = onScreen(ray);
      // level swings cover more ground on the sky the higher the tube points, so the hand turns it faster there
      model.swing(((p.x - at.x) * GAIN) / Math.max(0.35, Math.cos(THREE.MathUtils.degToRad(model.aim.altitude))), (p.y - at.y) * GAIN);
      Object.assign(at, p);
    },
    onRelease: () => model.inRing && take(),
  });
  let wheel: Turner | null = null;
  hands.add({
    object: rig.grips.wheel,
    hint: true,
    enabled: () => !model.next && !model.solved && auto === null,
    onGrab(ray) {
      const w = rig.wheel();
      wheel = new Turner(w.centre, w.axis, w.zero);
      wheel.grab(ray);
    },
    onDrag: (ray) => wheel && turnWheel(-wheel.drag(ray) / (Math.PI * 2)),
  });

  const where = (t: Target): string => {
    const p = model.where(t);
    return `${wind(p.azimuth)}, ${Math.round(p.altitude)}° up`;
  };
  /** how to know the star when it is in sight */
  const clue: Record<StarId, string> = {
    Betelgeuse: 'Three stars in a row are the belt of Orion. Betelgeuse is the bright orange star to the left of the belt.',
    Rigel: 'Rigel is the bright blue-white star on the other side of Orion’s belt.',
    Sirius: 'Follow the line of Orion’s belt down towards the horizon. It leads to the brightest star of the night sky.',
    Aldebaran: 'Look for the brightest orange star there, at the tip of a small V of stars.',
    Achernar: 'Look for a bright blue-white star that stands alone.',
    Fomalhaut: 'Look for a bright white star with no bright neighbours.',
  };
  const wide = () => (ctx.camera.aspect < 1 ? 16 : 0);

  return {
    get shot() {
      return follow.shot;
    },
    start() {
      running = true;
      map = glowTex(128, [[0, 'rgba(255,255,255,0.95)'], [0.16, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]);
      sky = ctx.world.scene.getObjectByName('stars') ?? null;
      const r = skyRing(3, 40, 0xffd98a);
      const g = new THREE.BufferGeometry();
      const R = Math.tan(THREE.MathUtils.degToRad(3)) * 40;
      g.setAttribute('position', new THREE.Float32BufferAttribute([R * 1.55, 0, 0, R * 1.14, R * 0.2, 0, R * 1.14, -R * 0.2, 0], 3));
      const arrow = new THREE.Mesh(g, r.mesh.material);
      arrow.renderOrder = 5;
      r.mesh.add(arrow);
      ring = Object.assign(r, { arrow });
      layer.add(r.mesh);
      rig.point(model.aim.azimuth, model.aim.altitude);
      hands.start();
    },
    update(dt) {
      noteFor = Math.max(0, noteFor - dt);
      searching += dt;
      if (auto && 'to' in auto) {
        const to = model.where(auto.to);
        const gap = ((to.azimuth - model.aim.azimuth + 540) % 360) - 180;
        const up = to.altitude - model.aim.altitude;
        const k = Math.min(1, (dt * 45) / Math.max(1e-3, Math.hypot(gap, up)));
        model.swing(gap * k, up * k);
        if (k === 1) take();
      } else if (auto) {
        const go = Math.min(auto.hours, dt * 0.45);
        auto.hours -= go;
        turnWheel(go);
        if (auto && 'hours' in auto && auto.hours <= 1e-9) auto = null;
      }
      // held still over the star, it is found without letting go
      steady = model.inRing ? steady + dt : 0;
      if (steady > 0.7) take();

      // the clock stands still at a station: the sky is run on only while the wheel says so
      ctx.world.setTime?.(model.minutes);
      rig.point(model.aim.azimuth, model.aim.altitude);
      rig.setWheel(model.hours);

      const eye = rig.eye();
      skyTurn(model.minutes, turn);
      const centre = sky ? sky.getWorldPosition(v).clone() : eye.position;
      for (const l of lines) {
        turned(turn, l.mesh.mesh.matrix).setPosition(centre);
        starAt(l.star.ra, l.star.dec, model.minutes, l.glow.position).multiplyScalar(496).add(centre);
      }
      if (path) {
        path.mesh.matrix.makeScale(497, 497, 497).setPosition(centre);
        path.show(model.hours / HOURS);
      }
      const look = eye.along.clone();
      if (!model.next) {
        // the mount is locked: the picture holds both the ring and the star that leaves it
        const t = model.last;
        look.add(starAt(t.ra, t.dec, model.minutes, v)).normalize();
      }
      if (ring) {
        ring.mesh.position.copy(eye.position).addScaledVector(eye.along, 40);
        ring.mesh.lookAt(eye.position);
        const t = model.next;
        ring.arrow.visible = !!t && !model.inRing && (searching > LOST || !!auto);
        if (t && ring.arrow.visible) {
          const p = model.where(t);
          ring.mesh.updateMatrixWorld();
          skyward(p.azimuth, p.altitude, v).transformDirection(ring.mesh.matrixWorld.clone().invert());
          ring.arrow.rotation.z = Math.atan2(v.y, v.x);
        }
      }
      const fov = model.next ? 58 + wide() : 76 + wide();
      follow.update({ position: eye.position, target: eye.position.clone().addScaledVector(look, 10), fov }, 0, dt, ctx.reducedMotion, model.next ? 14 : 4);
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'Two hours, 30 degrees: the sky turns 15° in each hour. It is the Earth that rotates, from west to east.';
      if (noteFor > 0) return note;
      const t = model.next;
      if (!t) return 'The telescope is locked now. Turn the small wheel beside it clockwise to run the sky on by two hours. One turn is one hour.';
      if (!model.found.length && searching < 8 && apart(model.aim, { altitude: 38, azimuth: 90 }) < 1) return `Take hold of the telescope and swing it until ${t.name} stands in the ring: ${where(t)}. Your fist at arm’s length covers about 10°.`;
      return `Find ${t.name}: ${where(t)}. ${clue[t.name]}`;
    },
    readout() {
      const t = model.next;
      if (t)
        return [
          { label: 'The telescope points', value: `${wind(model.aim.azimuth)}, ${Math.round(model.aim.altitude)}° up`.replace(/^./, (c) => c.toUpperCase()) },
          { label: `Star ${model.found.length + 1} of 3`, value: `${t.name}: ${where(t)}` },
          { label: 'Found', value: model.found.length ? model.found.join(', ') : 'Nothing yet' },
        ];
      return [
        { label: 'The sky now', value: clockText(model.minutes) },
        { label: 'The sky has turned', value: `${Math.round(model.turned)}° in ${Math.round(model.hours * 60)} min`, tone: model.solved ? ('ok' as const) : undefined },
        { label: 'Found', value: model.found.join(', '), tone: 'ok' as const },
      ];
    },
    controls() {
      const busy = auto !== null || hands.held !== null;
      const t = model.next;
      return [
        { id: 'one', label: t ? `Swing to ${t.name}` : 'Swing the telescope', disabled: busy || !t, run: () => t && (auto = { to: t }) },
        { id: 'two', label: 'Turn the wheel once', disabled: busy || !!t || model.solved, run: () => (auto = { hours: Math.min(1, HOURS - model.hours) }) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const eye = rig.eye().position;
      const tag = (azimuth: number, altitude: number): THREE.Vector3 => skyward(azimuth, altitude).multiplyScalar(300).add(eye);
      const out: SimLabel[] = lines.map(({ star }) => {
        const p = model.where(star);
        return { id: star.name, position: tag(p.azimuth, p.altitude + 1.6), text: star.name, sub: star.colour === 'white' ? `${star.lightYears} light years away` : `${star.colour}, ${kelvins(star)}` };
      });
      // the points of the compass, while the horizon is in the picture
      if (model.next && model.aim.altitude < 34) for (const [name, a] of [['North', 0], ['East', 90], ['South', 180], ['West', 270]] as const) if (Math.abs(((a - model.aim.azimuth + 540) % 360) - 180) < 40) out.push({ id: name, position: tag(a, 9), text: name });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      for (const l of lines) {
        l.mesh.dispose();
        l.glow.removeFromParent();
        l.glow.material.dispose();
      }
      lines.length = 0;
      ring?.arrow.geometry.dispose();
      ring?.dispose();
      path?.dispose();
      map?.dispose();
      ring = path = map = null;
      rig.point(90, 38);
      rig.setWheel(0);
      ctx.world.setTime?.(model.start);
    },
  };
}
