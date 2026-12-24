// The coral reef tank: a glass tank on a bench in the wet lab, with a coral colony on a bed of sand. A warm
// inlet (red) and a cool inlet (blue) come up either side of the tank; each has a valve wheel to turn. A strip
// of screen above the tank shows the water's temperature, the weeks going by, the coral's algae and its food store.
// Built around its own origin: the visitor stands on the +z side and the shed's wall is behind, at -z.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { REEF } from '../../../stations/data/ocean/ocean-coral';
import { STATE_TEXT, percentText, tempText, type CoralState, type Inlet } from '../../../stations/sims/ocean/ocean-coral.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

/** What the screen shows. */
export interface CoralView {
  /** water temperature, in °C */
  temp: number;
  /** weeks since the coral went in */
  weeks: number;
  /** heat stress, in °C-weeks */
  stress: number;
  /** fraction of its algae the coral has, and how full its food store is */
  algae: number;
  food: number;
  state: CoralState;
}

export interface CoralRig {
  /** the two valve wheels: the parts to take hold of */
  wheels: Record<Inlet, THREE.Object3D>;
  /** the middle of a wheel, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(which: Inlet, centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** turn a wheel to match how far its valve is open (0 to 1), and run the water from its spout */
  setValve(which: Inlet, open: number): void;
  /** colour the coral: by the fraction of its algae it has, or as a dead colony */
  setCoral(algae: number, dead: boolean): void;
  draw(view: CoralView): void;
  /** places for name tags */
  tags: { warm: THREE.Object3D; cool: THREE.Object3D; coral: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
const RED = 0xc2452d;
const BLUE = 0x2d7fc2;
/** height of the bench top */
const TOP = 0.85;
/** the tank: its middle, and its size */
const TANK = { z: -0.82, w: 1.24, h: 0.52, d: 0.48 };
/** the water's surface */
const SURFACE = TOP + 0.5;
/** the two inlets: where each pipe stands, and the height of its valve and of its run over the tank's rim */
const PIPE = { x: 0.9, valve: 1.12, over: 1.5, spout: 0.48 };
const WHEEL = { r: 0.1, z: TANK.z + 0.17 };
/** the screen */
const SCREEN = { y: 1.79, z: -1.07, w: 1.7, h: 0.34 };
/** the coral's colours: with all its algae, with none, and dead */
const HEALTHY = new THREE.Color(0xc8612c);
const WHITE = new THREE.Color(0xf6f3ec);
const DEAD = new THREE.Color(0x77765f);
/** the screen's thermometer runs between these temperatures */
const RANGE = { lo: 25, hi: 33 };

/** A branching colony: stems that lean out from one foot, each with a rounded tip. Pale, so the material's colour shows. */
function colony(stems: number, height: number, lean: number): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i <= stems; i++) {
    const h = height * (i === stems ? 1.1 : 0.78 + 0.22 * ((i * 5) % 3) * 0.5);
    const tilt = i === stems ? 0 : lean * (0.75 + 0.25 * (i % 3));
    const turn = (i / stems) * Math.PI * 2 + 0.4;
    const stem = place(new THREE.CylinderGeometry(0.011, 0.022, h, 6), 0, h / 2, 0);
    const tip = place(new THREE.SphereGeometry(0.016, 6, 4), 0, h, 0);
    const twig = place(new THREE.CylinderGeometry(0.008, 0.013, h * 0.4, 5), 0, h * 0.2, 0, 0, 0, -0.7);
    twig.translate(0, h * 0.5, 0);
    for (const g of [stem, tip, twig]) {
      g.rotateZ(-tilt);
      g.rotateY(turn);
      parts.push(tint(g, i % 2 ? 0xffffff : 0xe2e2e2));
    }
  }
  return parts;
}

export function build(kit: ExhibitKit): Exhibit<CoralRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the bench, the tank's frame, sand and rock, the pipes and the screen's case ---- */
  kit.paint.box(2.3, 0.8, 0.66, 0, 0.4, -0.8, NAVY);
  kit.steel.box(2.4, 0.05, 0.74, 0, TOP - 0.025, -0.8, DARK);
  kit.colliders.push(boxCollider(0, 1.05, -0.8, 2.4, 2.1, 0.76));
  kit.steel.box(TANK.w + 0.06, 0.03, TANK.d + 0.06, 0, TOP + 0.015, TANK.z, DARK);
  kit.stone.box(TANK.w - 0.04, 0.05, TANK.d - 0.04, 0, TOP + 0.055, TANK.z, 0xdccba2);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) kit.steel.beam([(sx * TANK.w) / 2, TOP, TANK.z + (sz * TANK.d) / 2], [(sx * TANK.w) / 2, TOP + TANK.h, TANK.z + (sz * TANK.d) / 2], 0.022, DARK);
    kit.steel.beam([(sx * TANK.w) / 2, TOP + TANK.h, TANK.z - TANK.d / 2], [(sx * TANK.w) / 2, TOP + TANK.h, TANK.z + TANK.d / 2], 0.022, DARK);
    kit.steel.beam([-TANK.w / 2, TOP + TANK.h, TANK.z + (sx * TANK.d) / 2], [TANK.w / 2, TOP + TANK.h, TANK.z + (sx * TANK.d) / 2], 0.022, DARK);
  }
  // reef rock for the corals to stand on
  kit.stone.box(0.34, 0.07, 0.22, -0.24, TOP + 0.105, TANK.z - 0.02, 0x8d8474, 0.3);
  kit.stone.box(0.3, 0.06, 0.2, 0.27, TOP + 0.1, TANK.z + 0.02, 0x857c6d, -0.2);
  kit.stone.box(0.16, 0.05, 0.14, 0.02, TOP + 0.095, TANK.z - 0.12, 0x91897a, 0.6);
  // the thermometer's probe, and its lead up to the screen
  kit.steel.cyl(0.006, 0.006, 0.42, 0.54, TOP + 0.14, TANK.z - 0.18, STEEL, 8);
  kit.steel.beam([0.54, TOP + 0.56, TANK.z - 0.18], [0.54, SCREEN.y - SCREEN.h / 2, SCREEN.z], 0.006, DARK);
  // the two inlets: up from the bench, over the rim and down to a spout
  for (const [side, colour] of [[-1, RED], [1, BLUE]] as const) {
    const x = side * PIPE.x;
    kit.steel.cyl(0.028, 0.028, PIPE.over - TOP, x, TOP, TANK.z, colour, 12);
    kit.steel.add(place(new THREE.CylinderGeometry(0.028, 0.028, PIPE.x - PIPE.spout + 0.056, 12), side * (PIPE.x + PIPE.spout) * 0.5, PIPE.over, TANK.z, 0, 0, Math.PI / 2), colour);
    kit.steel.cyl(0.028, 0.028, 0.07, side * PIPE.spout, PIPE.over - 0.07, TANK.z, colour, 12);
    // the valve's body and its stem towards the visitor
    kit.steel.box(0.11, 0.13, 0.11, x, PIPE.valve, TANK.z, STEEL);
    kit.steel.add(place(new THREE.CylinderGeometry(0.014, 0.014, WHEEL.z - TANK.z, 8), x, PIPE.valve, (WHEEL.z + TANK.z) / 2, Math.PI / 2), DARK);
  }
  for (const x of [-0.8, 0.8]) kit.steel.cyl(0.03, 0.03, SCREEN.y - SCREEN.h / 2 - TOP, x, TOP, SCREEN.z - 0.03, STEEL, 10);
  kit.paint.box(SCREEN.w + 0.08, SCREEN.h + 0.08, 0.05, 0, SCREEN.y, SCREEN.z - 0.03, DARK);

  /* ---- printed plates on the bench's front ---- */
  const words = (lines: string[], colour = '#ffffff') => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((t, i) => {
      c.font = `${i === 0 ? 800 : 700} ${(h / lines.length) * 0.66}px ${i === 0 ? FONT : BODY}`;
      fitText(c, t, w / 2, ((i + 0.55) / lines.length) * h, w * 0.96);
    });
  };
  kit.plates.add(0.5, 0.16, [-PIPE.x + 0.06, 0.62, -0.467], words(['Warm inlet', `${REEF.warmSupply} °C`], '#ffb9a8'));
  kit.plates.add(0.5, 0.16, [PIPE.x - 0.06, 0.62, -0.467], words(['Cool inlet', `${REEF.coolSupply} °C`], '#a8d4ff'));
  kit.plates.add(0.84, 0.16, [0, 0.62, -0.467], words(['Model reef tank', `A week goes by every ${REEF.weekSeconds} seconds`]));

  /* ---- the glass and the water ---- */
  const waterMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false });
  const waterGeo = merge([
    tint(place(new THREE.BoxGeometry(TANK.w - 0.02, SURFACE - TOP - 0.03, TANK.d - 0.02), 0, (SURFACE + TOP + 0.03) / 2, TANK.z), 0x3d9fd0),
    tint(place(new THREE.BoxGeometry(TANK.w, TANK.h, TANK.d), 0, TOP + TANK.h / 2, TANK.z), 0xe9f5f8),
  ]);
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.renderOrder = 2;
  object.add(water);

  /* ---- the coral: three colonies in one mesh, coloured by the algae they hold ---- */
  const coralMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, color: HEALTHY.clone() });
  const coralGeo = merge([
    ...colony(7, 0.22, 0.5).map((g) => g.translate(-0.24, TOP + 0.14, TANK.z - 0.02)),
    ...colony(5, 0.14, 0.6).map((g) => g.translate(0.02, TOP + 0.12, TANK.z - 0.12)),
    tint(place(new THREE.SphereGeometry(0.11, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), 0.27, TOP + 0.125, TANK.z + 0.02, 0, 0, 0, [1, 0.85, 1]), 0xf2f2f2),
    tint(place(new THREE.SphereGeometry(0.055, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0.43, TOP + 0.08, TANK.z + 0.1, 0, 0, 0, [1, 0.8, 1]), 0xe2e2e2),
  ]);
  const coral = new THREE.Mesh(coralGeo, coralMat);
  coral.castShadow = true;
  object.add(coral);
  const setCoral = (algae: number, dead: boolean) => {
    if (dead) coralMat.color.copy(DEAD);
    else coralMat.color.copy(WHITE).lerp(HEALTHY, Math.min(Math.max(algae, 0), 1));
  };

  /* ---- the valve wheels and the water from the spouts ---- */
  const wheelGeo = merge([
    new THREE.TorusGeometry(WHEEL.r, 0.014, 8, 28),
    place(new THREE.BoxGeometry(WHEEL.r * 2, 0.018, 0.014), 0, 0, 0),
    place(new THREE.BoxGeometry(0.018, WHEEL.r * 2, 0.014), 0, 0, 0),
    place(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 12), 0, 0, 0, Math.PI / 2),
    // a knob on the rim, so the eye can follow the wheel round
    place(new THREE.SphereGeometry(0.024, 10, 8), 0, WHEEL.r, 0.022),
  ]);
  const streamGeo = place(new THREE.CylinderGeometry(0.014, 0.011, 1, 8), 0, -0.5, 0);
  const streamMat = new THREE.MeshBasicMaterial({ color: 0xd8f0fa, transparent: true, opacity: 0.75 });
  const make = (side: number, colour: number) => {
    const mat = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.45, metalness: 0.2, emissive: 0x000000 });
    const wheel = new THREE.Mesh(wheelGeo, mat);
    wheel.position.set(side * PIPE.x, PIPE.valve, WHEEL.z);
    wheel.castShadow = true;
    const stream = new THREE.Mesh(streamGeo, streamMat);
    stream.position.set(side * PIPE.spout, PIPE.over - 0.07, TANK.z);
    stream.visible = false;
    object.add(wheel, stream);
    return { wheel, mat, stream };
  };
  const inlets: Record<Inlet, ReturnType<typeof make>> = { warm: make(-1, RED), cool: make(1, BLUE) };
  const setValve = (which: Inlet, open: number) => {
    const { wheel, stream } = inlets[which];
    wheel.rotation.z = open * REEF.wheelTurns * Math.PI * 2;
    stream.visible = open > 0.01;
    const wide = 0.35 + 0.65 * Math.sqrt(Math.max(open, 0));
    stream.scale.set(wide, PIPE.over - 0.07 - SURFACE, wide);
  };

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const tags = { warm: tag(-PIPE.x - 0.02, PIPE.valve + 0.2, WHEEL.z), cool: tag(PIPE.x + 0.02, PIPE.valve + 0.2, WHEEL.z), coral: tag(-0.02, TOP + 0.36, TANK.z + 0.2) };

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
  const draw = (v: CoralView) => {
    const w = canvas.width;
    const h = canvas.height;
    const limit = REEF.usualMax + REEF.margin;
    const hot = v.temp >= limit - 1e-9;
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    // the water's temperature
    g.textAlign = 'left';
    g.fillStyle = '#8fa3b8';
    g.font = `700 26px ${BODY}`;
    g.fillText('WATER', 28, 34);
    g.fillStyle = hot ? '#ff8a66' : '#ffffff';
    g.font = `800 92px ${FONT}`;
    g.fillText(tempText(v.temp), 22, 112);
    g.fillStyle = '#c7d3df';
    g.font = `700 32px ${BODY}`;
    g.fillText(`Week ${Math.floor(v.weeks) + 1}`, 28, 200);
    // a thermometer laid on its side, with the usual summer maximum marked
    const x0 = 400;
    const x1 = 780;
    const at = (t: number) => x0 + ((Math.min(Math.max(t, RANGE.lo), RANGE.hi) - RANGE.lo) / (RANGE.hi - RANGE.lo)) * (x1 - x0);
    g.fillStyle = '#1d6f8c';
    g.fillRect(x0, 92, at(limit) - x0, 34);
    g.fillStyle = '#a8432c';
    g.fillRect(at(limit), 92, x1 - at(limit), 34);
    g.textAlign = 'center';
    g.fillStyle = '#8fa3b8';
    g.font = `700 24px ${BODY}`;
    for (let t = RANGE.lo + 1; t < RANGE.hi; t += 2) {
      g.fillRect(at(t) - 1, 126, 2, 10);
      g.fillText(String(t), at(t), 154);
    }
    g.fillStyle = '#ffffff';
    g.fillRect(at(REEF.usualMax) - 2, 70, 4, 66);
    g.font = `700 24px ${BODY}`;
    g.fillText(`usual summer maximum ${REEF.usualMax} °C`, at(REEF.usualMax) - 30, 44);
    g.fillStyle = '#ffb09a';
    g.textAlign = 'right';
    g.fillText('too warm', x1, 72);
    g.fillStyle = '#ffd66b';
    g.beginPath();
    g.moveTo(at(v.temp), 104);
    g.lineTo(at(v.temp) - 15, 78);
    g.lineTo(at(v.temp) + 15, 78);
    g.closePath();
    g.fill();
    // three bars: heat stress, the algae, and the food store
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
    bar(40, 'Heat stress', v.stress / (REEF.bleachAt * 2), '#e8683f', '', 0.5);
    bar(98, 'Algae', v.algae, '#c8892c', percentText(v.algae));
    bar(156, 'Food store', v.food, '#58b368', percentText(v.food));
    // what the coral is doing now
    g.textAlign = 'right';
    g.fillStyle = v.state === 'healthy' || v.state === 'recovering' ? '#8fe0a0' : v.state === 'warm' ? '#ffd66b' : '#ff9a85';
    g.font = `800 32px ${FONT}`;
    g.fillText(STATE_TEXT[v.state], w - 24, 218);
    screenMap.needsUpdate = true;
  };
  draw({ temp: REEF.start, weeks: 0, stress: 0, algae: 1, food: 1, state: 'healthy' });

  const rig: CoralRig = {
    wheels: { warm: inlets.warm.wheel, cool: inlets.cool.wheel },
    axis(which, centre, axis, zero) {
      object.updateWorldMatrix(true, true);
      inlets[which].wheel.getWorldPosition(centre);
      // the wheel turns about its own z, so take the directions from the exhibit, which does not turn
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(0, 1, 0).transformDirection(object.matrixWorld);
    },
    setValve,
    setCoral,
    draw,
    tags,
    setHighlight(on) {
      inlets.warm.mat.emissive.setHex(on ? 0x3a0f08 : 0x000000);
      inlets.cool.mat.emissive.setHex(on ? 0x081f3a : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0, 2.3, 2.65], target: [0, 1.5, -0.9], fov: 40 },
    dispose() {
      waterGeo.dispose();
      waterMat.dispose();
      coralGeo.dispose();
      coralMat.dispose();
      wheelGeo.dispose();
      inlets.warm.mat.dispose();
      inlets.cool.mat.dispose();
      streamGeo.dispose();
      streamMat.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
