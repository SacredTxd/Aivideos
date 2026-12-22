// Ocean warming: a bench in the wet lab with a hand generator between a beaker holding 1 kg of water and a 1 kg
// block of granite, each with an identical heater and a thermometer probe. Turning the handle sends the same
// energy to both. The board behind shows the joulemeter and the two rises in temperature side by side; a red
// marker on a rail at the board's edge is slid up to predict the rock's rise. The beaker and the block are
// drawn at their true sizes: 1 kg of water is 1 litre, and 1 kg of granite is a block about 7 cm across.
// Built around its own origin: the visitor stands on the +z side and the shed's wall is behind, at -z.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { WARMING } from '../../../stations/data/ocean/ocean-warming';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** What the board shows. */
export interface WarmingView {
  /** energy sent to each heater so far, in J */
  energy: number;
  /** rises in temperature so far, in °C */
  waterRise: number;
  rockRise: number;
  /** the prediction for the rock, in °C, and whether to draw it */
  marker: number;
  markerShown: boolean;
  /** true while the handle is turning and the heaters are on */
  heating: boolean;
  solved: boolean;
}

export interface WarmingRig {
  /** the generator's handle and its arm: the part to take hold of */
  handle: THREE.Object3D;
  /** the middle of the handle's circle, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** turn the handle; radians, anticlockwise seen from the front */
  setCrank(angle: number): void;
  /** the red prediction marker: slide it up and down its rail */
  marker: THREE.Object3D;
  /** the marker's rail in world space: where a rise of 0 °C is and which way is up. Returns the metres for each 1 °C. */
  markerLine(origin: THREE.Vector3, dir: THREE.Vector3): number;
  /** put the marker at a rise in °C; `live` lights it up while it may be moved */
  setMarker(rise: number, live: boolean): void;
  draw(view: WarmingView): void;
  /** places for name tags */
  tags: { water: THREE.Object3D; rock: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const NAVY = 0x16324f;
const DARK = 0x222a35;
const STEEL = 0x8b929b;
const YELLOW = 0xf0b323;
const WIRE = 0xb5371f;
/** height of the bench top */
const TOP = 0.85;
/** the generator's axle and the radius of the handle's circle */
const AXLE = { x: 0, y: 1.04, z: -0.62 };
const CRANK = 0.17;
/** where the two samples stand */
const WATER = { x: -0.56, z: -0.62 };
const ROCK = { x: 0.56, z: -0.62 };
/** the board's screen */
const SCREEN = { y: 1.52, z: -1.105, w: 1.28, h: 0.74 };
/** the marker's rail: heights of a rise of 0 °C and of the top of the scale */
const SCALE = { x: 0.705, y0: 1.31, y1: 1.78 };
const PER_DEG = (SCALE.y1 - SCALE.y0) / WARMING.markerMax;

export function build(kit: ExhibitKit): Exhibit<WarmingRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the bench, the board's case, the generator's housing and the two samples ---- */
  kit.paint.box(1.8, 0.8, 0.66, 0, 0.4, -0.8, NAVY);
  kit.steel.box(1.9, 0.05, 0.74, 0, TOP - 0.025, -0.8, DARK);
  kit.colliders.push(boxCollider(0, 1.05, -0.8, 1.9, 2.1, 0.76));
  for (const x of [-0.5, 0.5]) kit.steel.cyl(0.03, 0.03, 0.28, x, TOP, -1.14, STEEL, 10);
  kit.paint.box(SCREEN.w + 0.08, SCREEN.h + 0.08, 0.05, 0, SCREEN.y, SCREEN.z - 0.03, DARK);
  // the marker's rail, on the board's right edge
  kit.steel.beam([SCALE.x, SCALE.y0 - 0.06, SCREEN.z + 0.012], [SCALE.x, SCALE.y1 + 0.06, SCREEN.z + 0.012], 0.022, STEEL);
  // generator: a housing with the axle through its front
  kit.paint.box(0.3, 0.34, 0.26, AXLE.x, TOP + 0.17, AXLE.z - 0.15, YELLOW);
  kit.steel.box(0.34, 0.03, 0.3, AXLE.x, TOP + 0.015, AXLE.z - 0.15, DARK);
  kit.steel.add(place(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), AXLE.x, AXLE.y, AXLE.z - 0.012, Math.PI / 2), DARK);
  // the beaker of water, with its heater and its thermometer probe
  kit.steel.cyl(0.011, 0.011, 0.2, WATER.x - 0.022, TOP + 0.015, WATER.z, 0x3a3f47, 10);
  kit.steel.cyl(0.005, 0.005, 0.24, WATER.x + 0.03, TOP + 0.02, WATER.z, STEEL, 8);
  // the block of granite on a cork mat, with a heater and a probe in holes drilled in its top
  kit.timber.box(0.15, 0.012, 0.13, ROCK.x, TOP + 0.006, ROCK.z, 0xb08a5a);
  kit.stone.box(0.08, 0.072, 0.065, ROCK.x, TOP + 0.012 + 0.036, ROCK.z, 0x8f8b8a);
  kit.steel.cyl(0.011, 0.011, 0.15, ROCK.x + 0.018, TOP + 0.03, ROCK.z, 0x3a3f47, 10);
  kit.steel.cyl(0.005, 0.005, 0.2, ROCK.x - 0.022, TOP + 0.03, ROCK.z, STEEL, 8);
  // the heaters' leads from the generator, and the probes' leads up to the board
  kit.steel.beam([AXLE.x - 0.15, TOP + 0.26, AXLE.z - 0.15], [WATER.x - 0.022, TOP + 0.215, WATER.z], 0.008, WIRE);
  kit.steel.beam([AXLE.x + 0.15, TOP + 0.26, AXLE.z - 0.15], [ROCK.x + 0.018, TOP + 0.18, ROCK.z], 0.008, WIRE);
  kit.steel.beam([WATER.x + 0.03, TOP + 0.26, WATER.z], [WATER.x + 0.03, SCREEN.y - SCREEN.h / 2 - 0.04, SCREEN.z], 0.006, DARK);
  kit.steel.beam([ROCK.x - 0.022, TOP + 0.23, ROCK.z], [ROCK.x - 0.022, SCREEN.y - SCREEN.h / 2 - 0.04, SCREEN.z], 0.006, DARK);

  /* ---- printed plates on the bench's front ---- */
  const words = (lines: string[], colour = '#ffffff', weight = 700) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((t, i) => {
      c.font = `${i === 0 ? 800 : weight} ${(h / lines.length) * 0.66}px ${i === 0 ? FONT : BODY}`;
      c.fillText(t, w / 2, ((i + 0.55) / lines.length) * h);
    });
  };
  kit.plates.add(0.5, 0.16, [WATER.x, 0.62, -0.467], words(['1 kg of water', 'c = 4200 J/(kg °C)']));
  kit.plates.add(0.5, 0.16, [ROCK.x, 0.62, -0.467], words(['1 kg of granite', 'c = 800 J/(kg °C)']));
  kit.plates.add(0.44, 0.16, [0, 0.62, -0.467], words(['Hand generator', 'Turn the handle'], '#ffd66b'));

  /* ---- the handle and its arm: one part, so it is one thing to draw and one thing to take hold of ---- */
  const rotorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2, emissive: 0x000000 });
  const rotorGeo = merge([
    tint(place(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 14), 0, 0, 0.02, Math.PI / 2), STEEL),
    tint(place(new THREE.BoxGeometry(0.04, CRANK + 0.04, 0.02), 0, CRANK / 2, 0.035), STEEL),
    tint(place(new THREE.CylinderGeometry(0.026, 0.026, 0.13, 14), 0, CRANK, 0.11, Math.PI / 2), 0xf2c21c),
  ]);
  const rotor = new THREE.Mesh(rotorGeo, rotorMat);
  rotor.position.set(AXLE.x, AXLE.y, AXLE.z);
  rotor.castShadow = true;
  object.add(rotor);

  /* ---- the beaker: 1 litre of water in clear glass ---- */
  const beakerMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.6, roughness: 0.15, depthWrite: false });
  const beakerGeo = merge([
    tint(place(new THREE.CylinderGeometry(0.062, 0.062, 0.083, 24), 0, 0.004 + 0.0415, 0), 0x2f93d6),
    tint(place(new THREE.CylinderGeometry(0.068, 0.068, 0.15, 24, 1, true), 0, 0.075, 0), 0xe6f3f7),
  ]);
  const beaker = new THREE.Mesh(beakerGeo, beakerMat);
  beaker.position.set(WATER.x, TOP, WATER.z);
  object.add(beaker);

  /* ---- the red marker ---- */
  const markerMat = new THREE.MeshStandardMaterial({ color: 0xd83a2e, roughness: 0.5, emissive: 0x000000 });
  const markerGeo = merge([
    place(new THREE.BoxGeometry(0.075, 0.05, 0.05), 0.012, 0, 0.012),
    place(new THREE.ConeGeometry(0.03, 0.07, 4), -0.055, 0, 0.012, 0, 0, Math.PI / 2),
  ]);
  const marker = new THREE.Mesh(markerGeo, markerMat);
  object.add(marker);
  const setMarker = (rise: number, live: boolean) => {
    marker.position.set(SCALE.x, SCALE.y0 + Math.min(Math.max(rise, 0), WARMING.markerMax) * PER_DEG, SCREEN.z + 0.03);
    markerMat.emissive.setHex(live ? 0x5a0d08 : 0x000000);
  };
  setMarker(0, false);

  const waterTag = new THREE.Object3D();
  waterTag.position.set(WATER.x - 0.2, TOP + 0.16, WATER.z + 0.2);
  const rockTag = new THREE.Object3D();
  rockTag.position.set(ROCK.x + 0.2, TOP + 0.16, ROCK.z + 0.2);
  object.add(waterTag, rockTag);

  /* ---- the board ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 592;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(0, SCREEN.y, SCREEN.z);
  object.add(screen);
  /** canvas row for a height on the board, so the printed scale lines up with the marker's rail */
  const row = (y: number) => ((SCREEN.y + SCREEN.h / 2 - y) / SCREEN.h) * canvas.height;
  const draw = (v: WarmingView) => {
    const w = canvas.width;
    const h = canvas.height;
    const y0 = row(SCALE.y0);
    const y1 = row(SCALE.y1);
    const at = (rise: number) => y0 + (y1 - y0) * (Math.min(rise, WARMING.markerMax) / WARMING.markerMax);
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    // joulemeter
    g.textAlign = 'left';
    g.fillStyle = '#8fa3b8';
    g.font = `700 30px ${BODY}`;
    g.fillText('JOULEMETER', 36, 44);
    g.fillStyle = v.heating ? '#ffb347' : '#3b4a5c';
    g.beginPath();
    g.arc(292, 44, 13, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = `800 100px ${FONT}`;
    g.fillText(`${Math.round(v.energy)} J`, 32, 126);
    g.fillStyle = '#c7d3df';
    g.font = `600 32px ${BODY}`;
    g.fillText('to each heater', 36, 198);
    g.fillStyle = '#ffd66b';
    g.font = `800 50px ${FONT}`;
    g.fillText('ΔE = mcΔθ', 36, 290);
    g.fillStyle = '#8fa3b8';
    g.font = `600 26px ${BODY}`;
    ['Model: no energy is lost', 'to the surroundings.', `1 turn here = ${WARMING.speedUp} real turns.`].forEach((t, i) => g.fillText(t, 36, 400 + i * 38));
    // the two columns, on one scale of rise in temperature
    g.textAlign = 'center';
    g.fillStyle = '#8fa3b8';
    g.font = `700 25px ${BODY}`;
    g.fillText('Rise in temperature / °C', 716, h - 22);
    g.font = `700 26px ${BODY}`;
    for (let r = 0; r <= WARMING.markerMax; r += 2) {
      const y = at(r);
      g.strokeStyle = r === 0 ? '#8fa3b8' : '#26374a';
      g.lineWidth = r === 0 ? 3 : 2;
      g.beginPath();
      g.moveTo(488, y);
      g.lineTo(1000, y);
      g.stroke();
      g.fillText(String(r), 456, y);
    }
    const column = (x: number, name: string, rise: number, colour: string) => {
      g.fillStyle = '#16283a';
      g.fillRect(x - 62, y1, 124, y0 - y1);
      g.fillStyle = colour;
      g.fillRect(x - 62, at(rise), 124, y0 - at(rise));
      g.fillStyle = '#ffffff';
      g.font = `800 32px ${FONT}`;
      g.fillText(name, x, y0 + 34);
      g.font = `800 38px ${FONT}`;
      g.fillStyle = colour;
      g.fillText(`${(WARMING.start + rise).toFixed(2)} °C`, x, 40);
      g.fillStyle = '#ffffff';
      g.font = `800 34px ${FONT}`;
      // the figure sits inside a tall bar and on top of a short one
      const tall = y0 - at(rise) > 60;
      g.fillStyle = tall ? '#0b1622' : '#ffffff';
      g.fillText(`+${rise.toFixed(2)}`, x, tall ? at(rise) + 28 : at(rise) - 24);
    };
    column(600, 'Water', v.waterRise, '#4fb3e8');
    column(850, 'Granite', v.rockRise, '#f08a4b');
    if (v.markerShown) {
      const y = at(v.marker);
      g.strokeStyle = '#ff5a4d';
      g.lineWidth = 5;
      g.setLineDash([16, 10]);
      g.beginPath();
      g.moveTo(770, y);
      g.lineTo(w, y);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#ff8d84';
      g.font = `700 24px ${BODY}`;
      g.textAlign = 'right';
      g.fillText(v.solved ? 'predicted' : 'prediction', w - 12, y - 20);
    }
    screenMap.needsUpdate = true;
  };
  draw({ energy: 0, waterRise: 0, rockRise: 0, marker: 0, markerShown: false, heating: false, solved: false });

  const rig: WarmingRig = {
    handle: rotor,
    axis(centre, axis, zero) {
      object.updateWorldMatrix(true, true);
      rotor.getWorldPosition(centre);
      // the rotor turns about its own z, so take the directions from the exhibit, which does not turn
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(0, 1, 0).transformDirection(object.matrixWorld);
    },
    setCrank(angle) {
      rotor.rotation.z = angle;
    },
    marker,
    markerLine(origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(SCALE.x, SCALE.y0, SCREEN.z + 0.03).applyMatrix4(object.matrixWorld);
      dir.set(0, 1, 0).transformDirection(object.matrixWorld);
      return PER_DEG;
    },
    setMarker,
    draw,
    tags: { water: waterTag, rock: rockTag },
    setHighlight(on) {
      rotorMat.emissive.setHex(on ? 0x2a2000 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0, 2.3, 2.65], target: [0, 1.5, -0.9], fov: 40 },
    dispose() {
      rotorGeo.dispose();
      rotorMat.dispose();
      beakerGeo.dispose();
      beakerMat.dispose();
      markerGeo.dispose();
      markerMat.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
