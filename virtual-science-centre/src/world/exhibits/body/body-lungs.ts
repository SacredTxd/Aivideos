// The giant bell-jar breathing model in the left lung: two balloon lungs hang inside a clear chest from
// a branched windpipe; a rubber sheet across the bottom stands for the diaphragm and has a red handle to pull
// it down and push it up; three rib hoops slope down from a backbone to a breastbone bar with a blue handle,
// and swing up and out when it is lifted. The clear wall of this model is flexible and moves with the ribs.
// A gauge shows the volume of the lungs and the pressure in them against atmospheric pressure.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BELLJAR } from '../../../stations/data/body/body-lungs';
import { compare, dm3, kPa, type AirFlow } from '../../../stations/sims/body/body-lungs.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

/** the clear chest: where it stands, its radius, the height of its rim and of the top of its straight wall */
const JAR = { x: -0.62, z: -0.42, r: 0.42, rim: 1.45, shoulder: 2.05, top: 2.27 } as const;
/** the rubber sheet: how far its middle stands above the rim when pushed up, and below it when pulled down.
 *  Pulled down it is flat and no lower: a diaphragm flattens, it never bulges downwards. */
const SHEET = { up: 0.18, down: 0, stem: 0.28, ring: 0.07 } as const;
/** the ribs: the hinge line on the backbone, the length of a hoop from back to front, and its slope in degrees when down and when up */
const RIBS = { back: JAR.z - 0.47, hinges: [1.86, 2.04, 2.22], length: 1.0, half: 0.5, down: 20, up: 5 } as const;
/** where the windpipe opens to the air */
const MOUTH = { x: JAR.x - 0.74, y: 2.38 } as const;
const GAUGE = { x: 0.78, y: 1.72, w: 1.15, h: 0.9, z: -0.6 } as const;
const PLINTH = 0.62;

export interface LungView {
  volume: number;
  pressure: number;
  flow: AirFlow;
}

export interface LungRig {
  root: THREE.Object3D;
  /** the parts to take hold of: the red handle under the diaphragm and the blue handle on the breastbone */
  grips: { diaphragm: THREE.Object3D; ribs: THREE.Object3D };
  /** how far each handle travels, in metres: the diaphragm's handle downwards, the ribs' handle upwards */
  travel: { diaphragm: number; ribs: number };
  /** set the model: diaphragm 0 (pushed up) to 1 (pulled down), ribs 0 (down and in) to 1 (up and out), lungs 0 (breathed out) to 1 (full) */
  pose(diaphragm: number, ribs: number, lungs: number): void;
  /** redraw the gauge */
  draw(view: LungView): void;
  /** points in world space: the two handles as they are now, and the mouth of the windpipe */
  at(which: 'diaphragm' | 'ribs' | 'mouth', out: THREE.Vector3): THREE.Vector3;
  /** unit vectors in world space: up, and the way out of the windpipe's mouth */
  up: THREE.Vector3;
  outward: THREE.Vector3;
  setLive(on: boolean): void;
}

export function build(kit: ExhibitKit): Exhibit<LungRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.0, PLINTH, 1.0, 0, PLINTH / 2, -0.5, 0x8f2747);
  kit.steel.box(3.06, 0.04, 1.06, 0, PLINTH + 0.02, -0.5, 0x2a2f38);
  kit.colliders.push(boxCollider(0, 1.3, -0.5, 3.06, 2.6, 1.06));
  // a plain board behind the model, so that the clear chest is not lost against the lung behind it
  kit.paint.box(2.96, 2.62 - PLINTH, 0.03, 0, (2.62 + PLINTH) / 2, -0.985, 0x47667a);
  // the stand: four legs and the ring the chest sits on
  for (const a of [45, 135, 225, 315]) {
    const x = JAR.x + Math.cos((a * Math.PI) / 180) * (JAR.r + 0.03);
    const z = JAR.z + Math.sin((a * Math.PI) / 180) * (JAR.r + 0.03);
    kit.steel.beam([x, PLINTH + 0.04, z], [x, JAR.rim, z], 0.035, 0x59626e);
  }
  kit.steel.add(new THREE.TorusGeometry(JAR.r + 0.03, 0.022, 8, 40).rotateX(Math.PI / 2).translate(JAR.x, JAR.rim - 0.01, JAR.z), 0x59626e, 'keep');
  // the backbone the ribs hinge on
  kit.paint.box(0.09, 2.34 - PLINTH, 0.07, JAR.x, (2.34 + PLINTH) / 2, RIBS.back - 0.04, 0xe9e1cf);
  // the windpipe: down into the chest, where it branches to the two balloons, and out to the air at the side
  const PIPE = 0xdcc9b8;
  kit.paint.beam([JAR.x, 2.08, JAR.z], [JAR.x, MOUTH.y, JAR.z], 0.05, PIPE);
  kit.paint.beam([JAR.x, MOUTH.y, JAR.z], [MOUTH.x, MOUTH.y, JAR.z], 0.05, PIPE);
  kit.paint.beam([JAR.x, 2.09, JAR.z], [JAR.x - 0.19, 2.03, JAR.z], 0.04, PIPE);
  kit.paint.beam([JAR.x, 2.09, JAR.z], [JAR.x + 0.19, 2.03, JAR.z], 0.04, PIPE);
  kit.steel.add(new THREE.TorusGeometry(0.04, 0.012, 6, 16).rotateY(Math.PI / 2).translate(MOUTH.x, MOUTH.y, JAR.z), 0x59626e, 'keep');
  // the gauge's case and the note under it
  kit.paint.box(GAUGE.w + 0.1, GAUGE.h + 0.1, 0.08, GAUGE.x, GAUGE.y, GAUGE.z - 0.045, 0x2a2f38);
  kit.steel.beam([GAUGE.x, PLINTH + 0.04, GAUGE.z - 0.05], [GAUGE.x, GAUGE.y - GAUGE.h / 2, GAUGE.z - 0.05], 0.07, 0x59626e);
  kit.plates.add(GAUGE.w + 0.1, 0.2, [GAUGE.x, GAUGE.y - GAUGE.h / 2 - 0.17, GAUGE.z], (c, w, h) => {
    c.fillStyle = '#fbf7f0';
    c.beginPath();
    c.roundRect(0, 0, w, h, h * 0.2);
    c.fill();
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.27}px ${FONT}`;
    fitText(c, 'A MODEL: THE FIGURES ARE MODEL VALUES', w / 2, h * 0.3, w * 0.92);
    c.font = `600 ${h * 0.26}px ${BODY}`;
    fitText(c, 'In real lungs the pressure changes far less.', w / 2, h * 0.7, w * 0.92);
  }, { px: 300 });

  /* ---- the clear chest ---- */
  const profile: THREE.Vector2[] = [new THREE.Vector2(JAR.r, 0), new THREE.Vector2(JAR.r, JAR.shoulder - JAR.rim)];
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    profile.push(new THREE.Vector2(Math.max(0.03, JAR.r * Math.cos(a)), JAR.shoulder - JAR.rim + (JAR.top - JAR.shoulder) * Math.sin(a)));
  }
  const jarGeo = new THREE.LatheGeometry(profile, 36);
  const jarMat = new THREE.MeshStandardMaterial({ color: 0xcfe9f7, transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const jar = new THREE.Mesh(jarGeo, jarMat);
  jar.position.set(JAR.x, JAR.rim, JAR.z);
  jar.renderOrder = 2;
  object.add(jar);

  /* ---- the two balloon lungs: one mesh ---- */
  const balloonGeo = new THREE.SphereGeometry(1, 20, 14).scale(0.13, 0.19, 0.13).translate(0, -0.19, 0);
  const balloonMat = new THREE.MeshStandardMaterial({ color: 0xee8fa6, roughness: 0.42 });
  const balloons = new THREE.InstancedMesh(balloonGeo, balloonMat, 2);
  balloons.frustumCulled = false;
  object.add(balloons);

  /* ---- everything else that moves, in one mesh whose points are moved by hand: the rubber sheet and its
          handle, the three rib hoops, the breastbone bar and its handle ---- */
  const RUBBER = 0xb7654f;
  const BONE = 0xe9e1cf;
  const parts: { kind: 'sheet' | 'pull' | 'hoop' | 'front'; hinge?: number; count: number }[] = [];
  const list: THREE.BufferGeometry[] = [];
  const part = (kind: 'sheet' | 'pull' | 'hoop' | 'front', g: THREE.BufferGeometry, colour: number, hinge?: number) => {
    g.deleteAttribute('uv');
    parts.push({ kind, hinge, count: g.attributes.position.count });
    list.push(tint(g, colour));
  };
  // the sheet: a disc, written about the chest's own axis at the height of the rim
  part('sheet', new THREE.CircleGeometry(JAR.r + 0.02, 36, 0, Math.PI * 2).rotateX(-Math.PI / 2), RUBBER);
  // the pull: a stem and a ring, written about the middle of the sheet
  part('pull', new THREE.CylinderGeometry(0.014, 0.014, SHEET.stem - SHEET.ring, 8).translate(0, -(SHEET.stem - SHEET.ring) / 2, 0), 0x3a3f48);
  part('pull', new THREE.TorusGeometry(SHEET.ring, 0.02, 8, 20).translate(0, -SHEET.stem, 0), 0xd9483b);
  // each hoop: an oval lying flat, written from its hinge at the back towards the front
  for (const hinge of RIBS.hinges) {
    const curve = new THREE.EllipseCurve(0, RIBS.length / 2, RIBS.half, RIBS.length / 2, 0, Math.PI * 2);
    const pts = curve.getPoints(40).map((p) => new THREE.Vector3(p.x, 0, p.y));
    part('hoop', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, -1), true), 44, 0.02, 6, true), BONE, hinge);
  }
  // the breastbone bar and the handle on it, written about the front of the middle hoop
  const spread = RIBS.hinges[2] - RIBS.hinges[0];
  part('front', new THREE.BoxGeometry(0.07, spread + 0.1, 0.045).translate(0, 0, 0.03), BONE);
  part('front', new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8).rotateX(Math.PI / 2).translate(0, -0.02, 0.12), 0x3a3f48);
  part('front', new THREE.SphereGeometry(0.06, 14, 10).translate(0, -0.02, 0.21), 0x2f7fe0);
  const worksGeo = merge(list);
  for (const g of list) g.dispose();
  const base = Float32Array.from(worksGeo.attributes.position.array as Float32Array);
  const worksMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  const works = new THREE.Mesh(worksGeo, worksMat);
  works.frustumCulled = false;
  object.add(works);

  /* ---- the handles' grips: unseen boxes that follow the handles, for the hand to find ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const gripGeo = new THREE.BoxGeometry(0.22, 0.2, 0.16);
  const grips = { diaphragm: new THREE.Mesh(gripGeo, unseen), ribs: new THREE.Mesh(gripGeo, unseen) };
  object.add(grips.diaphragm, grips.ribs);

  const rad = (deg: number) => (deg * Math.PI) / 180;
  const travel = {
    diaphragm: SHEET.up + SHEET.down,
    ribs: RIBS.length * (Math.sin(rad(RIBS.down)) - Math.sin(rad(RIBS.up))),
  };
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  let posed = [-1, -1, -1];
  const pose = (diaphragm: number, ribs: number, lungs: number) => {
    const d = THREE.MathUtils.clamp(diaphragm, 0, 1);
    const r = THREE.MathUtils.clamp(ribs, 0, 1);
    const l = THREE.MathUtils.clamp(lungs, 0, 1);
    if (d === posed[0] && r === posed[1] && l === posed[2]) return;
    posed = [d, r, l];
    const wide = 1 + 0.04 * r;
    const deep = 1 + 0.06 * r;
    const bulge = SHEET.up - travel.diaphragm * d;
    const slope = rad(RIBS.down + (RIBS.up - RIBS.down) * r);
    const cos = Math.cos(slope);
    const sin = Math.sin(slope);
    const frontY = RIBS.hinges[1] - RIBS.length * sin;
    const frontZ = RIBS.back + RIBS.length * cos;
    const pos = worksGeo.attributes.position as THREE.BufferAttribute;
    const a = pos.array as Float32Array;
    let i = 0;
    for (const p of parts) {
      for (let k = 0; k < p.count; k++, i++) {
        const x = base[i * 3];
        const y = base[i * 3 + 1];
        const z = base[i * 3 + 2];
        if (p.kind === 'sheet') {
          // a dome when pushed up, flat when pulled down; the rim stays on the chest
          const rho = Math.min(1, Math.hypot(x, z) / (JAR.r + 0.02));
          a[i * 3] = JAR.x + x * wide;
          a[i * 3 + 1] = JAR.rim + bulge * (1 - rho * rho);
          a[i * 3 + 2] = JAR.z + (z + JAR.r) * deep - JAR.r;
        } else if (p.kind === 'pull') {
          a[i * 3] = JAR.x + x;
          a[i * 3 + 1] = JAR.rim + bulge + y;
          a[i * 3 + 2] = JAR.z + z;
        } else if (p.kind === 'hoop') {
          // turned about the hinge: the front comes up and moves outwards as the slope gets less
          a[i * 3] = JAR.x + x * wide;
          a[i * 3 + 1] = (p.hinge ?? 0) + y * cos - z * sin;
          a[i * 3 + 2] = RIBS.back + y * sin + z * cos;
        } else {
          a[i * 3] = JAR.x + x;
          a[i * 3 + 1] = frontY + y;
          a[i * 3 + 2] = frontZ + z;
        }
      }
    }
    pos.needsUpdate = true;
    worksGeo.computeVertexNormals();
    // the clear wall is carried by the ribs: its back stays on the backbone
    jar.scale.set(wide, 1, deep);
    jar.position.z = JAR.z + JAR.r * (deep - 1);
    grips.diaphragm.position.set(JAR.x, JAR.rim + bulge - SHEET.stem, JAR.z);
    grips.ribs.position.set(JAR.x, frontY - 0.02, frontZ + 0.19);
    // the balloons hang from the branches of the windpipe and swell downwards
    const s = 0.78 + 0.62 * l;
    for (let k = 0; k < 2; k++) balloons.setMatrixAt(k, m.compose(at.set(JAR.x + (k ? 0.19 : -0.19), 2.03, JAR.z), q.identity(), size.setScalar(s)));
    balloons.instanceMatrix.needsUpdate = true;
  };
  pose(0, 0, 0);

  /* ---- the gauge ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 400;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 4;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screenGeo = new THREE.PlaneGeometry(GAUGE.w, GAUGE.h);
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(GAUGE.x, GAUGE.y, GAUGE.z);
  object.add(screen);
  const draw = (v: LungView) => {
    const W = canvas.width;
    const full = BELLJAR.rest + BELLJAR.diaphragm + BELLJAR.ribs;
    g.fillStyle = '#0b1622';
    g.fillRect(0, 0, W, canvas.height);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    /* volume */
    g.fillStyle = '#9fb3c8';
    g.font = `700 24px ${FONT}`;
    g.fillText('VOLUME OF THE LUNGS', 26, 34);
    g.fillStyle = '#ffffff';
    g.font = `800 56px ${FONT}`;
    g.fillText(dm3(v.volume), 26, 86);
    g.fillStyle = '#1d3145';
    g.fillRect(26, 124, W - 52, 22);
    g.fillStyle = '#f08aa6';
    g.fillRect(26, 124, (W - 52) * THREE.MathUtils.clamp((v.volume - (BELLJAR.rest - 0.1)) / (full - BELLJAR.rest + 0.2), 0, 1), 22);
    /* pressure, against atmospheric pressure in the middle of the scale */
    const how = compare(v.pressure);
    const tone = how === 'below' ? '#6fb6ff' : how === 'above' ? '#ffb057' : '#7be0a0';
    g.fillStyle = '#9fb3c8';
    g.font = `700 24px ${FONT}`;
    g.fillText('PRESSURE IN THE LUNGS', 26, 186);
    g.fillStyle = tone;
    g.font = `800 56px ${FONT}`;
    g.fillText(kPa(v.pressure), 26, 238);
    const mid = W / 2;
    const span = 10;
    g.fillStyle = '#1d3145';
    g.fillRect(26, 276, W - 52, 22);
    const off = THREE.MathUtils.clamp((v.pressure - BELLJAR.atmospheric) / span, -1, 1) * (mid - 26);
    g.fillStyle = tone;
    g.fillRect(Math.min(mid, mid + off), 276, Math.max(4, Math.abs(off)), 22);
    g.fillStyle = '#ffffff';
    g.fillRect(mid - 2, 268, 4, 38);
    g.font = `700 20px ${BODY}`;
    g.textAlign = 'center';
    g.fillText(`atmospheric pressure ${BELLJAR.atmospheric} kPa`, mid, 322);
    /* what the air does */
    g.fillStyle = tone;
    g.font = `800 27px ${FONT}`;
    fitText(g, how === 'below' ? 'BELOW ATMOSPHERIC: AIR IS FORCED IN' : how === 'above' ? 'ABOVE ATMOSPHERIC: AIR IS FORCED OUT' : 'EQUAL TO ATMOSPHERIC: NO AIR MOVES', mid, 366, W - 30);
    screenMap.needsUpdate = true;
  };
  draw({ volume: BELLJAR.rest, pressure: BELLJAR.atmospheric, flow: 'none' });

  const rig: LungRig = {
    root: object,
    grips,
    travel,
    pose,
    draw,
    at(which, out) {
      object.updateWorldMatrix(true, false);
      if (which === 'mouth') out.set(MOUTH.x, MOUTH.y, JAR.z);
      else out.copy(grips[which].position);
      return out.applyMatrix4(object.matrixWorld);
    },
    up: new THREE.Vector3(0, 1, 0),
    outward: new THREE.Vector3(-1, 0, 0),
    setLive(on) {
      balloonMat.emissive.setHex(on ? 0x2a0a12 : 0x000000);
      object.updateWorldMatrix(true, false);
      rig.up.set(0, 1, 0).transformDirection(object.matrixWorld);
      rig.outward.set(-1, 0, 0).transformDirection(object.matrixWorld);
    },
  };

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the space above the panel
    shot: { position: [0, 1.76, 2.05], target: [0, 1.76, -0.5], fov: 58 },
    dispose() {
      jarGeo.dispose();
      jarMat.dispose();
      balloonGeo.dispose();
      balloonMat.dispose();
      balloons.dispose();
      worksGeo.dispose();
      worksMat.dispose();
      gripGeo.dispose();
      unseen.dispose();
      screenGeo.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
