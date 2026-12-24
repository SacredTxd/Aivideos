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

/** A card of words `width` units wide; its height follows from the lines. */
export function words(lines: WordLine[], width: number, o: { px?: number; align?: 'left' | 'center'; glow?: number; turn?: boolean; depthTest?: boolean } = {}): Words {
  const W = o.px ?? 1024;
  const pad = 24;
  const H = Math.ceil(lines.reduce((a, l) => a + l.size * 1.22 + (l.gap ?? 0), pad * 2));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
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
