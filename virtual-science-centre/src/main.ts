// Start-up: renderer, saved progress, the campus, the player and the interface.
import * as THREE from 'three';
import { createAccount } from './account';
import type { AccountDeps } from './account/types';
import { Game } from './app/game';
import { Input } from './core/input';
import { paintedNow, paintEvery, paintWhole } from './core/painted';
import { AutoQuality, QUALITY, guessQuality, isQualityName } from './core/quality';
import { createEngine } from './core/renderer';
import type { Ctx, QualityName } from './core/types';
import type { AvatarModule } from './player/avatarTypes';
import { ProgressStore, browserStorage, sanitise } from './progress/store';
import { loadStations } from './stations/registry';
import { loadFonts } from './ui/fonts';
import './ui/styles.css';

interface Hot {
  ready?(fn: (data: unknown) => void): void;
  snapshot?(fn: () => unknown): void;
  data?: unknown;
}

async function boot(saved: unknown): Promise<void> {
  // for testing only: ?q=low|medium|high  ?world=grey  ?avatar=stub  ?ui=basic  ?pose=x,z,yaw,camYaw,camPitch,camDist
  // ?manual=1 (the test steps the game itself)  ?fresh=1 (ignore saved progress)  ?skip=1 (no start screen)
  // ?account=fake (sign-in that lives in memory, with a made-up class TEST42)  ?intro=1 (show the start screen even with ?manual)
  // ?teacher=1 (open the teacher page first)  ?time=20.5 (start at half past eight in the evening)
  // ?api=http://127.0.0.1:8787 (a sign-in service on this computer; ignored unless the page itself is served from this computer)
  const qs = new URLSearchParams(location.search);
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui') as HTMLElement;
  const engine = createEngine(canvas);

  const storage = qs.has('fresh') ? null : browserStorage();
  const store = new ProgressStore(storage);
  // where browser storage is blocked, carry progress across page updates through the host's snapshot instead
  const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
  const kept = (saved as { save?: unknown } | null)?.save;
  if (!storage && kept && !qs.has('fresh')) store.data = sanitise(kept);
  hot?.snapshot?.(() => ({ save: store.data }));

  const setting = store.data.settings.quality;
  const forced = qs.get('q');
  const auto = !isQualityName(forced) && setting === 'auto';
  const first: QualityName = isQualityName(forced) ? forced : setting === 'auto' ? guessQuality(engine.renderer.getContext()) : setting;

  const ctx: Ctx = {
    renderer: engine.renderer,
    time: { value: 0 },
    wind: { value: new THREE.Vector3(0.8, 0.35, 0.6) },
    quality: QUALITY[first],
    reducedMotion: false,
    envFromScene: engine.envFromScene,
  };

  const [world, avatars, ui] = await Promise.all([
    qs.get('world') === 'grey' ? import('./world/campus/greybox') : import('./world/museum'),
    (qs.get('avatar') === 'stub' ? import('./player/avatarStub') : import('./player/avatar')) as Promise<AvatarModule>,
    qs.get('ui') === 'basic' ? import('./ui/basic') : import('./ui/index'),
    loadFonts(),
  ]);

  const hall = world.buildWorld(ctx);
  const input = new Input(canvas, document.getElementById('stick'));
  const hour = Number(qs.get('time') || NaN);
  const startAt = hour >= 0 && hour < 24 ? hour * 60 : undefined;
  const manual = qs.has('manual');
  const game = new Game({ canvas, engine, input, store, hall, avatars, stations: loadStations(), ctx, startAt, steady: manual });
  game.setQuality(first);

  // sign-in: the service's address is fixed when the site is built (VITE_API_URL). A page served from this
  // computer may also name one in its address, for development and tests; a hosted page never takes it from there.
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const apiUrl = (local && qs.get('api')) || (import.meta.env.VITE_API_URL as string | undefined) || null;
  const accountDeps: AccountDeps = { store, storage, onReplaced: () => game.reloadProgress(), apiUrl };
  const account = qs.get('account') === 'fake' ? (await import('./account/fake')).createFakeAccount(accountDeps) : createAccount(accountDeps);

  // a stamp or a mini-game result is worth saving to the class at once, not after the usual short wait
  game.events.on('station', (run) => {
    if (run?.phase === 'stamp') void account.flush();
  });
  game.events.on('minigame', (run) => {
    if (run?.phase === 'result') void account.flush();
  });

  // ?intro=1 keeps the start screen even where a test would skip it; ?teacher=1 opens the teacher page first
  const skipIntro = (qs.has('skip') || qs.has('manual') || qs.has('pose')) && !qs.has('intro');
  ui.mountUi({ game, store, account, input, root: uiRoot, avatars, skipIntro, teacherFirst: qs.has('teacher') });

  const pose = qs.get('pose')?.split(',').map(Number);
  if (pose && pose.length >= 2) {
    game.player.teleport(pose[0], pose[1], pose[2] ?? 0);
    if (pose[3] !== undefined) game.player.camYaw = pose[3];
    if (pose[4] !== undefined) game.player.camPitch = pose[4];
    if (pose[5] !== undefined) game.player.camDist = pose[5];
  }

  const autoQ = new AutoQuality();
  let last = performance.now();
  // In manual mode (tests) the picture is drawn only when something has moved: after a step, while the view slides,
  // when the window changes shape, and once a second as a safety net. A software renderer draws slowly, and every
  // drawn frame holds the test up.
  let stale = true;
  let drawn = 0;
  // (and each picture then has to be complete: no board waits for the next frames to be painted)
  paintWhole(manual);
  window.addEventListener('resize', () => (stale = true));
  game.events.on('mode', () => (stale = true));
  game.events.on('quality', () => (stale = true));
  function frame(now: number): void {
    requestAnimationFrame(frame);
    const real = Math.min(Math.max((now - last) / 1000, 0), 1); // the first frame's time stamp can be earlier than the start time
    last = now;
    if (!manual) game.tick(Math.min(real, 0.05));
    // behind an open page the picture stands still: a phone needs its strength for the page, above all for one with the camera
    if ((manual ? game.viewSettled : game.covered) && !stale && now - drawn < 1000) return;
    stale = false;
    drawn = now;
    game.render(real);
    if (auto && !manual) {
      const next = autoQ.sample(game.quality.name, real);
      if (next) game.setQuality(next);
    }
  }
  requestAnimationFrame(frame);

  // test hooks: step the game by hand so end-to-end tests do not depend on the frame rate
  const stations = loadStations();
  (window as unknown as { __vsc: unknown }).__vsc = {
    game,
    store,
    account,
    hall,
    stations,
    painted: { now: paintedNow, every: paintEvery, whole: paintWhole },
    step(seconds: number, dt = 1 / 30) {
      for (let t = 0; t < seconds - 1e-9; t += dt) game.tick(dt);
      stale = true;
    },
    /** where a world position falls on the page, in client pixels (for pointer tests) */
    screenAt(x: number, y: number, z: number) {
      const at = { x: 0, y: 0 };
      game.toScreen(new THREE.Vector3(x, y, z), at);
      const r = canvas.getBoundingClientRect();
      return { x: r.left + at.x, y: r.top + at.y };
    },
    /** where the middle of an object falls on the page, in client pixels (for pointer tests) */
    screenOf(object: THREE.Object3D) {
      object.updateWorldMatrix(true, true);
      const centre = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
      const at = { x: 0, y: 0 };
      game.toScreen(centre, at);
      const r = canvas.getBoundingClientRect();
      return { x: r.left + at.x, y: r.top + at.y };
    },
  };
  document.documentElement.dataset.ready = '1';
}

const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
if (hot?.ready) hot.ready((data) => void boot(data));
else void boot(hot?.data ?? null);
