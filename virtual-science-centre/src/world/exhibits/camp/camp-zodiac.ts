// The zodiac ring: two rings about a small earth, seen from the inside. The upper one carries the real stars along the
// Sun's yearly path with the borders of the constellations, the lower one the twelve signs and the days of the year. A
// lamp between the earth and the ring is the Sun. In front stands a desk with three character sketches. The rings and
// cards share one printed sheet and one draw call, the stand and the Sun a second one.
import * as THREE from 'three';
import { boxCollider, cylinderCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { CARDS, DAYS, dayOf, MONTHS, SIGNS, SKY, sunAt } from '../../../stations/sims/camp/camp-zodiac.model';
import { lit, litParts, SIGN, signsAt } from '../../camp/glow';
import { ANCHORS } from '../../camp/layout';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { NIGHT } from '../../night';
import { LINES, STARS } from '../../stars.data';
import { ZH } from '../../tcm/signs';
import { fitText } from '../../../core/lettering';

/** the ring: its radius, its middle and the heights of its edges. One radian of sky is one ring radius, so the stars keep their true shapes */
export const RING = { r: 1.05, z: 0.1, low: 1.04, mid: 1.32, high: 1.88 } as const;
/** The Sun stands on its path as the visitor sees it. The earth stands lower than it should, so that it does not hide the Sun. */
const EARTH = 1.07;
const SUN_R = 0.55;
const SUN_Y = 1.625;
export const DESK = { y: 0.86, z: 1.62, tilt: -0.62, step: 0.37, frame: 0.3 } as const;
const CARD = { w: 0.34, h: 0.262 } as const;
const RAD = Math.PI / 180;

/** the printed sheet, in pixels: the stars, the signs and days, then the cards */
const SHEET = { w: 4096, h: 1024, stars: 378, days: 190 } as const;
const FACE = { w: 560, h: 432, y: SHEET.stars + SHEET.days + 8 } as const;
/** the four tints that the signs and the constellations of the same name share */
const TINTS = ['#7a2f3a', '#6a5a1e', '#235f52', '#33467f'] as const;

export interface ZodiacRig {
  root: THREE.Object3D;
  grips: { ring: THREE.Object3D; stars: THREE.Object3D; ringKnob: THREE.Object3D; starKnob: THREE.Object3D; sun: THREE.Object3D; cards: THREE.Object3D[]; frame: THREE.Object3D };
  /** `lon`: the place on the lower ring that stands behind the Sun; `shift`: how far the stars are turned against it; `mine`: the marked day, as a place, or null */
  setRings(lon: number, shift: number, mine: number | null): void;
  /** a card lifted by `lift` (metres, off the desk), moved by `dx` and `dy` along it and turned over by `flip` (0 to 1) */
  setCard(i: number, dx: number, dy: number, lift: number, flip: number): void;
  /** place on the desk, across and up its slope */
  desk(x: number, up: number, out?: number): THREE.Vector3;
  sun: THREE.Vector3;
}

/** a place on the ring's wall: `a` degrees to the left of the middle as you look at it */
const wall = (a: number, y: number, r: number = RING.r): THREE.Vector3 => new THREE.Vector3(-Math.sin(a * RAD) * r, y, RING.z - Math.cos(a * RAD) * r);

/** the inner face of a ring, with the strip of the sheet between two heights */
function band(low: number, high: number, top: number, bottom: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const N = 96;
  for (let i = 0; i < N; i++) {
    const [a, b] = [(i * 360) / N, ((i + 1) * 360) / N];
    // the angle grows to the left, the sheet's own x to the right
    for (const [ang, y] of [[a, low], [b, high], [b, low], [a, low], [a, high], [b, high]] as const) {
      const p = wall(ang, y - (low + high) / 2, RING.r);
      pos.push(p.x, p.y, p.z - RING.z);
      uv.push(1 - ang / 360, 1 - (y === low ? bottom : top) / SHEET.h);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/** a card with a front and a back, each a piece of the sheet */
function card(i: number): THREE.BufferGeometry {
  const face = (k: number, back: boolean) => {
    const g = new THREE.PlaneGeometry(CARD.w, CARD.h).toNonIndexed();
    g.deleteAttribute('normal');
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let v = 0; v < uv.count; v++) uv.setXY(v, (k * (FACE.w + 8) + uv.getX(v) * FACE.w) / SHEET.w, 1 - (FACE.y + (1 - uv.getY(v)) * FACE.h) / SHEET.h);
    if (back) g.rotateX(Math.PI);
    return g.translate(0, 0, back ? -0.002 : 0.002);
  };
  const [a, b] = [face(i, false), face(i + 3, true)];
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['uv', 2]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute([...a.attributes[name].array, ...b.attributes[name].array], size));
  a.dispose();
  b.dispose();
  return g;
}

/** place on the Sun's path and height above it, in degrees, for a star (degrees) */
function ecliptic(ra: number, dec: number): [lon: number, lat: number] {
  const e = 23.4393 * RAD;
  const [a, d] = [ra * RAD, dec * RAD];
  const lat = Math.asin(Math.sin(d) * Math.cos(e) - Math.cos(d) * Math.sin(e) * Math.sin(a));
  const lon = Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a));
  return [((lon / RAD + 360) % 360), lat / RAD];
}
/** the constellations whose lines are drawn */
const FIGURES = ['Ari', 'Tau', 'Gem', 'Cnc', 'Leo', 'Vir', 'Lib', 'Sco', 'Oph', 'Sgr', 'Cap', 'Aqr', 'Psc'] as const;

function drawSheet(c: CanvasRenderingContext2D): void {
  const X = (lon: number) => SHEET.w * (1 - lon / 360);
  const per = SHEET.w / 360;
  c.fillStyle = '#0a1322';
  c.fillRect(0, 0, SHEET.w, SHEET.h);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  /** draw something that may run over the seam of the ring on both sides of it */
  const twice = (draw: () => void) => {
    for (const s of [-SHEET.w, 0, SHEET.w]) {
      c.save();
      c.translate(s, 0);
      draw();
      c.restore();
    }
  };

  /* ---- the stars ---- */
  c.save();
  c.beginPath();
  c.rect(0, 0, SHEET.w, SHEET.stars);
  c.clip();
  const tint = (i: number) => (i < 0 ? '#5a5f6b' : TINTS[i % 4]);
  // the places of the stars are those of the year 2000; the borders in the model are turned to now, and so are they
  const drift = SKY[0].from - 28.69;
  twice(() => {
    for (const p of SKY) {
      c.globalAlpha = 0.62;
      c.fillStyle = tint(p.sign);
      c.fillRect(X(p.from + p.width) + 1.5, 0, p.width * per - 3, SHEET.stars);
      c.globalAlpha = 1;
      c.fillStyle = '#dfe9f7';
      const mid = X(p.from + p.width / 2);
      c.font = `800 40px ${FONT}`;
      if (p.width > 10) c.fillText(p.name, mid, SHEET.stars - 32);
      else {
        c.save();
        c.translate(mid + 2, SHEET.stars * 0.72);
        c.rotate(-Math.PI / 2);
        c.fillText(p.name, 0, 0);
        c.restore();
      }
    }
  });
  const Y = (lat: number) => SHEET.stars / 2 - lat * per;
  const spots: [number, number, number][] = [];
  for (let i = 0; i < STARS.length; i += 4) {
    const [lon, lat] = ecliptic(STARS[i] / 100, STARS[i + 1] / 100);
    if (Math.abs(lat) < 18) spots.push([X(lon + drift), Y(lat), STARS[i + 2] / 100]);
  }
  twice(() => {
    c.strokeStyle = '#a9c8ff';
    c.globalAlpha = 0.75;
    c.lineWidth = 2.6;
    for (const f of FIGURES)
      for (const run of LINES[f]) {
        c.beginPath();
        let last = Number.NaN;
        for (let i = 0; i < run.length; i += 2) {
          const [lon, lat] = ecliptic(run[i] / 10, run[i + 1] / 10);
          let x = X(lon + drift);
          if (x - last > SHEET.w / 2) x -= SHEET.w;
          else if (last - x > SHEET.w / 2) x += SHEET.w;
          c.lineTo(x, Y(lat));
          last = x;
        }
        c.stroke();
      }
    c.globalAlpha = 1;
    c.fillStyle = '#fff6dc';
    for (const [x, y, mag] of spots) {
      c.beginPath();
      c.arc(x, y, Math.max(1.6, 6.6 - mag * 1.1), 0, Math.PI * 2);
      c.fill();
    }
  });
  // the Sun's path
  c.strokeStyle = '#ffd24a';
  c.lineWidth = 3;
  c.setLineDash([14, 10]);
  c.beginPath();
  c.moveTo(0, Y(0));
  c.lineTo(SHEET.w, Y(0));
  c.stroke();
  c.setLineDash([]);
  c.restore();

  /* ---- the signs and the days ---- */
  const top = SHEET.stars;
  const signs = 88;
  SIGNS.forEach((s, i) => {
    c.fillStyle = TINTS[i % 4];
    c.fillRect(X((i + 1) * 30) + 1.5, top + 3, 30 * per - 3, signs - 3);
    c.fillStyle = '#ffffff';
    c.font = `800 46px ${FONT}`;
    c.fillText(s, X(i * 30 + 15), top + signs / 2 + 3);
  });
  c.fillStyle = '#efe6d2';
  c.fillRect(0, top + signs, SHEET.w, SHEET.days - signs);
  twice(() => {
    for (let d = 0; d < DAYS; d++) {
      const x = X(sunAt(d));
      const first = MONTHS.findIndex((_, m) => dayOf(1, m + 1) === d);
      c.fillStyle = '#14213a';
      c.fillRect(x - (first >= 0 ? 2 : 0.8), top + signs, first >= 0 ? 4 : 1.6, first >= 0 ? SHEET.days - signs : 14);
      const at = MONTHS.findIndex((_, m) => d - dayOf(1, m + 1) === 9 || d - dayOf(1, m + 1) === 19);
      if (at >= 0) {
        c.fillRect(x - 1.5, top + signs, 3, 26);
        c.font = `700 26px ${BODY}`;
        c.fillText(d - dayOf(1, at + 1) === 9 ? '10' : '20', x, top + signs + 40);
      }
    }
    MONTHS.forEach((m, i) => {
      c.fillStyle = '#14213a';
      c.font = `800 36px ${FONT}`;
      c.fillText(m, X(sunAt(dayOf(15, i + 1))), top + signs + 76);
    });
  });

  /* ---- the cards ---- */
  c.textAlign = 'left';
  for (let i = 0; i < 6; i++) {
    const x = i * (FACE.w + 8);
    c.save();
    c.translate(x, FACE.y);
    c.fillStyle = i < 3 ? '#fbf4e2' : '#33467f';
    c.fillRect(0, 0, FACE.w, FACE.h);
    c.strokeStyle = i < 3 ? '#b08d4a' : '#ffd98a';
    c.lineWidth = 8;
    c.strokeRect(12, 12, FACE.w - 24, FACE.h - 24);
    if (i < 3) {
      c.fillStyle = '#7a2f3a';
      c.font = `800 60px ${FONT}`;
      c.fillText(CARDS[i].id, 40, 62);
      c.fillStyle = '#14213a';
      c.font = `600 43px ${BODY}`;
      let y = 128;
      for (const line of CARDS[i].lines) {
        let row = '';
        for (const word of line.split(' ')) {
          if (c.measureText(`${row} ${word}`).width > FACE.w - 80) {
            c.fillText(row, 40, y);
            y += 47;
            row = word;
          } else row = row ? `${row} ${word}` : word;
        }
        c.fillText(row, 40, y);
        y += 58;
      }
    } else {
      c.textAlign = 'center';
      c.fillStyle = '#ffffff';
      c.font = `800 58px ${FONT}`;
      c.fillText('Written to fit', FACE.w / 2, FACE.h / 2 - 36);
      c.fillText('almost everybody', FACE.w / 2, FACE.h / 2 + 36);
      c.textAlign = 'left';
    }
    c.restore();
  }
}

export function build(kit: ExhibitKit): Exhibit<ZodiacRig> {
  const { steel, paint, colliders } = kit;
  const signs = signsAt(kit, ANCHORS['camp-zodiac']);

  /* ---- the stand, the desk and two boards ---- */
  paint.cyl(0.3, 0.34, 0.08, 0, 0, RING.z, 0x1a2436, 28);
  steel.beam([0, 0.06, RING.z], [0, EARTH - 0.07, RING.z], 0.024, 0x8a7a55);
  // four posts carry the ring at its sides and back
  for (const a of [58, 122, 238, 302]) {
    const p = wall(a, 0);
    steel.beam([p.x, 0, p.z], [p.x, RING.low, p.z], 0.016, 0x3a4250);
  }
  for (const x of [-0.5, 0.5]) paint.box(0.05, DESK.y - 0.05, 0.05, x, (DESK.y - 0.05) / 2, DESK.z, 0x3a2a1e);
  colliders.push(cylinderCollider(0, RING.z, RING.r + 0.03, 1.9), boxCollider(0, 0.5, DESK.z, 1.2, 1, 0.5));
  const board = (x: number, title: string, lines: string[], zh = '') => {
    paint.box(0.04, 1.25, 0.04, x, 0.62, 0.07, 0x1a2436);
    signs.add(0.36, 0.6, [x, 1.5, 0.1], (c, w, h) => {
      c.fillStyle = SIGN.ground;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = SIGN.line;
      c.lineWidth = 3;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = SIGN.warm;
      c.font = `800 ${h * 0.085}px ${FONT}`;
      fitText(c, title, w / 2, h * 0.11, w * 0.9);
      c.fillStyle = SIGN.pale;
      c.font = `600 ${h * 0.066}px ${BODY}`;
      lines.forEach((l, i) => fitText(c, l, w / 2, h * (0.25 + i * 0.098), w * 0.9));
      if (zh) {
        c.fillStyle = SIGN.warm;
        c.font = `700 ${h * 0.11}px ${ZH}`;
        c.fillText(zh, w / 2, h * 0.89);
      }
    }, { px: 700 });
  };
  board(-1.3, 'Astronomy', ['asks where the', 'Sun, the Moon', 'and the planets', 'are, and checks', 'every answer by', 'looking.']);
  board(1.3, 'Astrology', ['asks what they', 'mean for people.', 'Its watchers made', 'early star lists,', 'such as China’s', '28 mansions:'], '二十八宿');

  /* ---------------------------------------------------------------- what moves */
  const object = new THREE.Group();
  const parts = litParts<'stand' | 'sun' | 'mark'>('zodiac-parts', {
    stand: lit([
      // the hoop between the rings runs only along the far side: in front it would cross the names
      ...[RING.low, RING.mid, RING.high].map((y) => [new THREE.TorusGeometry(RING.r + 0.004, 0.009, 6, 72, Math.PI * (y === RING.mid ? 1 : 2)).rotateX(-Math.PI / 2).translate(0, y, RING.z), 0xb08d4a, 0.45] as [THREE.BufferGeometry, number, number]),
      [new THREE.SphereGeometry(0.075, 20, 14).translate(0, EARTH, RING.z), 0x2f7fd0, 0.7],
      [new THREE.SphereGeometry(0.0765, 12, 8, 0.4, 1.3, 0.8, 1).translate(0, EARTH, RING.z), 0x4f9a55, 0.7],
      [new THREE.CylinderGeometry(0.006, 0.006, SUN_R, 6).rotateX(Math.PI / 2).translate(0, EARTH - 0.05, RING.z - SUN_R / 2), 0xb08d4a, 0.4],
      [new THREE.CylinderGeometry(0.004, 0.004, SUN_Y - EARTH, 6).translate(0, (SUN_Y + EARTH) / 2 - 0.05, RING.z - SUN_R), 0xb08d4a, 0.4],
      // the pointer on the wall behind the Sun
      [new THREE.BoxGeometry(0.007, RING.high - RING.low, 0.004).translate(0, (RING.high + RING.low) / 2, RING.z - RING.r + 0.03), 0xff5a3a, 1.2],
      [new THREE.BoxGeometry(1.18, 0.66, 0.03).translate(0, 0.155, -0.018).rotateX(DESK.tilt).translate(0, DESK.y, DESK.z), 0x6b4a30, 0.16],
      // the place on the desk for the card that fits best
      ...[[0, 0.145, 0.38, 0.008], [0, -0.145, 0.38, 0.008], [-0.186, 0, 0.008, 0.29], [0.186, 0, 0.008, 0.29]].map(([x, y, w, h]) => [new THREE.BoxGeometry(w, h, 0.006).translate(x, y + DESK.frame, 0.004).rotateX(DESK.tilt).translate(0, DESK.y, DESK.z), 0xffd98a, 1] as [THREE.BufferGeometry, number, number]),
    ]),
    sun: lit([[new THREE.SphereGeometry(0.062, 22, 16), 0xffd24a, 1.9]]),
    mark: lit([[new THREE.ConeGeometry(0.028, 0.07, 10).translate(0, -0.035, 0), 0x7fe0ff, 1.2]]),
  }, [0, 1.3, 0.5], 2);
  const sun = new THREE.Vector3(0, SUN_Y, RING.z - SUN_R);
  parts.pose('sun', sun.x, sun.y, sun.z);

  const canvas = document.createElement('canvas');
  canvas.width = SHEET.w;
  canvas.height = SHEET.h;
  drawSheet(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.wrapS = THREE.RepeatWrapping;
  // printed glass, lit from behind: no lamp and no shadow changes it
  const paper = new THREE.MeshBasicMaterial({ map });
  const print = new THREE.BatchedMesh(5, 96 * 12 + 36, 0, paper);
  print.name = 'zodiac-print';
  const ids = [band(RING.mid + 0.01, RING.high, 0, SHEET.stars), band(RING.low, RING.mid - 0.01, SHEET.stars, SHEET.stars + SHEET.days), card(0), card(1), card(2)].map((g) => {
    const id = print.addInstance(print.addGeometry(g));
    g.dispose();
    return id;
  });
  print.sortObjects = false;
  print.perObjectFrustumCulled = false;
  print.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.3, 0.5), 2);
  object.add(parts.mesh, print);

  const ghosts = new Ghosts();
  const back = RING.z - RING.r;
  const grips = {
    ring: ghosts.make(1.9, 0.27, 0.5, object, 0, (RING.low + RING.mid) / 2, back + 0.25),
    stars: ghosts.make(1.9, 0.52, 0.5, object, 0, (RING.mid + RING.high) / 2, back + 0.25),
    ringKnob: ghosts.make(0.2, 0.2, 0.05, object, 0.62, (RING.low + RING.mid) / 2, back + 0.2),
    starKnob: ghosts.make(0.2, 0.3, 0.05, object, 0.62, (RING.mid + RING.high) / 2, back + 0.2),
    sun: ghosts.make(0.15, 0.15, 0.15, object, sun.x, sun.y, sun.z),
    cards: CARDS.map(() => ghosts.make(CARD.w, CARD.h, 0.04, object)),
    frame: ghosts.make(0.38, 0.29, 0.04, object),
  };
  const m = new THREE.Matrix4();
  const q = new THREE.Matrix4();
  const slope = new THREE.Matrix4().makeRotationX(DESK.tilt);
  const desk = (x: number, up: number, out = 0): THREE.Vector3 => new THREE.Vector3(x, up, out).applyMatrix4(slope).add(new THREE.Vector3(0, DESK.y, DESK.z));
  grips.frame.position.copy(desk(0, DESK.frame));
  grips.frame.rotation.x = DESK.tilt;

  const rig: ZodiacRig = {
    root: object,
    grips,
    setRings(lon, shift, mine) {
      const spin = (deg: number, y: number) => m.makeRotationY(-deg * RAD).setPosition(0, y, RING.z);
      print.setMatrixAt(ids[1], spin(lon, (RING.low + RING.mid - 0.01) / 2));
      print.setMatrixAt(ids[0], spin(lon + shift, (RING.mid + 0.01 + RING.high) / 2));
      const p = mine === null ? null : wall(mine - lon, RING.mid + 0.028, RING.r - 0.045);
      parts.show('mark', p !== null);
      if (p) parts.pose('mark', p.x, p.y, p.z);
    },
    setCard(i, dx, dy, lift, flip) {
      const x = (i - 1) * DESK.step + dx;
      const p = desk(x, dy, 0.012 + lift);
      m.makeRotationX(DESK.tilt).multiply(q.makeRotationX(flip * Math.PI)).setPosition(p);
      print.setMatrixAt(ids[2 + i], m);
      grips.cards[i].position.copy(p);
      grips.cards[i].rotation.x = DESK.tilt;
    },
    desk,
    sun,
  };
  rig.setRings(sunAt(dayOf(23, 12)), 0, null);
  CARDS.forEach((_, i) => rig.setCard(i, 0, 0, 0, 0));

  const A = ANCHORS['camp-zodiac'];
  let night = -1;
  return {
    object,
    rig,
    shot: { position: [0, 1.86, 4.35], target: [0, 1.44, -0.6], fov: 25 },
    update(_dt, _t, view) {
      const d = Math.hypot(view.player.x - A.x, view.player.z - A.z);
      parts.mesh.visible = print.visible = d < 26;
      if (NIGHT.value !== night) {
        night = NIGHT.value;
        // the print is lit from behind, and less so by day, when everything round it is bright
        paper.color.setScalar(1 - 0.12 * night);
      }
    },
    dispose() {
      parts.dispose();
      print.dispose();
      paper.dispose();
      map.dispose();
      ghosts.dispose();
    },
  };
}
