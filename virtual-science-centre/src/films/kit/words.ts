// Words in a film: a title across the sky, a name beside a thing, the credits. Each is a flat card of light that can be
// turned to the camera.
import * as THREE from 'three';

export const DISPLAY = '"Bricolage Grotesque", "Arial Black", system-ui, sans-serif';
export const BODY = '"Atkinson Hyperlegible Next", system-ui, sans-serif';

export interface WordLine {
  text: string;
  /** size of the letters in pixels on the card, which is drawn 1024 wide unless `px` says otherwise */
  size: number;
  font?: 'display' | 'body';
  weight?: number;
  colour?: string;
  /** space above the line, in pixels */
  gap?: number;
}
export interface Words {
  mesh: THREE.Mesh;
  /** 0 unseen, 1 fully there */
  show(k: number): void;
}
type Look = { px?: number; align?: 'left' | 'center'; glow?: number; turn?: boolean; /** keeps the size it has at this distance, however far the camera is */ steady?: number; /** a dark plate behind the words, for a crowded scene */ plate?: boolean; /** a soft shade over the whole card, for words on a bright sky */ shade?: number; depthTest?: boolean };

/** The line that the credits of every film end with. */
export const BROUGHT = 'Brought to you by chermistry.com';

/** The lines of a film's credits: its own, and under them, set apart, the line that every film ends with, as large as its small print. */
export function creditLines(lines: WordLine[]): WordLine[] {
  const small = Math.min(...lines.map((l) => l.size));
  return [...lines, { text: BROUGHT, size: small, font: 'body', weight: 700, gap: Math.round(small * 0.7) }];
}

/** The credits of a film, as a card of words: every film builds its credits with this, so none is without the last line. */
export function credits(lines: WordLine[], width: number, o: Look = {}): Words {
  return words(creditLines(lines), width, o);
}

/** A card of words `width` units wide; its height follows from the lines. */
export function words(lines: WordLine[], width: number, o: Look = {}): Words {
  const W = o.px ?? 1024;
  const pad = o.shade ? 110 : 24;
  const H = Math.ceil(lines.reduce((a, l) => a + l.size * 1.22 + (l.gap ?? 0), pad * 2));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
  if (o.shade) {
    // the shadow of a box that itself lies outside the card: soft at every edge
    c.shadowColor = `rgba(2,7,14,${o.shade})`;
    c.shadowBlur = 80;
    c.shadowOffsetX = W * 2;
    c.fillStyle = '#000';
    c.fillRect(60 - W * 2, 60, W - 120, H - 120);
    c.shadowOffsetX = 0;
  }
  let y = pad;
  for (const l of lines) {
    y += l.gap ?? 0;
    let size = l.size;
    const set = (): void => void (c.font = `${l.weight ?? (l.font === 'body' ? 600 : 800)} ${size}px ${l.font === 'body' ? BODY : DISPLAY}`);
    set();
    // a line that is too long for the card is set smaller, never cut off
    while (c.measureText(l.text).width > W - pad * 2 && size > 8) {
      size *= 0.95;
      set();
    }
    if (o.plate) {
      const w = c.measureText(l.text).width + l.size * 0.7;
      c.shadowBlur = 0;
      c.fillStyle = 'rgba(3,7,16,0.78)';
      c.beginPath();
      c.roundRect((o.align === 'left' ? pad + w / 2 : W / 2) - w / 2, y + l.size * 0.06, w, l.size * 1.1, l.size * 0.55);
      c.fill();
    }
    c.fillStyle = l.colour ?? '#ffffff';
    c.shadowColor = 'rgba(0,0,0,0.75)';
    c.shadowBlur = 10;
    c.fillText(l.text, o.align === 'left' ? pad : W / 2, y + (l.size * 1.22) / 2);
    y += l.size * 1.22;
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: o.depthTest ?? true, opacity: 0, side: THREE.DoubleSide });
  m.color.setScalar(o.glow ?? 1);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, (width * H) / W), m);
  mesh.renderOrder = 20;
  mesh.name = 'words';
  mesh.visible = false;
  if (o.turn)
    mesh.onBeforeRender = (_r, _s, camera) => {
      mesh.quaternion.copy(camera.getWorldQuaternion(_q));
      if (o.steady) mesh.scale.setScalar(mesh.position.distanceTo(_p.setFromMatrixPosition(camera.matrixWorld)) / o.steady);
      mesh.updateMatrixWorld();
    };
  return {
    mesh,
    show(k) {
      mesh.visible = k > 0.004;
      m.opacity = k;
    },
  };
}
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
