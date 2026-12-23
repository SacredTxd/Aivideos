// The prism bench: a lamp sends a narrow beam of white light along a dark bench to a glass prism on a
// turntable. A white card with a slot in it slides round an arc to catch what comes out, and a second prism
// waits at the back: it goes beside the first one, the other way round, or behind the slot.
// Built around its own origin: the visitor stands on the +z side and the beam runs from left to right. The
// model's x runs along the beam and its y away from the visitor.
//
// Three things are drawn: the solid parts that move, the two prisms, and the light.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BACK_TURN, PRISM, PrismModel, RAD, behindAt, behindAngle, besideAngle, besideAt, drawnIndexOf, follow, indexOf, onCard, onCarriage, type P2, type Path } from '../../../stations/sims/light/light-prism.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { Grips, Movers, ball, box, label, rod } from './kit/movers';
import { Strips } from './kit/strips';

export interface PrismRig {
  /** the exhibit's own space */
  root: THREE.Object3D;
  /** height of the bench, and where the model's origin (the middle of the first prism) is on it */
  top: number;
  origin: { x: number; z: number };
  grips: { wheel: THREE.Object3D; card: THREE.Object3D; second: THREE.Object3D };
  /** where the second prism waits, in the model's coordinates */
  rest: P2;
  /** show the bench as the model has it; the second prism is placed by itself, so that it can be carried */
  set(model: PrismModel): void;
  setSecond(at: P2, angle: number, lift: number): void;
}

const TOP = 0.92;
const ORIGIN = { x: -0.18, z: 0.34 };
const REST: P2 = { x: -0.52, y: 0.62 };
const HALF_W = 1.22;
const FRONT = 0.64;
const BACK = -0.72;
/** the light is drawn just above the bench */
const Y = TOP + 0.012;
const TALL = 0.13;
const CARD = { bottom: 0.03, height: 0.17 };
/** how many colours the picture is drawn with, evenly spread in refractive index from red to violet */
const FINE = 21;

/** a model point as a place on the bench */
const X = (p: P2): number => ORIGIN.x + p.x;
const Z = (p: P2): number => ORIGIN.z - p.y;

/** the colours of the light, red first, each at its own place between the red and the violet (by refractive index) */
const HUES = [0xff2414, 0xff7a08, 0xffdc00, 0x20d83c, 0x1c78ff, 0x4634ff, 0x9d2cff].map((c) => new THREE.Color(c));
const PLACE = HUES.map((_, k) => (indexOf(k) - indexOf(0)) / (indexOf(HUES.length - 1) - indexOf(0)));
const hue = (f: number, out: THREE.Color): THREE.Color => {
  let k = 0;
  while (k < PLACE.length - 2 && f > PLACE[k + 1]) k++;
  return out.copy(HUES[k]).lerp(HUES[k + 1], (f - PLACE[k]) / (PLACE[k + 1] - PLACE[k]));
};
/** the same colours, balanced so that all of them together make white */
const LIGHTS: THREE.Color[] = [];
{
  const sum = new THREE.Color(0, 0, 0);
  for (let i = 0; i < FINE; i++) {
    const c = hue(i / (FINE - 1), new THREE.Color());
    LIGHTS.push(c);
    sum.add(c);
  }
  for (const c of LIGHTS) c.setRGB((c.r * FINE) / sum.r, (c.g * FINE) / sum.g, (c.b * FINE) / sum.b);
}
const WHITE = new THREE.Color(1, 1, 1);
const DARK = new THREE.Color(0x15171c);

/** how far a ray can go before it leaves the bench */
function edgeOf(p: P2, d: P2): P2 {
  let t = 3;
  const x = X(p);
  const z = Z(p);
  if (d.x > 1e-6) t = Math.min(t, (HALF_W - x) / d.x);
  if (d.x < -1e-6) t = Math.min(t, (-HALF_W - x) / d.x);
  if (d.y > 1e-6) t = Math.min(t, (z - BACK) / d.y);
  if (d.y < -1e-6) t = Math.min(t, (z - FRONT) / d.y);
  t = Math.max(0, t);
  return { x: p.x + d.x * t, y: p.y + d.y * t };
}

export function build(kit: ExhibitKit): Exhibit<PrismRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the bench, the lamp and its stand, the printed top ---- */
  const midZ = (FRONT + BACK) / 2;
  const deep = FRONT - BACK;
  kit.stone.box(HALF_W * 2 - 0.24, TOP - 0.06, deep - 0.24, 0, (TOP - 0.06) / 2, midZ, 0x3b3e46);
  kit.paint.box(HALF_W * 2, 0.06, deep, 0, TOP - 0.03, midZ, 0x1b1d22);
  kit.colliders.push(boxCollider(0, 0.7, midZ, HALF_W * 2 + 0.1, 1.4, deep + 0.1));
  const lampX = ORIGIN.x + PRISM.lamp;
  kit.paint.box(0.24, 0.15, 0.17, lampX - 0.115, TOP + 0.075, ORIGIN.z, 0x3a404b);
  kit.paint.box(0.26, 0.012, 0.19, lampX - 0.115, TOP + 0.154, ORIGIN.z, 0x23262d);
  kit.steel.add(place(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14), lampX + 0.012, TOP + 0.05, ORIGIN.z, 0, 0, Math.PI / 2), 0xa8afb8);
  for (let i = 0; i < 4; i++) kit.paint.box(0.03, 0.004, 0.12, lampX - 0.19 + i * 0.05, TOP + 0.161, ORIGIN.z, 0x101216);
  // the stand the second prism waits on
  kit.steel.cyl(0.14, 0.14, 0.006, X(REST), TOP, Z(REST), 0x59616b, 24);

  kit.plates.add(HALF_W * 2 - 0.02, deep - 0.02, [0, TOP + 0.002, midZ], (c, w, h) => {
    const k = w / (HALF_W * 2 - 0.02);
    const px = (p: P2): [number, number] => [(X(p) + HALF_W - 0.01) * k, (Z(p) - BACK - 0.01) * k];
    c.fillStyle = '#14161b';
    c.fillRect(0, 0, w, h);
    const [ox, oy] = px({ x: 0, y: 0 });
    // the rail the card slides on
    c.strokeStyle = '#59616b';
    c.lineWidth = 0.035 * k;
    c.beginPath();
    c.arc(ox, oy, (PRISM.arc + 0.02) * k, -(PRISM.arcTo + 14) * RAD, -(PRISM.arcFrom - 14) * RAD);
    c.stroke();
    // where the light would go with no prism in its way
    c.strokeStyle = '#6f7885';
    c.lineWidth = Math.max(1.5, 0.004 * k);
    c.setLineDash([0.03 * k, 0.025 * k]);
    c.beginPath();
    c.moveTo(ox, oy);
    c.lineTo(...px({ x: HALF_W - ORIGIN.x, y: 0 }));
    c.stroke();
    c.setLineDash([]);
    // the turntable's own ring
    c.beginPath();
    c.arc(ox, oy, 0.235 * k, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#c9d0d8';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${0.042 * k}px ${BODY}`;
    const [rx, ry] = px(REST);
    c.fillText('Second prism', rx, ry + 0.185 * k);
    c.fillText('Lamp', px({ x: PRISM.lamp - 0.115, y: 0 })[0], oy + 0.135 * k);
    c.fillText('straight on', px({ x: 0.93, y: 0 })[0], oy + 0.04 * k);
  }, { rx: -Math.PI / 2, px: 250 });
  kit.plates.add(1.7, 0.32, [0, 0.46, FRONT - 0.118], label('Prism', 'Turn the glass and catch what comes out', { font: FONT, body: BODY }), { px: 240 });

  /* ---- the solid parts that move ---- */
  const movers = new Movers(
    [
      // the turntable: a flush disc, a yellow knob on its rim and a seat for the second prism
      [
        tint(place(new THREE.CylinderGeometry(0.225, 0.225, 0.006, 40), 0, 0.004, 0), 0x343a45),
        box(0.09, 0.012, 0.04, -0.235, 0.008, 0, 0x565c66, 0, 0, 0),
        rod(0.024, 0.05, -0.262, 0.03, 0, 0xe2a51f),
        ball(0.028, -0.262, 0.062, 0, 0xe2a51f),
      ],
      // the card's carriage: a foot on the rail, two posts, the card in two halves with a slot between, a seat and the back card
      [
        box(0.05, 0.016, 0.38, 0.02, 0.01, 0, 0x565c66),
        ...[-0.16, 0.16].map((z) => box(0.014, 0.03, 0.02, 0.006, 0.02, z, 0x8b929b)),
        ...[-1, 1].map((s) => box(0.006, CARD.height, PRISM.card - 0.006, 0, CARD.bottom + CARD.height / 2, s * (PRISM.card / 2 + 0.003), 0xd8d8d2)),
        box(0.016, 0.014, PRISM.card * 2 + 0.02, 0.002, CARD.bottom + CARD.height + 0.005, 0, 0x565c66),
        rod(0.022, 0.05, 0.002, CARD.bottom + CARD.height + 0.03, 0, 0xe2a51f),
        box(0.16, 0.008, 0.03, 0.08, 0.006, 0, 0x565c66),
        rod(0.075, 0.008, PRISM.behind, 0.006, 0, 0x565c66, 0, 0, 20),
        box(PRISM.back, 0.008, 0.02, PRISM.behind + (PRISM.back / 2) * Math.cos(BACK_TURN * RAD), 0.006, -(PRISM.back / 2) * Math.sin(BACK_TURN * RAD), 0x565c66, 0, BACK_TURN * RAD),
        box(0.006, CARD.height - 0.02, PRISM.backCard * 2, PRISM.behind + PRISM.back * Math.cos(BACK_TURN * RAD), CARD.bottom + CARD.height / 2 - 0.02, -PRISM.back * Math.sin(BACK_TURN * RAD), 0xd8d8d2, 0, BACK_TURN * RAD),
        box(0.04, 0.02, 0.18, PRISM.behind + PRISM.back * Math.cos(BACK_TURN * RAD), 0.01, -PRISM.back * Math.sin(BACK_TURN * RAD), 0x565c66, 0, BACK_TURN * RAD),
      ],
    ],
    { at: [0.1, TOP + 0.1, 0], radius: 1.5 },
  );
  object.add(movers.mesh);

  /* ---- the two prisms: clear walls with bright edges, one instanced mesh ---- */
  const r = PRISM.side / Math.sqrt(3);
  const corner = (k: number): [number, number] => [Math.sin((k * 2 * Math.PI) / 3) * r, Math.cos((k * 2 * Math.PI) / 3) * r];
  const glass: THREE.BufferGeometry[] = [];
  // at angle 0 the apex points at the visitor: +z
  const body = new THREE.CylinderGeometry(r, r, TALL, 3, 1);
  glass.push(tint(place(body, 0, TALL / 2, 0), 0x9fd6ee));
  for (let k = 0; k < 3; k++) {
    const [ax, az] = corner(k);
    const [bx, bz] = corner(k + 1);
    glass.push(box(0.005, TALL, 0.005, ax, TALL / 2, az, 0xffffff));
    for (const y of [0.002, TALL]) glass.push(box(0.006, 0.006, PRISM.side, (ax + bx) / 2, y, (az + bz) / 2, 0xffffff, 0, Math.atan2(bx - ax, bz - az)));
  }
  const prismMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.3, depthWrite: false });
  const prisms = new THREE.InstancedMesh(merge(glass.map((g) => (g.index ? g.toNonIndexed() : g))), prismMat, 2);
  prisms.frustumCulled = false;
  prisms.renderOrder = 6;
  object.add(prisms);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  const V = new THREE.Vector3();
  const ONE = new THREE.Vector3(1, 1, 1);
  const putPrism = (i: number, at: P2, angle: number, lift: number): void => {
    prisms.setMatrixAt(i, M.compose(V.set(X(at), TOP + 0.008 + lift, Z(at)), Q.setFromAxisAngle(UP, angle * RAD), ONE));
    prisms.instanceMatrix.needsUpdate = true;
  };

  /* ---- the light ---- */
  const strips = new Strips(FINE * 12 + 140, { at: [0, TOP, 0], radius: 1.6 }, 5);
  object.add(strips.mesh);
  const grips = new Grips(object);
  const wheel = grips.add(0.11, 0.12, 0.11);
  const card = grips.add(0.12, 0.26, 0.3);
  const second = grips.add(0.2, 0.14, 0.2);
  const tmp = new THREE.Color();

  /** a colour's place on a card, painted as one column of the lit patch */
  const patch = (at: P2, facing: number, u0: number, u1: number, colour: THREE.Color, y0: number, y1: number): void => {
    // a card faces back along its line out; `u` runs to the left of that line
    const c = Math.cos(facing * RAD);
    const s = Math.sin(facing * RAD);
    const p = (u: number): P2 => ({ x: at.x - 0.006 * c - u * s, y: at.y - 0.006 * s + u * c });
    const a = p(u0);
    const b = p(u1);
    strips.quad([X(a), y0, Z(a)], [X(a), y1, Z(a)], [X(b), y1, Z(b)], [X(b), y0, Z(b)], colour, colour, 1, 1);
  };

  const draw = (model: PrismModel): void => {
    strips.begin();
    const at = onCarriage(model.card, 0, 0);
    const n0 = drawnIndexOf(0);
    const n1 = drawnIndexOf(HUES.length - 1);
    const prismsNow = model.prisms;
    const paths: Path[] = [];
    const hits: (number | null)[] = [];
    const ends: P2[] = [];
    for (let i = 0; i < FINE; i++) {
      const path = follow({ x: PRISM.lamp + 0.03, y: 0 }, { x: 1, y: 0 }, prismsNow, n0 + ((n1 - n0) * i) / (FINE - 1));
      const last = path.points[path.points.length - 1];
      const u = onCard(last, path.out, at, model.card);
      const hit = u !== null && Math.abs(u) <= PRISM.card ? u : null;
      paths.push(path);
      hits.push(hit);
      ends.push(hit === null ? edgeOf(last, path.out) : onCarriage(model.card, -0.004, hit));
    }
    // white light on its way to the first prism, a little brighter than the colours
    const first = paths[0].points;
    strips.level(X(first[0]), Z(first[0]), X(first[1]), Z(first[1]), Y, PRISM.beam, WHITE, 0.8);
    for (let i = 0; i < FINE; i++) {
      const pts = [...paths[i].points, ends[i]];
      // how far apart neighbouring colours are at a corner decides how many of them overlap there
      const near = paths[i === FINE - 1 ? i - 1 : i + 1];
      const other = [...near.points, ends[i === FINE - 1 ? i - 1 : i + 1]];
      const level = (k: number): number => {
        if (other.length !== pts.length) return 0.4;
        const gap = Math.hypot(pts[k].x - other[k].x, pts[k].y - other[k].y);
        return 0.85 / Math.min(FINE, Math.max(2.2, PRISM.beam / Math.max(gap, 1e-5)));
      };
      for (let k = 1; k + 1 < pts.length; k++) {
        const [ax, az, bx, bz] = [X(pts[k]), Z(pts[k]), X(pts[k + 1]), Z(pts[k + 1])];
        const l = Math.hypot(bx - ax, bz - az);
        if (l < 1e-6) continue;
        const nx = (-(bz - az) / l) * (PRISM.beam / 2);
        const nz = ((bx - ax) / l) * (PRISM.beam / 2);
        strips.quad([ax + nx, Y, az + nz], [ax - nx, Y, az - nz], [bx - nx, Y, bz - nz], [bx + nx, Y, bz + nz], LIGHTS[i], LIGHTS[i], level(k), 0, level(k + 1), 0);
      }
    }
    // the lit patch on the card: each column takes the mixture of the colours that fall on it
    const cols = 68;
    const y0 = TOP + CARD.bottom + 0.03;
    const y1 = TOP + CARD.bottom + CARD.height - 0.03;
    for (let k = 0; k < cols; k++) {
      const u0 = -PRISM.card + (PRISM.card * 2 * k) / cols;
      const u1 = u0 + (PRISM.card * 2) / cols;
      let n = 0;
      tmp.setRGB(0, 0, 0);
      for (let i = 0; i < FINE; i++) {
        const h = hits[i];
        if (h === null || Math.abs(h - (u0 + u1) / 2) > PRISM.beam / 2) continue;
        tmp.add(LIGHTS[i]);
        n++;
      }
      if (n) patch(at, model.card, u0, u1, tmp.multiplyScalar(1 / n), y0, y1);
    }
    // the slot is open while the second prism stands behind it, and lets one colour through
    if (model.second === 'behind') {
      patch(at, model.card, -0.006, 0.006, DARK, TOP + CARD.bottom, TOP + CARD.bottom + CARD.height);
      const ray = model.rays().find((x) => x.beyond);
      if (ray?.beyond) {
        const colour = hue(PLACE[ray.colour], tmp);
        patch(at, model.card, -0.004, 0.004, colour, y0, y1);
        const pts = [...ray.beyond.path.points];
        const last = pts[pts.length - 1];
        const back = { at: onCarriage(model.card, PRISM.behind + PRISM.back * Math.cos(BACK_TURN * RAD), PRISM.back * Math.sin(BACK_TURN * RAD)), facing: model.card + BACK_TURN };
        const u = ray.beyond.card;
        pts.push(u === null ? edgeOf(last, ray.beyond.path.out) : { x: back.at.x - u * Math.sin(back.facing * RAD), y: back.at.y + u * Math.cos(back.facing * RAD) });
        for (let k = 0; k + 1 < pts.length; k++) strips.level(X(pts[k]), Z(pts[k]), X(pts[k + 1]), Z(pts[k + 1]), Y, 0.014, colour, 0.8);
        if (u !== null) patch(back.at, back.facing, u - 0.011, u + 0.011, colour, y0 - 0.02, y1 - 0.04);
      }
    }
    strips.end();
  };

  const rig: PrismRig = {
    root: object,
    top: TOP,
    origin: ORIGIN,
    grips: { wheel, card, second },
    rest: REST,
    set(model) {
      movers.set(0, { x: ORIGIN.x, y: TOP, z: ORIGIN.z, ry: model.angle * RAD });
      const c = onCarriage(model.card, 0, 0);
      movers.set(1, { x: X(c), y: TOP, z: Z(c), ry: model.card * RAD });
      putPrism(0, { x: 0, y: 0 }, model.angle, 0);
      const k = { x: -0.262 * Math.cos(model.angle * RAD), y: -0.262 * Math.sin(model.angle * RAD) };
      wheel.position.set(X(k), TOP + 0.05, Z(k));
      card.position.set(X(c), TOP + 0.13, Z(c));
      card.rotation.y = model.card * RAD;
      draw(model);
    },
    setSecond(at, angle, lift) {
      putPrism(1, at, angle, lift);
      second.position.set(X(at), TOP + 0.07 + lift, Z(at));
    },
  };
  // as the visitor finds it: the prism turned so that its band of colours falls on the card
  const shown = new PrismModel();
  shown.turnTo(18);
  shown.slideTo(41);
  rig.set(shown);
  rig.setSecond(REST, 0, 0);

  return {
    object,
    rig,
    shot: { position: [0, 2.45, 2.2], target: [0, 0.93, -0.1], fov: 39 },
    dispose() {
      movers.dispose();
      strips.dispose();
      grips.dispose();
      prisms.geometry.dispose();
      prisms.dispose();
      prismMat.dispose();
    },
  };
}

/** where the second prism stands for each of its places, and how far it is turned */
export function secondAt(model: PrismModel): { at: P2; angle: number } {
  if (model.second === 'beside') return { at: besideAt(model.angle), angle: besideAngle(model.angle) };
  if (model.second === 'behind') return { at: behindAt(model.card), angle: behindAngle(model.card) };
  return { at: REST, angle: 0 };
}
