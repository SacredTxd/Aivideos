// The star maker station. The student pulls the two paddles apart to take in more or less of a cloud, pushes them
// together until the gas is hot enough for fusion, and turns the wheel that lets the life of the star run. One star
// like the Sun and one far heavier have to be followed to their ends. The buttons do the same. The model
// (camp-star-life.model.ts) holds the numbers.
import * as THREE from 'three';
import { smooth } from '../../../core/math';
import { glowTex } from '../../../core/textures';
import { figures, halo } from '../../../world/camp/glow';
import { HEART, type StarLifeRig } from '../../../world/exhibits/camp/camp-star-life';
import { fittedShot } from '../../arrows';
import { alongLine, Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { ageAt, CLOSED, LIFETIME, lookAt, MARK, MASSES, REST, STAGE, StarLifeModel, SUN_AGE, TURNS, type Mass, type StageId } from './camp-star-life.model';

/** the paddles stand here while a star lives between them */
const AWAY = 1.12;

const TELL: Record<StageId, string> = {
  steady: 'The star is steady: gravity pulls inwards, and the hot gas pushes outwards just as hard. Turn the wheel to let time pass.',
  giant: 'The hydrogen in the middle is used up. The star has swollen into a red giant, and it now fuses helium into carbon and oxygen.',
  supergiant: 'The star has swollen into a red supergiant. In its middle it makes heavier and heavier elements, up to iron.',
  nebula: 'The star gently sheds its outer layers. The name planetary nebula is old and misleading: it has nothing to do with planets.',
  supernova: 'No more energy can be gained from iron. The middle falls in on itself within a second, and the star explodes as a supernova.',
  'white-dwarf': 'A white dwarf is left, about as wide as the Earth. It no longer fuses anything and slowly cools.',
  'neutron-star': 'A neutron star is left, about 20 km across and yet heavier than the Sun.',
  'black-hole': 'A black hole is left. Nothing that comes too close can leave it again, not even light.',
};

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as StarLifeRig;
  const model = new StarLifeModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.55);
  rig.root.updateWorldMatrix(true, false);
  const toWorld = (v: THREE.Vector3): THREE.Vector3 => v.clone().applyMatrix4(rig.root.matrixWorld);
  const dir = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).transformDirection(rig.root.matrixWorld);

  let running = false;
  let shown = REST;
  let wheel = 0;
  let glow: THREE.Sprite | null = null;
  let map: THREE.Texture | null = null;
  /** a button moves the paddles to an opening, or turns the wheel by some turns */
  let auto: { to: number } | { turns: number } | null = null;
  /** seconds since the star lit up, and since its life ended */
  let since = 0;
  let stage: StageId | null = null;
  let hum: ReturnType<SimContext['voice']> | null = null;

  const lightUp = () => {
    ctx.sound('whoosh');
    since = 0;
    auto = null;
    stage = 'steady';
  };
  const live = (turns: number) => {
    if (model.phase !== 'life') return;
    model.live(turns);
    wheel += Math.max(0, turns);
    const now = model.stage;
    const over = model.lived.has(model.mass!) && model.turns >= TURNS.shell;
    if (now !== stage) {
      stage = now;
      since = 0;
      ctx.sound(now === 'supernova' ? 'thud' : over ? (model.solved ? 'right' : 'find') : 'ping');
    }
  };
  const again = () => {
    model.fresh();
    stage = null;
    since = 0;
  };

  /* ---- the hands ---- */
  let off = 0;
  const origin = toWorld(HEART);
  const axis = dir(1, 0, 0);
  for (const [side, s] of [['left', -1], ['right', 1]] as const)
    hands.add({
      object: rig.grips[side],
      hint: side === 'right',
      enabled: () => auto === null && model.phase !== 'life',
      onGrab(ray) {
        // after a life has ended, taking hold of the paddles gathers a new cloud
        if (model.phase === 'over') again();
        off = s * alongLine(ray, origin, axis) - model.open;
      },
      onDrag(ray) {
        if (model.move(s * alongLine(ray, origin, axis) - off)) lightUp();
      },
      onRelease: () => model.hold() !== null && ctx.sound('click'),
    });
  const crank = new Turner(toWorld(rig.wheel), dir(0, 0, 1), dir(1, 0, 0));
  hands.add({
    object: rig.grips.wheel,
    hint: true,
    enabled: () => auto === null && model.phase === 'life',
    onGrab: (ray) => crank.grab(ray),
    // clockwise as the visitor sees it lets time pass
    onDrag: (ray) => live(-crank.drag(ray) / (Math.PI * 2)),
  });

  const suns = (m: Mass): string => (m === 1 ? 'the mass of the Sun' : `${m} times the mass of the Sun`);
  const years = (y: number): string => (y >= 1e9 ? `${(y / 1e9).toFixed(1)} billion years` : `${(y / 1e6).toFixed(1)} million years`);
  const degrees = (t: number): string => {
    if (t < 1000) return `${Math.round(t / 10) * 10} °C`.replace('-', '−');
    if (t < 1e6) return `${figures(Math.round(t / 1000) * 1000)} °C`;
    return `${(t / 1e6).toFixed(t < 9.95e6 ? 1 : 0)} million °C`;
  };
  /** which kind of star is still to be made */
  const missing = (): string => (model.lived.has(1) ? 'ake a much heavier star: pull the paddles apart to 20 or 40 Suns and let go.' : 'ake a star like the Sun: pull the paddles apart to 1 Sun and let go.');

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      map = glowTex(128, [[0, 'rgba(255,255,255,0.9)'], [0.32, 'rgba(255,255,255,0.32)'], [1, 'rgba(255,255,255,0)']]);
      glow = halo(0xffffff, map);
      glow.position.copy(HEART);
      glow.visible = false;
      rig.root.add(glow);
      hum = ctx.voice('noise', 180);
      hands.start();
    },
    update(dt) {
      since += dt;
      if (auto && 'to' in auto) {
        const step = Math.min(Math.abs(auto.to - model.open), dt * 0.55) * Math.sign(auto.to - model.open);
        if (model.move(model.open + step)) lightUp();
        else if (Math.abs(auto.to - model.open) < 1e-6) {
          auto = null;
          if (model.hold() !== null) ctx.sound('click');
        }
      } else if (auto) {
        const go = Math.min(auto.turns, dt * 0.7);
        auto.turns -= go;
        live(go);
        if (auto && 'turns' in auto && (auto.turns <= 1e-9 || model.phase !== 'life')) auto = null;
      }

      const alive = model.phase === 'life' || model.phase === 'over';
      const want = alive ? AWAY : model.open;
      shown += (want - shown) * (1 - Math.exp(-dt * (alive ? 5 : 22)));
      rig.setOpen(shown);
      rig.setWheel(wheel);
      if (!alive) {
        const q = model.squeezed;
        const wide = model.phase === 'gather' ? Math.max(0.36, model.open * 1.04) : Math.max(0.13, model.open - 0.06 - 0.12 * q);
        rig.setGas({ wide, high: model.phase === 'gather' ? 0.42 : 0.42 - 0.28 * q, heat: smooth(0.35, 1, q), bright: 1 + q * 0.7, shell: 0 });
        rig.setStar(0, [1, 1, 1], false);
        if (glow) {
          glow.visible = q > 0.4;
          glow.scale.setScalar(0.5 + q * 0.5);
          glow.material.color.setRGB(1, 0.6, 0.3).multiplyScalar(smooth(0.4, 1, q) * 0.9);
        }
        hum?.set(hands.held && model.phase === 'squeeze' ? 0.05 + 0.1 * q : 0, 140 + 500 * q);
      } else {
        const look = lookAt(model.mass!, model.turns);
        // a new star swells out of the hot gas within a second
        const born = model.turns === 0 ? smooth(0, 0.8, since) : 1;
        const hole = model.stage === 'black-hole' || (model.mass === 40 && look.shell > 0.12);
        rig.setStar(look.radius * (0.4 + 0.6 * born), look.colour, hole);
        const kind = model.mass === 1;
        const far = look.shell;
        if (far > 0) rig.setGas({ wide: 0.3 + 0.75 * Math.sqrt(far), high: 0.28 + 0.42 * Math.sqrt(far), heat: 0, bright: (kind ? 1.1 : 2.2) * (1 - 0.75 * far) + 0.12, shell: 1, colour: kind ? [0.32, 0.9, 0.72] : [1, 0.62, 0.42] });
        else rig.setGas({ wide: 0.2, high: 0.2, heat: 1, bright: Math.max(0, 1.4 * (1 - since * 1.2)) * (model.turns === 0 ? 1 : 0), shell: 0 });
        if (glow) {
          const blast = kind ? 0 : Math.max(0, 1 - Math.abs(far - 0.07) / 0.12) * (ctx.reducedMotion ? 0.35 : 0.8);
          glow.visible = !hole || blast > 0;
          glow.scale.setScalar(look.radius * 3.7 + 0.18 + blast * 2.4);
          const [r, g, b] = hole ? [1, 0.7, 0.4] : look.colour;
          glow.material.color.setRGB(r, g, b).multiplyScalar(0.42 + blast);
        }
        hum?.set(0);
      }
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'The heavier star had far more fuel, and yet its life was at least a thousand times shorter. It shines so brightly that it uses up its fuel far faster.';
      switch (model.phase) {
        case 'gather':
          return `M${missing()}`;
        case 'squeeze':
          return model.squeezed < 0.05 ? `You hold gas with ${suns(model.mass!)}. Now push the paddles together. In space the gas falls together under its own gravity.` : 'The tighter the gas is squeezed, the hotter it gets. Hydrogen starts to fuse at about 10 million °C.';
        case 'life':
          return since < 5 && model.turns === 0 ? 'Fusion has started: hydrogen nuclei join to form helium, and a star shines. Turn the wheel clockwise to let time pass.' : TELL[model.stage!];
        default:
          return since < 7 ? TELL[model.stage!] : `Now m${missing()}`;
      }
    },
    readout() {
      const m = model.mass;
      const lived = MASSES.filter((x) => model.lived.has(x)).map((x) => `${x === 1 ? '1 Sun' : `${x} Suns`}: ${x === 1 ? '10 billion' : `${LIFETIME[x] / 1e6} million`} years`);
      const third = { label: 'Lifetimes found', value: lived.length ? lived.join(', ') : 'None yet', tone: model.solved ? ('ok' as const) : undefined };
      if (model.phase === 'gather' || model.phase === 'squeeze')
        return [{ label: 'Gas gathered', value: m === null ? 'Not enough yet' : m === 1 ? '1 Sun' : `${m} Suns` }, { label: 'Temperature in the middle', value: degrees(model.temperature) }, third];
      const age = ageAt(m!, model.turns);
      const sun = m === 1 && Math.abs(age - SUN_AGE) < 0.35e9;
      return [{ label: 'Stage', value: STAGE[model.stage!] }, { label: 'Age', value: model.stage === 'steady' ? (model.turns < 0.02 ? 'Just born' : `${years(age)}${sun ? ', like the Sun today' : ''}`) : `More than ${m === 1 ? '10 billion' : `${LIFETIME[m!] / 1e6} million`} years` }, third];
    },
    controls() {
      const busy = auto !== null || hands.held !== null;
      const p = model.phase;
      const gather = (m: Mass) => () => {
        if (model.phase === 'over') again();
        auto = { to: MARK[m] };
      };
      const can = !busy && (p === 'gather' || p === 'over');
      return [
        // the short life of a heavy star is still to be seen: do not go round the first one again
        { id: 'one', label: 'Gather 1 Sun', disabled: !can || (model.lived.has(1) && !model.solved), run: gather(1) },
        { id: 'two', label: 'Gather 20 Suns', disabled: !can, run: gather(20) },
        { id: 'three', label: 'Squeeze the gas', disabled: busy || p !== 'squeeze', run: () => (auto = { to: CLOSED }) },
        { id: 'four', label: 'Turn the wheel', disabled: busy || p !== 'life', run: () => (auto = { turns: 1 }) },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [];
      if (model.stage && model.stage !== 'steady') out.push({ id: 'stage', position: toWorld(HEART.clone().add(new THREE.Vector3(0, 0.62, 0))), text: STAGE[model.stage] });
      else if (model.phase === 'squeeze') out.push({ id: 'stage', position: toWorld(HEART.clone().add(new THREE.Vector3(0, 0.5, 0))), text: degrees(model.temperature) });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      hum?.stop();
      glow?.removeFromParent();
      glow?.material.dispose();
      map?.dispose();
      glow = map = hum = null;
      rig.setOpen(REST);
      rig.setWheel(0);
      rig.setStar(0, [1, 1, 1], false);
      rig.setGas({ wide: 1.15, high: 0.42, heat: 0, bright: 1, shell: 0 });
    },
  };
}
