// Start-up: renderer, saved progress, the campus, the player and the interface.
import * as THREE from 'three';
import { Game } from './app/game';
import { Input } from './core/input';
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
    qs.get('world') === 'grey' ? import('./world/campus/greybox') : import('./world/campus/scene'),
    (qs.get('avatar') === 'stub' ? import('./player/avatarStub') : import('./player/avatar')) as Promise<AvatarModule>,
    qs.get('ui') === 'basic' ? import('./ui/basic') : import('./ui/index'),
    loadFonts(),
  ]);

  const hall = world.buildCampus(ctx);
  const input = new Input(canvas, document.getElementById('stick'));
  const game = new Game({ canvas, engine, input, store, hall, avatars, stations: loadStations(), ctx });
  game.setQuality(first);
  ui.mountUi({ game, store, input, root: uiRoot, avatars, skipIntro: qs.has('skip') || qs.has('manual') || qs.has('pose') });

  const pose = qs.get('pose')?.split(',').map(Number);
  if (pose && pose.length >= 2) {
    game.player.teleport(pose[0], pose[1], pose[2] ?? 0);
    if (pose[3] !== undefined) game.player.camYaw = pose[3];
    if (pose[4] !== undefined) game.player.camPitch = pose[4];
    if (pose[5] !== undefined) game.player.camDist = pose[5];
  }

  const manual = qs.has('manual');
  const autoQ = new AutoQuality();
  let last = performance.now();
  function frame(now: number): void {
    requestAnimationFrame(frame);
    const real = Math.min((now - last) / 1000, 1);
    last = now;
    if (!manual) game.tick(Math.min(real, 0.05));
    game.render(real);
    if (auto && !manual) {
      const next = autoQ.sample(game.quality.name, real);
      if (next) game.setQuality(next);
    }
  }
  requestAnimationFrame(frame);

  // test hooks: step the game by hand so end-to-end tests do not depend on the frame rate
  (window as unknown as { __vsc: unknown }).__vsc = {
    game,
    store,
    hall,
    step(seconds: number, dt = 1 / 30) {
      for (let t = 0; t < seconds - 1e-9; t += dt) game.tick(dt);
    },
  };
  document.documentElement.dataset.ready = '1';
}

const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
if (hot?.ready) hot.ready((data) => void boot(data));
else void boot(hot?.data ?? null);
