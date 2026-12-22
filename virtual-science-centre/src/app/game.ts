// The game: one loop, one mode at a time. It owns the player, the characters, the station rings and the rules,
// and tells the interface what changed through events. It draws no HTML itself (see src/ui).
import * as THREE from 'three';
import { Emitter } from '../core/events';
import type { Input } from '../core/input';
import { damp, lerpAngle } from '../core/math';
import { QUALITY } from '../core/quality';
import type { Engine, FrameInfo } from '../core/renderer';
import type { CampusHall, Ctx, Interactable, NpcSpot, Quality, QualityName } from '../core/types';
import { QUESTS } from '../game/data';
import { currentStep, questStatus } from '../game/quests';
import { completeStation, report, talk, type Reward } from '../game/rules';
import type { Avatar, AvatarModule, Look, NpcLook } from '../player/avatarTypes';
import { DEFAULT_LOOK } from '../player/avatarTypes';
import { Player } from '../player/controller';
import type { ProgressStore, SaveData } from '../progress/store';
import { createRing, type StationRing } from '../stations/ring';
import { SIMS } from '../stations/sims';
import type { StationSim } from '../stations/sims/types';
import { markCheck, type Station } from '../stations/types';

export type Mode = 'explore' | 'dialogue' | 'station' | 'menu';
export type StationPhase = 'question' | 'try' | 'explain' | 'check' | 'stamp';

export interface DialogueState {
  characterId: string;
  name: string;
  role: string;
  lines: string[];
  index: number;
}

export interface StationRun {
  station: Station;
  phase: StationPhase;
  sim: StationSim | null;
  /** which check is on screen during the check phase */
  checkIndex: number;
  /** attempts made at each check */
  attempts: number[];
  /** true once a check has been answered correctly */
  right: boolean[];
  /** what the stamp earned; filled in at the stamp phase */
  rewards: Reward[];
  /** the station was already stamped before this run */
  repeat: boolean;
}

export interface Prompt {
  id: string;
  kind: Interactable['kind'];
  text: string;
}

export interface PerfInfo extends FrameInfo {
  fps: number;
  quality: QualityName;
}

export interface GameEvents extends Record<string, unknown> {
  mode: Mode;
  prompt: Prompt | null;
  rewards: Reward[];
  dialogue: DialogueState | null;
  station: StationRun | null;
  save: SaveData;
  quality: Quality;
  perf: PerfInfo;
  /** a short note to show, e.g. the name of a herb */
  note: { title: string; text: string };
}

export interface GameDeps {
  canvas: HTMLCanvasElement;
  engine: Engine;
  input: Input;
  store: ProgressStore;
  hall: CampusHall;
  avatars: AvatarModule;
  stations: Station[];
  ctx: Ctx;
}

interface Npc {
  spot: NpcSpot;
  avatar: Avatar;
  yaw: number;
  marker: THREE.Sprite;
}

function markerTexture(glyph: string, colour: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = colour;
  g.beginPath();
  g.arc(64, 64, 52, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = '#14213a';
  g.stroke();
  g.fillStyle = '#14213a';
  g.font = '800 84px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(glyph, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Game {
  readonly events = new Emitter<GameEvents>();
  readonly camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 700);
  readonly player: Player;
  mode: Mode = 'explore';
  dialogue: DialogueState | null = null;
  run: StationRun | null = null;
  quality: Quality;
  /** seconds of game time since the start */
  time = 0;

  private avatar: Avatar;
  private npcs: Npc[] = [];
  private rings = new Map<string, StationRing>();
  private interactables: Interactable[] = [];
  private nearest: Interactable | null = null;
  private visited = new Set<string>();
  private pendingRewards: Reward[] = [];
  private markerTex = { offer: markerTexture('!', '#f5b800'), collect: markerTexture('?', '#3ddc84') };
  private fpsAcc = 0;
  private fpsN = 0;
  private readonly tmp = new THREE.Vector3();

  constructor(private d: GameDeps) {
    const { hall, store, avatars } = d;
    this.quality = d.ctx.quality;
    this.player = new Player(hall.collision, this.camera);
    this.player.teleport(hall.spawn.x, hall.spawn.z, hall.spawn.yaw);

    this.avatar = avatars.createAvatar(store.data.look ?? DEFAULT_LOOK);
    hall.dynamic.add(this.avatar.object);

    // characters, each with a marker that shows when they have a quest to give (!) or collect (?)
    hall.npcs.forEach((spot, i) => {
      const look: NpcLook = avatars.NPC_LOOKS?.[spot.id] ?? { ...DEFAULT_LOOK, skin: (i * 2 + 1) % 5, topColour: i + 1 };
      const avatar = avatars.createAvatar(look);
      avatar.object.position.copy(spot.position);
      avatar.object.rotation.y = spot.yaw;
      const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.markerTex.offer, depthWrite: false, transparent: true }));
      marker.scale.setScalar(0.42);
      marker.position.copy(spot.position).setY(avatar.height + 0.45);
      hall.dynamic.add(avatar.object, marker);
      this.npcs.push({ spot, avatar, yaw: spot.yaw, marker });
      this.interactables.push({ id: spot.id, kind: 'talk', position: spot.position, radius: 2.6, prompt: `Talk to ${spot.name}`, onInteract: () => this.talk(spot.id) });
    });

    // station rings
    for (const s of d.stations.filter((x) => x.hall === hall.id)) {
      const ring = createRing(s.position);
      ring.setComplete(!!store.data.stamps[s.id]);
      hall.scene.add(ring.object);
      this.rings.set(s.id, ring);
      this.interactables.push({
        id: s.id,
        kind: 'station',
        position: new THREE.Vector3(...s.position),
        radius: 2,
        prompt: store.data.stamps[s.id] ? 'Do the station again' : 'Start the station',
        onInteract: () => this.beginStation(s.id),
      });
    }

    // herbs to find and gateways to visit
    for (const h of hall.herbs)
      this.interactables.push({ id: h.id, kind: 'find', position: h.position, radius: 2.3, prompt: `Look at the ${h.name.toLowerCase()}`, onInteract: () => this.find(h.id, h.name) });
    for (const g of hall.gateways)
      this.interactables.push({ id: g.id, kind: 'visit', position: g.position, radius: 5, prompt: g.name, auto: true, onInteract: () => this.visit(g.id, g.name) });

    d.input.on('interact', () => this.interact());
    d.input.on('jump', () => this.mode === 'explore' && this.player.jump());
    this.applySettings();
    this.refreshMarkers();
  }

  /* ------------------------------------------------------------------ settings and quality */

  get reducedMotion(): boolean {
    const s = this.d.store.data.settings.reducedMotion;
    return s ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /** Re-read the settings in the store (call after the settings panel changes them). */
  applySettings(): void {
    const s = this.d.store.data.settings;
    this.player.look = { sensitivity: s.sensitivity, invert: s.invertLook, reducedMotion: this.reducedMotion };
    this.d.ctx.reducedMotion = this.reducedMotion;
  }

  setQuality(name: QualityName): void {
    this.quality = QUALITY[name];
    this.d.ctx.quality = this.quality;
    this.d.hall.setQuality(this.quality);
    this.events.emit('quality', this.quality);
  }

  setLook(look: Look): void {
    this.avatar.setLook(look);
    this.d.store.data.look = look;
    this.d.store.save();
  }

  /* ------------------------------------------------------------------ modes */

  private setMode(mode: Mode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.player.frozen = mode !== 'explore';
    this.d.input.enabled = mode === 'explore';
    if (mode !== 'explore') this.player.walkTo(null);
    this.events.emit('mode', mode);
  }

  /** Open or close the menu (Esc). While a station or a chat is open, Esc leaves that instead. */
  toggleMenu(): void {
    if (this.mode === 'station') this.leaveStation();
    else if (this.mode === 'dialogue') this.endDialogue();
    else this.setMode(this.mode === 'menu' ? 'explore' : 'menu');
  }

  /** For panels that are not the menu (passport, character designer): pause and resume exploring. */
  pause(on: boolean): void {
    if (on && this.mode === 'explore') this.setMode('menu');
    else if (!on && this.mode === 'menu') this.setMode('explore');
  }

  /* ------------------------------------------------------------------ interacting */

  interact(): void {
    if (this.mode === 'explore' && this.nearest && !this.nearest.auto) this.nearest.onInteract();
  }

  private give(rewards: Reward[]): void {
    this.d.store.save();
    this.refreshMarkers();
    this.events.emit('save', this.d.store.data);
    if (rewards.length) this.events.emit('rewards', rewards);
  }

  private find(id: string, name: string): void {
    const rewards = report(this.d.store.data, { kind: 'find', id });
    this.events.emit('note', { title: name, text: rewards.length ? 'Found for the herb hunt.' : 'Growing in the herb garden.' });
    this.give(rewards);
  }

  private visit(id: string, name: string): void {
    if (this.visited.has(id)) return;
    this.visited.add(id);
    this.events.emit('note', { title: name, text: 'This hall opens soon.' });
    this.give(report(this.d.store.data, { kind: 'visit', id }));
  }

  /* ------------------------------------------------------------------ talking */

  talk(characterId: string): void {
    if (this.mode !== 'explore') return;
    const r = talk(this.d.store.data, characterId);
    this.pendingRewards = r.rewards;
    this.dialogue = { characterId, name: r.name, role: r.role, lines: r.lines, index: 0 };
    this.d.store.save();
    this.setMode('dialogue');
    this.events.emit('dialogue', this.dialogue);
  }

  /** Show the next line, or end the chat after the last one. */
  advanceDialogue(): void {
    if (!this.dialogue) return;
    if (this.dialogue.index + 1 < this.dialogue.lines.length) {
      this.dialogue = { ...this.dialogue, index: this.dialogue.index + 1 };
      this.events.emit('dialogue', this.dialogue);
    } else this.endDialogue();
  }

  endDialogue(): void {
    if (!this.dialogue) return;
    this.dialogue = null;
    this.events.emit('dialogue', null);
    this.setMode('explore');
    const r = this.pendingRewards;
    this.pendingRewards = [];
    this.give(r);
  }

  /** '!' when a character has a quest to give, '?' when one can be handed in. */
  private refreshMarkers(): void {
    const save = this.d.store.data;
    for (const n of this.npcs) {
      const mine = QUESTS.filter((q) => q.giver === n.spot.id);
      const collect = mine.some((q) => {
        const step = currentStep(save, q);
        return !!step && q.steps[step.index].kind === 'talk' && q.steps[step.index].targets.includes(n.spot.id);
      });
      const active = mine.some((q) => questStatus(save, q) === 'active');
      const offer = !active && mine.some((q) => questStatus(save, q) === 'available');
      n.marker.visible = collect || offer;
      (n.marker.material as THREE.SpriteMaterial).map = collect ? this.markerTex.collect : this.markerTex.offer;
    }
  }

  /* ------------------------------------------------------------------ stations */

  beginStation(id: string): void {
    const station = this.d.stations.find((s) => s.id === id);
    if (!station || this.mode !== 'explore') return;
    const make = SIMS[station.sim];
    const sim = make ? make({ hall: this.d.hall, camera: this.camera, canvas: this.d.canvas, input: this.d.input, reducedMotion: this.reducedMotion }) : null;
    this.run = { station, phase: 'question', sim, checkIndex: 0, attempts: station.checks.map(() => 0), right: station.checks.map(() => false), rewards: [], repeat: !!this.d.store.data.stamps[id] };
    this.setMode('station');
    this.rings.get(id)?.setActive(true);
    if (sim) this.player.setShot(sim.shot);
    this.events.emit('station', this.run);
  }

  private setPhase(phase: StationPhase): void {
    if (!this.run) return;
    this.run = { ...this.run, phase };
    this.events.emit('station', this.run);
  }

  /** Move the station on: question -> try -> explain -> check. The try step only moves on once the experiment is done. */
  stationNext(): void {
    const r = this.run;
    if (!r) return;
    if (r.phase === 'question') {
      r.sim?.start();
      this.setPhase(r.sim ? 'try' : 'explain');
    } else if (r.phase === 'try' && (r.sim?.solved ?? true)) {
      r.sim?.stop();
      this.setPhase('explain');
    } else if (r.phase === 'explain') this.setPhase('check');
    else if (r.phase === 'stamp') this.leaveStation();
  }

  /** Mark an answer to the check on screen. Wrong answers can be tried again. */
  answerCheck(given: number | string): { correct: boolean; feedback: string } | null {
    const r = this.run;
    if (!r || r.phase !== 'check') return null;
    const i = r.checkIndex;
    const check = r.station.checks[i];
    if (r.right[i]) return { correct: true, feedback: check.feedback };
    r.attempts[i] += 1;
    const correct = markCheck(check, given);
    r.right[i] = correct;
    this.events.emit('station', (this.run = { ...r }));
    return { correct, feedback: check.feedback };
  }

  /** After a correct answer: the next check, or the stamp when all are done. */
  checkNext(): void {
    const r = this.run;
    if (!r || r.phase !== 'check' || !r.right[r.checkIndex]) return;
    if (r.checkIndex + 1 < r.station.checks.length) {
      this.run = { ...r, checkIndex: r.checkIndex + 1 };
      this.events.emit('station', this.run);
      return;
    }
    const firstTry = r.attempts.filter((a) => a === 1).length;
    const rewards = completeStation(this.d.store.data, r.station.id, firstTry);
    this.d.store.save();
    this.rings.get(r.station.id)?.setComplete(true);
    const it = this.interactables.find((x) => x.id === r.station.id);
    if (it) it.prompt = 'Do the station again';
    this.refreshMarkers();
    this.run = { ...r, phase: 'stamp', rewards };
    this.events.emit('save', this.d.store.data);
    this.events.emit('station', this.run);
  }

  leaveStation(): void {
    const r = this.run;
    if (!r) return;
    r.sim?.stop();
    this.rings.get(r.station.id)?.setActive(false);
    this.player.setShot(null);
    this.run = null;
    this.events.emit('station', null);
    this.setMode('explore');
  }

  /* ------------------------------------------------------------------ the frame */

  /** Advance the game by dt seconds (already capped by the caller). */
  tick(dt: number): void {
    const { hall, input, ctx } = this.d;
    this.time += dt;
    ctx.time.value = this.time;
    const frame = input.frame();

    if (this.mode === 'explore' && frame.tap) {
      const r = this.d.canvas.getBoundingClientRect();
      const p = this.player.groundAt(((frame.tap.x - r.left) / r.width) * 2 - 1, -((frame.tap.y - r.top) / r.height) * 2 + 1);
      if (p) this.player.walkTo(p);
    }
    this.player.update(dt, frame);
    const pos = this.player.position;
    this.avatar.object.position.copy(pos);
    this.avatar.object.rotation.y = this.player.facing;
    this.avatar.update(dt, { speed: this.player.speed, grounded: this.player.grounded });

    // characters turn to face a nearby player
    for (const n of this.npcs) {
      const dx = pos.x - n.spot.position.x;
      const dz = pos.z - n.spot.position.z;
      const near = dx * dx + dz * dz < 25;
      n.yaw = lerpAngle(n.yaw, near ? Math.atan2(dx, dz) : n.spot.yaw, damp(4, dt));
      n.avatar.object.rotation.y = n.yaw;
      const speaking = this.dialogue?.characterId === n.spot.id;
      n.avatar.update(dt, { speed: 0, grounded: true, talking: speaking, waving: near && !speaking && n.marker.visible && this.mode === 'explore' });
      n.marker.position.y = n.avatar.height + 0.45 + (this.reducedMotion ? 0 : Math.sin(this.time * 2.4) * 0.05);
    }

    if (this.run?.phase === 'try') {
      this.run.sim?.update(dt);
      // the readout changes as the student works, so tell the interface every frame while the experiment runs
      this.events.emit('station', this.run);
    }

    // nearest thing to interact with
    let best: Interactable | null = null;
    let bestD = Infinity;
    if (this.mode === 'explore')
      for (const it of this.interactables) {
        if (it.enabled && !it.enabled()) continue;
        const dd = this.tmp.copy(it.position).sub(pos).setY(0).length();
        if (dd > it.radius) continue;
        if (it.auto) {
          it.onInteract();
          continue;
        }
        if (dd < bestD) {
          best = it;
          bestD = dd;
        }
      }
    if (best !== this.nearest || (best && best.prompt !== this.lastPrompt)) {
      this.nearest = best;
      this.lastPrompt = best?.prompt ?? '';
      this.events.emit('prompt', best ? { id: best.id, kind: best.kind, text: best.prompt } : null);
    }

    for (const ring of this.rings.values()) ring.update(this.time, this.reducedMotion);
    hall.update(dt, this.time, { camera: this.camera, player: pos });
  }
  private lastPrompt = '';

  /** Draw the current state. frameSeconds is the real time since the last draw, for the fps readout. */
  render(frameSeconds: number): void {
    const { engine, hall } = this.d;
    engine.resize(this.quality, this.camera);
    engine.renderer.toneMappingExposure = hall.exposure;
    engine.render(hall.scene, this.camera, this.quality.bloom ? hall.bloom : null);
    this.fpsAcc += frameSeconds;
    this.fpsN += 1;
    if (this.fpsAcc >= 0.5) {
      this.events.emit('perf', { ...engine.info(), fps: Math.round(this.fpsN / this.fpsAcc), quality: this.quality.name });
      this.fpsAcc = 0;
      this.fpsN = 0;
    }
  }
}
