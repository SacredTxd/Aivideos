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
  async ready(id: FilmId, quality: keyof typeof QUALITY) {
    q = { ...QUALITY[quality], pixelRatio: 1 };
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
document.documentElement.dataset.ready = '1';
