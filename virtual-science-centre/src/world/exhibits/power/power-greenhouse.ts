// The greenhouse model: a slice of the Earth's curved ground with the air above it and black space at the top.
// A steel wire runs through the air with seven clips on it, and seven big models of a carbon dioxide molecule
// lie in a tray in front, to be hung on the wire. To the left two columns show the energy that comes in and the
// energy that goes out each second; to the right a thermometer shows the ground.
// Built around its own origin with the visitor on the +z side. While nobody plays it is three draw calls: the
// printed sheet (sky, scales and labels), the molecules, and the three columns.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface GreenhouseRig {
  /** the exhibit's own space: x to the visitor's right, y up, z towards the visitor */
  root: THREE.Object3D;
  /** what the hand takes hold of: one for each molecule */
  grips: THREE.Object3D[];
  /** where molecule i lies in the tray, and where the n-th one hangs on the wire */
  tray(i: number, out: THREE.Vector3): THREE.Vector3;
  wire(n: number, out: THREE.Vector3): THREE.Vector3;
  /** above this height a molecule that is let go hangs itself on the wire */
  catchAbove: number;
  /** place a molecule: how far it is turned about z and how much it is stretched along its own length (1 at rest) */
  setMolecule(i: number, position: THREE.Vector3, tilt: number, stretch: number): void;
  moleculesMoved(): void;
  /** the columns: energy in and out in J each second for each square metre, and the ground in °C */
  setColumns(energyIn: number, energyOut: number, celsius: number): void;
  /** the height of the ground at x, the top of the air and the half-width of the slice, and the depth at which the rays are drawn */
  groundAt(x: number): number;
  space: number;
  half: number;
  rayZ: number;
  /** a sheet that lies just over the ground, for ice */
  iceGeometry(): THREE.BufferGeometry;
  tops: { energyIn: THREE.Object3D; energyOut: THREE.Object3D; ground: THREE.Object3D };
}

const N = 7;
const TABLE = 0.78;
const HALF = 1.02;
/** the slice of ground: the height of its middle and of its ends */
const CROWN = 1.12;
const EDGE = 1.03;
const TOP = 2.36;
const BACK = -0.36;
const WIRE_Y = 1.72;
const WIRE_Z = -0.02;
const SCALE = { y0: 0.98, y1: 2.12, energy: 300, cold: -30, hot: 40 };
const IN_X = -1.36;
const OUT_X = -1.17;
const HEAT_X = 1.17;
const groundAt = (x: number) => CROWN - (CROWN - EDGE) * (x / HALF) * (x / HALF);
const energyY = (j: number) => SCALE.y0 + ((SCALE.y1 - SCALE.y0) * j) / SCALE.energy;
const heatY = (t: number) => SCALE.y0 + ((SCALE.y1 - SCALE.y0) * (t - SCALE.cold)) / (SCALE.hot - SCALE.cold);

export function build(kit: ExhibitKit): Exhibit<GreenhouseRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.timber.box(3.0, 0.06, 1.12, 0, TABLE - 0.03, 0.08, 0xa97c4b);
  kit.paint.box(2.8, TABLE - 0.06, 0.9, 0, (TABLE - 0.06) / 2, 0.05, 0x24505a);
  kit.paint.box(2.86, 0.08, 0.96, 0, 0.04, 0.05, 0x1a2b33);
  // the back board that carries the printed sheet
  kit.paint.box(3.02, TOP - TABLE + 0.08, 0.05, 0, (TOP + TABLE) / 2 + 0.02, BACK - 0.035, 0x1a2b33);
  // the ground: a curved slab, soil below and grass on top, with a shallow sea at the right
  const slab = (y: (x: number) => number, down: number, z0: number, z1: number, x0: number, x1: number) => {
    const shape = new THREE.Shape();
    const steps = 14;
    shape.moveTo(x0, y(x0) - down);
    for (let i = 0; i <= steps; i++) {
      const x = x0 + ((x1 - x0) * i) / steps;
      shape.lineTo(x, y(x));
    }
    for (let i = steps; i > 0; i--) {
      const x = x0 + ((x1 - x0) * i) / steps;
      shape.lineTo(x, y(x) - down);
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false });
    return g.translate(0, 0, z0);
  };
  kit.paint.add(slab(groundAt, 0.05, BACK, 0.28, -HALF, 0.42), 0x5f8f3e);
  kit.paint.add(slab((x) => groundAt(x) - 0.018, 0.04, BACK, 0.28, 0.42, HALF), 0x2d78a8);
  kit.paint.add(slab((x) => groundAt(x) - 0.05, 0.2, BACK, 0.275, -HALF, HALF), 0x7a5636);
  kit.paint.box(HALF * 2 + 0.04, 0.06, 0.68, 0, TABLE + 0.03, -0.04, 0x1a2b33);
  // small things on the ground, kept low so the rays above them stay clear
  const tree = (x: number, z: number, s: number) => {
    const y = groundAt(x);
    kit.paint.cyl(0.006 * s, 0.008 * s, 0.05 * s, x, y, z, 0x6b4a2a, 5);
    kit.paint.add(place(new THREE.ConeGeometry(0.035 * s, 0.09 * s, 6), x, y + 0.08 * s, z), 0x2f6b36);
  };
  for (const [x, z, s] of [[-0.94, 0.1, 1], [-0.86, -0.12, 1.2], [-0.8, 0.18, 0.9], [-0.42, -0.2, 1.1], [-0.33, 0.2, 0.9], [0.02, -0.22, 1.2], [0.3, 0.16, 1], [0.24, -0.1, 0.8]] as const) tree(x, z, s);
  for (const [x, z, h, c] of [[-0.62, -0.1, 0.09, 0xe8e0cf], [-0.55, 0.02, 0.13, 0xd9cdb4], [-0.13, 0.06, 0.07, 0xe8e0cf], [-0.05, 0.1, 0.1, 0xcfd6da]] as const) kit.paint.box(0.055, h, 0.055, x, groundAt(x) + h / 2 - 0.005, z, c);
  // the wire through the air, and the tray the molecules lie in
  kit.steel.beam([-HALF, WIRE_Y + 0.1, WIRE_Z], [HALF, WIRE_Y + 0.1, WIRE_Z], 0.012, 0xc9d0d6);
  for (const s of [-1, 1]) kit.steel.beam([s * HALF, WIRE_Y + 0.1, WIRE_Z], [s * HALF, WIRE_Y + 0.1, BACK], 0.016, 0x8b929b);
  kit.paint.box(2.5, 0.025, 0.22, 0, TABLE + 0.0125, 0.46, 0x31424c);
  for (const z of [0.35, 0.57]) kit.paint.box(2.54, 0.05, 0.02, 0, TABLE + 0.025, z, 0x4b5f6b);
  for (const x of [-1.26, 1.26]) kit.paint.box(0.02, 0.05, 0.24, x, TABLE + 0.025, 0.46, 0x4b5f6b);
  kit.colliders.push(boxCollider(0, 1.2, 0.05, 3.0, 2.4, 1.15));

  /* ---- the printed sheet: sky, scales and labels, one mesh ---- */
  const W = 1280;
  const H = 768;
  const PX = 420;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  const parts: THREE.BufferGeometry[] = [];
  /** paint a patch of the sheet at (px, py) and stand it in the exhibit */
  const print = (w: number, h: number, px: number, py: number, at: [number, number, number], draw: (w: number, h: number) => void, rx = 0) => {
    const pw = Math.round(w * PX);
    const ph = Math.round(h * PX);
    c.save();
    c.translate(px, py);
    c.beginPath();
    c.rect(0, 0, pw, ph);
    c.clip();
    draw(pw, ph);
    c.restore();
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (px + 1 + uv.getX(i) * (pw - 2)) / W, 1 - (py + 1 + (1 - uv.getY(i)) * (ph - 2)) / H);
    parts.push(place(g, at[0], at[1], at[2], rx));
  };
  const skyH = TOP - 0.86;
  print(HALF * 2, skyH, 0, 0, [0, 0.86 + skyH / 2, BACK], (w, h) => {
    const g = c.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, '#a8d4ec');
    g.addColorStop(0.3, '#6fb2dd');
    g.addColorStop(0.62, '#2a5f9c');
    g.addColorStop(0.8, '#0d2346');
    g.addColorStop(1, '#050914');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * w;
      const y = Math.pow(Math.sin(i * 37.3) * 0.5 + 0.5, 1.4) * h * 0.24;
      c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(i * 7.1));
      c.fillRect(x, y, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
    }
    c.globalAlpha = 1;
    // the Sun, at the edge of the picture (not to scale)
    const s = c.createRadialGradient(0, 0, 10, 0, 0, 150);
    s.addColorStop(0, '#fffbe0');
    s.addColorStop(0.45, '#ffe27a');
    s.addColorStop(0.6, 'rgba(255,205,80,0.5)');
    s.addColorStop(1, 'rgba(255,190,60,0)');
    c.fillStyle = s;
    c.fillRect(0, 0, 160, 160);
    c.fillStyle = '#e8eefc';
    c.font = `700 30px ${BODY}`;
    c.textAlign = 'right';
    c.textBaseline = 'middle';
    c.fillText('space', w - 18, 26);
    c.fillText('air', w - 18, h * 0.42);
  });
  const PLATE = 0.45;
  const scaleY = (y: number, h: number) => ((TOP - y) / skyH) * h;
  print(PLATE, skyH, 866, 0, [-1.02 - PLATE / 2 - 0.02, 0.86 + skyH / 2, BACK + 0.001], (w, h) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d2530';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 27px ${FONT}`;
    c.fillText('Energy', w / 2, 24);
    c.font = `600 21px ${BODY}`;
    c.fillText('J each second', w / 2, 50);
    c.fillText('for each m²', w / 2, 73);
    const x = (v: number) => ((v + 1.02 + PLATE + 0.02) / PLATE) * w;
    c.fillStyle = '#d9d5c8';
    for (const at of [IN_X, OUT_X]) c.fillRect(x(at) - 30, scaleY(SCALE.y1, h), 60, scaleY(SCALE.y0, h) - scaleY(SCALE.y1, h));
    // the line at 240, across both
    c.strokeStyle = '#1d2530';
    c.lineWidth = 3;
    c.setLineDash([10, 7]);
    c.beginPath();
    c.moveTo(4, scaleY(energyY(240), h));
    c.lineTo(w - 4, scaleY(energyY(240), h));
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#1d2530';
    c.font = `800 26px ${BODY}`;
    c.fillText('240', w / 2 - 3, scaleY(energyY(240), h) - 18);
    c.fillStyle = '#7a5200';
    c.fillText('in', x(IN_X), scaleY(SCALE.y0, h) + 24);
    c.fillStyle = '#a3260f';
    c.fillText('out', x(OUT_X), scaleY(SCALE.y0, h) + 24);
  });
  print(PLATE, skyH, 1066, 0, [1.02 + PLATE / 2 + 0.02, 0.86 + skyH / 2, BACK + 0.001], (w, h) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d2530';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 27px ${FONT}`;
    c.fillText('Ground', w / 2, 24);
    c.font = `600 21px ${BODY}`;
    c.fillText('temperature', w / 2, 50);
    const x = ((HEAT_X - 1.04) / PLATE) * w;
    c.fillStyle = '#d9d5c8';
    c.fillRect(x - 24, scaleY(SCALE.y1, h), 48, scaleY(SCALE.y0, h) - scaleY(SCALE.y1, h));
    c.textAlign = 'left';
    c.font = `700 24px ${BODY}`;
    for (const t of [-30, -18, 0, 15, 30, 40]) {
      const y = scaleY(heatY(t), h);
      c.fillStyle = t === 15 ? '#1f6b3a' : '#1d2530';
      c.fillRect(x + 26, y - 1.5, 12, 3);
      c.fillText(`${t < 0 ? '−' : ''}${Math.abs(t)} °C`, x + 43, y);
    }
  });
  print(1.7, 0.16, 0, 700 - 60, [0, 0.44, 0.502], (w, h) => {
    c.fillStyle = '#24505a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe39a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.6}px ${FONT}`;
    c.fillText('The greenhouse effect', w / 2, h * 0.54);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const sheetMat = new THREE.MeshStandardMaterial({ map, roughness: 0.8 });
  object.add(new THREE.Mesh(merge(parts), sheetMat));

  /* ---- the molecules: O=C=O, each one instance of a single geometry ---- */
  const ball = (r: number, x: number, colour: number) => tint(new THREE.IcosahedronGeometry(r, 2).translate(x, 0, 0), colour);
  const bond = (y: number) => tint(place(new THREE.CylinderGeometry(0.009, 0.009, 0.17, 6), 0, y, 0, 0, 0, Math.PI / 2).toNonIndexed(), 0xd9dee3);
  const molGeo = merge([ball(0.044, 0, 0x2b2f36), ball(0.04, -0.083, 0xc8281e), ball(0.04, 0.083, 0xc8281e), bond(0.014), bond(-0.014)]);
  const molMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 });
  const molecules = new THREE.InstancedMesh(molGeo, molMat, N);
  molecules.frustumCulled = false;
  object.add(molecules);
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const gripGeo = new THREE.BoxGeometry(0.25, 0.1, 0.1);
  const grips = Array.from({ length: N }, () => new THREE.Mesh(gripGeo, unseen));
  object.add(...grips);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const S = new THREE.Vector3();
  const P = new THREE.Vector3();
  const Zaxis = new THREE.Vector3(0, 0, 1);
  const tray = (i: number, out: THREE.Vector3) => out.set((i - (N - 1) / 2) * 0.34, TABLE + 0.07, 0.46);
  const wire = (n: number, out: THREE.Vector3) => out.set((n - (N - 1) / 2) * 0.275, WIRE_Y, WIRE_Z);
  const setMolecule = (i: number, position: THREE.Vector3, tilt: number, stretch: number) => {
    molecules.setMatrixAt(i, M.compose(position, Q.setFromAxisAngle(Zaxis, tilt), S.set(stretch, 1, 1)));
    grips[i].position.copy(position);
  };

  /* ---- the three columns: one instance of a box each ---- */
  const barMat = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), barMat, 3);
  bars.frustumCulled = false;
  const colour = new THREE.Color();
  [0xf2b713, 0xd2432a, 0xd2432a].forEach((hex, i) => bars.setColorAt(i, colour.setHex(hex)));
  object.add(bars);
  const tops = { energyIn: new THREE.Object3D(), energyOut: new THREE.Object3D(), ground: new THREE.Object3D() };
  object.add(tops.energyIn, tops.energyOut, tops.ground);
  Q.identity();
  const NOQ = new THREE.Quaternion();
  const setColumns = (energyIn: number, energyOut: number, celsius: number) => {
    const put = (i: number, x: number, w: number, y: number, top: THREE.Object3D) => {
      const h = Math.max(0.004, Math.min(SCALE.y1, y) - SCALE.y0);
      bars.setMatrixAt(i, M.compose(P.set(x, SCALE.y0, BACK + 0.03), NOQ, S.set(w, h, 0.05)));
      top.position.set(x, SCALE.y0 + h, BACK + 0.06);
    };
    put(0, IN_X, 0.12, energyY(energyIn), tops.energyIn);
    put(1, OUT_X, 0.12, energyY(energyOut), tops.energyOut);
    put(2, HEAT_X, 0.09, heatY(celsius), tops.ground);
    bars.instanceMatrix.needsUpdate = true;
  };
  setColumns(240, 240, -18);
  for (let i = 0; i < N; i++) setMolecule(i, tray(i, P).clone(), 0, 1);

  const rig: GreenhouseRig = {
    root: object,
    grips,
    tray,
    wire,
    catchAbove: 1.3,
    setMolecule,
    moleculesMoved() {
      molecules.instanceMatrix.needsUpdate = true;
    },
    setColumns,
    groundAt,
    space: TOP - 0.03,
    half: HALF,
    rayZ: 0.1,
    iceGeometry() {
      const g = new THREE.PlaneGeometry(HALF * 2, 0.632, 24, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.042);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, groundAt(p.getX(i)) + 0.006);
      g.computeVertexNormals();
      return g;
    },
    tops,
  };
  return {
    object,
    rig,
    shot: { position: [0, 1.95, 3.95], target: [0, 1.56, 0], fov: 46 },
    dispose() {
      map.dispose();
      sheetMat.dispose();
      molGeo.dispose();
      molMat.dispose();
      gripGeo.dispose();
      unseen.dispose();
      barMat.dispose();
      bars.geometry.dispose();
      bars.dispose();
      molecules.dispose();
    },
  };
}
