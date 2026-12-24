// The research submarine on the dive platform: its hull, the cabin inside it, the hatch door, the bow window,
// the water that churns over the window as the platform lowers it, and the dive levers at the helm.
//
// The cabin is a room that never moves. The hull is seen from the dock; the cabin's own walls are all that can
// be seen from inside, apart from the bow window, which looks west over open sea.
import * as THREE from 'three';
import { boxCollider, place, tint } from '../../core/geo';
import { BODY, FONT } from '../campus/base/signs';
import type { Batches, HallCtx } from '../hall';
import { STOPS } from './dive';
import { CABIN, DECK, HATCH, HELM, PLATFORM, SUB, WINDOW } from './layout';
import { paintBlock } from '../../core/lettering';

const C = {
  hull: 0xffc61a,
  hullDark: 0xe0a010,
  white: 0xf3f1ea,
  orange: 0xe0662a,
  dark: 0x2c3237,
  lining: 0xe3e8ea,
  dado: 0x2f6f8f,
  floor: 0x46525c,
  ceiling: 0xd9dfe2,
  rib: 0xb4bec5,
  lamp: 0xfff6dc,
  console: 0x56626c,
};

export interface SubParts {
  /** everything that moves: the door, the window glass, the froth, the levers */
  object: THREE.Group;
  /** 0 = hatch open, 1 = shut */
  setDoor(k: number): void;
  /** the churned-up water outside the window: see DiveControl.froth */
  setFroth(level: number, thick: number, t: number): void;
  /** tilt a helm lever: -1..1 */
  setLever(which: 'down' | 'up' | 'lamp', v: number): void;
  /** where each helm lever stands, on the cabin floor */
  levers: { down: THREE.Vector3; up: THREE.Vector3; lamp: THREE.Vector3 };
  dispose(): void;
}

/** An oval tube along x. r0 and r1 scale the oval at each end; quads whose angle lies inside `skip` are left out. */
function tube(x0: number, x1: number, r0: number, r1: number, skip?: [number, number]): THREE.BufferGeometry {
  const N = 48;
  const pos: number[] = [];
  const nor: number[] = [];
  const at = (x: number, a: number, r: number) => {
    pos.push(x, SUB.y + SUB.b * r * Math.sin(a), SUB.z + SUB.a * r * Math.cos(a));
    const ny = Math.sin(a) / SUB.b;
    const nz = Math.cos(a) / SUB.a;
    const l = Math.hypot(ny, nz);
    nor.push(0, ny / l, nz / l);
  };
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2 - Math.PI;
    const a1 = ((i + 1) / N) * Math.PI * 2 - Math.PI;
    const mid = (a0 + a1) / 2;
    if (skip && mid > skip[0] && mid < skip[1]) continue;
    at(x0, a0, r0);
    at(x1, a0, r1);
    at(x1, a1, r1);
    at(x0, a0, r0);
    at(x1, a1, r1);
    at(x0, a1, r0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

const FROTH_VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FROTH_FRAGMENT = `
  uniform float uLevel; uniform float uThick; uniform float uTime; varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p){ return noise(p) * 0.55 + noise(p * 2.3 + 7.1) * 0.3 + noise(p * 5.1 + 3.7) * 0.15; }
  void main(){
    float wob = 0.03 * sin(vUv.x * 14.0 + uTime * 4.0) + 0.02 * sin(vUv.x * 37.0 - uTime * 6.3);
    float d = uLevel + wob - vUv.y;
    float a = smoothstep(0.0, 0.015, d) * uThick;
    if (a < 0.004) discard;
    float n = fbm(vec2(vUv.x * 26.0, vUv.y * 9.0 - uTime * 3.4)) * 0.6 + fbm(vec2(vUv.x * 61.0 + 3.0, vUv.y * 27.0 - uTime * 5.2)) * 0.4;
    float foam = smoothstep(0.3, 0.62, n);
    float crest = 1.0 - smoothstep(0.0, 0.2, d);
    vec3 col = mix(vec3(0.16, 0.5, 0.6), vec3(0.82, 0.94, 0.98), clamp(foam * 0.8 + crest, 0.0, 1.0));
    gl_FragColor = vec4(col, a);
  }`;

export function buildSub(h: HallCtx, sets: { outside: Batches; shell: Batches; cabin: Batches }, colliders: THREE.BufferGeometry[]): SubParts {
  const { outside, shell, cabin } = sets;
  const cx = (CABIN.minX + CABIN.maxX) / 2;
  const cz = (CABIN.minZ + CABIN.maxZ) / 2;
  const len = CABIN.maxX - CABIN.minX;
  const wid = CABIN.maxZ - CABIN.minZ;
  const hx0 = HATCH.minX;
  const hx1 = HATCH.maxX;
  const bowFace = SUB.bowX + 0.25;

  /* ---- the hull, seen from the dock ---- */
  // the doorway is cut out of the hull's south side between the hatch's edges
  const cut: [number, number] = [-0.66, 0.27];
  outside.paint.add(tube(bowFace, hx0, 1, 1), C.hull, 'box');
  outside.paint.add(tube(hx0, hx1, 1, 1, cut), C.hull, 'box');
  outside.paint.add(tube(hx1, SUB.sternX, 1, 1), C.hull, 'box');
  outside.paint.add(tube(SUB.sternX, SUB.tailX + 0.6, 1, 0.16), C.hullDark, 'box');
  outside.paint.add(tube(SUB.bowX, bowFace, 0.94, 1), C.dark, 'box');
  // the bow: a flat face with the window in it
  const face = new THREE.Shape();
  face.absellipse(0, 0, SUB.a * 0.94, SUB.b * 0.94, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.moveTo(WINDOW.minZ - SUB.z, WINDOW.minY - SUB.y);
  hole.lineTo(WINDOW.minZ - SUB.z, WINDOW.maxY - SUB.y);
  hole.lineTo(WINDOW.maxZ - SUB.z, WINDOW.maxY - SUB.y);
  hole.lineTo(WINDOW.maxZ - SUB.z, WINDOW.minY - SUB.y);
  hole.closePath();
  face.holes.push(hole);
  const faceGeo = new THREE.ShapeGeometry(face, 24);
  faceGeo.rotateY(-Math.PI / 2);
  outside.paint.add(place(faceGeo, SUB.bowX, SUB.y, SUB.z), C.dark, 'box');
  // the sail, the tail fins and the propeller's guard
  outside.paint.box(3.4, 1.5, 1.3, -101, SUB.y + SUB.b + 0.55, SUB.z, C.white);
  outside.paint.box(3.5, 0.18, 1.4, -101, SUB.y + SUB.b + 1.36, SUB.z, C.orange);
  outside.steel.cyl(0.05, 0.05, 1.6, -100.2, SUB.y + SUB.b + 1.4, SUB.z, C.dark, 6);
  outside.paint.box(2.2, 3.6, 0.14, -88.6, SUB.y, SUB.z, C.orange);
  outside.paint.box(2.2, 0.14, 4.6, -88.6, SUB.y, SUB.z, C.orange);
  outside.steel.add(place(new THREE.TorusGeometry(0.95, 0.09, 6, 20), SUB.tailX + 0.35, SUB.y, SUB.z, 0, Math.PI / 2, 0), C.dark);
  outside.steel.add(place(new THREE.CylinderGeometry(0.2, 0.3, 0.7, 8), SUB.tailX + 0.45, SUB.y, SUB.z, 0, 0, Math.PI / 2), C.dark);
  // the surround of the hatch, standing out from the hull
  for (const x of [hx0 - 0.15, hx1 + 0.15]) outside.paint.box(0.3, HATCH.top + 0.3 - DECK, 1.1, x, (HATCH.top + 0.3 + DECK) / 2, HATCH.z + 0.45, C.white);
  outside.paint.box(hx1 - hx0 + 0.6, 0.3, 1.1, (hx0 + hx1) / 2, HATCH.top + 0.15, HATCH.z + 0.45, C.white);
  outside.paint.box(hx1 - hx0 + 0.6, 0.06, 1.1, (hx0 + hx1) / 2, HATCH.top + 0.33, HATCH.z + 0.45, C.orange);

  /* ---- the cabin's own floor, walls and ceiling: always drawn, so the doorway never shows an empty hull ---- */
  const T = 0.02;
  shell.paint.box(len, T, wid, cx, CABIN.floor - T / 2, cz, C.floor);
  shell.paint.box(len, T, wid, cx, CABIN.ceiling + T / 2, cz, C.ceiling);
  const wallH = CABIN.ceiling - CABIN.floor;
  const wallY = (CABIN.ceiling + CABIN.floor) / 2;
  shell.paint.box(len, wallH, T, cx, wallY, CABIN.minZ - T / 2, C.lining);
  shell.paint.box(T, wallH, wid, CABIN.maxX + T / 2, wallY, cz, C.lining);
  // south wall, either side of the hatch and above it
  shell.paint.box(hx0 - CABIN.minX, wallH, T, (hx0 + CABIN.minX) / 2, wallY, CABIN.maxZ + T / 2, C.lining);
  shell.paint.box(CABIN.maxX - hx1, wallH, T, (hx1 + CABIN.maxX) / 2, wallY, CABIN.maxZ + T / 2, C.lining);
  shell.paint.box(hx1 - hx0, CABIN.ceiling - HATCH.top, T, (hx0 + hx1) / 2, (CABIN.ceiling + HATCH.top) / 2, CABIN.maxZ + T / 2, C.lining);
  // bow wall, round the window, and the window's deep frame
  const wz = (WINDOW.minZ + WINDOW.maxZ) / 2;
  const wy = (WINDOW.minY + WINDOW.maxY) / 2;
  shell.paint.box(T, WINDOW.minY - CABIN.floor, wid, CABIN.minX - T / 2, (WINDOW.minY + CABIN.floor) / 2, cz, C.lining);
  shell.paint.box(T, CABIN.ceiling - WINDOW.maxY, wid, CABIN.minX - T / 2, (CABIN.ceiling + WINDOW.maxY) / 2, cz, C.lining);
  shell.paint.box(T, WINDOW.maxY - WINDOW.minY, WINDOW.minZ - CABIN.minZ, CABIN.minX - T / 2, wy, (WINDOW.minZ + CABIN.minZ) / 2, C.lining);
  shell.paint.box(T, WINDOW.maxY - WINDOW.minY, CABIN.maxZ - WINDOW.maxZ, CABIN.minX - T / 2, wy, (WINDOW.maxZ + CABIN.maxZ) / 2, C.lining);
  const deep = CABIN.minX - SUB.bowX;
  const fx = (CABIN.minX + SUB.bowX) / 2;
  shell.steel.box(deep + 0.08, 0.1, WINDOW.maxZ - WINDOW.minZ + 0.2, fx, WINDOW.minY - 0.05, wz, C.dark);
  shell.steel.box(deep + 0.08, 0.1, WINDOW.maxZ - WINDOW.minZ + 0.2, fx, WINDOW.maxY + 0.05, wz, C.dark);
  shell.steel.box(deep + 0.08, WINDOW.maxY - WINDOW.minY, 0.1, fx, wy, WINDOW.minZ - 0.05, C.dark);
  shell.steel.box(deep + 0.08, WINDOW.maxY - WINDOW.minY, 0.1, fx, wy, WINDOW.maxZ + 0.05, C.dark);
  // the doorway's threshold
  shell.steel.box(hx1 - hx0, 0.04, 1.1, (hx0 + hx1) / 2, DECK - 0.015, HATCH.z + 0.5, 0x7d868c);

  /* ---- what the student walks on and against ---- */
  colliders.push(boxCollider(cx, CABIN.floor - 0.3, cz, len + 1, 0.6, wid + 1));
  colliders.push(boxCollider((hx0 + hx1) / 2, DECK - 0.3, HATCH.z + 0.55, hx1 - hx0 + 0.6, 0.6, 1.3));
  colliders.push(boxCollider(cx, CABIN.ceiling + 0.35, cz, len + 1, 0.7, wid + 1));
  const northEdge = PLATFORM.north.maxZ;
  const southEdge = PLATFORM.south.minZ;
  const tall = SUB.y + SUB.b + 1;
  colliders.push(boxCollider((SUB.bowX - 0.2 + PLATFORM.east.minX) / 2, tall / 2 - 0.5, (northEdge + CABIN.minZ) / 2, PLATFORM.east.minX - SUB.bowX + 0.2, tall + 1, CABIN.minZ - northEdge));
  colliders.push(boxCollider((SUB.bowX - 0.2 + hx0) / 2, tall / 2 - 0.5, (southEdge + CABIN.maxZ) / 2, hx0 - SUB.bowX + 0.2, tall + 1, southEdge - CABIN.maxZ));
  colliders.push(boxCollider((hx1 + PLATFORM.east.minX) / 2, tall / 2 - 0.5, (southEdge + CABIN.maxZ) / 2, PLATFORM.east.minX - hx1, tall + 1, southEdge - CABIN.maxZ));
  colliders.push(boxCollider((hx0 + hx1) / 2, (HATCH.top + tall) / 2, (southEdge + CABIN.maxZ) / 2, hx1 - hx0, tall - HATCH.top, southEdge - CABIN.maxZ));
  colliders.push(boxCollider(CABIN.minX - 0.5, tall / 2, cz, 1, tall, wid));
  colliders.push(boxCollider((CABIN.maxX + PLATFORM.east.minX) / 2, tall / 2 - 0.5, cz, PLATFORM.east.minX - CABIN.maxX, tall + 1, wid));

  /* ---- inside the cabin: drawn only from near by ---- */
  for (let i = 0; i <= 6; i++) {
    const x = CABIN.minX + 0.3 + ((len - 0.6) * i) / 6;
    // a rib skips the hatch
    if (!(x > hx0 - 0.3 && x < hx1 + 0.3)) cabin.steel.box(0.14, wallH, 0.07, x, wallY, CABIN.maxZ - 0.035, C.rib);
    cabin.steel.box(0.14, wallH, 0.07, x, wallY, CABIN.minZ + 0.035, C.rib);
    cabin.steel.box(0.14, 0.07, wid, x, CABIN.ceiling - 0.035, cz, C.rib);
  }
  for (const z of [cz - 1.6, cz + 1.6]) {
    cabin.paint.box(len - 2.4, 0.04, 0.26, cx, CABIN.ceiling - 0.05, z, C.lamp);
    cabin.steel.box(len - 2.2, 0.05, 0.4, cx, CABIN.ceiling - 0.03, z, C.dark);
  }
  // a blue band low on the walls, and pipes under the ceiling
  cabin.paint.box(len, 0.8, 0.012, cx, CABIN.floor + 0.4, CABIN.minZ + 0.006, C.dado);
  cabin.paint.box(hx0 - CABIN.minX, 0.8, 0.012, (hx0 + CABIN.minX) / 2, CABIN.floor + 0.4, CABIN.maxZ - 0.006, C.dado);
  cabin.paint.box(CABIN.maxX - hx1, 0.8, 0.012, (hx1 + CABIN.maxX) / 2, CABIN.floor + 0.4, CABIN.maxZ - 0.006, C.dado);
  cabin.paint.box(0.012, 0.8, wid, CABIN.maxX - 0.006, CABIN.floor + 0.4, cz, C.dado);
  cabin.paint.box(0.012, WINDOW.minY - CABIN.floor - 0.1, wid, CABIN.minX + 0.006, (WINDOW.minY - 0.1 + CABIN.floor) / 2, cz, C.dado);
  for (const [z, colour] of [[CABIN.minZ + 0.2, 0xc9a23a], [CABIN.minZ + 0.38, 0x8aa0ad], [CABIN.maxZ - 0.2, 0x8aa0ad]] as const) {
    cabin.steel.add(place(new THREE.CylinderGeometry(0.05, 0.05, len - 0.4, 8), cx, CABIN.ceiling - 0.2, z, 0, 0, Math.PI / 2), colour);
  }
  // the door frame, seen from inside
  cabin.paint.box(0.12, HATCH.top - DECK, 0.1, hx0 - 0.06, (HATCH.top + DECK) / 2, CABIN.maxZ - 0.05, C.orange);
  cabin.paint.box(0.12, HATCH.top - DECK, 0.1, hx1 + 0.06, (HATCH.top + DECK) / 2, CABIN.maxZ - 0.05, C.orange);
  cabin.paint.box(hx1 - hx0 + 0.24, 0.12, 0.1, (hx0 + hx1) / 2, HATCH.top + 0.06, CABIN.maxZ - 0.05, C.orange);
  // a bench seat aft
  cabin.paint.box(0.6, 0.45, 3.2, CABIN.maxX - 0.32, CABIN.floor + 0.225, cz - 0.6, C.console);
  cabin.timber.box(0.62, 0.06, 3.24, CABIN.maxX - 0.32, CABIN.floor + 0.48, cz - 0.6, 0xa9855a);
  colliders.push(boxCollider(CABIN.maxX - 0.32, CABIN.floor + 0.25, cz - 0.6, 0.6, 0.5, 3.2));

  // the helm: a console on the north wall with the dive levers
  const hz = CABIN.minZ + 0.32;
  cabin.paint.box(2.6, 0.95, 0.6, HELM.x, CABIN.floor + 0.475, hz, C.console);
  cabin.steel.add(place(new THREE.BoxGeometry(2.6, 0.06, 0.66), HELM.x, CABIN.floor + 1.02, hz + 0.02, 0.32, 0, 0), C.dark);
  colliders.push(boxCollider(HELM.x, CABIN.floor + 0.55, hz, 2.6, 1.1, 0.64));
  cabin.plates.add(
    2.5,
    1.15,
    [HELM.x, CABIN.floor + 1.95, CABIN.minZ + 0.03],
    (c, w, hh) => {
      c.fillStyle = '#10263d';
      c.fillRect(0, 0, w, hh);
      c.fillStyle = '#f6f1e4';
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.font = `700 ${Math.round(hh * 0.14)}px ${FONT}`;
      c.fillText('DIVE CONTROL', w * 0.04, hh * 0.12);
      c.font = `500 ${Math.round(hh * 0.085)}px ${BODY}`;
      STOPS.forEach((s, i) => {
        const y = hh * (0.3 + i * 0.105);
        c.fillStyle = ['#bfe6f0', '#58c4dc', '#2f7fb8', '#27508f', '#f0a04a'][i];
        c.fillRect(w * 0.04, y - hh * 0.035, w * 0.035, hh * 0.07);
        c.fillStyle = '#f6f1e4';
        c.fillText(s.name, w * 0.1, y);
        c.textAlign = 'right';
        c.fillText(`${s.depth} m`, w * 0.56, y);
        c.textAlign = 'left';
      });
      c.fillStyle = '#bcd9f5';
      c.font = `500 ${Math.round(hh * 0.075)}px ${BODY}`;
      paintBlock(c, 'Push DIVE to shut the hatch and go down to the next stop. Pull\u00a0RISE to come back up.', w * 0.59, hh * 0.4, w * 0.39, hh * 0.32);
      paintBlock(c, 'This ride is speeded up: a real dive to 2000\u00a0m takes about an hour.', w * 0.59, hh * 0.71, w * 0.39, hh * 0.25);
      c.textAlign = 'center';
      c.font = `700 ${Math.round(hh * 0.075)}px ${BODY}`;
      c.fillStyle = '#f6f1e4';
      for (const [t, x] of [['DIVE', 0.22], ['RISE', 0.5], ['LAMPS', 0.78]] as const) c.fillText(t, w * x, hh * 0.92);
    },
    { px: 300 },
  );

  /* ---- the moving parts ---- */
  const object = new THREE.Group();
  object.name = 'ocean-sub-moving';

  // the hatch door slides aft, into the wall, between the cabin's lining and the hull
  const doorGeo: THREE.BufferGeometry[] = [];
  const dw = hx1 - hx0 + 0.1;
  const dh = HATCH.top - DECK + 0.05;
  doorGeo.push(tint(new THREE.BoxGeometry(dw, dh, 0.07), C.white));
  doorGeo.push(tint(place(new THREE.BoxGeometry(dw - 0.3, 0.5, 0.09), 0, 0.45, 0), C.orange));
  for (const side of [-1, 1]) doorGeo.push(tint(place(new THREE.TorusGeometry(0.2, 0.035, 6, 16), 0, -0.25, side * 0.06), C.dark));
  for (const side of [-1, 1]) doorGeo.push(tint(place(new THREE.BoxGeometry(0.4, 0.04, 0.03), 0, -0.25, side * 0.06), C.dark));
  const doorMerged = mergeAll(doorGeo);
  const door = new THREE.Mesh(doorMerged, h.mats.paint);
  door.name = 'ocean-hatch-door';
  const doorY = DECK + dh / 2;
  const doorZ = CABIN.maxZ + 0.075;
  const doorShut = (hx0 + hx1) / 2;
  const doorOpen = doorShut + dw + 0.05;
  door.position.set(doorOpen, doorY, doorZ);
  object.add(door);

  // the bow window: a pane that is almost clear
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe8f2, transparent: true, opacity: 0.08, roughness: 0.45, metalness: 0, depthWrite: false });
  const paneW = WINDOW.maxZ - WINDOW.minZ;
  const paneH = WINDOW.maxY - WINDOW.minY;
  const pane = new THREE.PlaneGeometry(paneW, paneH);
  pane.rotateY(Math.PI / 2);
  const glass = new THREE.Mesh(place(pane, SUB.bowX + 0.42, wy, wz), glassMat);
  glass.name = 'ocean-bow-window';
  glass.renderOrder = 3;
  object.add(glass);

  // the water that churns up the window as the platform lowers the cabin into the sea
  const frothMat = new THREE.ShaderMaterial({
    uniforms: { uLevel: { value: 0 }, uThick: { value: 0 }, uTime: { value: 0 } },
    vertexShader: FROTH_VERTEX,
    fragmentShader: FROTH_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const sheet = new THREE.PlaneGeometry(paneW + 0.3, paneH + 0.3);
  sheet.rotateY(Math.PI / 2);
  const froth = new THREE.Mesh(place(sheet, SUB.bowX + 0.2, wy, wz), frothMat);
  froth.name = 'ocean-froth';
  froth.renderOrder = 2;
  froth.visible = false;
  object.add(froth);

  // the helm's levers
  const leverGeo = mergeAll([
    tint(place(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), 0, 0.21, 0), 0xcfd6da),
    tint(place(new THREE.SphereGeometry(0.06, 12, 8), 0, 0.45, 0), 0xffffff),
  ]);
  const leverY = CABIN.floor + 1.0;
  const mk = (x: number, colour: number): THREE.Mesh => {
    const m = new THREE.Mesh(leverGeo, new THREE.MeshStandardMaterial({ vertexColors: true, color: colour, roughness: 0.45, metalness: 0.2 }));
    m.position.set(x, leverY, hz + 0.02);
    m.rotation.x = 0.32;
    object.add(m);
    return m;
  };
  const leverMeshes = { down: mk(HELM.x - 0.72, 0xe0662a), up: mk(HELM.x, 0x58c4dc), lamp: mk(HELM.x + 0.72, 0xf2d64a) };
  const stand = (dx: number) => new THREE.Vector3(HELM.x + dx, CABIN.floor, hz + 0.75);

  return {
    object,
    levers: { down: stand(-0.72), up: stand(0), lamp: stand(0.72) },
    setDoor(k) {
      door.position.x = doorOpen + (doorShut - doorOpen) * k;
    },
    setFroth(level, thick, t) {
      froth.visible = thick > 0.002 && level > 0.001;
      frothMat.uniforms.uLevel.value = level;
      frothMat.uniforms.uThick.value = thick;
      frothMat.uniforms.uTime.value = t;
    },
    setLever(which, v) {
      leverMeshes[which].rotation.x = 0.32 - v * 0.55;
    },
    dispose() {
      doorMerged.dispose();
      glass.geometry.dispose();
      glassMat.dispose();
      froth.geometry.dispose();
      frothMat.dispose();
      leverGeo.dispose();
      for (const m of Object.values(leverMeshes)) (m.material as THREE.Material).dispose();
    },
  };
}

/** Merge tinted pieces into one geometry with box-mapped UVs, for a moving part that uses a shared material. */
function mergeAll(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  for (const src of list) {
    const g = src.index ? src.toNonIndexed() : src;
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const c = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c ? c.getX(i) : 1, c ? c.getY(i) : 1, c ? c.getZ(i) : 1);
      uv.push((p.getX(i) + p.getZ(i)) * 0.5, p.getY(i) * 0.5);
    }
    if (g !== src) g.dispose();
    src.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}
