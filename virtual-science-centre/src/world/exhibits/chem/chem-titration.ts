// Titration bench: a burette of sodium hydroxide on a stand over a conical flask of hydrochloric acid on a
// white tile, the bottles and the pipette to the left, and a screen to the right that shows the burette's
// scale magnified, the table of titres and the working. Everything is about three times life size, so that it
// reads from the station's camera. Built around its own origin: the visitor stands on the +z side and the
// laboratory's wall is behind, at z = -1.25.
import * as THREE from 'three';
import { boxCollider, merge, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { EQUATION, INDICATOR, TITRATION } from '../../../stations/data/chem/chem-titration';
import { MENISCUS, type FlaskColour, type Run, cm3, sig } from '../../../stations/sims/chem/chem-titration.model';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText, paintStack } from '../../../core/lettering';

/** What the screen shows. */
export interface TitrationView {
  /** sodium hydroxide run in so far, in cm³: where the meniscus is on the scale */
  added: number;
  /** where the reading card's line is, as a burette reading */
  card: number;
  runs: Run[];
  /** is the titration on the bench still to be read? */
  open: boolean;
  colour: FlaskColour;
  message: string;
  /** lines of the working shown so far */
  lines: string[];
  /** the concentration found, once the working is complete */
  result: number | null;
}

export interface TitrationRig {
  /** things to take hold of: the tap, the flask, the screen, and the pipette with the bottle of acid */
  tap: THREE.Object3D;
  flask: THREE.Object3D;
  screen: THREE.Object3D;
  refill: THREE.Object3D;
  /** the tap's axis in world space: its middle, the way it points (at the visitor) and the handle's shut direction */
  tapAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** a point on the flask and the way the bench faces, in world space, for dragging the flask from side to side */
  flaskPlane(point: THREE.Vector3, normal: THREE.Vector3, right: THREE.Vector3): void;
  /** the burette's scale in world space: the 0.00 mark and the way readings grow (down). Returns metres to the cm³. */
  scaleLine(origin: THREE.Vector3, dir: THREE.Vector3): number;
  /** 0 shut, 1 fully open; `way` is +1 if the handle was turned anticlockwise to open it, -1 if clockwise */
  setTap(opening: number, way?: number): void;
  /** the level in the burette after `added` cm³ has run out */
  setLevel(added: number): void;
  /** the flask: how far it is pushed to one side (m), how much alkali is in it (cm³) and how pink it is (0 to 1) */
  setFlask(offset: number, added: number, pink: number): void;
  /** make the stream, the drop, the pink cloud and the reading card for an experiment, or free them */
  effects(on: boolean): THREE.Object3D | null;
  /** the stream (cm³/s), a falling drop (0 at the tip to 1 at the liquid, or -1 for none) and the pink cloud (0 to 1) */
  setFlow(stream: number, drop: number, cloud: number): void;
  setCard(reading: number): void;
  draw(view: TitrationView): void;
  tags: { burette: THREE.Object3D; flask: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const TOP = 1.05;
/** the burette's axis */
const B = { x: -0.9, z: -0.8 };
/** height of the 0.00 mark, and metres of scale to the cm³ */
const ZERO = 2.37;
const PER = 0.0125;
const TAP_Y = 1.635;
const TIP_Y = 1.5;
const FLASK_Y = TOP + 0.015;
const SCREEN = { x: 0.85, y: 1.64, z: -1.1, w: 2.2, h: 0.957 };
const DARK = 0x2b3037;
const STEEL = 0x8b929b;
const CLEAR = new THREE.Color(0.86, 0.93, 0.97);
const PALE = new THREE.Color(1, 0.6, 0.8);
const PINK = new THREE.Color(0.9, 0.2, 0.56);

/** radius of the inside of the flask at a height above its base */
const flaskRadius = (y: number): number => (y < 0.02 ? 0.158 : Math.max(0.044, 0.158 - (0.114 * (y - 0.02)) / 0.25));
/** depth of liquid in the flask once `added` cm³ of alkali has joined the 25.0 cm³ of acid */
const depth = (added: number): number => 0.075 + added * 0.0012;

export function build(kit: ExhibitKit): Exhibit<TitrationRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the bench, the stand, the burette's glass, the bottles and the pipette ---- */
  kit.paint.box(4, 1, 0.78, 0, 0.5, -0.8, 0xe6e9ec);
  kit.stone.box(4.1, 0.05, 0.86, 0, TOP - 0.025, -0.8, DARK);
  kit.paint.box(4, 1.5, 0.05, 0, TOP + 0.75, -1.21, 0xdedbee);
  kit.colliders.push(boxCollider(0, 1.1, -0.8, 4.1, 2.2, 0.9));
  kit.paint.box(0.56, 0.015, 0.5, B.x, TOP + 0.0075, B.z, 0xfbfbf8);
  // the stand: a heavy base, a rod and two clamps
  kit.steel.box(0.6, 0.03, 0.3, B.x - 0.02, TOP + 0.015, B.z - 0.24, 0x3a3f47);
  kit.steel.cyl(0.016, 0.016, 1.39, B.x - 0.17, TOP, B.z - 0.24, STEEL, 8);
  for (const y of [1.85, 2.3]) {
    kit.steel.beam([B.x - 0.17, y, B.z - 0.24], [B.x, y, B.z], 0.022, 0x3a3f47);
    kit.steel.cyl(0.046, 0.046, 0.04, B.x, y - 0.02, B.z, 0x3a3f47, 10);
  }
  // the burette: the tube, its taper, the tap's barrel and the tip. Its glass, and the pipette's, is one clear
  // mesh of its own (the hall's window glass is too mirror-like to see the liquid through).
  const clear: THREE.BufferGeometry[] = [
    place(new THREE.CylinderGeometry(0.036, 0.036, 2.44 - 1.7, 14, 1, true), B.x, (2.44 + 1.7) / 2, B.z),
    place(new THREE.CylinderGeometry(0.036, 0.014, 0.04, 14, 1, true), B.x, 1.68, B.z),
    place(new THREE.CylinderGeometry(0.011, 0.007, 0.1, 8, 1, true), B.x, TIP_Y + 0.05, B.z),
    place(new THREE.CylinderGeometry(0.011, 0.011, 0.84, 8), -1.58, TOP + 0.062, -0.5, 0, 0, Math.PI / 2),
    place(new THREE.SphereGeometry(0.04, 10, 8), -1.6, TOP + 0.062, -0.5, 0, 0, 0, [2.2, 1, 1]),
  ];
  const clearGeo = merge(clear);
  for (const part of clear) part.dispose();
  const clearMat = new THREE.MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  const glass = new THREE.Mesh(clearGeo, clearMat);
  glass.renderOrder = 3;
  object.add(glass);
  kit.steel.add(place(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 10), B.x, TAP_Y, B.z, Math.PI / 2), 0xdfe5ea);
  // graduations, every cm³, numbered every ten
  kit.plates.add(
    0.07,
    50 * PER + 0.04,
    [B.x, ZERO - 25 * PER, B.z + 0.038],
    (c, w, h) => {
      const y0 = (0.02 / (50 * PER + 0.04)) * h;
      const per = (h - 2 * y0) / 50;
      c.fillStyle = '#1c2233';
      c.font = `700 ${Math.round(w * 0.42)}px ${BODY}`;
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      for (let v = 0; v <= 50; v++) {
        const long = v % 10 === 0;
        c.fillRect(0, Math.round(y0 + v * per) - 1, w * (long ? 0.5 : v % 5 === 0 ? 0.36 : 0.22), 2);
        if (long) c.fillText(String(v), w, y0 + v * per);
      }
    },
    { px: 520 },
  );
  // bottles: the acid whose concentration is not known, the sodium hydroxide and the indicator
  const bottle = (x: number, z: number, r: number, h: number, colour: number, cap: number) => {
    kit.paint.cyl(r, r, h, x, TOP, z, colour, 12);
    kit.paint.cyl(r * 0.42, r * 0.8, h * 0.16, x, TOP + h, z, colour, 12);
    kit.paint.cyl(r * 0.46, r * 0.46, h * 0.12, x, TOP + h * 1.16, z, cap, 10);
  };
  bottle(-1.9, -0.95, 0.12, 0.38, 0x7a4a22, 0x1e2126);
  bottle(-1.56, -1.0, 0.12, 0.38, 0xc9dde8, 0x2e6fd0);
  // (beside the others, not in front of them: its card would lie over their names)
  bottle(-1.25, -0.83, 0.055, 0.16, 0x7a4a22, 0x1e2126);
  const words = (lines: string[], colour = '#1c2233', back: string | null = '#ffffff') => (c: CanvasRenderingContext2D, w: number, h: number) => {
    if (back) {
      c.fillStyle = back;
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    paintStack(c, lines, { w, h, max: 0.94, size: 0.62, at: 0.55, font: (i, size) => `${i === 0 ? 800 : 700} ${size}px ${i === 0 ? FONT : BODY}` });
  };
  kit.plates.add(0.22, 0.17, [-1.9, TOP + 0.2, -0.827], words(['Hydrochloric acid', '? mol/dm³']), { px: 360 });
  kit.plates.add(0.22, 0.17, [-1.56, TOP + 0.2, -0.877], words(['Sodium hydroxide', `${sig(TITRATION.alkaliConc, 3)} mol/dm³`]), { px: 360 });
  kit.plates.add(0.3, 0.07, [-1.25, TOP + 0.25, -0.77], words([INDICATOR.name]), { px: 360 });
  // the 25.0 cm³ pipette, lying on its rests
  for (const x of [-1.92, -1.3]) kit.timber.box(0.04, 0.05, 0.1, x, TOP + 0.025, -0.5, 0xb98a54);
  kit.paint.add(place(new THREE.SphereGeometry(0.045, 10, 8), -2.0, TOP + 0.062, -0.5, 0, 0, 0, [1.25, 1, 1]), 0xc8372d);
  kit.plates.add(0.34, 0.07, [-1.6, TOP + 0.04, -0.42], words(['25.0 cm³ pipette']), { px: 360 });
  // on the front of the bench: what is in the burette and the flask, and the equation
  kit.plates.add(
    3.6,
    0.42,
    [0, 0.66, -0.405],
    words(['Burette: sodium hydroxide of known concentration.   Flask: 25.0 cm³ of hydrochloric acid with phenolphthalein.', `${EQUATION.words}      ${EQUATION.symbols}`], '#1c2233', null),
    { px: 300 },
  );
  kit.paint.box(SCREEN.w + 0.08, SCREEN.h + 0.08, 0.05, SCREEN.x, SCREEN.y, SCREEN.z - 0.03, DARK);
  for (const x of [SCREEN.x - 0.8, SCREEN.x + 0.8]) kit.steel.cyl(0.03, 0.03, SCREEN.y - SCREEN.h / 2 - TOP, x, TOP, SCREEN.z - 0.03, STEEL, 8);

  /* ---- the liquid in the burette and the tap's handle: two of one cylinder ---- */
  const partMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05 });
  const parts = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12), partMat, 2);
  parts.frustumCulled = false;
  parts.setColorAt(0, new THREE.Color(0xcfe3ee));
  parts.setColorAt(1, new THREE.Color(0x2e6fd0));
  object.add(parts);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const setLevel = (added: number) => {
    const y = ZERO - Math.min(Math.max(added, 0), TITRATION.burette) * PER;
    m4.compose(v3.set(B.x, (y + 1.68) / 2, B.z), q.identity(), s3.set(0.027, Math.max(0.001, y - 1.68), 0.027));
    parts.setMatrixAt(0, m4);
    parts.instanceMatrix.needsUpdate = true;
  };
  const setTap = (opening: number, way = -1) => {
    // shut: the handle lies across the burette; fully open: it stands in line with it
    q.setFromAxisAngle(zAxis, Math.PI / 2 + (way < 0 ? -1 : 1) * Math.min(Math.max(opening, 0), 1) * (Math.PI / 2));
    m4.compose(v3.set(B.x, TAP_Y, B.z + 0.075), q, s3.set(0.017, 0.24, 0.017));
    parts.setMatrixAt(1, m4);
    parts.instanceMatrix.needsUpdate = true;
  };
  setLevel(0);
  setTap(0);

  /* ---- the flask and what is in it: one mesh, the liquid's corners coloured and moved as it fills ---- */
  const profile = (pts: [number, number][], seg: number) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const h0 = depth(0);
  const liquidGeo = profile(
    [
      [0, 0.008],
      [0.15, 0.008],
      [flaskRadius(0.02) - 0.006, 0.02],
      [flaskRadius(h0 * 0.6) - 0.006, h0 * 0.6],
      [flaskRadius(h0) - 0.006, h0],
      [0, h0],
    ],
    18,
  );
  const glassGeo = profile(
    [
      [0, 0],
      [0.158, 0],
      [0.166, 0.02],
      [0.05, 0.27],
      [0.05, 0.35],
      [0.06, 0.36],
    ],
    18,
  );
  const liquidCount = liquidGeo.attributes.position.count;
  const flaskGeo = merge([liquidGeo, glassGeo]);
  const rest = Float32Array.from(flaskGeo.attributes.position.array.slice(0, liquidCount * 3));
  const tintOf = new Float32Array(flaskGeo.attributes.position.count * 4);
  for (let i = 0; i < flaskGeo.attributes.position.count; i++) tintOf.set(i < liquidCount ? [CLEAR.r, CLEAR.g, CLEAR.b, 0.4] : [0.93, 0.97, 1, 0.2], i * 4);
  flaskGeo.setAttribute('color', new THREE.BufferAttribute(tintOf, 4));
  const flaskMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.12, metalness: 0, depthWrite: false, side: THREE.DoubleSide, emissive: 0x000000 });
  const flask = new THREE.Mesh(flaskGeo, flaskMat);
  flask.position.set(B.x, FLASK_Y, B.z);
  flask.renderOrder = 2;
  object.add(flask);
  const tone = new THREE.Color();
  let shownDepth = -1;
  let shownPink = -1;
  const setFlask = (offset: number, added: number, pink: number) => {
    flask.position.x = B.x + offset;
    flask.rotation.z = -offset * 1.6;
    const d = depth(added);
    if (Math.abs(d - shownDepth) > 1e-5) {
      shownDepth = d;
      const p = flaskGeo.attributes.position;
      for (let i = 0; i < liquidCount; i++) {
        const x0 = rest[i * 3];
        const y0 = rest[i * 3 + 1];
        const z0 = rest[i * 3 + 2];
        if (y0 < 0.03) continue;
        const y = 0.02 + ((y0 - 0.02) * (d - 0.02)) / (h0 - 0.02);
        const r0 = Math.hypot(x0, z0);
        const k = r0 < 1e-6 ? 1 : (flaskRadius(y) - 0.006) / r0;
        p.setXYZ(i, x0 * k, y, z0 * k);
      }
      p.needsUpdate = true;
    }
    if (Math.abs(pink - shownPink) > 0.004) {
      shownPink = pink;
      if (pink <= 0) tone.copy(CLEAR);
      else if (pink <= 0.3) tone.copy(CLEAR).lerp(PALE, pink / 0.3);
      else tone.copy(PALE).lerp(PINK, (pink - 0.3) / 0.7);
      const c = flaskGeo.attributes.color;
      const alpha = 0.4 + 0.45 * Math.min(1, pink / 0.3);
      for (let i = 0; i < liquidCount; i++) c.setXYZW(i, tone.r, tone.g, tone.b, alpha);
      c.needsUpdate = true;
    }
  };
  setFlask(0, 0, 0);

  /* ---- unseen boxes to take hold of: the tap, and the pipette with the bottle of acid ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grip = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const tap = grip(0.3, 0.3, 0.12, B.x, TAP_Y, B.z + 0.06);
  const refill = grip(0.95, 0.56, 0.62, -1.6, TOP + 0.28, -0.76);

  /* ---- made for an experiment: the stream, a falling drop, the pink cloud where the alkali lands, the reading card ---- */
  let fx: { group: THREE.Group; stream: THREE.Mesh; drop: THREE.Mesh; cloud: THREE.Mesh; card: THREE.Mesh; mats: THREE.Material[] } | null = null;
  const freeFx = () => {
    if (!fx) return;
    object.remove(fx.group);
    for (const o of [fx.stream, fx.drop, fx.cloud, fx.card]) o.geometry.dispose();
    for (const mat of fx.mats) mat.dispose();
    fx = null;
  };
  const surface = () => FLASK_Y + shownDepth;

  /* ---- the screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 478;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
  object.add(screen);
  const wrap = (text: string, x: number, y: number, width: number, line: number): number => {
    let row = '';
    for (const word of text.split(' ')) {
      const next = row ? `${row} ${word}` : word;
      if (row && g.measureText(next).width > width) {
        g.fillText(row, x, y);
        y += line;
        row = word;
      } else row = next;
    }
    if (row) g.fillText(row, x, y);
    return y + line;
  };
  const purple = HALL_COLOURS.chem.main;
  const draw = (v: TitrationView) => {
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#0f1724';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';

    /* the burette, magnified: half a cm³ either side of the meniscus */
    const x0 = 84;
    const x1 = 224;
    const top = 14;
    const bottom = h - 14;
    const mid = (top + bottom) / 2;
    const per = bottom - top;
    const at = (reading: number) => mid + (reading - v.added) * per;
    g.save();
    g.beginPath();
    g.rect(0, top, 270, per);
    g.clip();
    g.fillStyle = '#f4f8fb';
    g.fillRect(x0, top, x1 - x0, per);
    // the liquid, under a meniscus that curves down to its lowest point in the middle
    const rim = at(v.added - MENISCUS);
    const dip = mid + (mid - rim) * 0.34;
    g.fillStyle = '#bcd9ea';
    g.beginPath();
    g.moveTo(x0, rim);
    g.bezierCurveTo(x0 + 24, dip, x1 - 24, dip, x1, rim);
    g.lineTo(x1, bottom + 2);
    g.lineTo(x0, bottom + 2);
    g.closePath();
    g.fill();
    g.strokeStyle = '#3c6d8c';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x0, rim);
    g.bezierCurveTo(x0 + 24, dip, x1 - 24, dip, x1, rim);
    g.stroke();
    // the scale: a line every 0.1 cm³, a number at every half and whole cm³
    g.textAlign = 'right';
    for (let t = Math.floor((v.added - 0.6) * 10); t <= Math.ceil((v.added + 0.6) * 10); t++) {
      if (t < 0 || t > TITRATION.burette * 10) continue;
      const y = at(t / 10);
      const whole = t % 10 === 0;
      const half = t % 5 === 0;
      g.fillStyle = '#1c2233';
      g.fillRect(x0, y - (whole ? 2 : 1), whole ? 76 : half ? 56 : 36, whole ? 4 : 2);
      // a number that would be cut by the edge of the close-up is left out
      if (half && y > top + 14 && y < bottom - 14) {
        g.fillStyle = '#e8eef5';
        g.font = `${whole ? 800 : 700} ${whole ? 34 : 26}px ${whole ? FONT : BODY}`;
        g.fillText((t / 10).toFixed(whole ? 0 : 1), x0 - 10, y);
      }
    }
    // the reading card: its line is slid to the bottom of the meniscus
    if (v.open && v.added > 0) {
      const y = at(v.card);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(x0 - 6, y, x1 - x0 + 12, 54);
      g.fillStyle = '#d02f4b';
      g.fillRect(x0 - 12, y - 2, x1 - x0 + 24, 4);
      g.beginPath();
      g.moveTo(x1 + 12, y);
      g.lineTo(x1 + 34, y - 12);
      g.lineTo(x1 + 34, y + 12);
      g.closePath();
      g.fill();
    }
    g.restore();
    g.strokeStyle = '#8fa3b8';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x0, top);
    g.lineTo(x0, bottom);
    g.moveTo(x1, top);
    g.lineTo(x1, bottom);
    g.stroke();

    /* the table of titrations */
    const L = 292;
    g.textAlign = 'left';
    g.fillStyle = '#ffffff';
    g.font = `800 30px ${FONT}`;
    g.fillText('Titration results', L, 30);
    g.fillStyle = '#8fa3b8';
    g.font = `700 20px ${BODY}`;
    g.textAlign = 'right';
    g.fillText(`${sig(TITRATION.acidVolume, 3)} cm³ of acid  ·  ${sig(TITRATION.alkaliConc, 3)} mol/dm³ NaOH`, w - 20, 32);
    g.textAlign = 'left';
    const cols = [L, L + 128, L + 270, L + 420, L + 560];
    g.fillStyle = purple;
    g.fillRect(L - 10, 56, w - L - 4, 36);
    g.fillStyle = '#ffffff';
    g.font = `700 22px ${BODY}`;
    ['Titration', 'Final / cm³', 'Initial / cm³', 'Titre / cm³', ''].forEach((t, i) => g.fillText(t, cols[i], 75));
    const rows: (Run | null)[] = [...v.runs];
    if (v.open) rows.push(null);
    const first = Math.max(0, rows.length - 3);
    rows.slice(first).forEach((r, i) => {
      const y = 116 + i * 38;
      g.font = `700 27px ${BODY}`;
      g.fillStyle = r ? '#e8eef5' : '#8fa3b8';
      g.fillText(String(first + i + 1), cols[0] + 30, y);
      g.fillText(r ? cm3(r.final) : '?', cols[1], y);
      g.fillText('0.00', cols[2], y);
      g.fillText(r ? cm3(r.titre) : '?', cols[3], y);
      g.font = `700 22px ${BODY}`;
      if (!r) g.fillText('on the bench', cols[4], y);
      else if (r.verdict === 'accurate') {
        g.fillStyle = '#8fe0a0';
        g.fillText('pale pink: use it', cols[4], y);
      } else {
        g.fillStyle = '#ffd66b';
        g.fillText(r.verdict === 'rough' ? 'rough: leave out' : 'too pink: leave out', cols[4], y);
      }
    });

    /* below the table: the flask's colour and what to do, or the working */
    if (v.lines.length) {
      let y = 252;
      g.font = `700 26px ${BODY}`;
      v.lines.forEach((line, i) => {
        g.fillStyle = '#ffd66b';
        g.fillText(`${i + 1}`, L, y);
        g.fillStyle = '#ffffff';
        fitText(g, line, L + 30, y, w - L - 50);
        y += 40;
      });
      if (v.result !== null) {
        g.fillStyle = '#8fe0a0';
        g.font = `800 30px ${FONT}`;
        fitText(g, `The acid is ${sig(v.result, 3)} mol/dm³ (the bottle's hidden label: ${sig(TITRATION.acidConc, 3)}).`, L, h - 34, w - L - 20);
      }
    } else {
      const y = 262;
      g.fillStyle = v.colour === 'colourless' ? '#dbe9f1' : v.colour === 'pale pink' ? '#ffbcd9' : '#e6348f';
      g.fillRect(L, y - 24, 60, 48);
      g.fillStyle = '#ffffff';
      g.font = `800 34px ${FONT}`;
      g.fillText(`The flask is ${v.colour}`, L + 78, y);
      g.fillStyle = '#c7d3df';
      g.font = `700 25px ${BODY}`;
      wrap(v.message || `${INDICATOR.name} is ${INDICATOR.inAcid} in acid and ${INDICATOR.inAlkali} in alkali. Stop at the first ${INDICATOR.atEndPoint} that stays after swirling.`, L, y + 60, w - L - 24, 34);
    }
    screenMap.needsUpdate = true;
  };
  draw({ added: 0, card: -0.3, runs: [], open: true, colour: 'colourless', message: '', lines: [], result: null });

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };

  const rig: TitrationRig = {
    tap,
    flask,
    screen,
    refill,
    tapAxis(centre, axis, zero) {
      object.updateWorldMatrix(true, false);
      centre.set(B.x, TAP_Y, B.z + 0.075).applyMatrix4(object.matrixWorld);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(1, 0, 0).transformDirection(object.matrixWorld);
    },
    flaskPlane(point, normal, right) {
      object.updateWorldMatrix(true, false);
      point.set(B.x, FLASK_Y + 0.15, B.z).applyMatrix4(object.matrixWorld);
      normal.set(0, 0, 1).transformDirection(object.matrixWorld);
      right.set(1, 0, 0).transformDirection(object.matrixWorld);
    },
    scaleLine(origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(B.x, ZERO, B.z).applyMatrix4(object.matrixWorld);
      dir.set(0, -1, 0).transformDirection(object.matrixWorld);
      return PER;
    },
    setTap,
    setLevel,
    setFlask,
    effects(on) {
      freeFx();
      if (!on) return null;
      const wet = new THREE.MeshBasicMaterial({ color: 0xdff1fb, transparent: true, opacity: 0.85 });
      const pink = new THREE.MeshBasicMaterial({ color: 0xf04a9c, transparent: true, opacity: 0, depthWrite: false });
      const paper = new THREE.MeshBasicMaterial({ vertexColors: true });
      const group = new THREE.Group();
      const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), wet);
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), wet);
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), pink);
      cloud.renderOrder = 3;
      // a white card with a dark line across it, held behind the burette
      const cardGeo = merge([place(new THREE.PlaneGeometry(0.24, 0.12), 0, 0, 0), place(new THREE.PlaneGeometry(0.24, 0.012), 0, 0, 0.001)]);
      const tint = new Float32Array(cardGeo.attributes.position.count * 3);
      for (let i = 0; i < cardGeo.attributes.position.count; i++) tint.set(i < cardGeo.attributes.position.count / 2 ? [1, 1, 1] : [0.82, 0.18, 0.3], i * 3);
      cardGeo.setAttribute('color', new THREE.BufferAttribute(tint, 3));
      const card = new THREE.Mesh(cardGeo, paper);
      card.position.set(B.x, ZERO + 0.3 * PER, B.z - 0.05);
      stream.visible = drop.visible = cloud.visible = false;
      group.add(stream, drop, cloud, card);
      object.add(group);
      fx = { group, stream, drop, cloud, card, mats: [wet, pink, paper] };
      return card;
    },
    setFlow(stream, drop, cloud) {
      if (!fx) return;
      const s = surface();
      fx.stream.visible = stream > 0;
      if (fx.stream.visible) {
        fx.stream.position.set(B.x, (TIP_Y + s) / 2, B.z);
        fx.stream.scale.set(0.6 + stream, TIP_Y - s, 0.6 + stream);
      }
      fx.drop.visible = drop >= 0;
      if (fx.drop.visible) fx.drop.position.set(B.x, TIP_Y - 0.01 - drop * drop * (TIP_Y - 0.01 - s), B.z);
      fx.cloud.visible = cloud > 0.02;
      if (fx.cloud.visible) {
        fx.cloud.position.set(flask.position.x, s - 0.02, B.z);
        fx.cloud.scale.set(1 + cloud * 0.8, 0.5 + cloud * 0.3, 1 + cloud * 0.8);
        (fx.cloud.material as THREE.MeshBasicMaterial).opacity = Math.min(0.75, cloud);
      }
    },
    setCard(reading) {
      if (fx) fx.card.position.y = ZERO - reading * PER;
    },
    draw,
    tags: { burette: tag(B.x - 0.6, 2.05, B.z), flask: tag(B.x - 0.6, 1.55, B.z) },
    setHighlight(on) {
      flaskMat.emissive.setHex(on ? 0x101418 : 0x000000);
    },
  };

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the screen the panel leaves free
    shot: { position: [0.05, 1.9, 3.15], target: [0.05, 1.72, -0.83], fov: 40 },
    dispose() {
      freeFx();
      clearGeo.dispose();
      clearMat.dispose();
      parts.geometry.dispose();
      partMat.dispose();
      parts.dispose();
      flaskGeo.dispose();
      liquidGeo.dispose();
      glassGeo.dispose();
      flaskMat.dispose();
      tap.geometry.dispose();
      refill.geometry.dispose();
      unseen.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
