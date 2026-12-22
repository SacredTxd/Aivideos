// The hull test chamber, on the cabin's north wall aft: a glass pressure chamber full of water with three
// sealed model hulls of the same metal inside (a box, a round hull with a thin wall and a round hull with a
// thick wall), a hand pump that raises the pressure of the water, a release valve and a gauge screen. The
// box dents first, then the thin round hull; the thick round hull holds. The simulation adds the pressure
// arrows, square to every surface.
// Built around its own origin: the visitor stands on the +z side; the wall is behind the exhibit.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { HULL } from '../../../stations/data/ocean/ocean-hull';
import { forceOn, group, kPa, newtons, pressureAt } from '../../../stations/sims/ocean/ocean-hull.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** What the gauge screen shows. */
export interface HullView {
  /** the chamber's pressure, as the depth of sea whose water adds it, in metres */
  depth: number;
  /** the same, as the needle shows it while it swings */
  needle: number;
  /** the depth-equivalent at which the box hull dented, or null while it holds */
  boxAt: number | null;
  /** the same for the thin round hull */
  thinAt: number | null;
  /** true once the thick round hull has been taken to the pressure of 1000 m */
  done: boolean;
}

export interface HullRig {
  /** the pump handle's grip: the part to take hold of */
  handle: THREE.Object3D;
  /** where the grip rests and the way it is pushed (down), in world space; it travels `handleTravel` metres */
  handleLine(origin: THREE.Vector3, dir: THREE.Vector3): void;
  handleTravel: number;
  /** 0 at rest (up), 1 pushed right down */
  setHandle(v: number): void;
  /** the release valve: tap it */
  valve: THREE.Object3D;
  /** how many hulls have dented: 0 none, 1 the box, 2 the box and the thin round hull */
  setHulls(dented: 0 | 1 | 2): void;
  draw(view: HullView): void;
  /** where each pressure arrow touches a hull and the way it points (square to the surface, inwards), in world space */
  arrowSpots(): { tip: THREE.Vector3; dir: THREE.Vector3 }[];
  /** places for the name tags */
  tags: { box: THREE.Object3D; thin: THREE.Object3D; thick: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const BOARD = 0x1d3a5c;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
/** the three model hulls are of the same metal */
const METAL = 0xcfd4da;
const RED = 0xc0392b;
/** the wall board's face */
const FACE = -0.81;
/** the chamber: its middle, and its size */
const CH = { x: 0.18, y: 1.86, w: 1.9, h: 0.72, d: 0.36 };
/** the hulls stand in the middle of the chamber's depth */
const HZ = FACE + 0.2;
const BOX = { x: CH.x - 0.57, s: 0.26, d: 0.22 };
const THIN = { x: CH.x, r: 0.14 };
const THICK = { x: CH.x + 0.57, r: 0.14 };
const PUMP = { x: 1.52, top: 2.26, travel: 0.32 };
const VALVE = { x: 1.52, y: 1.4 };
/** the gauge screen: clear of the chamber's end cap, which stands out from the wall */
const SCREEN = { x: -1.43, y: 1.84, w: 0.72, h: 0.96 };
/** the gauge's scale ends here, in kPa */
const SCALE = 12_000;

/** The box hull: with `dent` above zero its flat sides are bent inwards by that many metres at their middles. */
function boxHull(dent: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(BOX.s, BOX.s, BOX.d, 6, 6, 6);
  if (dent > 0) {
    const p = g.attributes.position as THREE.BufferAttribute;
    const n = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const nx = n.getX(i);
      const ny = n.getY(i);
      const nz = n.getZ(i);
      const x = p.getX(i) / (BOX.s / 2);
      const y = p.getY(i) / (BOX.s / 2);
      const z = p.getZ(i) / (BOX.d / 2);
      // across each face: nothing at the edges, where the next side holds it, and most in the middle
      const [u, v] = Math.abs(nx) > 0.5 ? [y, z] : Math.abs(ny) > 0.5 ? [x, z] : [x, y];
      const bend = dent * Math.cos((u * Math.PI) / 2) ** 2 * Math.cos((v * Math.PI) / 2) ** 2;
      p.setXYZ(i, p.getX(i) - nx * bend, p.getY(i) - ny * bend, p.getZ(i) - nz * bend);
    }
    g.computeVertexNormals();
  }
  return tint(place(g, BOX.x, CH.y, HZ), METAL);
}

/** A round hull. Each dimple is a direction, how wide it is (radians) and how deep (metres). */
function roundHull(x: number, r: number, dimples: [number, number, number, number, number][]): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(r, 28, 18);
  if (dimples.length) {
    const p = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    const d = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const len = v.length();
      if (len < 1e-6) continue;
      let rr = r;
      for (const [dx, dy, dz, wide, deep] of dimples) {
        const a = v.angleTo(d.set(dx, dy, dz));
        if (a < wide) rr -= deep * 0.5 * (1 + Math.cos((Math.PI * a) / wide));
      }
      v.multiplyScalar(rr / len);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
  }
  return tint(place(g, x, CH.y, HZ), METAL);
}

export function build(kit: ExhibitKit): Exhibit<HullRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the cabinet, the wall board, the chamber's frame, the pump's body, the valve ---- */
  kit.paint.box(3.7, 1.04, 0.24, 0.02, 0.52, -0.77, NAVY);
  kit.steel.box(3.76, 0.05, 0.32, 0.02, 1.065, -0.74, DARK);
  kit.paint.box(3.7, 1.46, 0.08, 0.02, 1.82, FACE - 0.04, BOARD);
  kit.colliders.push(boxCollider(0.02, 1.3, -0.66, 3.76, 2.6, 0.5));
  // the chamber: a dark back, a steel cap at each end and a rail above and below; the glass is its own mesh
  const cz = FACE + CH.d / 2;
  kit.paint.box(CH.w, CH.h, 0.012, CH.x, CH.y, FACE + 0.006, 0x0c2036);
  for (const side of [-1, 1]) kit.steel.box(0.08, CH.h + 0.12, CH.d + 0.06, CH.x + side * (CH.w / 2 + 0.04), CH.y, cz, STEEL);
  for (const side of [-1, 1]) kit.steel.box(CH.w + 0.16, 0.05, CH.d + 0.06, CH.x, CH.y + side * (CH.h / 2 + 0.025), cz, DARK);
  // a stand under each hull
  const floor = CH.y - CH.h / 2;
  kit.steel.cyl(0.012, 0.022, CH.h / 2 - BOX.s / 2, BOX.x, floor, HZ, STEEL, 8);
  kit.steel.cyl(0.012, 0.022, CH.h / 2 - THIN.r + 0.004, THIN.x, floor, HZ, STEEL, 8);
  kit.steel.cyl(0.012, 0.022, CH.h / 2 - THICK.r + 0.004, THICK.x, floor, HZ, STEEL, 8);
  // the pump: a slot for the handle, the barrel under it and the pipe to the chamber
  const slotY = PUMP.top - PUMP.travel / 2;
  kit.steel.box(0.14, PUMP.travel + 0.24, 0.03, PUMP.x, slotY, FACE + 0.015, STEEL);
  kit.paint.box(0.04, PUMP.travel + 0.12, 0.012, PUMP.x, slotY, FACE + 0.034, 0x0c1118);
  kit.paint.cyl(0.055, 0.055, 0.26, PUMP.x, 1.56, FACE + 0.07, 0xe0662a, 14);
  kit.steel.beam([PUMP.x, 1.62, FACE + 0.05], [CH.x + CH.w / 2 + 0.08, 1.62, FACE + 0.05], 0.022, STEEL);
  // the release valve: a small red wheel on a stub of pipe
  kit.steel.add(place(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 10), VALVE.x, VALVE.y, FACE + 0.045, Math.PI / 2), STEEL);
  kit.paint.add(place(new THREE.TorusGeometry(0.07, 0.016, 8, 22), VALVE.x, VALVE.y, FACE + 0.09), RED);
  kit.paint.box(0.14, 0.018, 0.014, VALVE.x, VALVE.y, FACE + 0.09, RED);
  kit.paint.box(0.018, 0.14, 0.014, VALVE.x, VALVE.y, FACE + 0.09, RED);
  kit.steel.beam([VALVE.x, VALVE.y + 0.02, FACE + 0.04], [VALVE.x, 1.56, FACE + 0.04], 0.016, STEEL);
  // the gauge screen's case
  kit.paint.box(SCREEN.w + 0.08, SCREEN.h + 0.08, 0.05, SCREEN.x, SCREEN.y, FACE + 0.02, DARK);

  /* ---- printed plates ---- */
  const words = (lines: string[], colour = '#ffffff', weight = 800) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${weight} ${(h / lines.length) * 0.72}px ${FONT}`;
    lines.forEach((t, i) => c.fillText(t, w / 2, ((i + 0.55) / lines.length) * h));
  };
  const nameY = floor - 0.12;
  kit.plates.add(0.5, 0.12, [BOX.x, nameY, FACE + 0.002], words(['BOX HULL', `wall ${HULL.wall.box} mm`], '#ffffff', 700));
  kit.plates.add(0.5, 0.12, [THIN.x, nameY, FACE + 0.002], words(['ROUND HULL', `thin wall, ${HULL.wall.thin} mm`], '#ffffff', 700));
  kit.plates.add(0.5, 0.12, [THICK.x, nameY, FACE + 0.002], words(['ROUND HULL', `thick wall, ${HULL.wall.thick} mm`], '#ffffff', 700));
  kit.plates.add(2.0, 0.062, [CH.x, nameY - 0.13, FACE + 0.002], words(['Three sealed model hulls of the same metal, with air inside, in water'], '#bcd9f5', 700));
  kit.plates.add(0.3, 0.12, [PUMP.x, PUMP.top + 0.2, FACE + 0.002], words(['PUMP', 'push down'], '#ffffff', 700));
  kit.plates.add(0.34, 0.065, [VALVE.x, VALVE.y - 0.13, FACE + 0.002], words(['RELEASE'], '#ffffff', 700));
  kit.plates.add(1.7, 0.3, [0.02, 0.62, -0.648], (c, w, h) => {
    c.fillStyle = '#0e2b52';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${FONT}`;
    c.fillText('Hull test chamber', w / 2, h * 0.34);
    c.font = `600 ${h * 0.2}px ${BODY}`;
    c.fillStyle = '#bcd9f5';
    c.fillText('Pump up the pressure. Which hull dents first?', w / 2, h * 0.75);
  });

  /* ---- the three hulls: one mesh, with a geometry for each stage of the test ---- */
  const dimples: [number, number, number, number, number][] = [
    [0.5, 0.3, 0.8, 0.8, 0.1],
    [-0.8, -0.2, 0.5, 0.62, 0.07],
    [0.1, -0.9, 0.4, 0.5, 0.05],
  ];
  const stages = [
    merge([boxHull(0), roundHull(THIN.x, THIN.r, []), roundHull(THICK.x, THICK.r, [])]),
    merge([boxHull(0.062), roundHull(THIN.x, THIN.r, []), roundHull(THICK.x, THICK.r, [])]),
    merge([boxHull(0.062), roundHull(THIN.x, THIN.r, dimples), roundHull(THICK.x, THICK.r, [])]),
  ];
  const hullMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35 });
  const hulls = new THREE.Mesh(stages[0], hullMat);
  hulls.name = 'ocean-test-hulls';
  object.add(hulls);

  /* ---- the chamber's glass and the water in it ---- */
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd4ee, transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(CH.w, CH.h, CH.d - 0.02), glassMat);
  glass.position.set(CH.x, CH.y, cz + 0.012);
  glass.renderOrder = 2;
  object.add(glass);

  /* ---- the pump handle: a grip that slides down its slot ---- */
  const handleMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35, emissive: 0x000000 });
  const handleGeo = merge([
    tint(place(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), 0, 0, 0.06, Math.PI / 2), 0xc9ced6),
    tint(place(new THREE.CylinderGeometry(0.036, 0.036, 0.26, 14), 0, 0, 0.13, 0, 0, Math.PI / 2), 0xf08a24),
  ]);
  const handle = new THREE.Mesh(handleGeo, handleMat);
  handle.position.set(PUMP.x, PUMP.top, FACE + 0.03);
  object.add(handle);

  /* ---- the release valve's place for the hand: the wheel itself is part of the board ---- */
  const valve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.12), new THREE.MeshBasicMaterial({ visible: false }));
  valve.position.set(VALVE.x, VALVE.y, FACE + 0.07);
  object.add(valve);

  /* ---- the gauge screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 4;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, FACE + 0.048);
  object.add(screen);
  const draw = (v: HullView) => {
    const w = canvas.width;
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, canvas.height);
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillStyle = '#8fb6d6';
    g.font = `700 24px ${BODY}`;
    g.fillText('PRESSURE ADDED', w / 2, 24);
    /* the dial: from 0 at the lower left, clockwise over the top, to the end of the scale at the lower right */
    const cx = w / 2;
    const cy = 152;
    const R = 100;
    const angle = (kpa: number) => (0.75 + 1.5 * Math.min(1, Math.max(0, kpa / SCALE))) * Math.PI;
    g.strokeStyle = '#27435e';
    g.lineWidth = 16;
    g.beginPath();
    g.arc(cx, cy, R, angle(0), angle(SCALE));
    g.stroke();
    const now = pressureAt(v.needle) / 1000;
    if (now > 0) {
      g.strokeStyle = '#c792ff';
      g.beginPath();
      g.arc(cx, cy, R, angle(0), angle(now));
      g.stroke();
    }
    g.font = `700 22px ${BODY}`;
    for (let k = 0; k <= SCALE; k += 1000) {
      const a = angle(k);
      const big = k % 4000 === 0;
      g.strokeStyle = '#d5e4f0';
      g.lineWidth = big ? 4 : 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (R - 10), cy + Math.sin(a) * (R - 10));
      g.lineTo(cx + Math.cos(a) * (R + (big ? 10 : 6)), cy + Math.sin(a) * (R + (big ? 10 : 6)));
      g.stroke();
      if (big) {
        g.fillStyle = '#d5e4f0';
        g.fillText(String(k / 1000), cx + Math.cos(a) * (R - 30), cy + Math.sin(a) * (R - 30));
      }
    }
    g.fillStyle = '#8fb6d6';
    g.font = `600 19px ${BODY}`;
    g.fillText('× 1000 kPa', cx, cy + 80);
    // the needle
    const a = angle(now);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx - Math.cos(a) * 14, cy - Math.sin(a) * 14);
    g.lineTo(cx + Math.cos(a) * (R - 18), cy + Math.sin(a) * (R - 18));
    g.stroke();
    g.lineCap = 'butt';
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(cx, cy, 10, 0, Math.PI * 2);
    g.fill();
    /* the figures: the pressure, the depth of sea that adds as much, and the force it gives on the porthole */
    const p = pressureAt(v.depth);
    g.fillStyle = '#ffffff';
    g.font = `800 46px ${FONT}`;
    g.fillText(kPa(p), cx, 274);
    g.fillStyle = '#9fc3dc';
    g.font = `600 23px ${BODY}`;
    g.fillText(v.depth > 0 ? `as at ${group(v.depth)} m down` : 'as at the surface', cx, 310);
    g.fillStyle = '#16293c';
    g.fillRect(12, 330, w - 24, 170);
    g.fillStyle = '#8fb6d6';
    g.font = `700 22px ${BODY}`;
    g.fillText('FORCE ON THE PORTHOLE', cx, 354);
    g.fillStyle = '#ffffff';
    g.font = `800 46px ${FONT}`;
    g.fillText(newtons(forceOn(p, HULL.porthole)), cx, 400);
    g.fillStyle = '#c792ff';
    g.font = `700 24px ${BODY}`;
    g.fillText('F = p × A', cx, 442);
    g.fillStyle = '#9fc3dc';
    g.font = `600 20px ${BODY}`;
    g.fillText(`${group(p)} Pa × ${HULL.porthole} m²`, cx, 474);
    screenMap.needsUpdate = true;
  };
  draw({ depth: 0, needle: 0, boxAt: null, thinAt: null, done: false });

  /* ---- places for the name tags: over each hull, inside the top of the chamber ---- */
  const mark = (x: number): THREE.Object3D => {
    const o = new THREE.Object3D();
    o.position.set(x, CH.y + CH.h / 2 + 0.07, HZ);
    object.add(o);
    return o;
  };
  const tags = { box: mark(BOX.x), thin: mark(THIN.x), thick: mark(THICK.x) };

  const rig: HullRig = {
    handle,
    handleLine(origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(PUMP.x, PUMP.top, FACE + 0.16).applyMatrix4(object.matrixWorld);
      dir.set(0, -1, 0).transformDirection(object.matrixWorld);
    },
    handleTravel: PUMP.travel,
    setHandle(v) {
      handle.position.y = PUMP.top - THREE.MathUtils.clamp(v, 0, 1) * PUMP.travel;
    },
    valve,
    setHulls(dented) {
      hulls.geometry = stages[dented];
    },
    draw,
    arrowSpots() {
      object.updateWorldMatrix(true, false);
      const out: { tip: THREE.Vector3; dir: THREE.Vector3 }[] = [];
      const add = (x: number, y: number, dx: number, dy: number) => {
        out.push({ tip: new THREE.Vector3(x, y, HZ).applyMatrix4(object.matrixWorld), dir: new THREE.Vector3(dx, dy, 0).transformDirection(object.matrixWorld) });
      };
      // the box: two arrows on each flat side, square to it
      const h = BOX.s / 2;
      const q = BOX.s / 4;
      for (const side of [-1, 1]) {
        for (const o of [-q, q]) {
          add(BOX.x + side * h, CH.y + o, -side, 0);
          add(BOX.x + o, CH.y + side * h, 0, -side);
        }
      }
      // the round hulls: eight arrows each, every one towards the centre
      for (const c of [THIN, THICK]) {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          add(c.x + Math.cos(a) * c.r, CH.y + Math.sin(a) * c.r, -Math.cos(a), -Math.sin(a));
        }
      }
      return out;
    },
    tags,
    setHighlight(on) {
      handleMat.emissive.setHex(on ? 0x331a04 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0.02, 1.85, 2.0], target: [0.02, 1.93, FACE], fov: 64 },
    dispose() {
      for (const s of stages) s.dispose();
      hullMat.dispose();
      glass.geometry.dispose();
      glassMat.dispose();
      handleGeo.dispose();
      handleMat.dispose();
      valve.geometry.dispose();
      (valve.material as THREE.Material).dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
