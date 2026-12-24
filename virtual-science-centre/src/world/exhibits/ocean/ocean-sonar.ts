// The sonar console, on the cabin's south wall forward: a brass ping key to strike, a red button that stops
// the stopwatch, a wheel that sets the depth dial, a log button, and a screen with the stopwatch, an echo lamp
// and the sea under the keel. The sonar head itself is under the keel and sends its pulse straight down.
// Built around its own origin: the visitor stands on the +z side; the wall is behind the exhibit.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { SONAR } from '../../../stations/data/ocean/ocean-sonar';
import type { Reading, SonarState } from '../../../stations/sims/ocean/ocean-sonar.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** What the screen shows. */
export interface SonarView {
  /** true while the submarine is under water */
  under: boolean;
  /** depth of the submarine, in metres */
  depth: number;
  state: SonarState;
  /** what the stopwatch reads, in seconds */
  watch: number;
  /** where the pulse is: 0 at the keel, 1 at the seabed, 2 back at the keel; negative when there is none */
  pulse: number;
  /** 1 as the echo comes back, fading to 0 */
  flash: number;
  /** what the depth dial is set to, in metres */
  dial: number;
  readings: readonly Reading[];
}

export interface SonarRig {
  /** the ping key: tap it */
  key: THREE.Object3D;
  /** 0 at rest, 1 pressed right in */
  setKey(v: number): void;
  /** the button that stops the watch: tap it */
  stop: THREE.Object3D;
  setStop(v: number): void;
  /** the wheel of the depth dial: the part to take hold of */
  wheel: THREE.Object3D;
  /** the middle of the wheel, its axis (towards the visitor) and the direction of angle zero, in world space */
  wheelAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** radians, anticlockwise seen from the front */
  setWheel(angle: number): void;
  /** the log button: tap it */
  log: THREE.Object3D;
  draw(view: SonarView): void;
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const BOARD = 0x1d3a5c;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
/** the wall board's face */
const FACE = -0.81;
const SCREEN = { x: -0.58, y: 1.84, w: 1.44, h: 0.96 };
const KEY = { x: 0.62, y: 2.12, r: 0.11 };
const STOP = { x: 0.62, y: 1.52, r: 0.085 };
const WHEEL = { x: 1.26, y: 2.02, r: 0.19 };
const LOG = { x: 1.26, y: 1.42, r: 0.075 };
/** the screen's picture of the sea runs to this depth, in metres */
const PICTURE = 2300;

export function build(kit: ExhibitKit): Exhibit<SonarRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the cabinet, the wall board, the seats of the buttons, the log button ---- */
  kit.paint.box(3.04, 1.04, 0.24, 0.1, 0.52, -0.77, NAVY);
  kit.steel.box(3.1, 0.05, 0.32, 0.1, 1.065, -0.74, DARK);
  kit.paint.box(3.04, 1.46, 0.08, 0.1, 1.82, FACE - 0.04, BOARD);
  kit.colliders.push(boxCollider(0.1, 1.3, -0.72, 3.1, 2.6, 0.4));
  kit.paint.box(SCREEN.w + 0.08, SCREEN.h + 0.08, 0.05, SCREEN.x, SCREEN.y, FACE + 0.02, DARK);
  const seat = (x: number, y: number, r: number) => kit.steel.add(place(new THREE.CylinderGeometry(r + 0.025, r + 0.035, 0.03, 24), x, y, FACE + 0.015, Math.PI / 2), STEEL);
  seat(KEY.x, KEY.y, KEY.r);
  seat(STOP.x, STOP.y, STOP.r);
  seat(LOG.x, LOG.y, LOG.r);
  kit.paint.add(place(new THREE.CylinderGeometry(LOG.r, LOG.r + 0.006, 0.05, 20), LOG.x, LOG.y, FACE + 0.05, Math.PI / 2), 0xe8862a);
  kit.steel.add(place(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12), WHEEL.x, WHEEL.y, FACE + 0.06, Math.PI / 2), STEEL);
  // the cable from the console down to the sonar head under the keel
  kit.steel.beam([-1.2, 1.3, FACE + 0.03], [-1.2, 1.1, FACE + 0.03], 0.02, DARK);

  /* ---- printed plates ---- */
  const words = (lines: string[], colour = '#ffffff', weight = 800) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${weight} ${(h / lines.length) * 0.72}px ${FONT}`;
    lines.forEach((t, i) => c.fillText(t, w / 2, ((i + 0.55) / lines.length) * h));
  };
  kit.plates.add(0.3, 0.1, [KEY.x, KEY.y + KEY.r + 0.12, FACE + 0.002], words(['PING']));
  kit.plates.add(0.58, 0.055, [KEY.x, KEY.y - KEY.r - 0.1, FACE + 0.002], words(['sends a pulse of sound'], '#bcd9f5', 700));
  kit.plates.add(0.56, 0.07, [STOP.x, STOP.y + STOP.r + 0.1, FACE + 0.002], words(['STOP THE WATCH']));
  kit.plates.add(0.62, 0.055, [STOP.x, STOP.y - STOP.r - 0.1, FACE + 0.002], words(['when the echo comes back'], '#bcd9f5', 700));
  kit.plates.add(0.5, 0.075, [WHEEL.x, WHEEL.y + WHEEL.r + 0.1, FACE + 0.002], words(['DEPTH DIAL']));
  kit.plates.add(0.56, 0.055, [WHEEL.x, WHEEL.y - WHEEL.r - 0.09, FACE + 0.002], words(['clockwise for further'], '#bcd9f5', 700));
  kit.plates.add(0.3, 0.08, [LOG.x, LOG.y + LOG.r + 0.1, FACE + 0.002], words(['LOG']));
  kit.plates.add(1.0, 0.062, [SCREEN.x + 0.05, 1.22, FACE + 0.002], words(['to the sonar head under the keel'], '#bcd9f5', 700));
  kit.plates.add(1.6, 0.3, [0.1, 0.62, -0.648], (c, w, h) => {
    c.fillStyle = '#0e2b52';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${FONT}`;
    c.fillText('Sonar', w / 2, h * 0.34);
    c.font = `600 ${h * 0.2}px ${BODY}`;
    c.fillStyle = '#bcd9f5';
    c.fillText('Ping, time the echo, and work out how deep the seabed is', w / 2, h * 0.75);
  });

  /* ---- the ping key and the stop button: each is pressed in ---- */
  const buttonMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.45, emissive: 0x000000 });
  const keyGeo = merge([
    tint(place(new THREE.CylinderGeometry(KEY.r - 0.012, KEY.r, 0.07, 28), 0, 0, 0.035, Math.PI / 2), 0xd9a93a),
    tint(place(new THREE.CylinderGeometry(KEY.r - 0.05, KEY.r - 0.045, 0.02, 20), 0, 0, 0.078, Math.PI / 2), 0xf1cf6a),
  ]);
  const key = new THREE.Mesh(keyGeo, buttonMat);
  key.position.set(KEY.x, KEY.y, FACE + 0.03);
  object.add(key);
  const stopGeo = tint(place(new THREE.CylinderGeometry(STOP.r - 0.01, STOP.r, 0.06, 24), 0, 0, 0.03, Math.PI / 2), 0xc0392b);
  const stop = new THREE.Mesh(stopGeo, buttonMat);
  stop.position.set(STOP.x, STOP.y, FACE + 0.03);
  object.add(stop);

  /* ---- the wheel of the depth dial ---- */
  const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.4, emissive: 0x000000 });
  const BLUE = 0x2f7fe0;
  const wheelParts: THREE.BufferGeometry[] = [tint(new THREE.TorusGeometry(WHEEL.r, 0.022, 10, 32), BLUE), tint(place(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 14), 0, 0, 0, Math.PI / 2), DARK)];
  for (let i = 0; i < 3; i++) wheelParts.push(tint(place(new THREE.BoxGeometry(0.028, WHEEL.r * 2, 0.02), 0, 0, 0, 0, 0, (i * Math.PI) / 3), BLUE));
  // a knob on the rim shows how far it has turned
  wheelParts.push(tint(place(new THREE.SphereGeometry(0.04, 12, 10), 0, WHEEL.r, 0.03), 0xf2c21c));
  const wheelGeo = merge(wheelParts);
  const wheel = new THREE.Mesh(wheelGeo, wheelMat);
  wheel.position.set(WHEEL.x, WHEEL.y, FACE + 0.13);
  object.add(wheel);

  /* ---- the log button's place for the hand: the button itself is part of the board ---- */
  const log = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.1), new THREE.MeshBasicMaterial({ visible: false }));
  log.position.set(LOG.x, LOG.y, FACE + 0.06);
  object.add(log);

  /* ---- the screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 4;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, FACE + 0.048);
  object.add(screen);
  const draw = (v: SonarView) => {
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';

    /* left: the sea under the submarine. The seabed is not drawn: that is what the sonar is for. */
    const x0 = 18;
    const cw = 212;
    const top = 20;
    const bottom = h - 20;
    const yOf = (depth: number) => top + 44 + (depth / PICTURE) * (bottom - top - 60);
    const sea = g.createLinearGradient(0, yOf(0), 0, bottom);
    sea.addColorStop(0, '#2c8fc4');
    sea.addColorStop(0.3, '#0c3a66');
    sea.addColorStop(1, '#030912');
    g.fillStyle = '#16293c';
    g.fillRect(x0, top, cw, bottom - top);
    g.fillStyle = sea;
    g.fillRect(x0, yOf(0), cw, bottom - yOf(0));
    g.fillStyle = '#bfe6f7';
    g.fillRect(x0, yOf(0) - 2, cw, 3);
    const cx = x0 + cw / 2;
    // where each reading puts the seabed
    g.font = `700 19px ${BODY}`;
    v.readings.forEach((r, i) => {
      const y = yOf(r.seabed);
      g.strokeStyle = '#ffc61a';
      g.lineWidth = 3;
      g.setLineDash([10, 6]);
      g.beginPath();
      g.moveTo(x0 + 6, y);
      g.lineTo(x0 + cw - 6, y);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#ffc61a';
      g.textAlign = i === 0 ? 'left' : 'right';
      g.fillText(`${i + 1}: ${r.seabed} m`, i === 0 ? x0 + 8 : x0 + cw - 8, y + (i === 0 ? -14 : 16));
    });
    if (!v.readings.length) {
      g.fillStyle = '#6f8aa3';
      g.textAlign = 'center';
      g.fillText('seabed: how deep?', cx, bottom - 18);
    }
    // the submarine: at the dock it stands clear of the water, and to the left to leave room for its words
    const sx = v.under ? cx : x0 + 50;
    const sy = v.under ? yOf(v.depth) + 12 : yOf(0) - 16;
    g.fillStyle = '#ffc61a';
    g.beginPath();
    g.ellipse(sx, sy, 36, 11, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(sx - 14, sy - 19, 18, 10);
    g.fillStyle = '#d5e4f0';
    g.textAlign = 'left';
    g.font = `700 19px ${BODY}`;
    g.fillText(v.under ? `${Math.round(v.depth)} m` : 'at the dock', sx + 42, sy);
    // the pulse on its way down, and its echo on the way back
    if (v.pulse >= 0) {
      const down = v.pulse <= 1;
      const f = down ? v.pulse : 2 - v.pulse;
      const y = sy + 14 + f * (yOf(SONAR.seabed) - sy - 14);
      g.strokeStyle = down ? '#7fe3ff' : '#ffd76a';
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      if (down) g.arc(cx, y - 34, 40, 0.25 * Math.PI, 0.75 * Math.PI);
      else g.arc(cx, y + 34, 40, 1.25 * Math.PI, 1.75 * Math.PI);
      g.stroke();
      g.lineCap = 'butt';
    }

    /* right: the stopwatch, the echo lamp, the rule, the dial and the log */
    const rx = 252;
    g.textAlign = 'left';
    g.fillStyle = '#8fb6d6';
    g.font = `700 22px ${BODY}`;
    g.fillText('STOPWATCH', rx, 34);
    g.fillStyle = v.state === 'stopped' ? '#ffd76a' : '#ffffff';
    g.font = `800 92px ${FONT}`;
    g.fillText(`${v.watch.toFixed(1)} s`, rx - 4, 104);
    const lx = 690;
    const ly = 82;
    g.fillStyle = v.flash > 0 ? `rgba(123,227,154,${(0.35 + 0.65 * v.flash).toFixed(3)})` : '#16293c';
    g.beginPath();
    g.arc(lx, ly, 40, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = v.flash > 0 ? '#c8ffd9' : '#3d5a75';
    g.lineWidth = 4;
    g.stroke();
    g.textAlign = 'center';
    g.fillStyle = v.flash > 0 ? '#0b1622' : '#8fb6d6';
    g.font = `800 22px ${BODY}`;
    g.fillText('ECHO', lx, ly + 1);
    g.textAlign = 'left';
    const status = !v.under
      ? 'Sonar head out of the water: dive first'
      : v.state === 'listening'
        ? 'Pulse sent. Listen for the echo…'
        : v.state === 'heard'
          ? 'The echo is back: stop the watch'
          : v.state === 'stopped'
            ? 'Time taken. Now work out the distance.'
            : 'Ready: strike the PING key';
    g.fillStyle = '#9fc3dc';
    g.font = `600 22px ${BODY}`;
    g.fillText(status, rx, 172);
    g.fillStyle = '#16293c';
    g.fillRect(rx - 8, 196, w - rx - 6, 84);
    g.fillStyle = '#ffffff';
    g.font = `800 28px ${FONT}`;
    g.fillText('distance = speed × time ÷ 2', rx + 6, 224);
    g.fillStyle = '#9fc3dc';
    g.font = `600 21px ${BODY}`;
    g.fillText(`speed of sound in seawater: ${SONAR.speed} m/s`, rx + 6, 258);
    g.fillStyle = '#8fb6d6';
    g.font = `700 22px ${BODY}`;
    g.fillText('DEPTH DIAL: the seabed below the keel', rx, 310);
    g.fillStyle = '#ffffff';
    g.font = `800 54px ${FONT}`;
    g.fillText(`${v.dial} m`, rx - 2, 354);
    g.fillStyle = '#8fb6d6';
    g.font = `700 22px ${BODY}`;
    g.fillText('LOG', rx, 404);
    g.font = `600 20px ${BODY}`;
    for (let i = 0; i < 2; i++) {
      const r = v.readings[i];
      g.fillStyle = r ? '#7be39a' : '#5f7890';
      g.fillText(r ? `${i + 1}.  at ${r.depth} m: ${r.time.toFixed(1)} s, ${r.distance} m below. Seabed ${r.seabed} m` : `${i + 1}.  no reading yet`, rx, 438 + i * 34);
    }
    screenMap.needsUpdate = true;
  };
  draw({ under: false, depth: 0, state: 'idle', watch: 0, pulse: -1, flash: 0, dial: 0, readings: [] });

  const rig: SonarRig = {
    key,
    setKey(v) {
      key.position.z = FACE + 0.03 - THREE.MathUtils.clamp(v, 0, 1) * 0.03;
    },
    stop,
    setStop(v) {
      stop.position.z = FACE + 0.03 - THREE.MathUtils.clamp(v, 0, 1) * 0.025;
    },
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
    log,
    draw,
    setHighlight(on) {
      buttonMat.emissive.setHex(on ? 0x241803 : 0x000000);
      wheelMat.emissive.setHex(on ? 0x061a33 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0.1, 1.85, 2.0], target: [0.1, 1.93, FACE], fov: 64 },
    dispose() {
      keyGeo.dispose();
      stopGeo.dispose();
      buttonMat.dispose();
      wheelGeo.dispose();
      wheelMat.dispose();
      log.geometry.dispose();
      (log.material as THREE.Material).dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
