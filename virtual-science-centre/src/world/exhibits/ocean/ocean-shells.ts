// Shells and carbon dioxide: a glass tank of seawater on a bench in the wet lab, with a sea snail's shell on a
// rock, a pH probe, and a bubbling stone fed by a hand pump from a cylinder of carbon dioxide. Pushing the
// pump's handle down sends a dose of gas through the water. A strip of screen above the tank shows the pH
// meter, a pH scale with the open sea marked, the carbonate left in the water and how much of the shell is left.
// Built around its own origin: the visitor stands on the +z side and the shed's wall is behind, at -z.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { EQUATION, SHELLS } from '../../../stations/data/ocean/ocean-shells';
import { dissolving, nature, pHText, percentText } from '../../../stations/sims/ocean/ocean-shells.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** What the screen shows. */
export interface ShellsView {
  /** strokes of carbon dioxide sent in */
  doses: number;
  pH: number;
  /** fraction of the carbonate the seawater started with that is left */
  carbonate: number;
  /** how much of the shell is left, in % */
  left: number;
  solved: boolean;
}

export interface ShellsRig {
  /** the pump's handle: the part to take hold of */
  handle: THREE.Object3D;
  /** the pump's stroke in world space: where the handle is when fully up, and the way it is pushed. Returns the stroke's length in metres. */
  pumpLine(origin: THREE.Vector3, dir: THREE.Vector3): number;
  /** put the handle somewhere on its stroke: 0 fully up, 1 fully down */
  setPlunger(p: number): void;
  /** show how much of the shell is left, in % */
  setShell(left: number): void;
  /** make the bubbles for an experiment, or free them when it ends */
  bubbles(on: boolean): void;
  /** move the bubbles on: `t` in seconds, `strength` from 0 (none) to 1 */
  setBubbles(t: number, strength: number): void;
  draw(view: ShellsView): void;
  /** places for name tags */
  tags: { shell: THREE.Object3D; pump: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
const TUBE = 0xcfd6da;
/** height of the bench top */
const TOP = 0.85;
/** the tank: its middle, and its size */
const TANK = { x: -0.3, z: -0.82, w: 0.9, h: 0.52, d: 0.48 };
/** the water's surface */
const SURFACE = TOP + 0.47;
/** where the shell sits, and the bubbling stone */
const SHELL = { x: -0.42, y: TOP + 0.2, z: -0.8 };
const STONE = { x: -0.02, y: TOP + 0.1, z: -0.82 };
/** the pump: where it stands, the height of the handle when fully up, and the length of its stroke */
const PUMP = { x: 0.52, z: -0.72, up: 1.54, stroke: 0.28 };
/** the screen */
const SCREEN = { y: 1.79, z: -1.07, w: 1.7, h: 0.34 };
/** the screen's pH scale runs between these */
const RANGE = { lo: 6, hi: 8.5 };
const FRESH = new THREE.Color(0xf0cfa0);
const CHALKY = new THREE.Color(0xf4f2ec);
const BUBBLES = 14;

export function build(kit: ExhibitKit): Exhibit<ShellsRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the bench, the tank's frame, the probe, the pump's barrel, the cylinder and the tubes ---- */
  kit.paint.box(2.3, 0.8, 0.66, 0, 0.4, -0.8, NAVY);
  kit.steel.box(2.4, 0.05, 0.74, 0, TOP - 0.025, -0.8, DARK);
  kit.colliders.push(boxCollider(0, 1.05, -0.8, 2.4, 2.1, 0.76));
  kit.steel.box(TANK.w + 0.06, 0.03, TANK.d + 0.06, TANK.x, TOP + 0.015, TANK.z, DARK);
  kit.stone.box(TANK.w - 0.04, 0.05, TANK.d - 0.04, TANK.x, TOP + 0.055, TANK.z, 0xdccba2);
  const L = TANK.x - TANK.w / 2;
  const R = TANK.x + TANK.w / 2;
  for (const x of [L, R]) {
    for (const sz of [-1, 1]) kit.steel.beam([x, TOP, TANK.z + (sz * TANK.d) / 2], [x, TOP + TANK.h, TANK.z + (sz * TANK.d) / 2], 0.022, DARK);
    kit.steel.beam([x, TOP + TANK.h, TANK.z - TANK.d / 2], [x, TOP + TANK.h, TANK.z + TANK.d / 2], 0.022, DARK);
  }
  for (const sz of [-1, 1]) kit.steel.beam([L, TOP + TANK.h, TANK.z + (sz * TANK.d) / 2], [R, TOP + TANK.h, TANK.z + (sz * TANK.d) / 2], 0.022, DARK);
  // a rock for the shell to sit on
  kit.stone.box(0.24, 0.07, 0.18, SHELL.x + 0.03, TOP + 0.115, SHELL.z, 0x8d8474, 0.25);
  // the pH probe, and its lead up to the screen
  kit.steel.cyl(0.012, 0.012, 0.42, L + 0.1, TOP + 0.2, TANK.z - 0.16, 0x3a3f47, 10);
  kit.steel.beam([L + 0.1, TOP + 0.62, TANK.z - 0.16], [L + 0.1, SCREEN.y - SCREEN.h / 2, SCREEN.z], 0.006, DARK);
  // the bubbling stone, and the tube to it from the pump
  kit.stone.cyl(0.032, 0.032, 0.04, STONE.x, STONE.y - 0.02, STONE.z, 0x9aa3a8, 12);
  kit.steel.beam([STONE.x, STONE.y + 0.02, STONE.z], [STONE.x, TOP + TANK.h + 0.05, STONE.z], 0.011, TUBE);
  kit.steel.beam([STONE.x, TOP + TANK.h + 0.05, STONE.z], [R + 0.06, TOP + TANK.h + 0.05, STONE.z], 0.011, TUBE);
  kit.steel.beam([R + 0.06, TOP + TANK.h + 0.05, STONE.z], [PUMP.x - 0.04, TOP + 0.07, PUMP.z], 0.011, TUBE);
  // the pump's foot and barrel
  kit.steel.box(0.2, 0.03, 0.2, PUMP.x, TOP + 0.015, PUMP.z, DARK);
  kit.steel.cyl(0.045, 0.045, 0.34, PUMP.x, TOP + 0.03, PUMP.z, 0xd9a521, 16);
  kit.steel.cyl(0.05, 0.05, 0.025, PUMP.x, TOP + 0.37, PUMP.z, DARK, 16);
  // the cylinder of carbon dioxide and its hose to the pump
  const GAS = { x: 0.94, z: -0.92 };
  kit.steel.cyl(0.075, 0.075, 0.5, GAS.x, TOP, GAS.z, 0x6f7780, 18);
  kit.steel.cyl(0.03, 0.075, 0.06, GAS.x, TOP + 0.5, GAS.z, 0x6f7780, 18);
  kit.steel.cyl(0.024, 0.024, 0.07, GAS.x, TOP + 0.56, GAS.z, 0xb9a04a, 10);
  kit.steel.beam([GAS.x, TOP + 0.6, GAS.z], [PUMP.x + 0.05, TOP + 0.07, PUMP.z], 0.011, 0x30363d);
  for (const x of [-0.8, 0.8]) kit.steel.cyl(0.03, 0.03, SCREEN.y - SCREEN.h / 2 - TOP, x, TOP, SCREEN.z - 0.03, STEEL, 10);
  kit.paint.box(SCREEN.w + 0.08, SCREEN.h + 0.08, 0.05, 0, SCREEN.y, SCREEN.z - 0.03, DARK);

  /* ---- printed plates ---- */
  const words = (lines: string[], colour = '#ffffff', even = false) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((t, i) => {
      c.font = `${i === 0 && !even ? 800 : 700} ${(h / lines.length) * 0.66}px ${i === 0 && !even ? FONT : BODY}`;
      c.fillText(t, w / 2, ((i + 0.55) / lines.length) * h, w * 0.96);
    });
  };
  kit.plates.add(0.6, 0.16, [TANK.x, 0.66, -0.467], words(['Seawater', `About pH ${SHELLS.seaPH} at the start`]));
  kit.plates.add(0.6, 0.16, [PUMP.x + 0.2, 0.66, -0.467], words(['Hand pump', 'Push down to send carbon dioxide'], '#ffd66b'));
  kit.plates.add(1.7, 0.22, [0, 0.4, -0.467], words([EQUATION.words, `Example, with hydrochloric acid: ${EQUATION.symbols}`], '#ffffff', true), { px: 520 });
  kit.plates.add(0.11, 0.07, [GAS.x, TOP + 0.3, GAS.z + 0.077], words(['CO₂']));

  /* ---- the glass and the water ---- */
  const waterMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false });
  const waterGeo = merge([
    tint(place(new THREE.BoxGeometry(TANK.w - 0.02, SURFACE - TOP - 0.03, TANK.d - 0.02), TANK.x, (SURFACE + TOP + 0.03) / 2, TANK.z), 0x3d9fd0),
    tint(place(new THREE.BoxGeometry(TANK.w, TANK.h, TANK.d), TANK.x, TOP + TANK.h / 2, TANK.z), 0xe9f5f8),
  ]);
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.renderOrder = 2;
  object.add(water);

  /* ---- the shell: a sea snail's shell, whorl after whorl up to a point ---- */
  const shellMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, color: FRESH.clone(), transparent: true, opacity: 1 });
  const along = new THREE.Vector3(0.83, 0.55, 0);
  const whorls: THREE.BufferGeometry[] = [];
  let reach = 0;
  for (let i = 0; i < 4; i++) {
    const r = 0.056 * 0.72 ** i;
    whorls.push(tint(place(new THREE.SphereGeometry(r, 14, 9), along.x * reach, along.y * reach, 0, 0, 0, 0, [1, 0.9, 1]), i % 2 ? 0xe6e0d6 : 0xffffff));
    reach += r * 0.95;
  }
  whorls.push(tint(place(new THREE.ConeGeometry(0.017, 0.05, 8), along.x * (reach + 0.012), along.y * (reach + 0.012), 0, 0, 0, -Math.atan2(along.x, along.y)), 0xffffff));
  const shellGeo = merge(whorls);
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.position.set(SHELL.x, SHELL.y, SHELL.z);
  shell.rotation.y = 0.35;
  shell.castShadow = true;
  shell.renderOrder = 1;
  object.add(shell);
  const setShell = (left: number) => {
    const f = Math.min(Math.max(left / 100, 0), 1);
    // a shell that has lost a fifth of its mass is a little smaller, chalky and thin enough to see through
    const worn = Math.min(1, (1 - f) / (1 - SHELLS.goal / 100));
    shell.scale.setScalar(Math.cbrt(f));
    shellMat.color.copy(FRESH).lerp(CHALKY, worn);
    shellMat.opacity = 1 - 0.45 * worn;
  };

  /* ---- the pump's handle and rod ---- */
  const handleMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2, emissive: 0x000000 });
  const handleGeo = merge([
    tint(place(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 12), 0, 0, 0, 0, 0, Math.PI / 2), 0xd83a2e),
    tint(place(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 8), 0, -0.17, 0), STEEL),
  ]);
  const handle = new THREE.Mesh(handleGeo, handleMat);
  handle.castShadow = true;
  object.add(handle);
  const setPlunger = (p: number) => {
    handle.position.set(PUMP.x, PUMP.up - Math.min(Math.max(p, 0), 1) * PUMP.stroke, PUMP.z);
  };
  setPlunger(0);

  /* ---- bubbles of carbon dioxide from the stone: made when an experiment starts ---- */
  let bubbles: THREE.InstancedMesh | null = null;
  const m4 = new THREE.Matrix4();
  const setBubbles = (t: number, strength: number) => {
    if (!bubbles) return;
    bubbles.visible = strength > 0.03;
    if (!bubbles.visible) return;
    for (let i = 0; i < BUBBLES; i++) {
      const rise = (t * 0.9 + i / BUBBLES) % 1;
      const size = (0.5 + 0.5 * ((i * 7) % 5) * 0.25) * Math.min(1, strength * 1.5) * (0.6 + 0.4 * rise);
      m4.makeScale(size, size, size);
      m4.setPosition(STONE.x + Math.sin(i * 2.4 + t * 3) * 0.02 + ((i % 3) - 1) * 0.014, STONE.y + 0.03 + rise * (SURFACE - STONE.y - 0.04), STONE.z + Math.cos(i * 1.7 + t * 2.3) * 0.02);
      bubbles.setMatrixAt(i, m4);
    }
    bubbles.instanceMatrix.needsUpdate = true;
  };
  const freeBubbles = () => {
    if (!bubbles) return;
    object.remove(bubbles);
    bubbles.geometry.dispose();
    (bubbles.material as THREE.Material).dispose();
    bubbles.dispose();
    bubbles = null;
  };

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const tags = { shell: tag(SHELL.x - 0.12, SHELL.y + 0.2, TANK.z + 0.24), pump: tag(PUMP.x + 0.3, PUMP.up - 0.14, PUMP.z) };

  /* ---- the screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(0, SCREEN.y, SCREEN.z);
  object.add(screen);
  const draw = (v: ShellsView) => {
    const w = canvas.width;
    const h = canvas.height;
    const kind = nature(v.pH);
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    // the pH meter
    g.textAlign = 'left';
    g.fillStyle = '#8fa3b8';
    g.font = `700 26px ${BODY}`;
    g.fillText('pH METER', 28, 34);
    g.fillStyle = '#ffffff';
    g.font = `800 92px ${FONT}`;
    g.fillText(pHText(v.pH), 22, 112);
    g.fillStyle = kind === 'acidic' ? '#ffd66b' : kind === 'neutral' ? '#8fe0a0' : '#8fc4ff';
    g.font = `700 32px ${BODY}`;
    g.fillText(kind, 28, 200);
    // a pH scale, with neutral and the open sea marked
    const x0 = 400;
    const x1 = 780;
    const at = (pH: number) => x0 + ((Math.min(Math.max(pH, RANGE.lo), RANGE.hi) - RANGE.lo) / (RANGE.hi - RANGE.lo)) * (x1 - x0);
    const scale = g.createLinearGradient(x0, 0, x1, 0);
    scale.addColorStop(0, '#e3c02c');
    scale.addColorStop((7 - RANGE.lo) / (RANGE.hi - RANGE.lo), '#3fa757');
    scale.addColorStop(1, '#2f6fb5');
    g.fillStyle = scale;
    g.fillRect(x0, 96, x1 - x0, 34);
    g.textAlign = 'center';
    g.fillStyle = '#8fa3b8';
    g.font = `700 24px ${BODY}`;
    for (let pH = RANGE.lo; pH <= RANGE.hi + 1e-9; pH += 0.5) {
      g.fillRect(at(pH) - 1, 130, 2, 10);
      g.fillText(pH.toFixed(1), at(pH), 158);
    }
    g.fillStyle = '#ffffff';
    g.fillRect(at(7) - 2, 88, 4, 50);
    g.fillRect(at(SHELLS.seaPH) - 2, 60, 4, 36);
    g.textAlign = 'right';
    g.fillText(`open sea: about pH ${SHELLS.seaPH}`, x1, 40);
    g.fillStyle = '#c7d3df';
    g.textAlign = 'left';
    g.fillText('acidic', x0, 196);
    g.textAlign = 'center';
    g.fillText('neutral', at(7), 196);
    g.textAlign = 'right';
    g.fillText('alkaline', x1, 196);
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#0b1622';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(at(v.pH), 112);
    g.lineTo(at(v.pH) - 15, 84);
    g.lineTo(at(v.pH) + 15, 84);
    g.closePath();
    g.fill();
    g.stroke();
    // the carbonate left in the water, the shell, and the strokes of gas
    const bar = (y: number, name: string, fill: number, colour: string, value: string, mark?: number) => {
      g.textAlign = 'left';
      g.fillStyle = '#c7d3df';
      g.font = `700 26px ${BODY}`;
      g.fillText(name, 830, y);
      g.fillStyle = '#16283a';
      g.fillRect(1000, y - 15, 180, 30);
      g.fillStyle = colour;
      g.fillRect(1000, y - 15, 180 * Math.min(Math.max(fill, 0), 1), 30);
      if (mark !== undefined) {
        g.fillStyle = '#ffffff';
        g.fillRect(1000 + 180 * mark - 2, y - 21, 4, 42);
      }
      g.fillStyle = '#ffffff';
      g.font = `800 26px ${FONT}`;
      g.fillText(value, 1192, y);
    };
    bar(40, 'Carbonate', v.carbonate, '#58a6d8', `${Math.round(v.carbonate * 100)}%`, 1 / SHELLS.spare);
    bar(98, 'Shell left', v.left / 100, '#e3b77a', percentText(v.left));
    g.textAlign = 'left';
    g.fillStyle = '#c7d3df';
    g.font = `700 26px ${BODY}`;
    g.fillText(`Strokes of carbon dioxide: ${v.doses}`, 830, 156);
    g.textAlign = 'right';
    g.font = `800 32px ${FONT}`;
    if (v.solved) {
      g.fillStyle = '#ff9a85';
      g.fillText('A fifth of the shell has dissolved', w - 24, 218);
    } else if (dissolving(v.doses)) {
      g.fillStyle = '#ff9a85';
      g.fillText('The shell is dissolving', w - 24, 218);
    } else if (v.doses > 0) {
      g.fillStyle = '#ffd66b';
      g.fillText('Less carbonate: harder to build shells', w - 24, 218);
    } else {
      g.fillStyle = '#8fe0a0';
      g.fillText('Seawater as in the open sea', w - 24, 218);
    }
    screenMap.needsUpdate = true;
  };
  draw({ doses: 0, pH: SHELLS.seaPH, carbonate: 1, left: 100, solved: false });

  const rig: ShellsRig = {
    handle,
    pumpLine(origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(PUMP.x, PUMP.up, PUMP.z).applyMatrix4(object.matrixWorld);
      dir.set(0, -1, 0).transformDirection(object.matrixWorld);
      return PUMP.stroke;
    },
    setPlunger,
    setShell,
    bubbles(on) {
      freeBubbles();
      if (!on) return;
      bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.8 }), BUBBLES);
      bubbles.visible = false;
      bubbles.frustumCulled = false;
      bubbles.renderOrder = 3;
      object.add(bubbles);
    },
    setBubbles,
    draw,
    tags,
    setHighlight(on) {
      handleMat.emissive.setHex(on ? 0x3a0f08 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0, 2.3, 2.65], target: [0, 1.5, -0.9], fov: 40 },
    dispose() {
      freeBubbles();
      waterGeo.dispose();
      waterMat.dispose();
      shellGeo.dispose();
      shellMat.dispose();
      handleGeo.dispose();
      handleMat.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
