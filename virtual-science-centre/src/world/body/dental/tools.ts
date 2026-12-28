// The dentist's tools, each with its working end at the origin: +y leads away from the tooth, and the rest of the tool
// runs off to +x, so that the student's hand would be at the lower right of the picture. Two materials do for all of
// them: steel, and painted plastic.
import * as THREE from 'three';
import { limb, Mesher, type P3 } from '../mesher';
import type { Look } from './look';
import { crownShell } from './molar';
import { TINTS } from './stump';

export type ToolId = 'numb' | 'suction' | 'scaler' | 'polisher' | 'drill' | 'gel' | 'spray' | 'bond' | 'filling' | 'light' | 'paper' | 'trim' | 'sealant' | 'bur' | 'cap' | 'cement' | 'shade1' | 'shade2' | 'shade3' | 'scanner' | 'lute' | 'crown';

const STEEL = 0xd5dade;
const WHITE = 0xf3f5f4;
const TEAL = 0x1d8f97;
const NAVY = 0x23385e;

/** a turned part on the y axis: radius and height, from the tooth outwards */
const turned = (profile: [r: number, y: number][], round = 28): THREE.BufferGeometry => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), round);

type Knot = [number, number, number, number];
/** the handle that most of the tools end in, from a point on, away to the right */
const HANDLE: Knot[] = [[1.75, 1.32, 0, 0.17], [2.3, 1.42, 0, 0.25], [4.2, 1.72, 0, 0.27], [8.5, 2.35, 0, 0.27]];

class Kit {
  readonly steel = new Mesher();
  readonly plastic = new Mesher();
  readonly clear = new Mesher();
  /** a piece with the look of a tooth, and which of the three colours it has */
  enamel: { geometry: THREE.BufferGeometry; tint: number } | null = null;
  rod(knots: Knot[], colour: number, metal = false, along = 24, round = 14): this {
    (metal ? this.steel : this.plastic).add(limb(knots, along, round), colour);
    return this;
  }
  part(g: THREE.BufferGeometry, colour: number | P3, metal = false): this {
    (metal ? this.steel : this.plastic).add(g, colour);
    return this;
  }
  /** rings round the handle, so that it does not look like a plain tube */
  bands(colour: number): this {
    const line = new THREE.CatmullRomCurve3(HANDLE.map((k) => new THREE.Vector3(k[0], k[1], k[2])), false, 'centripetal');
    for (const t of [0.4, 0.44, 0.48]) {
      const [a, b] = [line.getPoint(t), line.getPoint(t + 0.018)];
      this.rod([[a.x, a.y, a.z, 0.285], [b.x, b.y, b.z, 0.285]], colour, false, 1, 20);
    }
    return this;
  }
}

/** a syringe: a thin bent needle, a hub, a barrel with something in it, and the plunger */
function syringe(k: Kit, inside: number, hub: number): Kit {
  k.rod([[0, 0, 0, 0.018], [0.05, 0.3, 0, 0.022], [0.26, 0.72, 0, 0.03]], STEEL, true, 14, 10);
  k.rod([[0.24, 0.68, 0, 0.05], [0.42, 0.86, 0, 0.1], [0.56, 0.96, 0, 0.12]], hub, false, 8, 16);
  k.rod([[0.56, 0.96, 0, 0.2], [2.5, 2.2, 0, 0.2]], inside, false, 2, 22);
  k.rod([[2.46, 2.17, 0, 0.27], [2.58, 2.25, 0, 0.27]], WHITE, false, 1, 22);
  k.rod([[2.5, 2.2, 0, 0.09], [4.4, 3.4, 0, 0.09]], WHITE, false, 2, 12);
  return k;
}
/** the head of a drill or polisher: a short barrel on the axis of the bit, and a neck to the handle */
function angled(k: Kit, from: number): Kit {
  k.part(turned([[0.001, from], [0.1, from], [0.165, from + 0.04], [0.2, from + 0.14], [0.2, from + 0.42], [0.16, from + 0.52], [0.001, from + 0.54]]), STEEL, true);
  k.rod([[0.1, from + 0.3, 0, 0.115], [0.7, from + 0.42, 0, 0.145], [1.3, from + 0.62, 0, 0.16], [1.75, 1.32 + from * 0.4, 0, 0.17]], STEEL, true, 22, 18);
  k.rod(HANDLE.map(([x, y, z, r]) => [x, y + from * 0.4, z, r] as Knot), STEEL, true, 14, 20);
  return k;
}

/** a sample of a tooth's colour on its steel tab */
function sample(tint: number): Kit {
  const k = new Kit();
  const g = new THREE.SphereGeometry(0.3, 26, 18).scale(1, 1.45, 0.5).translate(0, 0.46, 0);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  const c = new THREE.Color(0xe9dfc8);
  const at = g.attributes.color;
  for (let i = 0; i < at.count; i++) at.setXYZ(i, c.r, c.g, c.b);
  k.enamel = { geometry: g, tint };
  k.rod([[0, 0.84, 0, 0.09], [0.1, 1.05, 0, 0.08], [0.5, 1.35, 0, 0.09], [1.7, 1.75, 0, 0.13], [2.2, 1.86, 0, 0.13]], STEEL, true, 18, 12);
  return k;
}

const MAKE: Record<Exclude<ToolId, 'suction' | 'paper'>, () => Kit> = {
  shade1: () => sample(0),
  shade2: () => sample(1),
  shade3: () => sample(2),
  bur: () => {
    const k = new Kit();
    // a round bur on a long neck: it turns slowly and is good for soft decay
    k.part(new THREE.SphereGeometry(0.105, 18, 12).translate(0, 0.1, 0), 0xaeb6bd, true);
    k.rod([[0, 0.19, 0, 0.036], [0, 0.72, 0, 0.036]], STEEL, true, 1, 10);
    k.rod([[0, 0.44, 0, 0.056], [0, 0.48, 0, 0.056]], 0x2f7fd8, false, 1, 12);
    return angled(k, 0.68);
  },
  cap: () => syringe(new Kit(), 0xdfe4e6, 0x6a54b8),
  lute: () => syringe(new Kit(), 0xf0dfa6, 0x1d8f97),
  cement: () => {
    const k = new Kit();
    // a broad plugger with a lump of white cement
    k.part(turned([[0.001, 0.03], [0.14, 0.04], [0.16, 0.09], [0.13, 0.16], [0.045, 0.24], [0.001, 0.24]], 18), STEEL, true);
    k.part(new THREE.SphereGeometry(0.15, 16, 10).scale(1.15, 0.6, 1).translate(0, 0.03, 0), 0xf7f4ea);
    k.rod([[0, 0.2, 0, 0.045], [0.12, 0.6, 0, 0.05], [0.6, 1.0, 0, 0.06], [1.5, 1.28, 0, 0.1]], STEEL, true, 26, 14);
    return k.rod([[1.45, 1.25, 0, 0.13], [1.9, 1.36, 0, 0.18], [8.5, 2.6, 0, 0.18]], 0x6a54b8, false, 10, 18);
  },
  scanner: () => {
    const k = new Kit();
    // the wand: a flat head with a window that looks down, and a thick white handle
    k.rod([[-0.12, 0.62, 0, 0.2], [0.5, 0.72, 0, 0.21], [1.5, 1.0, 0, 0.24]], WHITE, false, 10, 22);
    k.rod([[1.45, 0.98, 0, 0.27], [2.4, 1.24, 0, 0.4], [8.5, 2.6, 0, 0.42]], WHITE, false, 10, 24);
    k.rod([[2.3, 1.22, 0, 0.415], [2.44, 1.25, 0, 0.415]], 0x37b6e6, false, 1, 24);
    k.part(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 24).translate(0.02, 0.42, 0), 0x9fe4ff);
    return k;
  },
  crown: () => {
    const k = new Kit();
    // the new crown on a stick that lets go of it
    k.enamel = { geometry: crownShell(), tint: 0 };
    k.part(new THREE.CylinderGeometry(0.1, 0.22, 0.2, 18).translate(0, 1.0, 0), 0x2fa866);
    return k.rod([[0, 1.05, 0, 0.07], [0.1, 1.5, 0, 0.07], [0.9, 2.1, 0, 0.09], [3.4, 2.9, 0, 0.12], [8, 4.2, 0, 0.12]], 0x2fa866, false, 26, 12);
  },
  scaler: () => {
    const k = new Kit();
    // a hooked tip, as thin as a pencil lead at its end
    k.rod([[0, 0, 0, 0.012], [0.05, 0.16, 0, 0.034], [0.24, 0.44, 0, 0.05], [0.62, 0.68, 0, 0.062], [1.1, 0.88, 0, 0.085], [1.45, 1.1, 0, 0.13]], STEEL, true, 40, 14);
    k.rod([[1.4, 1.06, 0, 0.16], [1.62, 1.22, 0, 0.17]], NAVY, false, 2, 18);
    return k.rod(HANDLE, WHITE, false, 14, 20).bands(TEAL);
  },
  polisher: () => {
    const k = new Kit();
    // a soft rubber cup with a dab of paste in it
    k.part(turned([[0.001, 0.05], [0.2, 0.03], [0.25, 0.0], [0.27, 0.02], [0.25, 0.14], [0.17, 0.27], [0.08, 0.31], [0.001, 0.31]]), 0x3f8fd0);
    k.part(new THREE.SphereGeometry(0.17, 16, 8).scale(1, 0.45, 1).translate(0, 0.05, 0), 0xf3a8bf);
    return angled(k, 0.32);
  },
  drill: () => {
    const k = new Kit();
    // the bur, with its grains of diamond
    k.part(turned([[0.001, 0], [0.045, 0.012], [0.06, 0.06], [0.056, 0.3], [0.035, 0.32], [0.03, 0.52], [0.001, 0.52]], 12), 0xc9a13b, true);
    return angled(k, 0.5);
  },
  trim: () => {
    const k = new Kit();
    // a fine bur shaped like a flame, for finishing
    k.part(turned([[0.001, 0], [0.05, 0.05], [0.085, 0.16], [0.07, 0.28], [0.032, 0.36], [0.03, 0.52], [0.001, 0.52]], 12), 0xb8c7d4, true);
    k.rod([[0, 0.41, 0, 0.05], [0, 0.44, 0, 0.05]], 0xe04a3a, false, 1, 12);
    return angled(k, 0.5);
  },
  gel: () => syringe(new Kit(), 0x1d55e6, 0x1d55e6),
  sealant: () => syringe(new Kit(), 0xf0688f, 0x2e2e34),
  numb: () => {
    const k = new Kit();
    k.rod([[0, 0, 0, 0.012], [0.3, 0.5, 0, 0.014], [0.54, 0.9, 0, 0.018]], STEEL, true, 6, 8);
    k.rod([[0.52, 0.86, 0, 0.08], [0.66, 1.1, 0, 0.12]], 0xf0c53a, false, 2, 16);
    k.rod([[0.66, 1.1, 0, 0.21], [2.0, 3.3, 0, 0.21]], STEEL, true, 2, 24);
    k.rod([[2.0, 3.3, 0, 0.3], [2.08, 3.42, 0, 0.3]], STEEL, true, 1, 24);
    k.rod([[2.0, 3.3, 0, 0.07], [2.7, 4.45, 0, 0.07]], STEEL, true, 1, 12);
    k.part(new THREE.TorusGeometry(0.34, 0.06, 10, 26).translate(2.86, 4.72, 0), STEEL, true);
    return k;
  },
  spray: () => {
    const k = new Kit();
    k.rod([[0, 0.34, 0, 0.045], [0.06, 0.62, 0, 0.05], [0.34, 1.0, 0, 0.055], [1.0, 1.22, 0, 0.065], [1.7, 1.32, 0, 0.09]], STEEL, true, 30, 14);
    return k.rod(HANDLE, STEEL, true, 14, 20).bands(0x2f7fd8);
  },
  bond: () => {
    const k = new Kit();
    // a tuft of fibres on a bent stick
    k.part(new THREE.SphereGeometry(0.1, 14, 10).scale(1, 1.25, 1).translate(0, 0.11, 0), 0xf5d14a);
    k.rod([[0, 0.2, 0, 0.032], [0.14, 0.6, 0, 0.036], [0.6, 0.95, 0, 0.045], [1.5, 1.25, 0, 0.075], [6, 2.6, 0, 0.085]], 0x3aa564, false, 26, 12);
    return k;
  },
  filling: () => {
    const k = new Kit();
    // a flat-ended plugger with a lump of filling on it
    k.part(turned([[0.001, 0.02], [0.115, 0.03], [0.13, 0.07], [0.11, 0.13], [0.04, 0.2], [0.001, 0.2]], 18), STEEL, true);
    k.part(new THREE.SphereGeometry(0.12, 16, 10).scale(1.1, 0.62, 1).translate(0, 0.03, 0), 0xfff0d2);
    k.rod([[0, 0.16, 0, 0.04], [0.1, 0.55, 0, 0.045], [0.55, 0.95, 0, 0.055], [1.5, 1.25, 0, 0.1]], STEEL, true, 26, 14);
    return k.rod([[1.45, 1.22, 0, 0.12], [1.9, 1.33, 0, 0.16], [8.5, 2.6, 0, 0.16]], STEEL, true, 10, 18);
  },
  light: () => {
    const k = new Kit();
    // a glass rod that leads the light, and the orange shield that keeps it from the eyes
    k.rod([[0, 0.42, 0, 0.23], [0.02, 0.62, 0, 0.23], [0.16, 0.95, 0, 0.21], [0.62, 1.22, 0, 0.2], [1.2, 1.32, 0, 0.2]], 0x3f4f66, false, 26, 24);
    k.part(new THREE.CylinderGeometry(0.235, 0.235, 0.03, 26).translate(0, 0.405, 0), 0x9fd0ff);
    k.part(new THREE.CylinderGeometry(0.85, 0.85, 0.04, 36).scale(1, 1, 0.8).rotateZ(-Math.PI / 2 + 0.16).translate(1.32, 1.34, 0), 0xf07c1a);
    return k.rod([[1.2, 1.3, 0, 0.26], [1.9, 1.36, 0, 0.32], [8.5, 2.3, 0, 0.32]], WHITE, false, 10, 22);
  },
};

export class Tool {
  readonly object = new THREE.Group();
  /** of a sample and of the new crown: enamel in its colour */
  readonly enamel: THREE.MeshStandardMaterial | null = null;
  constructor(readonly id: ToolId, kit: Kit, look: Look) {
    this.object.name = `dental-tool-${id}`;
    for (const [m, material] of [[kit.steel, look.steel], [kit.plastic, look.plastic]] as const) if (m.vertices) this.object.add(m.build(`dental-tool-${id}-part`, material));
    if (kit.enamel) {
      this.enamel = look.tooth.clone();
      this.enamel.color.setRGB(...TINTS[kit.enamel.tint]);
      const mesh = new THREE.Mesh(kit.enamel.geometry, this.enamel);
      mesh.name = `dental-tool-${id}-enamel`;
      this.object.add(mesh);
    }
    this.object.visible = false;
  }
  dispose(): void {
    this.enamel?.dispose();
    this.object.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
}

/** the strip of blue paper in its tweezers: it is laid over the tooth, flat */
function paper(): Kit {
  const k = new Kit();
  k.part(new THREE.BoxGeometry(1.5, 0.012, 0.62).translate(-0.1, 0.05, 0), 0x2347b8);
  for (const s of [-1, 1]) k.rod([[0.5, 0.05 + s * 0.02, 0, 0.03], [1.2, 0.1 + s * 0.1, 0, 0.05], [3, 0.6 + s * 0.14, 0, 0.06], [6, 1.5, 0, 0.07]], STEEL, true, 18, 10);
  return k;
}
/** the suction tube: a clear bent pipe with a soft blue end, hooked over the lip */
function suction(): Kit {
  const k = new Kit();
  k.rod([[0, 0, 0, 0.16], [0.02, 0.24, 0, 0.17], [0.05, 0.36, 0, 0.13]], 0x2c7fd6, false, 10, 18);
  k.rod([[0.04, 0.3, 0, 0.115], [0.05, 0.9, 0, 0.115], [0.4, 1.5, 0.1, 0.115], [1.1, 1.5, 0.5, 0.115], [1.6, 0.6, 1.1, 0.115], [1.9, -2.2, 1.6, 0.115]], 0xa9bcc4, false, 44, 16);
  return k;
}

export function makeTools(look: Look): Record<ToolId, Tool> {
  const out = {} as Record<ToolId, Tool>;
  for (const [id, make] of Object.entries(MAKE) as [Exclude<ToolId, 'suction' | 'paper'>, () => Kit][]) out[id] = new Tool(id, make(), look);
  out.paper = new Tool('paper', paper(), look);
  out.suction = new Tool('suction', suction(), look);
  return out;
}
