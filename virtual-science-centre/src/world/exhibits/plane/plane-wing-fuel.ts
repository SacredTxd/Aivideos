// Fuel in the wings: a slice through a model jet, seen nose on, standing on a low counter under the cabin's
// viewing window so the real wing shows behind it. The slice has a clear body tank and a clear tank in each
// wing, and its wings really bend. A hand wheel works the transfer pump and a dial reads the moment at the
// wing root. Arrows and tags are drawn by the station while it runs.
// Built around its own origin against the cabin wall: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/**
 * Many small moving parts drawn as one mesh. Each part keeps the place it was built at; `pose` moves a part
 * as a whole and `deform` rewrites its points one by one. The hangar's three wave-2 exhibits share this.
 */
export class Parts {
  readonly mesh: THREE.Mesh;
  private built: Float32Array;
  private builtN: Float32Array;
  private where = new Map<string, [number, number]>();
  private pos: THREE.BufferAttribute;
  private nor: THREE.BufferAttribute;
  private v = new THREE.Vector3();

  /** Every geometry needs the same attributes (give each a vertex colour with `tint`). */
  constructor(parts: Record<string, THREE.BufferGeometry[]>, material: THREE.Material) {
    const all: THREE.BufferGeometry[] = [];
    let at = 0;
    for (const [name, list] of Object.entries(parts)) {
      let n = 0;
      for (const g of list) {
        const flat = g.index ? g.toNonIndexed() : g;
        n += flat.attributes.position.count;
        all.push(flat);
      }
      this.where.set(name, [at, n]);
      at += n;
    }
    const geo = merge(all);
    this.pos = geo.attributes.position as THREE.BufferAttribute;
    this.nor = geo.attributes.normal as THREE.BufferAttribute;
    this.pos.setUsage(THREE.DynamicDrawUsage);
    this.built = (this.pos.array as Float32Array).slice();
    this.builtN = (this.nor.array as Float32Array).slice();
    this.mesh = new THREE.Mesh(geo, material);
    // parts move about, so the mesh's first outline is no guide to where it is
    this.mesh.frustumCulled = false;
  }

  /** Move a whole part: `m` takes it from where it was built to where it is now. */
  pose(name: string, m: THREE.Matrix4): void {
    const [from, n] = this.where.get(name)!;
    const p = this.pos.array as Float32Array;
    const q = this.nor.array as Float32Array;
    for (let i = from * 3; i < (from + n) * 3; i += 3) {
      this.v.set(this.built[i], this.built[i + 1], this.built[i + 2]).applyMatrix4(m);
      p[i] = this.v.x;
      p[i + 1] = this.v.y;
      p[i + 2] = this.v.z;
      this.v.set(this.builtN[i], this.builtN[i + 1], this.builtN[i + 2]).transformDirection(m);
      q[i] = this.v.x;
      q[i + 1] = this.v.y;
      q[i + 2] = this.v.z;
    }
    this.pos.needsUpdate = true;
    this.nor.needsUpdate = true;
  }

  /** Rewrite a part point by point: `fn` is handed each point as it was built and changes it in place. */
  deform(name: string, fn: (v: THREE.Vector3) => void): void {
    const [from, n] = this.where.get(name)!;
    const p = this.pos.array as Float32Array;
    for (let i = from * 3; i < (from + n) * 3; i += 3) {
      fn(this.v.set(this.built[i], this.built[i + 1], this.built[i + 2]));
      p[i] = this.v.x;
      p[i + 1] = this.v.y;
      p[i + 2] = this.v.z;
    }
    this.pos.needsUpdate = true;
  }

  /** Repaint a part (the mesh's material must use vertex colours). */
  paint(name: string, colour: THREE.ColorRepresentation): void {
    const [from, n] = this.where.get(name)!;
    const c = new THREE.Color(colour);
    const a = this.mesh.geometry.attributes.color as THREE.BufferAttribute;
    for (let i = from; i < from + n; i++) a.setXYZ(i, c.r, c.g, c.b);
    a.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

/** Something to take hold of that is never drawn: it marks where a handle is inside a `Parts` mesh. */
export function grip(w: number, h: number, d: number, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), GRIP);
  m.position.set(x, y, z);
  return m;
}
const GRIP = new THREE.MeshBasicMaterial({ visible: false });

export interface WingFuelRig {
  /** the exhibit itself: arrows are placed in its space */
  root: THREE.Object3D;
  /** the pump's hand wheel (what the hand takes hold of) */
  wheel: THREE.Object3D;
  /** the middle of the wheel, its axis (towards the visitor) and the direction of angle zero, in world space */
  wheelAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /**
   * Show the model's state. inWings: fraction of the fuel in the wing tanks. bend: how far the wing tips are
   * pushed up, 0 to 1. wheel: the wheel's angle in radians, anticlockwise seen from the front. needle: 0 to 1 round the dial.
   */
  set(inWings: number, bend: number, wheel: number, needle: number): void;
  /** A point on top of a wing, in the exhibit's space: side -1 is the visitor's left, `metres` is the real distance from the root. */
  wingPoint(side: -1 | 1, metres: number, out: THREE.Vector3): THREE.Vector3;
  /** thickness of the model's wing at its tanks, in metres: weights are drawn from its underside */
  wingDepth: number;
  /** places for tags, in the exhibit's space */
  bodyTank: THREE.Vector3;
  rootTop: THREE.Vector3;
  /** the dial's full scale, in kN m */
  dialMax: number;
  setHighlight(on: boolean): void;
}

const TOP = 0.7; // counter top
const CY = 1.07; // middle of the body's slice
const R = 0.26;
const ROOT_X = 0.235;
const ROOT_Y = 0.96; // top of the wing at its root
const L = 1.0; // model wing, root to tip: 1 m stands for 12 m
const REAL = 12;
const DIHEDRAL = 0.03;
const BEND = 0.25; // rise of the tip at full bend
const TANK = { from: 1 / REAL, to: 9 / REAL, height: 0.055, depth: 0.12 };
const SKIN = 0.012;
const BODY_TANK = { w: 0.34, h: 0.11, y0: 0.9, depth: 0.24 };
const WHEEL = { x: -1.55, y: 1.14, z: 0.13 };
const DIAL = { x: 1.55, y: 1.16, z: 0.075, size: 0.3, max: 2000 };
const WHITE = 0xf1f3f4;
const FUEL = 0xd98e04;

export function build(kit: ExhibitKit): Exhibit<WingFuelRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.4, TOP - 0.04, 0.6, 0, (TOP - 0.04) / 2, 0, 0x1f5f77);
  kit.timber.box(3.46, 0.04, 0.66, 0, TOP - 0.02, 0, 0xc9a877);
  kit.colliders.push(boxCollider(0, 0.6, 0, 3.5, 1.2, 0.72));
  // the slice of the body: a hoop, the cabin floor and the stand
  const hoop = new THREE.Shape();
  hoop.absarc(0, 0, R, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, R - 0.024, 0, Math.PI * 2, true);
  hoop.holes.push(hole);
  kit.paint.add(place(new THREE.ExtrudeGeometry(hoop, { depth: 0.16, bevelEnabled: false, curveSegments: 20 }), 0, CY, -0.03), WHITE, 'keep');
  kit.paint.box(0.44, 0.012, 0.15, 0, BODY_TANK.y0 + BODY_TANK.h + 0.012, 0.05, 0x8d98a4);
  kit.steel.cyl(0.022, 0.03, CY - R - TOP + 0.02, 0, TOP, 0.05, 0x8d98a4, 10);
  // the pump with its pipe along the counter to the model
  kit.paint.box(0.3, 0.66, 0.16, WHEEL.x, TOP + 0.33, 0.0, 0x59626d);
  kit.steel.add(place(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 12), WHEEL.x, WHEEL.y, WHEEL.z - 0.03, Math.PI / 2), 0x9aa6b2);
  kit.steel.beam([WHEEL.x + 0.15, TOP + 0.03, 0.2], [0, TOP + 0.03, 0.2], 0.035, 0x9aa6b2);
  kit.steel.beam([0, TOP + 0.03, 0.2], [0, TOP + 0.03, 0.06], 0.035, 0x9aa6b2);
  // the dial's case
  kit.paint.box(0.36, 0.6, 0.14, DIAL.x, TOP + 0.3, 0.0, 0x59626d);
  // a scale behind each wing tip
  for (const side of [-1, 1]) kit.steel.box(0.02, 0.66, 0.02, side * 1.3, TOP + 0.33, -0.03, 0x8d98a4);
  // the rule under the right-hand wing
  kit.paint.box(1.12, 0.1, 0.02, ROOT_X + L / 2, TOP + 0.05, 0.3, 0x2a2f38);

  /* ---- printed plates ---- */
  kit.plates.add(
    1.6,
    0.3,
    [0, 0.36, 0.302],
    (c, w, h) => {
      c.fillStyle = '#0f4c63';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.4}px ${FONT}`;
      c.fillText('Fuel in the wings', w / 2, h * 0.36);
      c.font = `600 ${h * 0.19}px ${BODY}`;
      c.fillStyle = '#bfe6f0';
      c.fillText('A model: pump the fuel and watch the wings bend', w / 2, h * 0.76);
    },
    { px: 300 },
  );
  kit.plates.add(
    1.08,
    0.085,
    [ROOT_X + L / 2, TOP + 0.05, 0.311],
    (c, w, h) => {
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#14213a';
      c.strokeStyle = '#14213a';
      c.lineWidth = Math.max(2, h * 0.05);
      c.textBaseline = 'middle';
      c.font = `700 ${h * 0.46}px ${BODY}`;
      const at = (metres: number) => ((0.04 + metres / REAL) / 1.08) * w;
      for (let d = 0; d <= REAL; d += 1) {
        c.beginPath();
        c.moveTo(at(d), 0);
        c.lineTo(at(d), h * (d % 2 ? 0.2 : 0.34));
        c.stroke();
        c.textAlign = d === REAL ? 'right' : 'center';
        if (d % 2 === 0) c.fillText(d === REAL ? `${d} m` : String(d), d === REAL ? at(d) + w * 0.012 : at(d), h * 0.68);
      }
    },
    { px: 620 },
  );
  kit.plates.add(
    0.28,
    0.2,
    [WHEEL.x, TOP + 0.13, 0.082],
    (c, w, h) => {
      c.fillStyle = '#2a2f38';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.24}px ${FONT}`;
      c.fillText('FUEL PUMP', w / 2, h * 0.24);
      c.font = `600 ${h * 0.17}px ${BODY}`;
      c.fillStyle = '#ffd98a';
      c.fillText('↻ to the wings', w / 2, h * 0.54);
      c.fillText('↺ to the body', w / 2, h * 0.8);
    },
    { px: 620 },
  );
  kit.plates.add(DIAL.size, DIAL.size, [DIAL.x, DIAL.y, DIAL.z - 0.004], (c, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.48;
    c.fillStyle = '#f4f1e8';
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.lineWidth = Math.max(2, w * 0.014);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${w * 0.085}px ${BODY}`;
    for (let i = 0; i <= 20; i++) {
      const a = ((-135 + (i * 270) / 20) * Math.PI) / 180;
      const sx = Math.sin(a);
      const sy = -Math.cos(a);
      c.beginPath();
      c.moveTo(cx + sx * r * 0.96, cy + sy * r * 0.96);
      c.lineTo(cx + sx * r * (i % 5 ? 0.88 : 0.8), cy + sy * r * (i % 5 ? 0.88 : 0.8));
      c.stroke();
      if (i % 5 === 0) c.fillText(String(i * 100), cx + sx * r * 0.6, cy + sy * r * 0.6);
    }
    c.font = `700 ${w * 0.08}px ${BODY}`;
    c.fillText('kN m', cx, cy + r * 0.42);
  });
  kit.plates.add(
    0.34,
    0.12,
    [DIAL.x, TOP + 0.2, 0.072],
    (c, w, h) => {
      c.fillStyle = '#2a2f38';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${h * 0.3}px ${BODY}`;
      c.fillText('Moment at the', w / 2, h * 0.3);
      c.fillText('wing root', w / 2, h * 0.7);
    },
    { px: 620 },
  );
  for (const side of [-1, 1])
    kit.plates.add(
      0.1,
      0.4,
      [side * 1.3, ROOT_Y + 0.14, -0.018],
      (c, w, h) => {
        c.fillStyle = '#f4f1e8';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#14213a';
        c.lineWidth = Math.max(1.5, h * 0.008);
        for (let i = 0; i <= 8; i++) {
          const y = h * (0.06 + (i * 0.88) / 8);
          c.beginPath();
          c.moveTo(w * (i % 2 ? 0.45 : 0.2), y);
          c.lineTo(w * 0.9, y);
          c.stroke();
        }
      },
      { px: 420 },
    );

  /* ---- the wings, the fuel, the wheel and the needle: one mesh ---- */
  const tankMid = ROOT_X + ((TANK.from + TANK.to) / 2) * L;
  const tankLen = (TANK.to - TANK.from) * L;
  const tankTop = ROOT_Y - SKIN;
  const tankFloor = tankTop - TANK.height;
  /** a box that narrows towards the tip: `t0` to `t1` thick (measured down from its top), `d0` to `d1` deep */
  const taper = (side: number, s0: number, s1: number, top: number, t0: number, t1: number, d0: number, d1: number, colour: number, segments: number) => {
    const g = new THREE.BoxGeometry(s1 - s0, 1, 1, segments, 1, 1).toNonIndexed();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (s1 - s0) + 0.5;
      p.setXYZ(i, side * (ROOT_X + s0 + u * (s1 - s0)), top - (0.5 - p.getY(i)) * (t0 + (t1 - t0) * u), 0.05 + p.getZ(i) * (d0 + (d1 - d0) * u));
    }
    if (side < 0) flip(g);
    g.computeVertexNormals();
    return tint(g, colour);
  };
  const wing = (side: number): THREE.BufferGeometry[] => [
    // top skin from root to tip
    taper(side, 0, L, ROOT_Y, SKIN, SKIN * 0.7, 0.19, 0.08, WHITE, 16),
    // the stub between the body and the tank, the tank's floor and end ribs, and the outer wing
    taper(side, 0, TANK.from * L, tankTop, TANK.height + 0.008, TANK.height + 0.008, 0.15, 0.14, WHITE, 1),
    taper(side, TANK.from * L, TANK.to * L, tankFloor, 0.008, 0.008, 0.14, 0.13, WHITE, 10),
    taper(side, TANK.to * L, L, tankTop, TANK.height + 0.008, 0.012, 0.13, 0.07, WHITE, 5),
    // the engine on its pylon
    tint(place(new THREE.CylinderGeometry(0.045, 0.04, 0.17, 14), side * (ROOT_X + 0.3), tankFloor - 0.07, 0.07, Math.PI / 2), 0xd4d9de),
    tint(place(new THREE.BoxGeometry(0.014, 0.04, 0.09), side * (ROOT_X + 0.3), tankFloor - 0.025, 0.05), WHITE),
    // the winglet
    tint(place(new THREE.BoxGeometry(0.012, 0.085, 0.06), side * (ROOT_X + L - 0.006), ROOT_Y + 0.036, 0.05), 0x1c7f9c),
  ];
  /** fuel as a block one unit tall, standing on y = 0: its height is set as the tank fills */
  const fuelBlock = (x: number, w: number, d: number, segments: number) => tint(place(new THREE.BoxGeometry(w, 1, d, segments, 1, 1), x, 0.5, 0.05), FUEL);
  const wheel: THREE.BufferGeometry[] = [tint(new THREE.TorusGeometry(0.15, 0.019, 8, 24), 0xe2a51f), tint(place(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 12), 0, 0, 0, Math.PI / 2), 0x2a2f38)];
  for (let i = 0; i < 3; i++) wheel.push(tint(place(new THREE.BoxGeometry(0.026, 0.29, 0.018), 0, 0, 0, 0, 0, (i * Math.PI) / 3), 0xe2a51f));
  wheel.push(tint(place(new THREE.CylinderGeometry(0.026, 0.026, 0.1, 10), 0, 0.15, 0.055, Math.PI / 2), 0x2a2f38));
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1, emissive: 0x000000 });
  const solid = new Parts(
    {
      wings: [...wing(1), ...wing(-1)],
      fuelRight: [fuelBlock(tankMid, tankLen - 0.012, TANK.depth - 0.014, 10)],
      fuelLeft: [fuelBlock(-tankMid, tankLen - 0.012, TANK.depth - 0.014, 10)],
      fuelBody: [fuelBlock(0, BODY_TANK.w - 0.012, BODY_TANK.depth - 0.014, 1)],
      wheel,
      needle: [tint(place(new THREE.BoxGeometry(0.012, 0.125, 0.004), 0, 0.05, 0), 0xc0392b)],
    },
    solidMat,
  );
  // the clear tanks
  const clearMat = new THREE.MeshStandardMaterial({ color: 0xcfeaf2, transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0, depthWrite: false });
  const tank = (side: number) => tint(place(new THREE.BoxGeometry(tankLen, TANK.height, TANK.depth, 10, 1, 1), side * tankMid, tankFloor + TANK.height / 2, 0.05), 0xffffff);
  const clear = new Parts({ wings: [tank(1), tank(-1)], body: [tint(place(new THREE.BoxGeometry(BODY_TANK.w, BODY_TANK.h, BODY_TANK.depth), 0, BODY_TANK.y0 + BODY_TANK.h / 2, 0.05), 0xffffff)] }, clearMat);
  clear.mesh.renderOrder = 2;
  object.add(solid.mesh, clear.mesh);

  // what the hand takes hold of, and the wheel's axle
  const hold = grip(0.36, 0.36, 0.1, WHEEL.x, WHEEL.y, WHEEL.z);
  const axle = new THREE.Object3D();
  axle.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
  object.add(hold, axle);

  let tip = 0;
  /** how far a point of a wing is lifted, by where it was built */
  const rise = (x: number) => {
    const s = Math.min(1.05, Math.max(0, (Math.abs(x) - ROOT_X) / L));
    return DIHEDRAL * s + tip * s * s;
  };
  const m = new THREE.Matrix4();
  const m2 = new THREE.Matrix4();
  const last = { inWings: -1, bend: -1, wheel: NaN, needle: -1 };
  const rig: WingFuelRig = {
    root: object,
    wheel: hold,
    wheelAxis(centre, axis, zero) {
      axle.updateWorldMatrix(true, false);
      m.copy(axle.matrixWorld);
      centre.setFromMatrixPosition(m);
      axis.setFromMatrixColumn(m, 2).normalize();
      zero.setFromMatrixColumn(m, 1).normalize();
    },
    set(inWings, bend, wheelAngle, needle) {
      const moved = Math.abs(bend - last.bend) > 1e-4;
      if (moved) {
        last.bend = bend;
        tip = bend * BEND;
        solid.deform('wings', (v) => (v.y += rise(v.x)));
        clear.deform('wings', (v) => (v.y += rise(v.x)));
      }
      if (moved || Math.abs(inWings - last.inWings) > 1e-4) {
        last.inWings = inWings;
        // a sliver is left in an empty tank so its floor never flickers
        const level = Math.max(0.002, inWings * (TANK.height - 0.008));
        for (const name of ['fuelRight', 'fuelLeft']) solid.deform(name, (v) => (v.y = tankFloor + 0.002 + v.y * level + rise(v.x)));
        solid.pose('fuelBody', m.makeScale(1, Math.max(0.002, (1 - inWings) * (BODY_TANK.h - 0.012)), 1).setPosition(0, BODY_TANK.y0 + 0.006, 0));
      }
      if (wheelAngle !== last.wheel) {
        last.wheel = wheelAngle;
        solid.pose('wheel', m.makeRotationZ(wheelAngle).setPosition(WHEEL.x, WHEEL.y, WHEEL.z));
      }
      if (Math.abs(needle - last.needle) > 1e-4) {
        last.needle = needle;
        m2.makeRotationZ((Math.PI * 3) / 4 - Math.max(0, Math.min(1, needle)) * ((Math.PI * 3) / 2));
        solid.pose('needle', m2.setPosition(DIAL.x, DIAL.y, DIAL.z + 0.004));
      }
    },
    wingPoint(side, metres, out) {
      const x = ROOT_X + (metres / REAL) * L;
      return out.set(side * x, ROOT_Y + rise(x), 0.05);
    },
    wingDepth: SKIN + TANK.height + 0.008,
    bodyTank: new THREE.Vector3(0, BODY_TANK.y0 + BODY_TANK.h / 2, 0.18),
    rootTop: new THREE.Vector3(0, CY + R, 0.05),
    dialMax: DIAL.max,
    setHighlight(on) {
      solidMat.emissive.setHex(on ? 0x1c1608 : 0x000000);
    },
  };
  // at rest: half the fuel in the wings, the wings bent as that asks
  rig.set(0.5, 0.8, 0, 0.8);

  return {
    object,
    rig,
    // the dock covers the foot of the screen, so the shot aims above the middle of the exhibit
    shot: { position: [0, 1.62, 4.1], target: [0, 1.36, 0.1], fov: 46 },
    dispose() {
      solid.dispose();
      clear.dispose();
      hold.geometry.dispose();
    },
  };
}

/** Turn a mirrored geometry's faces the right way out again. */
function flip(g: THREE.BufferGeometry): void {
  const p = g.attributes.position;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i + 1);
    b.fromBufferAttribute(p, i + 2);
    p.setXYZ(i + 1, b.x, b.y, b.z);
    p.setXYZ(i + 2, a.x, a.y, a.z);
  }
}
