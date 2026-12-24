// Diver's air: a tall glass column of water on the pier's north bay, standing for a 30 m dive. A model diver
// with a lung balloon on its chest hangs in it from a hand winch. Winding the handle brings the diver up and
// the balloon grows; a green button lets the diver breathe out. A screen shows the particles of air in the
// lungs, the depth, the total pressure and the volume of the air.
// Built around its own origin: the visitor stands on the +z side and the sea is behind the exhibit, at -z.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { AIR } from '../../../stations/data/ocean/ocean-divers-air';
import { depthText, kPaText, litres, totalKPa } from '../../../stations/sims/ocean/ocean-divers-air.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { paintBlock } from '../../../core/lettering';

/** What the screen shows. */
export interface AirView {
  depth: number;
  /** litres of air in the lungs */
  volume: number;
  /** pressure × volume of that air, in kPa × litres */
  amount: number;
  warning: boolean;
  exhaling: boolean;
  surfaced: boolean;
  /** the depths at which the lungs were full */
  stops: readonly number[];
}

export interface DiversAirRig {
  /** the winch handle: the part to take hold of */
  handle: THREE.Object3D;
  /** the middle of the handle's circle, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** turn the handle and the drum; radians, anticlockwise seen from the front */
  setCrank(angle: number): void;
  /** the breathe out button: tap it */
  button: THREE.Object3D;
  /** push the button in for a moment */
  press(): void;
  /** put the diver at a depth with so many litres of air in the lung balloon */
  setDiver(depth: number, volume: number): void;
  /** the button flashes while the lungs are full */
  setWarning(on: boolean): void;
  /** let one bubble of air go from the diver's mouth */
  bubble(): void;
  /** redraw the screen; `dt` is the time since the last drawing, for the particles */
  draw(view: AirView, dt: number): void;
  /** places for name tags */
  tags: { balloon: THREE.Object3D; winch: THREE.Object3D; button: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
const YELLOW = 0xf0b323;
const CABLE = 0x30363d;
/** the glass column and the water in it */
const TANK = { x: 0, z: -0.45, r: 0.34, bottom: 1.25, top: 3.0, floor: 1.3, surface: 2.9 };
/** the height of the diver's chest at the surface, and how far it moves for each metre of the dive */
const CHEST = { top: 2.68, perMetre: 0.032 };
const chestY = (depth: number): number => CHEST.top - Math.min(Math.max(depth, 0), AIR.depth) * CHEST.perMetre;
/** the lung balloon: its radius with an easy breath in it; its volume follows the litres exactly */
const BALLOON = 0.09;
const radiusOf = (volume: number): number => BALLOON * Math.cbrt(Math.max(volume, 0.5) / AIR.breath);
const PULLEY = 3.16;
/** the winch's axle */
const AXLE = { x: 1.35, y: 1.75 };
const CRANK = 0.22;
const BUTTON = { x: 0.82, y: 1.5, z: -0.16 };
const SCREEN = { x: -1.6, y: 2.3, z: -0.5, w: 2.0, h: 1.1 };
/** the depth scale beside the column: its middle and its height */
const SCALE = { y: 2.2, h: 1.14 };
const BUBBLES = 16;
/** the particle picture: pixels of radius for one litre, and how fast the dots move */
const DOT = { perRootLitre: 78, speed: 170, r: 8 };

export function build(kit: ExhibitKit): Exhibit<DiversAirRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the column's plinth and rim, the depth scale, the gantry, the winch's frame, the screen's board ---- */
  kit.paint.cyl(0.46, 0.5, TANK.bottom, TANK.x, 0, TANK.z, NAVY, 28);
  kit.steel.cyl(TANK.r + 0.03, TANK.r + 0.03, 0.05, TANK.x, TANK.bottom - 0.01, TANK.z, STEEL, 28);
  kit.steel.add(place(new THREE.TorusGeometry(TANK.r + 0.012, 0.022, 8, 32), TANK.x, TANK.top, TANK.z, Math.PI / 2), STEEL);
  // the depth scale, on a strip beside the column
  kit.steel.cyl(0.02, 0.02, SCALE.y - SCALE.h / 2, 0.5, 0, TANK.z - 0.03, STEEL, 8);
  kit.paint.box(0.17, SCALE.h + 0.04, 0.03, 0.5, SCALE.y, TANK.z, DARK);
  // the gantry: a mast behind the column and a jib over it, with the pulley the line runs over
  const MAST = { x: 0.62, z: -0.86, top: 3.3 };
  const TIP: [number, number, number] = [TANK.x - 0.06, PULLEY + 0.1, TANK.z];
  kit.steel.cyl(0.05, 0.06, MAST.top, MAST.x, 0, MAST.z, YELLOW, 12);
  kit.steel.beam([MAST.x, MAST.top - 0.05, MAST.z], TIP, 0.07, YELLOW);
  kit.steel.add(place(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), TANK.x, PULLEY, TANK.z, 0, 0, Math.PI / 2), DARK);
  kit.steel.beam([TANK.x, PULLEY + 0.07, TANK.z], [MAST.x, MAST.top + 0.04, MAST.z], 0.012, CABLE);
  kit.steel.beam([MAST.x, MAST.top + 0.04, MAST.z], [AXLE.x - 0.1, AXLE.y + 0.1, -0.62], 0.012, CABLE);
  // the winch: a pedestal, and a cheek in front of the drum and one behind
  kit.paint.box(0.66, 1.4, 0.66, AXLE.x, 0.7, -0.62, NAVY);
  kit.steel.box(0.72, 0.04, 0.72, AXLE.x, 1.42, -0.62, DARK);
  for (const z of [-0.38, -0.86]) kit.paint.box(0.5, 0.64, 0.05, AXLE.x, 1.44 + 0.32, z, YELLOW);
  // the breathe out button's post
  kit.paint.box(0.26, BUTTON.y - 0.04, 0.26, BUTTON.x, (BUTTON.y - 0.04) / 2, BUTTON.z, NAVY);
  kit.steel.cyl(0.1, 0.11, 0.04, BUTTON.x, BUTTON.y - 0.04, BUTTON.z, STEEL, 20);
  // the screen's board, on two posts, with a name board under it
  for (const x of [SCREEN.x - 0.75, SCREEN.x + 0.75]) kit.steel.cyl(0.04, 0.045, SCREEN.y - 0.4, x, 0, SCREEN.z - 0.07, STEEL, 10);
  kit.paint.add(place(new THREE.BoxGeometry(SCREEN.w + 0.08, SCREEN.h + 0.08, 0.06), SCREEN.x, SCREEN.y, SCREEN.z - 0.035), DARK);
  kit.paint.box(SCREEN.w, 0.3, 0.05, SCREEN.x, SCREEN.y - 0.78, SCREEN.z - 0.04, 0x0e2b52);
  kit.colliders.push(boxCollider(-0.45, 0.9, -0.55, 4.4, 1.8, 0.85));

  /* ---- printed plates ---- */
  const words = (lines: string[], colour = '#ffffff', weight = 800) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${weight} ${(h / lines.length) * 0.74}px ${FONT}`;
    lines.forEach((t, i) => c.fillText(t, w / 2, ((i + 0.55) / lines.length) * h));
  };
  kit.plates.add(0.6, 0.2, [AXLE.x, 1.22, -0.287], words(['Anticlockwise', 'raises the diver'], '#ffffff', 700));
  kit.plates.add(0.24, 0.13, [BUTTON.x, BUTTON.y - 0.2, BUTTON.z + 0.132], words(['BREATHE', 'OUT']));
  kit.plates.add(SCREEN.w - 0.04, 0.27, [SCREEN.x, SCREEN.y - 0.78, SCREEN.z - 0.013], (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${FONT}`;
    c.fillText("Diver's air", w / 2, h * 0.32);
    c.font = `600 ${h * 0.24}px ${BODY}`;
    c.fillStyle = '#bcd9f5';
    c.fillText('The glass column is a model of a 30 m dive', w / 2, h * 0.76);
  });
  // the scale: a mark for every 10 m of the dive the column stands for
  kit.plates.add(0.15, SCALE.h, [0.5, SCALE.y, TANK.z + 0.017], (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${w * 0.3}px ${FONT}`;
    for (let d = 0; d <= AIR.depth; d += 10) {
      const y = ((0.09 + d * CHEST.perMetre) / SCALE.h) * h;
      c.fillRect(0, y - h * 0.002, w * 0.3, h * 0.004);
      c.fillText(`${d} m`, w * 0.64, y);
    }
  });

  /* ---- the column: glass, and the water in it ---- */
  const glassGeo = place(new THREE.CylinderGeometry(TANK.r, TANK.r, TANK.top - TANK.bottom, 32, 1, true), TANK.x, (TANK.top + TANK.bottom) / 2, TANK.z);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xd8f1fa, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 6;
  const waterGeo = place(new THREE.CylinderGeometry(TANK.r - 0.012, TANK.r - 0.012, TANK.surface - TANK.floor, 32), TANK.x, (TANK.surface + TANK.floor) / 2, TANK.z);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2f8fc8, transparent: true, opacity: 0.34, roughness: 0.1, metalness: 0, depthWrite: false });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.renderOrder = 5;
  object.add(water, glass);

  /* ---- the drum, its axle and the crank, one mesh that turns ---- */
  const rotorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.5, emissive: 0x000000 });
  const across = (g: THREE.BufferGeometry, z: number) => place(g, 0, 0, z, Math.PI / 2);
  const rotorGeo = merge([
    tint(across(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10), -0.57), STEEL),
    tint(across(new THREE.CylinderGeometry(0.14, 0.14, 0.38, 20), -0.62), 0x3a4048),
    tint(across(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24), -0.82), 0x59616b),
    tint(across(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24), -0.42), 0x59616b),
    tint(place(new THREE.BoxGeometry(0.06, CRANK + 0.08, 0.03), 0, CRANK / 2, -0.33), DARK),
    tint(across(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), -0.33), DARK),
    tint(across(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 14), -0.22).translate(0, CRANK, 0), 0xf2c21c),
  ]);
  const rotor = new THREE.Mesh(rotorGeo, rotorMat);
  rotor.position.set(AXLE.x, AXLE.y, 0);
  rotor.castShadow = true;
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  handle.position.set(0, CRANK, -0.22);
  rotor.add(handle);
  const axle = new THREE.Object3D();
  axle.position.set(AXLE.x, AXLE.y, -0.22);
  object.add(rotor, axle);

  /* ---- the breathe out button ---- */
  const buttonGeo = new THREE.CylinderGeometry(0.075, 0.082, 0.06, 22);
  const buttonMat = new THREE.MeshStandardMaterial({ color: 0x2fbf71, roughness: 0.4, metalness: 0.1, emissive: 0x000000 });
  const button = new THREE.Mesh(buttonGeo, buttonMat);
  button.position.set(BUTTON.x, BUTTON.y + 0.03, BUTTON.z);
  object.add(button);
  let pressed = 0;
  let warning = false;
  let pulse = 0;

  /* ---- the model diver: one mesh; the origin is the middle of its chest ---- */
  const SUIT = 0x1e2a3a;
  const diverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 });
  const hoop = radiusOf(AIR.full) + 0.006;
  const diverGeo = merge([
    tint(place(new THREE.CylinderGeometry(0.062, 0.05, 0.22, 12), 0, -0.02, 0), SUIT),
    tint(place(new THREE.SphereGeometry(0.056, 14, 10), 0, 0.15, 0), 0xe6b48f),
    tint(place(new THREE.BoxGeometry(0.085, 0.04, 0.03), 0, 0.158, 0.046), 0x35c8ec),
    tint(place(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 10), 0, 0, -0.09), 0xf2c21c),
    tint(place(new THREE.CylinderGeometry(0.026, 0.022, 0.26, 8), -0.032, -0.25, 0), SUIT),
    tint(place(new THREE.CylinderGeometry(0.026, 0.022, 0.26, 8), 0.032, -0.25, 0), SUIT),
    tint(place(new THREE.BoxGeometry(0.06, 0.02, 0.13), -0.034, -0.385, 0.035), 0xff7a59),
    tint(place(new THREE.BoxGeometry(0.06, 0.02, 0.13), 0.034, -0.385, 0.035), 0xff7a59),
    tint(place(new THREE.CylinderGeometry(0.02, 0.018, 0.2, 8), -0.105, -0.01, 0, 0, 0, -0.42), SUIT),
    tint(place(new THREE.CylinderGeometry(0.02, 0.018, 0.2, 8), 0.105, -0.01, 0, 0, 0, 0.42), SUIT),
    // two hoops round the balloon: when the balloon fills them the lungs are full
    tint(place(new THREE.TorusGeometry(hoop, 0.005, 6, 28), 0, 0.02, 0.1), 0xffffff),
    tint(place(new THREE.TorusGeometry(hoop, 0.005, 6, 28), 0, 0.02, 0.1, 0, Math.PI / 2), 0xffffff),
  ]);
  const diver = new THREE.Mesh(diverGeo, diverMat);
  diver.castShadow = true;
  const balloonGeo = new THREE.SphereGeometry(1, 22, 16);
  const balloonMat = new THREE.MeshStandardMaterial({ color: 0xff9bb0, roughness: 0.35, metalness: 0 });
  const balloon = new THREE.Mesh(balloonGeo, balloonMat);
  balloon.position.set(0, 0.02, 0.1);
  diver.add(balloon);
  const balloonTag = new THREE.Object3D();
  balloonTag.position.set(0, 0.3, 0.1);
  diver.add(balloonTag);
  // the line from the pulley down to the diver
  const lineGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 6).translate(0, 0.5, 0);
  const lineMat = new THREE.MeshStandardMaterial({ color: CABLE, roughness: 0.7 });
  const line = new THREE.Mesh(lineGeo, lineMat);
  object.add(diver, line);
  const EASY = new THREE.Color(0xff9bb0);
  const FULL = new THREE.Color(0xe5383b);
  const setDiver = (depth: number, volume: number) => {
    const y = chestY(depth);
    diver.position.set(TANK.x, y, TANK.z);
    balloon.scale.setScalar(radiusOf(volume));
    const k = Math.min(1, Math.max(0, (volume - AIR.breath) / (AIR.full - AIR.breath)));
    balloonMat.color.copy(EASY).lerp(FULL, k * k);
    line.position.set(TANK.x, y + 0.2, TANK.z);
    line.scale.y = PULLEY - 0.06 - (y + 0.2);
  };
  setDiver(AIR.depth, AIR.breath);

  /* ---- bubbles of breathed-out air ---- */
  const bubbleGeo = new THREE.SphereGeometry(0.02, 8, 6);
  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLES);
  bubbles.frustumCulled = false;
  const pool = Array.from({ length: BUBBLES }, () => ({ x: 0, y: 0, z: 0, phase: 0, alive: false }));
  const m4 = new THREE.Matrix4();
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < BUBBLES; i++) bubbles.setMatrixAt(i, none);
  object.add(bubbles);
  let nextBubble = 0;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const bubble = () => {
    const b = pool[nextBubble];
    nextBubble = (nextBubble + 1) % BUBBLES;
    b.alive = true;
    b.x = (rnd() - 0.5) * 0.08;
    b.z = 0.06 + rnd() * 0.06;
    b.y = diver.position.y + 0.14;
    b.phase = rnd() * 6.3;
  };

  /* ---- name tags ---- */
  const winchTag = new THREE.Object3D();
  winchTag.position.set(AXLE.x, AXLE.y + 0.42, -0.4);
  const buttonTag = new THREE.Object3D();
  buttonTag.position.set(BUTTON.x, BUTTON.y + 0.16, BUTTON.z);
  object.add(winchTag, buttonTag);

  /* ---- the screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 550;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
  object.add(screen);
  // the dots of the particle picture: places and velocities in pixels, measured from the middle of the lungs
  const dots = Array.from({ length: AIR.particles }, () => {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 140;
    const v = rnd() * Math.PI * 2;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: Math.cos(v) * DOT.speed, vy: Math.sin(v) * DOT.speed };
  });
  const start = AIR.breath * totalKPa(AIR.depth);
  // the screen is read from a few metres away, so everything on it is large
  const draw = (v: AirView, dt: number) => {
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    /* the particle picture: the circle's area follows the volume; the dots are the air */
    g.fillStyle = '#0f2233';
    g.fillRect(12, 12, 426, h - 24);
    g.textAlign = 'center';
    g.fillStyle = '#9fc3dc';
    g.font = `800 30px ${FONT}`;
    g.fillText('PARTICLES OF AIR', 225, 42);
    const cx = 225;
    const cy = 286;
    const R = DOT.perRootLitre * Math.sqrt(v.volume);
    const Rfull = DOT.perRootLitre * Math.sqrt(AIR.full);
    g.setLineDash([12, 10]);
    g.strokeStyle = '#6f8aa3';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(cx, cy, Rfull + 5, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = v.warning ? 'rgba(229,56,59,0.3)' : 'rgba(255,155,176,0.2)';
    g.strokeStyle = v.warning ? '#ff5d5f' : '#ff9bb0';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    const count = Math.max(1, Math.round((AIR.particles * v.amount) / start));
    g.fillStyle = '#ffe9a8';
    for (let i = 0; i < count; i++) {
      const d = dots[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      const far = Math.hypot(d.x, d.y);
      const edge = R - DOT.r - 4;
      if (far > edge) {
        // bounce off the wall of the lungs
        const nx = d.x / far;
        const ny = d.y / far;
        const out = d.vx * nx + d.vy * ny;
        if (out > 0) {
          d.vx -= 2 * out * nx;
          d.vy -= 2 * out * ny;
        }
        d.x = nx * edge;
        d.y = ny * edge;
      }
      g.beginPath();
      g.arc(cx + d.x, cy + d.y, DOT.r, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#9fc3dc';
    g.font = `700 26px ${BODY}`;
    g.fillText('dashed ring: lungs full', cx, 512);
    /* the figures */
    const tx = 462;
    const label = (text: string, y: number) => {
      g.textAlign = 'left';
      g.fillStyle = '#8fb6d6';
      g.font = `800 28px ${FONT}`;
      g.fillText(text, tx, y);
    };
    const figure = (text: string, y: number, colour: string) => {
      g.textAlign = 'left';
      g.fillStyle = colour;
      g.font = `800 62px ${FONT}`;
      g.fillText(text, tx, y);
    };
    const p = totalKPa(v.depth);
    label('DEPTH', 36);
    figure(depthText(v.depth), 88, '#ffffff');
    label('TOTAL PRESSURE', 154);
    figure(kPaText(p), 206, '#c792ff');
    label('AIR IN THE LUNGS', 272);
    figure(litres(v.volume), 324, v.warning ? '#ff7a7c' : '#ffffff');
    // a bar from 0 to the full lungs, with a mark at an easy breath
    const bw = 510;
    g.fillStyle = '#1b2c3f';
    g.fillRect(tx, 372, bw, 34);
    const k = Math.min(1, v.volume / AIR.full);
    g.fillStyle = v.warning ? '#e5383b' : k > 0.85 ? '#f0b323' : '#58d68d';
    g.fillRect(tx, 372, bw * k, 34);
    g.fillStyle = '#ffffff';
    g.fillRect(tx + (bw * AIR.breath) / AIR.full - 2, 364, 4, 50);
    // what is happening now
    const banner = (colour: string, text: string) => {
      g.fillStyle = colour;
      g.fillRect(tx, 438, bw, 96);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = `800 ${text.length > 24 ? 32 : 40}px ${FONT}`;
      paintBlock(g, text, tx + bw / 2, 488, bw - 28, 84);
    };
    if (v.warning && !v.exhaling) banner('#b3261e', 'LUNGS FULL: BREATHE OUT');
    else if (v.exhaling) banner('#1f6f9c', 'Breathing out');
    else if (v.surfaced) banner('#1d8a4f', 'At the surface, safe');
    else banner('#1b2c3f', `Enrichment: pressure × volume = ${Math.round(v.amount)} kPa L`);
    screenMap.needsUpdate = true;
  };
  const rest: AirView = { depth: AIR.depth, volume: AIR.breath, amount: start, warning: false, exhaling: false, surfaced: false, stops: [] };
  draw(rest, 0);

  const rig: DiversAirRig = {
    handle,
    axis(centre, axis, zero) {
      object.updateWorldMatrix(true, true);
      axle.getWorldPosition(centre);
      axis.set(0, 0, 1).transformDirection(axle.matrixWorld);
      zero.set(0, 1, 0).transformDirection(axle.matrixWorld);
    },
    setCrank(angle) {
      rotor.rotation.z = angle;
    },
    button,
    press() {
      pressed = 0.25;
    },
    setDiver,
    setWarning(on) {
      warning = on;
      if (!on) buttonMat.emissive.setHex(0x000000);
    },
    bubble,
    draw,
    tags: { balloon: balloonTag, winch: winchTag, button: buttonTag },
    setHighlight(on) {
      rotorMat.emissive.setHex(on ? 0x2a2000 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [-0.45, 2.3, 5.2], target: [-0.45, 2.42, -0.5], fov: 44 },
    update(dt) {
      pressed = Math.max(0, pressed - dt);
      button.position.y = BUTTON.y + 0.03 - (pressed > 0 ? 0.025 : 0);
      if (warning) {
        pulse += dt * 7;
        // the green button flashes while the lungs are full
        const k = 0.5 + 0.5 * Math.sin(pulse);
        buttonMat.emissive.setRGB(0.1 * k, 0.75 * k, 0.25 * k);
      }
      let any = false;
      for (let i = 0; i < BUBBLES; i++) {
        const b = pool[i];
        if (!b.alive) continue;
        any = true;
        b.y += 0.85 * dt;
        b.phase += dt * 9;
        if (b.y >= TANK.surface) {
          b.alive = false;
          bubbles.setMatrixAt(i, none);
          continue;
        }
        m4.makeTranslation(TANK.x + b.x + Math.sin(b.phase) * 0.012, b.y, TANK.z + b.z);
        bubbles.setMatrixAt(i, m4);
      }
      if (any) bubbles.instanceMatrix.needsUpdate = true;
      bubbles.visible = any;
    },
    dispose() {
      glassGeo.dispose();
      glassMat.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      rotorGeo.dispose();
      rotorMat.dispose();
      handle.geometry.dispose();
      (handle.material as THREE.Material).dispose();
      buttonGeo.dispose();
      buttonMat.dispose();
      diverGeo.dispose();
      diverMat.dispose();
      balloonGeo.dispose();
      balloonMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      bubbleGeo.dispose();
      bubbleMat.dispose();
      bubbles.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
