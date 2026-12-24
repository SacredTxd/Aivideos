// Shows single moments of a film, for looking at while it is being made: dev/films/frames.mjs drives this page.
import * as THREE from 'three';
import '../../src/ui/fonts';
import { QUALITY } from '../../src/core/quality';
import { createEngine } from '../../src/core/renderer';
import { loadFilm } from '../../src/films';
import { Projector } from '../../src/films/projector';
import type { FilmId, FilmView } from '../../src/films/types';

const engine = createEngine(document.getElementById('c') as HTMLCanvasElement);
const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 100);
const hall = new THREE.Scene();
hall.background = new THREE.Color(0);
let p: Projector;
let q = QUALITY.medium;
Object.assign(window, {
  proj: () => p,
  async ready(id: FilmId, quality: keyof typeof QUALITY, msaa?: number) {
    q = { ...QUALITY[quality], pixelRatio: 1, ...(msaa === undefined ? {} : { msaa }) };
    await document.fonts.ready;
    p = new Projector(await loadFilm(id), { renderer: engine.renderer, quality: q, reducedMotion: false }, null);
    hall.add(p.backdrop);
    engine.resize(q, camera);
    p.prepare(q);
    return p.film.seconds;
  },
  /** yaw and pitch: where the student looks, measured from the way the seats face */
  shoot(t: number, view: FilmView, yaw: number, pitch: number, fov: number) {
    engine.resize(q, camera);
    p.view = view;
    p.seek(t);
    p.tick(0);
    camera.fov = fov;
    camera.rotation.set(pitch, yaw - Math.PI / 2, 0, 'YXZ');
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    engine.renderer.toneMappingExposure = 1;
    engine.render(view === 'flat' ? p.flat : hall, camera, q.bloom ? { strength: 0.62, threshold: 0.85 } : null, (r) => p.draw(r, camera, q));
    return engine.info();
  },
});
/** One picture of the flat film for a video file: the film between black bars, with its subtitle drawn in. */
const page = document.createElement('canvas');
Object.assign(window, {
  async still(t: number, width: number, height: number, words: boolean): Promise<string> {
    const gl = document.getElementById('c') as HTMLCanvasElement;
    engine.resize(q, camera);
    p.view = 'flat';
    p.seek(t);
    p.tick(0);
    engine.renderer.toneMappingExposure = 1;
    engine.render(p.flat, camera, q.bloom ? { strength: 0.62, threshold: 0.85 } : null, (r) => p.draw(r, camera, q));
    page.width = width;
    page.height = height;
    const c = page.getContext('2d')!;
    c.drawImage(gl, 0, 0, width, height);
    const line = words ? p.caption : null;
    if (line) {
      const size = Math.round(height * 0.042);
      c.font = `600 ${size}px "Atkinson Hyperlegible Next", system-ui, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const rows: string[] = [''];
      for (const w of line.text.split(' ')) {
        const next = `${rows[rows.length - 1]} ${w}`.trim();
        if (c.measureText(next).width > width * 0.74) rows.push(w);
        else rows[rows.length - 1] = next;
      }
      rows.forEach((r, i) => {
        const y = height * 0.905 - (rows.length - 1 - i) * size * 1.3;
        c.lineWidth = size * 0.2;
        c.lineJoin = 'round';
        c.strokeStyle = 'rgba(0,0,0,0.72)';
        c.strokeText(r, width / 2, y);
        c.fillStyle = '#fff';
        c.fillText(r, width / 2, y);
      });
    }
    const blob = await new Promise<Blob>((ok) => page.toBlob((b) => ok(b!), 'image/jpeg', 0.95));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let out = '';
    for (let i = 0; i < bytes.length; i += 32768) out += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(out);
  },
});
document.documentElement.dataset.ready = '1';
