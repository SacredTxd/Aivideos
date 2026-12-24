// The star maker: a rail with two paddles that take in more or less of a glowing cloud and squeeze it, a star that
// lights up between them, and a wheel at the side that lets its life run. Three draw calls: the parts, the gas and
// the star.
import * as THREE from 'three';
import { boxCollider, cylinderCollider } from '../../../core/geo';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { MARK, MASSES, REST } from '../../../stations/sims/camp/camp-star-life.model';
import { Dots, lit, litParts, SIGN, signsAt } from '../../camp/glow';
import { ANCHORS } from '../../camp/layout';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

const RAIL = 0.86;
/** the cloud and the star are here */
export const HEART = new THREE.Vector3(0, 1.42, 0);
const WHEEL = { x: 1.32, y: 1.02, z: 0.55, r: 0.17 };
const GRAINS = 560;

type Part = 'left' | 'right' | 'wheel' | 'ring';

export interface StarLifeRig {
  root: THREE.Object3D;
  grips: { left: THREE.Object3D; right: THREE.Object3D; wheel: THREE.Object3D };
  /** half the opening between the paddles, in metres */
  setOpen(open: number): void;
  setWheel(turns: number): void;
  /** the gas: how wide (half of it) and how high it reaches, how hot it looks (0 to 1) and how bright it is; `shell` 0 to 1 makes it a hollow ball that flies apart */
  setGas(o: { wide: number; high: number; heat: number; bright: number; shell: number; colour?: [number, number, number] }): void;
  /** the star: its radius (0: none) and colour, and whether a glowing ring marks a black hole */
  setStar(radius: number, colour: [number, number, number], hole: boolean): void;
  wheel: THREE.Vector3;
}

export function build(kit: ExhibitKit): Exhibit<StarLifeRig> {
  const { steel, paint, colliders } = kit;
  const A = ANCHORS['camp-star-life'];
  const signs = signsAt(kit, A);

  /* ---- the bench with its rail ---- */
  paint.box(2.56, 0.05, 0.5, 0, RAIL - 0.055, 0, 0x101a2c);
  for (const x of [-1.12, 1.12]) paint.box(0.09, RAIL - 0.08, 0.42, x, (RAIL - 0.08) / 2, 0, 0x1a2436);
  paint.box(2.3, 0.34, 0.03, 0, 0.55, 0.22, 0x101a2c);
  steel.box(2.5, 0.022, 0.05, 0, RAIL - 0.018, 0, 0xb08d4a);
  paint.cyl(0.04, 0.055, WHEEL.y + 0.05, WHEEL.x, 0, WHEEL.z - 0.1, 0x1a2436, 12);
  paint.cyl(0.13, 0.16, 0.03, WHEEL.x, 0, WHEEL.z - 0.1, 0x1a2436, 18);
  colliders.push(boxCollider(0, 0.5, 0, 2.6, 1, 0.5), cylinderCollider(WHEEL.x, WHEEL.z - 0.1, 0.12, 1.2));

  signs.add(2.2, 0.27, [0, 0.55, 0.238], (c, w, h) => {
    c.fillStyle = SIGN.ground;
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = SIGN.warm;
    c.font = `800 ${h * 0.34}px ${FONT}`;
    fitText(c, 'Squeeze a cloud, light a star', w / 2, h * 0.32, w * 0.94);
    c.fillStyle = SIGN.pale;
    c.font = `600 ${h * 0.25}px ${BODY}`;
    fitText(c, 'In space gravity does the squeezing. Sizes are not to scale.', w / 2, h * 0.74, w * 0.94);
  }, { px: 460 });
  // the marks on the rail, the same to both sides
  for (const m of MASSES)
    for (const s of [-1, 1])
      signs.add(0.2, 0.085, [s * MARK[m], RAIL - 0.035, 0.256], (c, w, h) => {
        c.fillStyle = SIGN.ground;
        c.fillRect(0, 0, w, h);
        c.fillStyle = SIGN.warm;
        c.fillRect(w / 2 - 2, 0, 4, h * 0.22);
        c.font = `700 ${h * 0.62}px ${BODY}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        fitText(c, m === 1 ? '1 Sun' : `${m} Suns`, w / 2, h * 0.62, w * 0.98);
      }, { px: 620 });

  /* ---------------------------------------------------------------- what moves */
  const object = new THREE.Group();
  const paddle = (s: number): THREE.BufferGeometry =>
    lit([
      [new THREE.BoxGeometry(0.1, 0.05, 0.12).translate(0, RAIL + 0.02, 0), 0x2a3244, 0.25],
      [new THREE.CylinderGeometry(0.016, 0.02, 0.24, 10).translate(0, RAIL + 0.15, 0), 0xb08d4a, 0.35],
      // a shallow bowl, open to the middle
      [new THREE.SphereGeometry(0.42, 22, 6, 0, Math.PI * 2, 0, 0.82).rotateZ((-s * Math.PI) / 2).translate(-s * 0.29, HEART.y, 0), 0x3f86c9, 0.22],
      [new THREE.TorusGeometry(0.307, 0.012, 6, 32).rotateY(Math.PI / 2).translate(-s * 0.0035, HEART.y, 0), 0x9fd2ff, 0.75],
      [new THREE.CylinderGeometry(0.02, 0.02, 0.16, 12).rotateZ(Math.PI / 2).translate(s * 0.2, HEART.y, 0), 0xe2572f, 0.8],
      [new THREE.SphereGeometry(0.036, 14, 10).translate(s * 0.29, HEART.y, 0), 0xe2572f, 0.9],
    ]);
  const parts = litParts<Part>('star-life-parts', {
    left: paddle(-1),
    right: paddle(1),
    wheel: lit([
      [new THREE.CylinderGeometry(0.035, 0.035, 0.1, 14).rotateX(Math.PI / 2), 0xc79c4e, 0.2],
      [new THREE.TorusGeometry(WHEEL.r, 0.014, 6, 30), 0xc79c4e, 0.35],
      [new THREE.BoxGeometry(WHEEL.r * 2, 0.022, 0.014), 0xc79c4e, 0.3],
      [new THREE.BoxGeometry(0.022, WHEEL.r * 2, 0.014), 0xc79c4e, 0.3],
      [new THREE.CylinderGeometry(0.024, 0.02, 0.1, 12).rotateX(Math.PI / 2).translate(0, WHEEL.r, 0.06), 0xe2572f, 0.6],
    ]),
    ring: lit([[new THREE.RingGeometry(1.35, 2.6, 48).rotateX(-1.25), 0xffb45a, 1.7]]),
  }, [0, 1.1, 0.1], 1.8, { side: THREE.DoubleSide });
  parts.show('ring', false);

  const gas = new Dots('star-life-gas', GRAINS, [HEART.x, HEART.y, HEART.z], 1.6);
  const random = rng(77);
  // each grain keeps its own direction and its own depth in the ball
  const grain = Array.from({ length: GRAINS }, () => {
    const u = random() * 2 - 1;
    const a = random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    return { x: s * Math.cos(a), y: u, z: s * Math.sin(a), r: Math.pow(random(), 0.62), size: 0.5 + random(), hue: random() };
  });

  const starMaterial = new THREE.ShaderMaterial({
    uniforms: { colour: { value: new THREE.Color() }, seed: kit.ctx.time },
    fog: false,
    vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec3 vO; void main(){ vO = position; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform vec3 colour; uniform float seed; varying vec3 vN; varying vec3 vP; varying vec3 vO;
      void main(){ float m = max(0.0, dot(normalize(vN), normalize(-vP)));
        // slow cells of rising gas, and a darker edge
        float c = sin(vO.x * 9.0 + sin(vO.y * 7.0 + seed * 0.3)) * sin(vO.y * 11.0 + sin(vO.z * 8.0 - seed * 0.25)) * sin(vO.z * 10.0 + vO.x * 4.0);
        gl_FragColor = vec4(colour * (0.55 + 0.75 * pow(abs(m), 0.6)) * (1.0 + 0.16 * c), 1.0); }`,
  });
  const star = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), starMaterial);
  star.name = 'star-life-star';
  star.position.copy(HEART);
  star.visible = false;
  object.add(parts.mesh, gas.points, star);

  const ghosts = new Ghosts();
  const grips = {
    left: ghosts.make(0.42, 0.66, 0.4, object, -REST - 0.1, HEART.y, 0),
    right: ghosts.make(0.42, 0.66, 0.4, object, REST + 0.1, HEART.y, 0),
    wheel: ghosts.make(WHEEL.r * 2.5, WHEEL.r * 2.5, 0.12, object, WHEEL.x, WHEEL.y, WHEEL.z + 0.02),
  };
  const cold = [new THREE.Color(0x8a4a78), new THREE.Color(0x3f6db0)];
  const hot = new THREE.Color(0xffb060);
  const c = new THREE.Color();
  const own = new THREE.Color();
  const rig: StarLifeRig = {
    root: object,
    grips,
    setOpen(open) {
      parts.pose('left', -open, 0, 0);
      parts.pose('right', open, 0, 0);
      grips.left.position.x = -open - 0.1;
      grips.right.position.x = open + 0.1;
    },
    setWheel(turns) {
      parts.pose('wheel', WHEEL.x, WHEEL.y, WHEEL.z, 0, 0, -turns * Math.PI * 2);
    },
    setGas(o) {
      gas.strength = o.bright;
      if (o.bright <= 0.004) return;
      for (let i = 0; i < GRAINS; i++) {
        const g = grain[i];
        // as a shell flies apart, the grains gather in a thin layer
        const r = o.shell > 0 ? 0.72 + 0.28 * g.r : g.r;
        gas.set(i, HEART.x + g.x * r * o.wide, HEART.y + g.y * r * o.high, HEART.z + g.z * r * o.high);
        if (o.colour) c.copy(own.setRGB(...o.colour)).lerp(cold[1], g.hue * 0.35);
        else c.copy(cold[0]).lerp(cold[1], g.hue).lerp(hot, o.heat);
        gas.look(i, c, 0.34 + 0.4 * g.hue, (0.07 + 0.09 * g.size) * (1 - 0.45 * o.heat));
      }
      gas.moved();
      gas.changed();
    },
    setStar(radius, colour, hole) {
      star.visible = radius > 0.002;
      star.scale.setScalar(Math.max(0.002, radius));
      starMaterial.uniforms.colour.value.setRGB(...colour).multiplyScalar(1.12);
      parts.show('ring', hole);
      parts.pose('ring', HEART.x, HEART.y, HEART.z, 0, 0, 0.18, radius);
    },
    wheel: new THREE.Vector3(WHEEL.x, WHEEL.y, WHEEL.z + 0.02),
  };
  rig.setOpen(REST);
  rig.setWheel(0);
  rig.setGas({ wide: 1.15, high: 0.42, heat: 0, bright: 1, shell: 0 });
  rig.setStar(0, [1, 1, 1], false);

  return {
    object,
    rig,
    shot: { position: [0.04, 1.95, 4.9], target: [0.04, 1.34, 0], fov: 32 },
    update(_dt, _t, view) {
      const d = Math.hypot(view.player.x - A.x, view.player.z - A.z);
      parts.mesh.visible = d < 24;
      gas.points.visible = d < 20 && (gas.points.material.uniforms.strength.value as number) > 0.004;
    },
    dispose() {
      parts.dispose();
      gas.dispose();
      star.geometry.dispose();
      starMaterial.dispose();
      ghosts.dispose();
    },
  };
}
