// The depth gauge: a hand winch on the pier's edge with a small crane arm over the water. Turning the handle
// pays out cable and lowers a pressure probe into the sea. A screen on a lectern shows the column of water
// above the probe, the liquid pressure hρg and the total pressure.
// Built around its own origin: the visitor stands on the +z side and the sea is behind the exhibit, at -z.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { GAUGE } from '../../../stations/data/ocean/ocean-depth-gauge';
import { depthText, kPaText, liquidKPa, totalKPa, type GaugeLog } from '../../../stations/sims/ocean/ocean-depth-gauge.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { DECK, SEA } from '../../ocean/layout';
import { fitText } from '../../../core/lettering';

/** What the screen shows. */
export interface GaugeView {
  /** depth of the probe, in metres */
  depth: number;
  /** metres of cable for one turn of the handle */
  perTurn: number;
  /** true while the pressure readings are covered */
  covered: boolean;
  logs: readonly GaugeLog[];
  solved: boolean;
}

export interface DepthGaugeRig {
  /** the winch handle: the part to take hold of */
  handle: THREE.Object3D;
  /** the middle of the handle's circle, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** turn the handle and the drum; radians, anticlockwise seen from the front */
  setCrank(angle: number): void;
  /** the gear lever: tap it */
  gearLever: THREE.Object3D;
  /** which gear the lever stands in: 0, 1 or 2 */
  setGear(index: number): void;
  /** the log button: tap it */
  logButton: THREE.Object3D;
  /** put the probe at a depth; once it is under the water it cannot be seen */
  setProbe(depth: number): void;
  draw(view: GaugeView): void;
  /** places for name tags */
  tags: { probe: THREE.Object3D; winch: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
const YELLOW = 0xf0b323;
const RAIL = 0xdfe3e6;
/** the winch's axle */
const AXLE = { x: 0.8, y: 1.0 };
const CRANK = 0.22;
/** where the cable goes into the sea, and the sea's surface, measured from the exhibit's origin on the pier */
const DROP = { x: 0, z: -3.8 };
const WATER = SEA - DECK;
/** the lectern's screen */
const SCREEN = { x: -0.75, y: 0.93, z: -0.62, w: 0.84, h: 0.525, rx: -0.8 };

export function build(kit: ExhibitKit): Exhibit<DepthGaugeRig> {
  const object = new THREE.Group();

  /* ---- what never moves: two pedestals, the winch's frame, the crane arm and the cable ---- */
  kit.paint.box(0.9, 0.6, 0.85, -0.75, 0.3, -0.6, NAVY);
  kit.steel.box(0.96, 0.04, 0.91, -0.75, 0.62, -0.6, DARK);
  kit.paint.box(0.9, 0.56, 0.85, 0.75, 0.28, -0.6, NAVY);
  kit.steel.box(0.96, 0.04, 0.91, 0.75, 0.58, -0.6, DARK);
  // the rail carries on between the pedestals, high enough to see the probe under it
  kit.steel.beam([-0.3, 0.98, -1.06], [0.3, 0.98, -1.06], 0.045, RAIL);
  kit.colliders.push(boxCollider(0, 0.75, -0.62, 2.4, 1.5, 0.9));
  // lectern: a case for the screen, on a short post
  kit.steel.cyl(0.05, 0.06, 0.3, SCREEN.x, 0.62, SCREEN.z - 0.12, STEEL, 10);
  kit.paint.add(place(new THREE.BoxGeometry(SCREEN.w + 0.07, SCREEN.h + 0.07, 0.06), SCREEN.x, SCREEN.y - 0.027, SCREEN.z - 0.026, SCREEN.rx), DARK);
  // log button, on the lectern's front lip
  const LOG = { x: -0.75, y: 0.64, z: -0.27 };
  kit.steel.cyl(0.085, 0.095, 0.04, LOG.x, LOG.y, LOG.z, STEEL, 20);
  kit.paint.cyl(0.06, 0.066, 0.045, LOG.x, LOG.y + 0.04, LOG.z, 0xe8862a, 20);
  // winch frame: a cheek in front of the drum and one behind
  for (const z of [-0.45, -0.95]) kit.paint.box(0.56, 0.66, 0.05, AXLE.x, 0.6 + 0.33, z, YELLOW);
  kit.steel.box(0.56, 0.05, 0.55, AXLE.x, 0.625, -0.7, STEEL);
  // gear lever housing
  const GEAR = { x: 0.42, y: 0.6, z: -0.3 };
  kit.steel.box(0.2, 0.05, 0.12, GEAR.x, GEAR.y + 0.025, GEAR.z, STEEL);
  // the crane arm: a mast, a jib out over the water and a brace
  const MAST = { x: 0.38, z: -0.95, top: 2.86 };
  const TIP: [number, number, number] = [DROP.x, 2.94, DROP.z];
  kit.steel.cyl(0.05, 0.06, MAST.top - 0.6, MAST.x, 0.6, MAST.z, YELLOW, 12);
  kit.steel.beam([MAST.x, MAST.top - 0.06, MAST.z], TIP, 0.075, YELLOW);
  kit.steel.beam([MAST.x, 1.85, MAST.z], [0.21, 2.89, -2.2], 0.04, YELLOW);
  for (const [x, y, z] of [[MAST.x, MAST.top + 0.06, MAST.z], [TIP[0], TIP[1] + 0.09, TIP[2]]] as const) kit.steel.add(place(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), x, y, z, 0, 0, Math.PI / 2), DARK);
  // the cable: from the drum up to the mast head, along the jib, and down into the sea
  const CABLE = 0x30363d;
  kit.steel.beam([AXLE.x - 0.14, AXLE.y + 0.1, -0.7], [MAST.x, MAST.top + 0.15, MAST.z], 0.012, CABLE);
  kit.steel.beam([MAST.x, MAST.top + 0.15, MAST.z], [TIP[0], TIP[1] + 0.18, TIP[2]], 0.012, CABLE);
  kit.steel.beam([TIP[0], TIP[1] + 0.1, TIP[2] - 0.09], [DROP.x, WATER - 0.2, DROP.z - 0.09], 0.012, CABLE);

  /* ---- printed plates ---- */
  const words = (lines: string[], colour = '#ffffff', weight = 800) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${weight} ${(h / lines.length) * 0.74}px ${FONT}`;
    lines.forEach((t, i) => fitText(c, t, w / 2, ((i + 0.55) / lines.length) * h, w * 0.96));
  };
  const flat = { rx: -Math.PI / 2 };
  kit.plates.add(0.2, 0.06, [LOG.x + 0.22, 0.644, LOG.z], words(['LOG']), flat);
  kit.plates.add(0.34, 0.1, [GEAR.x + 0.02, 0.604, GEAR.z + 0.085], words(['1 m    10 m    100 m', 'of cable each turn'], '#ffffff', 700), flat);
  kit.plates.add(0.5, 0.16, [AXLE.x, 0.71, -0.423], words(['Clockwise lowers', 'the probe'], '#14213a', 700));
  kit.plates.add(0.8, 0.3, [-0.75, 0.3, -0.173], (c, w, h) => {
    c.fillStyle = '#0e2b52';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.36}px ${FONT}`;
    c.fillText('Depth gauge', w / 2, h * 0.34);
    c.font = `600 ${h * 0.17}px ${BODY}`;
    c.fillStyle = '#bcd9f5';
    c.fillText('Wind the probe down into the sea', w / 2, h * 0.74);
  });

  /* ---- the drum, its axle and the crank, one mesh that turns ---- */
  const rotorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.5, emissive: 0x000000 });
  const across = (g: THREE.BufferGeometry, z: number) => place(g, 0, 0, z, Math.PI / 2);
  const rotorGeo = merge([
    tint(across(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10), -0.63), STEEL),
    tint(across(new THREE.CylinderGeometry(0.15, 0.15, 0.38, 20), -0.7), 0x3a4048),
    tint(across(new THREE.CylinderGeometry(0.23, 0.23, 0.03, 24), -0.9), 0x59616b),
    tint(across(new THREE.CylinderGeometry(0.23, 0.23, 0.03, 24), -0.5), 0x59616b),
    // crank arm and its handle, in front of the frame
    tint(place(new THREE.BoxGeometry(0.06, CRANK + 0.08, 0.03), 0, CRANK / 2, -0.39), DARK),
    tint(across(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), -0.39), DARK),
    tint(across(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 14), -0.28).translate(0, CRANK, 0), 0xf2c21c),
  ]);
  const rotor = new THREE.Mesh(rotorGeo, rotorMat);
  rotor.position.set(AXLE.x, AXLE.y, 0);
  rotor.castShadow = true;
  // what the hand takes hold of: an unseen marker round the handle
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  handle.position.set(0, CRANK, -0.28);
  rotor.add(handle);
  const axle = new THREE.Object3D();
  axle.position.set(AXLE.x, AXLE.y, -0.28);
  object.add(rotor, axle);

  /* ---- the gear lever: leans left for 1 m a turn, upright for 10 m, right for 100 m ---- */
  const gearMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3 });
  const gearGeo = merge([tint(place(new THREE.CylinderGeometry(0.014, 0.018, 0.2, 10), 0, 0.1, 0), 0xc9ced6), tint(place(new THREE.SphereGeometry(0.04, 14, 10), 0, 0.2, 0), 0x2f7fe0)]);
  const gearLever = new THREE.Mesh(gearGeo, gearMat);
  gearLever.position.set(GEAR.x, GEAR.y + 0.04, GEAR.z);
  object.add(gearLever);
  let gearTo = 0;

  /* ---- the log button's place for the hand: the button itself is part of the lectern ---- */
  const logButton = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 10), new THREE.MeshBasicMaterial({ visible: false }));
  logButton.position.set(LOG.x, LOG.y + 0.05, LOG.z);
  object.add(logButton);

  /* ---- the probe ---- */
  const probeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
  const probeGeo = merge([
    tint(place(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 18), 0, -0.26, 0), 0xf2c21c),
    tint(place(new THREE.CylinderGeometry(0.114, 0.114, 0.08, 18), 0, -0.2, 0), DARK),
    tint(place(new THREE.SphereGeometry(0.11, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0, -0.47, 0), 0xf2c21c),
    tint(place(new THREE.TorusGeometry(0.045, 0.012, 8, 14), 0, 0, 0, 0, Math.PI / 2), STEEL),
  ]);
  const probe = new THREE.Mesh(probeGeo, probeMat);
  probe.castShadow = true;
  object.add(probe);
  const setProbe = (depth: number) => {
    // at the surface the probe floats half out of the water; a little deeper it is out of sight
    probe.position.set(DROP.x, WATER + 0.26 - Math.min(Math.max(depth, 0), 1.4), DROP.z - 0.09);
  };
  setProbe(0);
  const probeTag = new THREE.Object3D();
  probeTag.position.set(DROP.x, WATER + 0.42, DROP.z - 0.09);
  const winchTag = new THREE.Object3D();
  winchTag.position.set(AXLE.x, AXLE.y + 0.38, -0.45);
  object.add(probeTag, winchTag);

  /* ---- the screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 400;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
  screen.rotation.x = SCREEN.rx;
  object.add(screen);
  const draw = (v: GaugeView) => {
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    /* the column of water above the probe; the scale grows with the depth */
    const range = v.depth <= 18 ? 20 : v.depth <= 180 ? 200 : 2000;
    const x0 = 20;
    const cw = 96;
    const top = 58;
    const bottom = h - 20;
    g.fillStyle = '#cfe9f7';
    g.fillRect(x0, 18, cw, top - 18);
    const sea = g.createLinearGradient(0, top, 0, bottom);
    sea.addColorStop(0, '#3aa6dc');
    sea.addColorStop(1, '#0a2850');
    g.fillStyle = sea;
    g.fillRect(x0, top, cw, bottom - top);
    g.fillStyle = '#14213a';
    g.font = `700 15px ${BODY}`;
    g.textAlign = 'center';
    g.fillText('air 101 kPa', x0 + cw / 2, 38);
    const py = top + (Math.min(v.depth, range) / range) * (bottom - top);
    // the water above the probe is the column that presses on it
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(x0 + cw / 2 - 17, top, 34, py - top);
    g.strokeStyle = '#30363d';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0 + cw / 2, 18);
    g.lineTo(x0 + cw / 2, py);
    g.stroke();
    g.fillStyle = '#f2c21c';
    g.beginPath();
    g.arc(x0 + cw / 2, py, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#9fc3dc';
    g.textAlign = 'left';
    g.font = `600 14px ${BODY}`;
    for (let i = 0; i <= 4; i++) {
      const y = top + (i / 4) * (bottom - top);
      g.fillRect(x0 + cw, y - 1, 8, 2);
      g.fillText(`${(range * i) / 4} m`, x0 + cw + 12, Math.min(y, bottom - 7));
    }
    /* the figures */
    const tx = 212;
    const label = (text: string, y: number) => {
      g.textAlign = 'left';
      g.fillStyle = '#8fb6d6';
      g.font = `700 16px ${BODY}`;
      g.fillText(text, tx, y);
    };
    const figure = (text: string, y: number, size: number, colour: string) => {
      g.textAlign = 'left';
      g.fillStyle = colour;
      g.font = `800 ${size}px ${FONT}`;
      g.fillText(text, tx, y);
    };
    const hidden = (y: number, size: number) => {
      g.fillStyle = '#263546';
      g.fillRect(tx, y - size * 0.6, 250, size * 1.2);
      g.fillStyle = '#8fb6d6';
      g.font = `800 ${size * 0.55}px ${FONT}`;
      g.textAlign = 'center';
      g.fillText('COVERED', tx + 125, y + 1);
    };
    label('DEPTH  h', 30);
    figure(depthText(v.depth), 64, 42, '#ffffff');
    label('LIQUID PRESSURE  =  h × ρ × g', 112);
    if (v.covered) hidden(146, 40);
    else figure(kPaText(liquidKPa(v.depth)), 146, 40, '#c792ff');
    g.textAlign = 'left';
    g.font = `600 16px ${BODY}`;
    if (v.covered) {
      g.fillStyle = '#ffd76a';
      g.fillText(`Find the depth where it is ${kPaText(GAUGE.findPressure)}`, tx, 182);
    } else {
      g.fillStyle = '#d5e4f0';
      g.fillText(`${depthText(v.depth)} × ${GAUGE.density} kg/m³ × ${GAUGE.g} N/kg`, tx, 182);
    }
    label(`TOTAL  =  ${GAUGE.atmosphere} kPa of air  +  liquid`, 226);
    if (v.covered) hidden(258, 34);
    else figure(kPaText(totalKPa(v.depth)), 258, 34, '#ffffff');
    g.fillStyle = 'rgba(160,200,225,0.3)';
    g.fillRect(tx, 292, w - tx - 20, 2);
    label('LOG', 316);
    g.font = `700 16px ${BODY}`;
    g.fillStyle = v.logs.length ? '#7be39a' : '#5d7389';
    g.fillText(v.logs.length ? v.logs.map((l) => `${l.depth} m: ${kPaText(l.liquid)}`).join('    ') : 'nothing yet', tx + 46, 316);
    label('WINCH', 352);
    g.font = `700 16px ${BODY}`;
    g.fillStyle = '#d5e4f0';
    g.fillText(`one turn pays out ${v.perTurn} m`, tx + 66, 352);
    if (v.solved) {
      g.fillStyle = '#7be39a';
      g.fillText('found', tx + 290, 352);
    }
    screenMap.needsUpdate = true;
  };
  draw({ depth: 0, perTurn: GAUGE.gears[1], covered: false, logs: [], solved: false });

  const rig: DepthGaugeRig = {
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
    gearLever,
    setGear(index) {
      gearTo = (1 - index) * 0.55;
    },
    logButton,
    setProbe,
    draw,
    tags: { probe: probeTag, winch: winchTag },
    setHighlight(on) {
      rotorMat.emissive.setHex(on ? 0x2a2000 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0, 2.6, 2.2], target: [0, 0.76, -0.74], fov: 37 },
    update(dt) {
      gearLever.rotation.z += (gearTo - gearLever.rotation.z) * (1 - Math.exp(-14 * dt));
    },
    dispose() {
      rotorGeo.dispose();
      rotorMat.dispose();
      handle.geometry.dispose();
      (handle.material as THREE.Material).dispose();
      gearGeo.dispose();
      gearMat.dispose();
      logButton.geometry.dispose();
      (logButton.material as THREE.Material).dispose();
      probeGeo.dispose();
      probeMat.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
