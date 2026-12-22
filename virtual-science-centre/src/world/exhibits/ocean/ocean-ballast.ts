// The ballast trainer, on the cabin's north wall: a cutaway model of a small research submarine with its two
// ballast tanks, a flood valve wheel that lets seawater into them and a blow lever that pushes it out with
// compressed air. A screen draws the practice dive: the depth, a trace of depth against time and the
// resultant force. The simulation adds the force arrows over the model.
// Built around its own origin: the visitor stands on the +z side; the wall is behind the exhibit.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BALLAST } from '../../../stations/data/ocean/ocean-ballast';
import { kN, type BallastState } from '../../../stations/sims/ocean/ocean-ballast.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** What the screen shows. */
export interface BallastView {
  /** depth of the practice dive, in metres */
  depth: number;
  /** depths from oldest to newest, one every `traceStep` seconds; NaN where there is none yet */
  trace: ArrayLike<number>;
  /** the resultant of the weight and the upward force of the water, in newtons: positive is downwards */
  resultant: number;
  state: BallastState;
  /** seconds hovered between the marks so far */
  hovered: number;
  /** 0 sink, 1 hover, 2 rise, 3 done */
  step: number;
}

export interface BallastRig {
  /** the flood valve wheel: the part to take hold of */
  wheel: THREE.Object3D;
  /** the middle of the wheel, its axis (towards the visitor) and the direction of angle zero, in world space */
  wheelAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** radians, anticlockwise seen from the front */
  setWheel(angle: number): void;
  /** the blow lever's grip: the part to take hold of */
  lever: THREE.Object3D;
  /** where the grip rests and the way it is pulled (down), in world space; it travels `leverTravel` metres */
  leverLine(origin: THREE.Vector3, dir: THREE.Vector3): void;
  leverTravel: number;
  /** 0 at rest, 1 pulled right down */
  setLever(v: number): void;
  /** how full the model's ballast tanks are, from 0 to 1 */
  setFill(fraction: number): void;
  draw(view: BallastView): void;
  /** seconds between the points of the trace, and how many points it has */
  traceStep: number;
  tracePoints: number;
  /** places for the force arrows and the name tags */
  at: { centre: THREE.Object3D; resistance: THREE.Object3D; resultant: THREE.Object3D; weightTag: THREE.Object3D; upwardTag: THREE.Object3D; resistanceTag: THREE.Object3D; resultantTag: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const BOARD = 0x1d3a5c;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
const HULL = 0xffc61a;
/** the wall board's face, and the model's middle */
const FACE = -0.81;
const MODEL = { x: 0.05, y: 1.78 };
const TANK = { dx: 0.47, w: 0.3, h: 0.34, bottom: MODEL.y - 0.17 };
const WHEEL = { x: 1.52, y: 1.6, r: 0.19 };
const LEVER = { x: 1.52, top: 2.34, travel: 0.26 };
const SCREEN = { x: -1.36, y: 1.8, w: 0.96, h: 0.96 };
/** where the arrow for the resultant of the two forces is drawn, beside the model's stern */
const RESULTANT_X = 1.1;
const TRACE_POINTS = 160;
const TRACE_SECONDS = 40;

export function build(kit: ExhibitKit): Exhibit<BallastRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the cabinet, the wall board, the model's hull and the pipes ---- */
  kit.paint.box(3.7, 1.04, 0.24, -0.1, 0.52, -0.77, NAVY);
  kit.steel.box(3.76, 0.05, 0.32, -0.1, 1.065, -0.74, DARK);
  kit.paint.box(3.7, 1.46, 0.08, -0.1, 1.82, FACE - 0.04, BOARD);
  kit.colliders.push(boxCollider(-0.1, 1.3, -0.72, 3.76, 2.6, 0.4));
  // the model: a slice of a small submarine, bow to the left like the real one outside
  const slab = 0.1;
  const mz = FACE + slab / 2;
  kit.paint.box(1.04, 0.46, slab, MODEL.x, MODEL.y, mz, HULL);
  for (const side of [-1, 1]) kit.paint.add(place(new THREE.CylinderGeometry(0.23, 0.23, slab, 24), MODEL.x + side * 0.52, MODEL.y, mz, Math.PI / 2), HULL);
  kit.paint.box(0.26, 0.15, slab, MODEL.x - 0.36, MODEL.y + 0.3, mz, HULL);
  kit.paint.box(0.06, 0.34, slab * 0.6, MODEL.x + 0.82, MODEL.y, mz, 0xe0a010);
  kit.steel.box(0.03, 0.26, slab * 0.5, MODEL.x + 0.87, MODEL.y, mz, STEEL);
  // the screen's case, the wheel's pipe and the lever's slot
  kit.paint.box(SCREEN.w + 0.08, SCREEN.h + 0.08, 0.05, SCREEN.x, SCREEN.y, FACE + 0.02, DARK);
  kit.steel.add(place(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12), WHEEL.x, WHEEL.y, FACE + 0.06, Math.PI / 2), STEEL);
  kit.steel.box(0.12, LEVER.travel + 0.2, 0.03, LEVER.x, LEVER.top - LEVER.travel / 2, FACE + 0.015, STEEL);
  kit.paint.box(0.035, LEVER.travel + 0.1, 0.012, LEVER.x, LEVER.top - LEVER.travel / 2, FACE + 0.034, 0x0c1118);
  // the air bottle that blows the tanks, with its pipe to the model
  kit.paint.add(place(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 14), 0.98, 2.28, FACE + 0.07, 0, 0, Math.PI / 2), 0xe0662a);
  kit.steel.beam([0.78, 2.28, FACE + 0.05], [0.52, 2.28, FACE + 0.05], 0.02, STEEL);
  kit.steel.beam([0.52, 2.28, FACE + 0.05], [0.52, MODEL.y + 0.23, FACE + 0.05], 0.02, STEEL);
  kit.steel.beam([1.18, 2.28, FACE + 0.05], [LEVER.x, 2.28, FACE + 0.05], 0.02, STEEL);

  /* ---- printed plates ---- */
  const words = (lines: string[], colour = '#ffffff', weight = 800) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${weight} ${(h / lines.length) * 0.72}px ${FONT}`;
    lines.forEach((t, i) => c.fillText(t, w / 2, ((i + 0.55) / lines.length) * h));
  };
  kit.plates.add(0.44, 0.13, [WHEEL.x, WHEEL.y - WHEEL.r - 0.12, FACE + 0.002], words(['FLOOD VALVE', 'turn to let water in'], '#ffffff', 700));
  kit.plates.add(0.3, 0.12, [LEVER.x, LEVER.top - LEVER.travel - 0.16, FACE + 0.002], words(['BLOW', 'pull down'], '#ffffff', 700));
  kit.plates.add(0.56, 0.075, [0.98, 2.41, FACE + 0.002], words(['compressed air'], '#bcd9f5', 700));
  kit.plates.add(1.5, 0.09, [MODEL.x, 1.2, FACE + 0.002], words(['Model of a small research submarine, cut open'], '#bcd9f5', 700));
  // the zero line for the arrow of the resultant of the two forces
  kit.steel.box(0.16, 0.012, 0.012, RESULTANT_X, MODEL.y, FACE + 0.006, 0xc9ced6);
  // the cut face of the model: the crew's cabin in the middle and a ballast tank at each end
  kit.plates.add(1.44, 0.42, [MODEL.x, MODEL.y, FACE + slab + 0.002], (c, w, h) => {
    const u = w / 1.44;
    c.fillStyle = '#f4f1e8';
    c.fillRect(w / 2 - 0.3 * u, 0.04 * u, 0.6 * u, h - 0.08 * u);
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${0.05 * u}px ${BODY}`;
    // the name sits to one side: the force arrows are drawn through the middle
    c.fillText('crew', w / 2 - 0.19 * u, h * 0.2);
    c.fillText('cabin', w / 2 - 0.19 * u, h * 0.33);
    // the tanks: empty of water, they hold air
    for (const side of [-1, 1]) {
      const x = w / 2 + side * TANK.dx * u - (TANK.w / 2) * u;
      c.fillStyle = '#dfeaf2';
      c.fillRect(x, h / 2 - (TANK.h / 2) * u, TANK.w * u, TANK.h * u);
      c.strokeStyle = '#14213a';
      c.lineWidth = Math.max(2, 0.012 * u);
      c.strokeRect(x, h / 2 - (TANK.h / 2) * u, TANK.w * u, TANK.h * u);
      c.fillStyle = '#5b6577';
      c.font = `700 ${0.04 * u}px ${BODY}`;
      c.fillText('ballast tank', x + (TANK.w / 2) * u, h / 2 - (TANK.h / 2 - 0.04) * u);
    }
  });
  kit.plates.add(1.6, 0.3, [-0.1, 0.62, -0.648], (c, w, h) => {
    c.fillStyle = '#0e2b52';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${FONT}`;
    c.fillText('Ballast trainer', w / 2, h * 0.34);
    c.font = `600 ${h * 0.2}px ${BODY}`;
    c.fillStyle = '#bcd9f5';
    c.fillText('Let water in to sink. Blow it out to rise.', w / 2, h * 0.75);
  });

  /* ---- the seawater in the two tanks: one mesh that grows from the bottom of the tanks ---- */
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2f8fe0, roughness: 0.3, metalness: 0, emissive: 0x0b3a6a, emissiveIntensity: 0.6 });
  const waterGeo = merge([-1, 1].map((side) => place(new THREE.BoxGeometry(TANK.w - 0.016, TANK.h - 0.016, 0.012), side * TANK.dx, TANK.h / 2, 0)));
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(MODEL.x, TANK.bottom + 0.004, FACE + slab + 0.012);
  water.visible = false;
  object.add(water);

  /* ---- the flood valve wheel ---- */
  const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.4, emissive: 0x000000 });
  const RED = 0xc0392b;
  const wheelParts: THREE.BufferGeometry[] = [tint(new THREE.TorusGeometry(WHEEL.r, 0.022, 10, 32), RED), tint(place(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 14), 0, 0, 0, Math.PI / 2), DARK)];
  for (let i = 0; i < 3; i++) wheelParts.push(tint(place(new THREE.BoxGeometry(0.028, WHEEL.r * 2, 0.02), 0, 0, 0, 0, 0, (i * Math.PI) / 3), RED));
  // a knob on the rim shows how far it has turned
  wheelParts.push(tint(place(new THREE.SphereGeometry(0.04, 12, 10), 0, WHEEL.r, 0.03), 0xf2c21c));
  const wheelGeo = merge(wheelParts);
  const wheel = new THREE.Mesh(wheelGeo, wheelMat);
  wheel.position.set(WHEEL.x, WHEEL.y, FACE + 0.13);
  object.add(wheel);

  /* ---- the blow lever: a grip that slides down its slot ---- */
  const leverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35, emissive: 0x000000 });
  const leverGeo = merge([
    tint(place(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 8), 0, 0, 0.05, Math.PI / 2), 0xc9ced6),
    tint(place(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 14), 0, 0, 0.11, 0, 0, Math.PI / 2), 0x2f7fe0),
  ]);
  const lever = new THREE.Mesh(leverGeo, leverMat);
  lever.position.set(LEVER.x, LEVER.top, FACE + 0.03);
  object.add(lever);

  /* ---- the screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 4;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, FACE + 0.048);
  object.add(screen);
  const STATE: Record<BallastState, string> = { floating: 'floating at the surface', sinking: 'sinking', rising: 'rising', hovering: 'hovering', bottom: 'resting on the bottom' };
  const draw = (v: BallastView) => {
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    const top = 64;
    const bottom = 372;
    const yOf = (depth: number) => top + (depth / BALLAST.floor) * (bottom - top);
    /* the dive, as a column of sea with the submarine in it */
    const cx = 20;
    const cw = 74;
    const sea = g.createLinearGradient(0, top, 0, bottom);
    sea.addColorStop(0, '#3aa6dc');
    sea.addColorStop(1, '#0a2850');
    g.fillStyle = sea;
    g.fillRect(cx, top, cw, bottom - top);
    g.fillStyle = '#7a6a52';
    g.fillRect(cx, bottom, cw, 8);
    /* the trace: depth against time */
    const tx = 150;
    const tw = w - tx - 18;
    g.fillStyle = '#101f2e';
    g.fillRect(tx, top, tw, bottom - top);
    // the marks to hover between
    for (const [x, ww] of [[cx, cw], [tx, tw]] as const) {
      g.fillStyle = 'rgba(88,214,141,0.22)';
      g.fillRect(x, yOf(BALLAST.band[0]), ww, yOf(BALLAST.band[1]) - yOf(BALLAST.band[0]));
      g.fillStyle = '#58d68d';
      g.fillRect(x, yOf(BALLAST.band[0]) - 1, ww, 2);
      g.fillRect(x, yOf(BALLAST.band[1]) - 1, ww, 2);
    }
    g.font = `600 14px ${BODY}`;
    g.fillStyle = '#9fc3dc';
    g.textAlign = 'left';
    for (let d = 0; d <= BALLAST.floor; d += 10) {
      g.fillRect(cx + cw, yOf(d) - 1, 6, 2);
      g.fillText(`${d} m`, cx + cw + 10, yOf(d));
      g.fillStyle = 'rgba(160,200,225,0.14)';
      g.fillRect(tx, yOf(d), tw, 1);
      g.fillStyle = '#9fc3dc';
    }
    // the submarine in the column
    const sy = yOf(v.depth);
    g.fillStyle = '#ffc61a';
    g.beginPath();
    g.ellipse(cx + cw / 2, sy + 7, 24, 8, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(cx + cw / 2 - 9, sy - 5, 12, 7);
    // the trace
    g.strokeStyle = '#ffc61a';
    g.lineWidth = 3;
    g.beginPath();
    let started = false;
    for (let i = 0; i < v.trace.length; i++) {
      const d = v.trace[i];
      if (Number.isNaN(d)) continue;
      const x = tx + (i / (v.trace.length - 1)) * tw;
      if (started) g.lineTo(x, yOf(d));
      else g.moveTo(x, yOf(d));
      started = true;
    }
    g.stroke();
    g.fillStyle = '#8fb6d6';
    g.font = `700 15px ${BODY}`;
    g.textAlign = 'right';
    g.fillText(`time: the last ${TRACE_SECONDS} s`, tx + tw, bottom + 16);
    /* the figures */
    g.textAlign = 'left';
    g.fillStyle = '#8fb6d6';
    g.font = `700 16px ${BODY}`;
    g.fillText('DEPTH', 20, 22);
    g.fillStyle = '#ffffff';
    g.font = `800 30px ${FONT}`;
    g.fillText(`${v.depth.toFixed(1)} m`, 20, 46);
    g.textAlign = 'right';
    g.fillStyle = v.step >= 2 ? '#7be39a' : '#d5e4f0';
    g.font = `700 16px ${BODY}`;
    g.fillText(v.step >= 2 ? 'hovered for 3 s' : v.hovered > 0 ? `hovering: ${v.hovered.toFixed(1)} s of ${BALLAST.hoverSeconds} s` : 'hover between the green lines', w - 18, 46);
    g.fillStyle = '#8fb6d6';
    g.fillText(STATE[v.state], w - 18, 22);
    g.textAlign = 'left';
    g.fillStyle = '#8fb6d6';
    g.fillText('RESULTANT OF WEIGHT AND UPWARD FORCE', 20, 420);
    const balanced = Math.abs(v.resultant) < 50;
    g.fillStyle = balanced ? '#7be39a' : '#ffffff';
    g.font = `800 34px ${FONT}`;
    g.fillText(balanced ? '0.0 kN: balanced' : `${kN(v.resultant)} ${v.resultant > 0 ? 'downwards' : 'upwards'}`, 20, 458);
    if (!balanced) {
      // an arrow for its direction
      const ax = w - 50;
      const dir = v.resultant > 0 ? 1 : -1;
      g.fillStyle = '#ffffff';
      g.fillRect(ax - 5, 448 - dir * 22, 10, 30);
      g.beginPath();
      g.moveTo(ax - 16, 448 + dir * 6);
      g.lineTo(ax + 16, 448 + dir * 6);
      g.lineTo(ax, 448 + dir * 28);
      g.closePath();
      g.fill();
    }
    screenMap.needsUpdate = true;
  };
  const empty = new Float32Array(TRACE_POINTS).fill(NaN);
  draw({ depth: 0, trace: empty, resultant: 0, state: 'floating', hovered: 0, step: 0 });

  /* ---- places for the arrows and tags ---- */
  const mark = (x: number, y: number, z = FACE + slab + 0.06): THREE.Object3D => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const at = {
    centre: mark(MODEL.x, MODEL.y),
    resistance: mark(MODEL.x + 0.2, MODEL.y),
    resultant: mark(RESULTANT_X, MODEL.y),
    weightTag: mark(MODEL.x - 0.34, MODEL.y - 0.42),
    upwardTag: mark(MODEL.x + 0.1, MODEL.y + 0.54),
    resistanceTag: mark(MODEL.x + 0.5, MODEL.y - 0.36),
    resultantTag: mark(RESULTANT_X - 0.02, MODEL.y + 0.25),
  };

  const rig: BallastRig = {
    wheel,
    wheelAxis(centre, axis, zero) {
      object.updateWorldMatrix(true, true);
      wheel.getWorldPosition(centre);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(0, 1, 0).transformDirection(object.matrixWorld);
    },
    setWheel(angle) {
      wheel.rotation.z = angle;
    },
    lever,
    leverLine(origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(LEVER.x, LEVER.top, FACE + 0.14).applyMatrix4(object.matrixWorld);
      dir.set(0, -1, 0).transformDirection(object.matrixWorld);
    },
    leverTravel: LEVER.travel,
    setLever(v) {
      lever.position.y = LEVER.top - THREE.MathUtils.clamp(v, 0, 1) * LEVER.travel;
    },
    setFill(fraction) {
      const f = THREE.MathUtils.clamp(fraction, 0, 1);
      water.visible = f > 0.004;
      water.scale.y = Math.max(f, 0.004);
    },
    draw,
    traceStep: TRACE_SECONDS / TRACE_POINTS,
    tracePoints: TRACE_POINTS,
    at,
    setHighlight(on) {
      wheelMat.emissive.setHex(on ? 0x2a0a06 : 0x000000);
      leverMat.emissive.setHex(on ? 0x061a33 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [-0.05, 1.85, 2.0], target: [-0.05, 1.93, FACE], fov: 64 },
    dispose() {
      waterGeo.dispose();
      waterMat.dispose();
      wheelGeo.dispose();
      wheelMat.dispose();
      leverGeo.dispose();
      leverMat.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
