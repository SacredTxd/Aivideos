// The flame-test bench, against the east wall of the laboratory in its north corner: six known chlorides and two unknown
// powders in small crucibles, a pot of concentrated hydrochloric acid, a Bunsen burner with an air hole to open, and a
// loop of wire in a glass handle. A dark board stands behind, so that the colours show. While nobody works here the
// set stands ready as one mesh and the board shows six painted flames; the parts the student handles are made when the
// experiment starts and freed when it stops.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { FLAMES, SALTS, type Unknown } from '../../../stations/data/chem/chem-flame-tests';
import { POTS, UNKNOWNS, saltOf, type Powder } from '../../../stations/sims/chem/chem-flame-tests.model';
import { BODY, FONT } from '../../campus/base/signs';
import { CRUCIBLE, Plume, crucible, flameWire, words } from '../../chem/bits';
import { BEAKER, BENCH, BURNER, BenchScreen, Card, Flame, type Shape, Ware, airCollar, beaker, burner, glassPipe, ink, joined, moved, poured } from '../../chem/glassware';
import type { ExhibitKit } from '../../hall';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** the line along the bench that the wire is carried in */
const Z = -0.5;
/** the crucibles stand on a step, so that the powders show above their labels */
const STEP = 0.045;

/** Where things stand, in the exhibit's own space. */
export const SET = {
  z: Z,
  pots: [-1.0, -0.855, -0.71, -0.565, -0.42, -0.275, -0.1, 0.045].map((x) => V(x, BENCH + STEP, Z)),
  acid: V(0.245, BENCH, Z),
  burner: V(0.62, BENCH, Z),
  /** the loop in the edge of the flame, at rest in its block, and in the powder or the acid (above the bench) */
  edge: V(0.636, BENCH + BURNER.mouth + 0.075, Z + 0.004),
  rest: V(0.815, BENCH + 0.075, Z),
  inPowder: STEP + CRUCIBLE.powder + 0.004,
  inAcid: 0.06,
  card: { w: 0.128, h: 0.06, y: BENCH + 0.034, z: Z + 0.1 },
  tag: { w: 0.075, h: 0.066 },
  /** the panels on the screen: left, top, right and bottom, in metres */
  colours: { x0: -1.05, y0: BENCH + 0.83, x1: 0.34, y1: BENCH + 0.375 },
  why: { x0: 0.38, y0: BENCH + 0.83, x1: 1.05, y1: BENCH + 0.485 },
} as const;
/** how high a named card sits, over the pot it was matched with */
export const NAMED = BENCH + 0.165;

export interface FlameView {
  seen: readonly Powder[];
  named: Record<Unknown, string | null>;
  /** the colour of light the energy-level picture shows, or null before the first test */
  light: { hex: string; text: string } | null;
}

export interface FlameSet {
  wire: THREE.Group;
  /** the powder on the loop */
  bead: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  cards: Record<Unknown, THREE.Mesh>;
  collar: THREE.Group;
  flame: Flame;
  plume: Plume;
  screen: BenchScreen;
  draw(v: FlameView): void;
}

export interface FlameRig {
  root: THREE.Object3D;
  begin(): FlameSet;
  end(): void;
}

const flameShape = (c: CanvasRenderingContext2D, x: number, y: number, h: number): void => {
  const w = h * 0.36;
  c.beginPath();
  c.moveTo(x, y - h);
  c.bezierCurveTo(x + w * 0.35, y - h * 0.62, x + w, y - h * 0.45, x + w * 0.72, y - h * 0.14);
  c.quadraticCurveTo(x + w * 0.45, y, x, y);
  c.quadraticCurveTo(x - w * 0.45, y, x - w * 0.72, y - h * 0.14);
  c.bezierCurveTo(x - w, y - h * 0.45, x - w * 0.35, y - h * 0.62, x, y - h);
  c.closePath();
};
const paintFlame = (c: CanvasRenderingContext2D, x: number, y: number, h: number, hex: string): void => {
  const g = c.createLinearGradient(0, y, 0, y - h);
  g.addColorStop(0, '#5b8df0');
  g.addColorStop(0.22, hex);
  g.addColorStop(1, hex);
  c.fillStyle = g;
  flameShape(c, x, y, h);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.45)';
  flameShape(c, x, y - h * 0.05, h * 0.5);
  c.fill();
};

export function build(kit: ExhibitKit): Exhibit<FlameRig> {
  const object = new THREE.Group();
  const ware = new Ware();
  const S = SET;

  /* ---- what never moves goes into the laboratory's batches ---- */
  kit.paint.box(2.5, 0.87, 0.92, 0, 0.435, -0.76, 0xe6e9ec);
  kit.stone.box(2.58, 0.05, 1.0, 0, BENCH - 0.025, -0.74, 0x2b323c);
  kit.paint.box(2.36, 1.04, 0.05, 0, BENCH + 0.52, -1.2, 0x10151d);
  kit.colliders.push(boxCollider(0, 1, -0.74, 2.58, 2, 1.0));
  // six painted flames on the dark board
  kit.plates.add(
    2.2,
    0.62,
    [0, BENCH + 0.68, -1.168],
    (c, w, h) => {
      c.fillStyle = '#10151d';
      c.fillRect(0, 0, w, h);
      SALTS.forEach((s, i) => paintFlame(c, (w * (i + 0.5)) / 6, h * 0.97, h * 0.72, FLAMES[s].hex));
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.17}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Flame tests', w / 2, h * 0.12);
    },
    { px: 420 },
  );
  // the formula in front of each known powder, and the block the wire rests in
  SALTS.forEach((s, i) => {
    kit.paint.box(S.card.w, S.card.h, 0.008, S.pots[i].x, S.card.y, S.card.z, 0x33287a);
    kit.plates.add(S.card.w - 0.008, S.card.h - 0.008, [S.pots[i].x, S.card.y, S.card.z + 0.005], words([FLAMES[s].formula]), { px: 760 });
  });
  kit.paint.box(1.2, STEP, 0.13, -0.478, BENCH + STEP / 2, Z, 0xd9dee3);
  kit.paint.box(0.25, 0.08, 0.008, S.acid.x + 0.015, BENCH + 0.041, S.card.z + 0.02, 0xb3261e);
  kit.plates.add(0.242, 0.072, [S.acid.x + 0.015, BENCH + 0.041, S.card.z + 0.025], words(['concentrated', 'hydrochloric acid']), { px: 760 });
  kit.timber.add(place(new THREE.BoxGeometry(0.05, 0.15, 0.07), S.rest.x + 0.085, BENCH + 0.075, Z - 0.012), 0x9a6d3f);
  // the burner's gas tap
  kit.steel.cyl(0.013, 0.02, 0.09, 0.44, BENCH, Z - 0.2, 0xd8a31c, 12);

  /* ---- the set as it stands ready ---- */
  const wireAt = (): Shape => moved(flameWire(), S.rest.x, S.rest.y, S.rest.z);
  const still = (): Shape =>
    joined(
      ...POTS.map((p, i) => moved(crucible(new THREE.Color(FLAMES[saltOf(p)].powder).getHex()), S.pots[i].x, S.pots[i].y, S.pots[i].z)),
      moved(joined(beaker(), poured(BEAKER, 0.075, 0xcfe0c4, 0.45)), S.acid.x, S.acid.y, S.acid.z, 0, 0),
      moved(burner(), S.burner.x, S.burner.y, S.burner.z),
      { clear: [glassPipe([[S.burner.x - 0.07, BENCH + 0.034, Z + 0.02], [0.5, BENCH + 0.03, Z - 0.06], [0.45, BENCH + 0.06, Z - 0.18]], 0.009)] },
    );
  const collarAt = (): Shape => moved(airCollar(), S.burner.x, S.burner.y, S.burner.z);
  const idle = ware.idle([still(), wireAt(), collarAt()]);
  object.add(idle);
  // the names of the two unknowns stand in front of their pots until a student moves them: a question mark is behind each
  const loose = (u: Unknown): THREE.Vector3 => V(S.pots[POTS.indexOf(u)].x, S.card.y, S.card.z);
  for (const u of UNKNOWNS) {
    const p = loose(u);
    kit.paint.box(S.tag.w, S.card.h, 0.008, p.x, S.card.y, S.card.z - 0.012, 0x33287a);
    kit.plates.add(S.tag.w - 0.008, S.card.h - 0.008, [p.x, S.card.y, S.card.z - 0.007], words(['?']), { px: 760 });
  }

  /* ---- an experiment ---- */
  let live: { group: THREE.Group; set: FlameSet; free: () => void } | null = null;

  const begin = (): FlameSet => {
    end();
    const group = new THREE.Group();
    const part = (w: Shape): THREE.Group => {
      const g = ware.part(w);
      group.add(g);
      return g;
    };
    part(still());
    const wire = part(flameWire());
    wire.position.copy(S.rest);
    const bead = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(new THREE.SphereGeometry(0.0135, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
    bead.scale.z = 0.5;
    bead.visible = false;
    wire.add(bead);
    const collar = part(airCollar());
    collar.position.copy(S.burner);
    const cards = Object.fromEntries(UNKNOWNS.map((u) => [u, new Card([u], S.tag.w, S.tag.h, { back: '#fff3c4', ink: '#14213a' })])) as Record<Unknown, Card>;
    for (const u of UNKNOWNS) {
      cards[u].mesh.position.copy(loose(u));
      group.add(cards[u].mesh);
    }
    const flame = new Flame();
    flame.object.position.set(S.burner.x, S.burner.y + BURNER.mouth, S.burner.z);
    const plume = new Plume(0.27);
    plume.object.position.copy(S.edge);
    const screen = new BenchScreen(2.16, 1, -1.05);
    group.add(flame.object, plume.object, screen.object);

    let shown = '';
    const draw = (v: FlameView): void => {
      const key = JSON.stringify(v);
      if (key === shown) return;
      shown = key;
      const g = screen.g;
      g.fillStyle = '#10151d';
      g.fillRect(0, 0, screen.w, screen.h);
      const area = (P: { x0: number; y0: number; x1: number; y1: number }) => {
        const [x, y] = [screen.col(P.x0), screen.row(P.y0)];
        return { x, y, w: screen.col(P.x1) - x, h: screen.row(P.y1) - y };
      };
      /* the colours seen so far */
      const a = area(S.colours);
      ink.panel(screen, a.x, a.y, a.w, a.h, 'Colours you have seen');
      const [cw, ch] = [(a.w - 16) / 4, (a.h - 56) / 2];
      POTS.forEach((p, i) => {
        const [x, y] = [a.x + 8 + (i % 4) * cw, a.y + 50 + Math.floor(i / 4) * ch];
        const f = FLAMES[saltOf(p)];
        const been = v.seen.includes(p);
        const unknown = p === 'X' || p === 'Y';
        const name = unknown ? v.named[p] : null;
        g.fillStyle = '#10151d';
        g.beginPath();
        g.roundRect(x + 4, y + 4, 52, ch - 8, 8);
        g.fill();
        if (been) paintFlame(g, x + 30, y + ch - 12, ch - 26, f.hex);
        else {
          g.fillStyle = '#8796a3';
          g.font = `800 34px ${FONT}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('?', x + 30, y + ch / 2 + 2);
        }
        g.textAlign = 'left';
        g.font = `700 24px ${BODY}`;
        g.fillStyle = name ? '#1d7a4c' : '#14213a';
        g.fillText(unknown ? (name ? `${p}: ${name}` : `powder ${p}`) : f.metal, x + 63, y + ch * 0.33, cw - 66);
        g.font = `600 22px ${BODY}`;
        g.fillStyle = been ? '#14213a' : '#6b7a88';
        g.fillText(been ? f.colour : 'not tested', x + 63, y + ch * 0.68, cw - 64);
      });
      /* why: an electron moves up a level and falls back */
      const b = area(S.why);
      ink.panel(screen, b.x, b.y, b.w, b.h, 'Where the light comes from');
      const [low, high] = [b.y + b.h - 34, b.y + 78];
      g.strokeStyle = '#14213a';
      g.lineWidth = 4;
      for (const y of [low, high]) {
        g.beginPath();
        g.moveTo(b.x + 18, y);
        g.lineTo(b.x + 236, y);
        g.stroke();
      }
      const arrow = (x: number, from: number, to: number, colour: string, w: number) => {
        const d = Math.sign(to - from);
        g.strokeStyle = g.fillStyle = colour;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x, from);
        g.lineTo(x, to - d * 14);
        g.stroke();
        g.beginPath();
        g.moveTo(x, to);
        g.lineTo(x - 11, to - d * 19);
        g.lineTo(x + 11, to - d * 19);
        g.fill();
      };
      arrow(b.x + 74, low - 12, high + 6, '#c2410c', 4);
      arrow(b.x + 176, high + 12, low - 6, v.light?.hex ?? '#8796a3', 9);
      for (const [x, y] of [[74, low], [176, high]]) {
        g.fillStyle = '#2f6fc0';
        g.beginPath();
        g.arc(b.x + x, y, 9, 0, Math.PI * 2);
        g.fill();
      }
      ink.lines(screen, 'higher energy level', b.x + 246, high - 8, 130, 21, { bold: true });
      ink.lines(screen, 'lower level', b.x + 246, low, 130, 21, { bold: true });
      g.font = `600 21px ${BODY}`;
      g.fillStyle = '#14213a';
      g.fillText('heat', b.x + 24, (low + high) / 2);
      ink.lines(screen, v.light ? v.light.text : 'light', b.x + 194, (low + high) / 2 + 8, 180, 21);
      screen.refresh();
    };

    const set: FlameSet = { wire, bead, cards: { X: cards.X.mesh, Y: cards.Y.mesh }, collar, flame, plume, screen, draw };
    idle.visible = false;
    object.add(group);
    live = {
      group,
      set,
      free() {
        for (const x of [cards.X, cards.Y, flame, plume, screen]) x.dispose();
        bead.geometry.dispose();
        bead.material.dispose();
      },
    };
    return set;
  };

  const end = () => {
    if (!live) return;
    live.free();
    live.group.removeFromParent();
    live = null;
    ware.free();
    idle.visible = true;
  };

  return {
    object,
    rig: { root: object, begin, end },
    shot: { position: [0, 1.68, 2.5], target: [0, 1.385, -0.5], fov: 34 },
    dispose() {
      end();
      ware.dispose(idle);
    },
  };
}
