// Fading light: a bench at the submarine's bow window with a dive lever, a lamp switch and a log button, a
// screen that shows how much of each colour of sunlight is left at the cabin's depth, and a rack of colour
// tiles on an arm outside the window. The tiles are lit only by the sunlight that is left at the depth (and by
// the lamp), so the red tile turns grey a few metres down.
// Built around its own origin: the visitor stands on the +z side and looks towards -z, out through the window.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { LIGHT } from '../../../stations/data/ocean/ocean-fading-light';
import { left, percent, sunlightLeft, type BandId } from '../../../stations/sims/ocean/ocean-fading-light.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import type { OceanCabinRig } from '../../ocean/dive';
import { floodLit } from '../../ocean/floodlight';

export interface FadingLightRig {
  /** the dive lever's knob: the part to take hold of */
  lever: THREE.Object3D;
  /** the line the knob slides along, in world space: `dir` points to the window (dive). The knob travels `leverTravel` each way. */
  leverLine(origin: THREE.Vector3, dir: THREE.Vector3): void;
  leverTravel: number;
  /** -1 pulled right back (rise), 0 upright, 1 pushed right forward (dive) */
  setLever(v: number): void;
  /** the lamp switch: tap it */
  lampSwitch: THREE.Object3D;
  /** the log button: tap it */
  logButton: THREE.Object3D;
  /** the two depths the student has logged, for the screen; null until logged */
  setLogged(red: number | null, dark: number | null): void;
  /** places for name tags */
  tags: { red: THREE.Object3D; green: THREE.Object3D; blue: THREE.Object3D; white: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
/** the bench top */
const TOP = 0.78;
/** the bow wall, measured from the exhibit's origin */
const WALL = -1.1;
/** how far the lever's knob travels each way, in metres */
const TRAVEL = 0.15;
const ARM = 0.3;
/** the tiles: what each reflects. A red tile reflects red light and very little else. */
const TILES: { id: 'red' | 'green' | 'blue' | 'white'; colour: number }[] = [
  { id: 'red', colour: 0xd8241c },
  { id: 'green', colour: 0x1fa348 },
  { id: 'blue', colour: 0x1f56d6 },
  { id: 'white', colour: 0xf2f2f2 },
];
const TILE = 0.4;
const TILE_GAP = 0.07;
const TILE_Y = 1.15;
const TILE_Z = -2.8;
const TILES_X = -0.45;
/** the order of the colours on the screen: as in a spectrum */
const SPECTRUM: BandId[] = ['red', 'orange', 'yellow', 'green', 'blue', 'violet'];

export function build(kit: ExhibitKit): Exhibit<FadingLightRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the bench, the lever's slot, the log button, the screen's case ---- */
  kit.paint.box(2.3, TOP - 0.06, 0.6, 0, (TOP - 0.06) / 2, -0.78, NAVY);
  kit.steel.box(2.36, 0.06, 0.66, 0, TOP - 0.03, -0.78, DARK);
  kit.paint.box(2.3, 0.1, 0.05, 0, TOP + 0.05, WALL + 0.045, DARK);
  kit.colliders.push(boxCollider(0, 0.45, -0.78, 2.36, 0.9, 0.68));
  // the lever's slot and its housing
  const LEVER_X = -0.62;
  const LEVER_Z = -0.74;
  kit.steel.box(0.2, 0.05, 0.46, LEVER_X, TOP + 0.025, LEVER_Z, STEEL);
  kit.paint.box(0.05, 0.012, 0.38, LEVER_X, TOP + 0.052, LEVER_Z, 0x0c1118);
  // lamp switch housing, and the log button
  const SWITCH_X = 0.02;
  const LOG_X = 0.48;
  kit.steel.box(0.2, 0.05, 0.2, SWITCH_X, TOP + 0.025, LEVER_Z, STEEL);
  kit.steel.cyl(0.1, 0.11, 0.05, LOG_X, TOP, LEVER_Z, STEEL, 20);
  kit.paint.cyl(0.07, 0.075, 0.05, LOG_X, TOP + 0.05, LEVER_Z, 0xe8862a, 20);
  // the screen stands on a post at the right of the window, turned a little towards the visitor
  const SCREEN = { x: 1.42, y: 1.37, z: -0.84, w: 1.2, h: 0.7875, ry: -0.32 };
  kit.steel.cyl(0.04, 0.05, 1.3, SCREEN.x + 0.02, 0, SCREEN.z - 0.14, STEEL, 10);
  kit.steel.cyl(0.15, 0.17, 0.04, SCREEN.x + 0.02, 0, SCREEN.z - 0.14, STEEL, 14);
  kit.paint.add(place(new THREE.BoxGeometry(SCREEN.w + 0.08, SCREEN.h + 0.08, 0.07), SCREEN.x, SCREEN.y, SCREEN.z - 0.05, 0, SCREEN.ry), DARK);
  kit.colliders.push(boxCollider(SCREEN.x + 0.1, 1.0, SCREEN.z - 0.06, 1.0, 2.0, 0.34));

  /* ---- printed plates ---- */
  const label = (lines: string[], colour = '#ffffff') => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${(h / lines.length) * 0.74}px ${FONT}`;
    lines.forEach((t, i) => c.fillText(t, w / 2, ((i + 0.55) / lines.length) * h));
  };
  const flat = { rx: -Math.PI / 2 };
  kit.plates.add(0.26, 0.07, [LEVER_X, TOP + 0.004, LEVER_Z - 0.3], label(['DIVE']), flat);
  kit.plates.add(0.26, 0.07, [LEVER_X, TOP + 0.004, LEVER_Z + 0.3], label(['RISE']), flat);
  kit.plates.add(0.26, 0.07, [SWITCH_X, TOP + 0.004, LEVER_Z + 0.2], label(['LAMP']), flat);
  kit.plates.add(0.3, 0.07, [LOG_X, TOP + 0.004, LEVER_Z + 0.2], label(['LOG DEPTH']), flat);
  kit.plates.add(1.7, 0.3, [-0.2, 0.36, -0.478], (c, w, h) => {
    c.fillStyle = '#0e2b52';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${FONT}`;
    c.fillText('Fading light', w / 2, h * 0.34);
    c.font = `600 ${h * 0.2}px ${BODY}`;
    c.fillStyle = '#bcd9f5';
    c.fillText('Dive, and watch the colour tiles outside the window', w / 2, h * 0.75);
  });

  /* ---- the dive lever ---- */
  const leverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35, emissive: 0x000000 });
  const leverGeo = merge([
    tint(place(new THREE.CylinderGeometry(0.016, 0.02, ARM, 10), 0, ARM / 2, 0), 0xc9ced6),
    tint(place(new THREE.SphereGeometry(0.058, 16, 12), 0, ARM, 0), 0xf2c21c),
    tint(place(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 12), 0, 0, 0, 0, 0, Math.PI / 2), 0x4b5059),
  ]);
  const leverArm = new THREE.Mesh(leverGeo, leverMat);
  leverArm.position.set(LEVER_X, TOP + 0.05, LEVER_Z);
  // the knob the hand takes hold of: an unseen marker that rides at the top of the lever
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  knob.position.set(0, ARM, 0);
  leverArm.add(knob);
  object.add(leverArm);
  const setLever = (v: number) => {
    // pushed forward, towards the window, is a turn about x in the negative sense
    leverArm.rotation.x = -Math.asin(THREE.MathUtils.clamp(v, -1, 1) * (TRAVEL / ARM));
  };

  /* ---- the lamp switch: a toggle that leans forward when the lamp is on ---- */
  const switchMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, emissive: 0xffd76a, emissiveIntensity: 0 });
  const toggle = new THREE.Mesh(
    merge([tint(place(new THREE.CylinderGeometry(0.02, 0.026, 0.13, 10), 0, 0.065, 0), 0xe9edf2), tint(place(new THREE.SphereGeometry(0.036, 12, 10), 0, 0.13, 0), 0xe9edf2)]),
    switchMat,
  );
  toggle.position.set(SWITCH_X, TOP + 0.05, LEVER_Z);
  toggle.rotation.x = 0.45;
  object.add(toggle);

  /* ---- the log button's place for the hand: the button itself is part of the bench ---- */
  const logButton = new THREE.Mesh(place(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), 0, 0, 0), new THREE.MeshBasicMaterial({ visible: false }));
  logButton.position.set(LOG_X, TOP + 0.06, LEVER_Z);
  object.add(logButton);

  /* ---- the colour tiles, on an arm outside the window ---- */
  const tileMat = floodLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }));
  const tileParts: THREE.BufferGeometry[] = [];
  const tags = {} as FadingLightRig['tags'];
  const span = TILES.length * TILE + (TILES.length - 1) * TILE_GAP;
  TILES.forEach((tile, i) => {
    const x = TILES_X - span / 2 + TILE / 2 + i * (TILE + TILE_GAP);
    tileParts.push(tint(place(new THREE.BoxGeometry(TILE, TILE, 0.03), x, TILE_Y, TILE_Z), tile.colour));
    const tag = new THREE.Object3D();
    tag.position.set(x, TILE_Y + TILE / 2 + 0.04, TILE_Z);
    object.add(tag);
    tags[tile.id] = tag;
  });
  // the rack and the two struts that hold it off the bow
  const GREY = 0x6d747d;
  tileParts.push(tint(place(new THREE.BoxGeometry(span + 0.12, 0.05, 0.05), TILES_X, TILE_Y - TILE / 2 - 0.045, TILE_Z), GREY));
  tileParts.push(tint(place(new THREE.BoxGeometry(span + 0.12, 0.05, 0.05), TILES_X, TILE_Y + TILE / 2 + 0.045, TILE_Z), GREY));
  for (const side of [-1, 1]) {
    const x = TILES_X + side * (span / 2 + 0.04);
    const from = new THREE.Vector3(x, 0.55, WALL - 0.8);
    const to = new THREE.Vector3(x, TILE_Y - TILE / 2 - 0.045, TILE_Z);
    const strut = new THREE.CylinderGeometry(0.022, 0.022, from.distanceTo(to), 8);
    strut.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()));
    strut.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    tileParts.push(tint(strut, GREY));
  }
  const tiles = new THREE.Mesh(merge(tileParts), tileMat);
  tiles.name = 'ocean-colour-tiles';
  object.add(tiles);

  /* ---- the screen: how much of each colour is left ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 336;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 4;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
  screen.rotation.y = SCREEN.ry;
  object.add(screen);

  const logged: { red: number | null; dark: number | null } = { red: null, dark: null };
  const css = (id: BandId): string => LIGHT.bands.find((b) => b.id === id)!.css;
  const name = (id: BandId): string => LIGHT.bands.find((b) => b.id === id)!.name;
  const metres = (d: number): string => (d < 100 ? `${d.toFixed(1)} m` : `${Math.round(d)} m`);
  const draw = (depth: number, lamp: boolean) => {
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    /* left: the depth, the lamp and the student's log */
    const small = `700 17px ${BODY}`;
    const pair = (text: string, value: string, y: number, colour: string, size = 24) => {
      g.textAlign = 'left';
      g.fillStyle = '#8fb6d6';
      g.font = small;
      g.fillText(text, 18, y);
      g.fillStyle = colour;
      g.font = `800 ${size}px ${BODY}`;
      g.fillText(value, 18, y + 12 + size * 0.5);
    };
    g.textAlign = 'left';
    g.fillStyle = '#8fb6d6';
    g.font = small;
    g.fillText('DEPTH', 18, 24);
    g.fillStyle = '#ffffff';
    g.font = `800 46px ${FONT}`;
    g.fillText(metres(depth), 18, 62);
    g.fillStyle = lamp ? '#ffd76a' : '#5d7389';
    g.font = small;
    g.fillText(lamp ? 'LAMP ON' : 'LAMP OFF', 18, 100);
    g.fillStyle = 'rgba(160,200,225,0.3)';
    g.fillRect(18, 118, 176, 2);
    pair('All the sunlight left', percent(sunlightLeft(depth)), 140, '#ffffff');
    pair('Red has gone by', logged.red === null ? 'not logged' : metres(logged.red), 206, logged.red === null ? '#5d7389' : '#7be39a', 22);
    pair('Sunlight has gone by', logged.dark === null ? 'not logged' : metres(logged.dark), 270, logged.dark === null ? '#5d7389' : '#7be39a', 22);
    /* right: the spectrum, each colour as bright as the part of it that is left, then one bar a colour */
    const x0 = 222;
    g.textAlign = 'left';
    g.fillStyle = '#8fb6d6';
    g.font = small;
    g.fillText('SUNLIGHT LEFT AT THIS DEPTH', x0, 24);
    const bw = (w - 18 - x0) / SPECTRUM.length;
    SPECTRUM.forEach((id, i) => {
      g.globalAlpha = Math.pow(left(id, depth), 0.6);
      g.fillStyle = css(id);
      g.fillRect(x0 + i * bw, 40, bw + 0.5, 30);
    });
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(160,200,225,0.55)';
    g.lineWidth = 2;
    g.strokeRect(x0, 40, w - 18 - x0, 30);
    SPECTRUM.forEach((id, i) => {
      const y = 100 + i * 40;
      const f = left(id, depth);
      g.fillStyle = '#d5e4f0';
      g.font = `700 19px ${BODY}`;
      g.textAlign = 'left';
      g.fillText(name(id), x0, y);
      g.fillStyle = 'rgba(160,200,225,0.16)';
      g.fillRect(x0 + 74, y - 11, 118, 22);
      g.fillStyle = css(id);
      g.fillRect(x0 + 74, y - 11, Math.max(f > 0.0005 ? 2 : 0, 118 * f), 22);
      g.fillStyle = f < LIGHT.gone ? '#7f93a6' : '#ffffff';
      g.textAlign = 'right';
      g.fillText(percent(f), w - 18, y);
    });
    screenMap.needsUpdate = true;
  };
  draw(0, false);

  const rig: FadingLightRig = {
    lever: knob,
    leverLine(origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(LEVER_X, TOP + 0.05 + ARM, LEVER_Z).applyMatrix4(object.matrixWorld);
      dir.set(0, 0, -1).transformDirection(object.matrixWorld);
    },
    leverTravel: TRAVEL,
    setLever,
    lampSwitch: toggle,
    logButton,
    setLogged(red, dark) {
      logged.red = red;
      logged.dark = dark;
      shown.depth = -1;
    },
    tags,
    setHighlight(on) {
      leverMat.emissive.setHex(on ? 0x3a2c00 : 0x000000);
    },
  };

  // the hall hands every cabin station the dive: the screen and the switch follow it whether or not the
  // station is running
  const shown = { depth: -1, lamp: false, clock: 0 };
  return {
    object,
    rig,
    shot: { position: [0.35, 1.9, 2.2], target: [0.35, 1.25, -1.1], fov: 56 },
    update(dt) {
      const dive = (rig as Partial<OceanCabinRig>).dive;
      if (!dive) return;
      shown.clock += dt;
      toggle.rotation.x += ((dive.lamp ? -0.45 : 0.45) - toggle.rotation.x) * (1 - Math.exp(-14 * dt));
      switchMat.emissiveIntensity = dive.lamp ? 0.5 : 0;
      const depth = Math.round(dive.depth * 10) / 10;
      if ((depth !== shown.depth || dive.lamp !== shown.lamp) && shown.clock > 0.08) {
        shown.depth = depth;
        shown.lamp = dive.lamp;
        shown.clock = 0;
        draw(depth, dive.lamp);
      }
    },
    dispose() {
      leverGeo.dispose();
      leverMat.dispose();
      knob.geometry.dispose();
      (knob.material as THREE.Material).dispose();
      toggle.geometry.dispose();
      switchMat.dispose();
      logButton.geometry.dispose();
      (logButton.material as THREE.Material).dispose();
      tiles.geometry.dispose();
      tileMat.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
