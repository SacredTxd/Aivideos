// The game: one loop, one mode at a time. It owns the player, the characters, the station rings and the rules,
// and tells the interface what changed through events. It draws no HTML itself (see src/ui).
import * as THREE from 'three';
import { Emitter } from '../core/events';
import type { Input } from '../core/input';
import { clamp, damp, lerpAngle } from '../core/math';
import { PICTURES, aboutToDraw, tendPainted } from '../core/painted';
import { QUALITY } from '../core/quality';
import { Sharpness } from '../core/sharpness';
import type { Engine, FrameInfo } from '../core/renderer';
import type { CameraShot, Ctx, Errand, HallId, Host, Interactable, NpcSpot, Quality, QualityName, World } from '../core/types';
import type { MeshBVH } from 'three-mesh-bvh';
import { BEDTIME, Clock, EARLY, LAST_CALL, LATE } from '../game/clock';
import { MINIGAMES, QUESTS, type MiniGame } from '../game/data';
import { currentStep, questStatus } from '../game/quests';
import { loadFilm } from '../films';
import { openSound, Projector } from '../films/projector';
import type { FilmId, FilmView } from '../films/types';
import { closedNote, closedTag, completeStation, recordScore, report, talk, type Reward } from '../game/rules';
import { MINI_SIMS } from '../minigames';
import type { MiniGameSim, MiniMode, Points } from '../minigames/types';
import { voice } from '../ui/sound';
import { placeOf } from '../world/campus/order';
import { shutOff } from '../world/sight';
import type { Avatar, AvatarModule, Look, NpcLook } from '../player/avatarTypes';
import { DEFAULT_LOOK } from '../player/avatarTypes';
import { Player } from '../player/controller';
import type { ProgressStore, SaveData } from '../progress/store';
import { StationRings } from '../stations/ring';
import { SIMS } from '../stations/sims';
import type { SimContext, StationSim } from '../stations/sims/types';
import { markCheck, type Station } from '../stations/types';
import { Runner } from './runner';

export type Mode = 'explore' | 'dialogue' | 'station' | 'minigame' | 'film' | 'menu';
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

/** A mini-game in progress: the start card, the game against the clock, then the result. */
export interface MiniRun {
  game: MiniGame;
  phase: 'intro' | 'play' | 'result';
  sim: MiniGameSim;
  /** the final score; 0 until the game ends */
  score: number;
  /** the personal best before this game */
  before: number;
  /** what the score earned; filled in at the result */
  rewards: Reward[];
  /** what the points were for, in a game that says so; filled in at the result */
  points?: Points[];
  /** how it is played, in a game that can use the camera */
  how?: MiniMode;
}

/** A film in the dome theatre, from sitting down to getting up. */
export interface FilmRun {
  id: FilmId;
  view: FilmView;
  playing: boolean;
  /** seconds into the film, and how long it is */
  time: number;
  seconds: number;
  /** what the narrator is saying, for the subtitles */
  caption: string;
  /** the device refused to start the sound by itself: the film waits for a press on Play */
  waits: boolean;
}

export interface Prompt {
  id: string;
  kind: Interactable['kind'];
  text: string;
  /** for a station: its number, name and whether it is done, to show beside the prompt */
  station?: { number: number; title: string; done: boolean; closed: boolean };
}

/** The student has walked into a part of the museum. */
export interface Arrival {
  id: string;
  name: string;
  /** true the first time this student has ever been there; false when they come back */
  first: boolean;
  /** how many stations it has */
  stations: number;
  /** every part with a way in, in order, and those this student has been to */
  places: string[];
  seen: string[];
}

export interface PerfInfo extends FrameInfo {
  fps: number;
  quality: QualityName;
  /** pixels drawn for each CSS pixel */
  sharpness: number;
}

/** A place in the world that the interface can hang a name tag on. */
export interface LabelAnchor {
  id: string;
  kind: 'npc' | 'herb' | 'hall' | 'station' | 'game' | 'board';
  /** the part of the museum it is in; its tag hides with that part */
  hall?: HallId;
  title: string;
  sub?: string;
  /** world position the tag hangs from */
  position: THREE.Vector3;
  /** how close the player must be to see it, in metres */
  range: number;
  visible(): boolean;
}

export interface GameEvents extends Record<string, unknown> {
  mode: Mode;
  prompt: Prompt | null;
  rewards: Reward[];
  dialogue: DialogueState | null;
  station: StationRun | null;
  /** sent every frame while a mini-game is being played, and at each change of phase */
  minigame: MiniRun | null;
  /** the player used something in the world that opens part of the interface: a panel by its id, or a page of src/pages by its file name */
  use: string;
  save: SaveData;
  quality: Quality;
  perf: PerfInfo;
  /** a short note to show, e.g. the name of a herb; `seconds` for one that takes longer than three seconds to read */
  note: { title: string; text: string; seconds?: number };
  /** the student has come into a part of the museum from another one */
  arrive: Arrival;
  /** the clock has moved on by a minute, or the night stations have opened or closed */
  clock: Clock;
  /** the screen goes dark behind these words, or clears again (null) */
  dark: { title: string; text: string } | null;
  /** the student is being taken somewhere: whatever is open on the screen closes */
  taken: null;
  /** a figure the hall wants kept on screen, e.g. the depth, or null when there is none */
  gauge: { label: string; value: string } | null;
  /** sent every frame while a film is on; null when it is over or the student leaves */
  film: FilmRun | null;
  /** true when the student starts to swim, false when they are back on land: the interface shows the rise and sink buttons */
  swim: boolean;
  /** a short sound asked for by a hall or an experiment */
  sound: string;
  /** after each drawn frame: the real seconds since the last one */
  frame: number;
}

export interface GameDeps {
  canvas: HTMLCanvasElement;
  engine: Engine;
  input: Input;
  store: ProgressStore;
  /** the whole museum */
  hall: World;
  avatars: AvatarModule;
  stations: Station[];
  ctx: Ctx;
  /** the time on the clock to start at, in minutes since midnight (tests and screenshots) */
  startAt?: number;
  /** draw as finely as a preset begins with, whatever the frame rate (tests and screenshots) */
  steady?: boolean;
}

interface Npc {
  spot: NpcSpot;
  avatar: Avatar;
  yaw: number;
  marker: THREE.Sprite;
  /** holds the character and the marker */
  group: THREE.Group;
  /** the tag over their head, which goes with them */
  tag: LabelAnchor;
  /** set while they are away from their place on an errand */
  runner: Runner | null;
}

/** the second line of the tag over the way into a part the student has been to */
const VISITED = 'Visited';
/** in place of the start button at a night station by day */
const OPENS = 'Opens at 7 pm';
/** seconds that the ring of a station shines in gold after a closed game has sent the student to it */
const CALLED = 60;
/** how long the dark takes to come, how long it stays, in seconds */
const DARK = { come: 1, stay: 2.4 };
/** the glow round the bright parts of a film */
const FILM_BLOOM = { strength: 0.62, threshold: 0.85 };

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
  private readonly seatScale = new THREE.Vector3();
  private swimming = false;
  mode: Mode = 'explore';
  dialogue: DialogueState | null = null;
  run: StationRun | null = null;
  mini: MiniRun | null = null;
  film: FilmRun | null = null;
  private projector: Projector | null = null;
  /** what the hall wants to do once the student gets up: `seen` says whether the film ran to its end */
  private filmDone: ((seen: boolean) => void) | null = null;
  private filmBegun = false;
  /** the view the student chose last */
  private filmView: FilmView = 'dome';
  quality: Quality;
  private readonly sharpness: Sharpness;
  /** seconds of game time since the start */
  time = 0;
  /** places the interface can label: characters, found herbs, gateways and stations */
  readonly anchors: LabelAnchor[] = [];
  /** height in CSS pixels of the name tags the interface draws over characters; quest markers float clear of them */
  tagClearance = 0;

  private avatar: Avatar;
  private npcs: Npc[] = [];
  private inView = new THREE.Frustum();
  private viewMatrix = new THREE.Matrix4();
  private npcSphere = new THREE.Sphere(new THREE.Vector3(), 3);
  private rings: StationRings;
  private ringed: { id: string; position: readonly [number, number, number]; hall: HallId }[];
  private interactables: Interactable[] = [];
  private nearest: Interactable | null = null;
  private visited = new Set<string>();
  /** the last part of the museum the student was welcomed to */
  private lastPlace = '';
  private pendingRewards: Reward[] = [];
  private markerTex = { offer: markerTexture('!', '#f5b800'), collect: markerTexture('?', '#3ddc84') };
  private fpsAcc = 0;
  private fpsN = 0;
  private readonly tmp = new THREE.Vector3();
  private readonly ray = new THREE.Ray();
  /** herbs whose names the player has uncovered */
  private found = new Set<string>();
  /** while a station starts: the player steps into the ring and turns to the experiment */
  private settle: { t: number; at: THREE.Vector3; face: THREE.Vector3; done: boolean } | null = null;
  private shotAspect = 0;
  /** sideways and upward slide of the picture, in CSS pixels: where it is and where it is heading */
  private shift = { x: 0, y: 0, tx: 0, ty: 0, zoom: 1, tzoom: 1, moved: false };
  /** who the player is turning to face during a chat */
  private chatWith: Npc | null = null;
  /** a hall is holding the student still for a ride */
  private held = false;
  private lastGauge = '';
  readonly clock: Clock;
  /** the last whole minute told to the interface */
  private lastMinute = -1;
  private wasNight = false;
  /** what the student has already been reminded of today */
  private reminded = { bed: false, last: false };
  /** the screen is dark: what happens meanwhile, once it is */
  private dark: { t: number; then: (() => void) | null; wait?: () => boolean } | null = null;

  constructor(private d: GameDeps) {
    const { hall, store, avatars } = d;
    this.quality = d.ctx.quality;
    this.sharpness = new Sharpness(d.steady);
    this.clock = new Clock(d.startAt);
    hall.setTime?.(this.clock.minutes);
    this.player = new Player(hall.collision, this.camera);
    this.player.teleport(hall.spawn.x, hall.spawn.z, hall.spawn.yaw);

    this.avatar = avatars.createAvatar(store.data.look ?? DEFAULT_LOOK);
    hall.dynamic.add(this.avatar.object);

    // characters, each with a marker that shows when they have a quest to give (!) or collect (?)
    hall.npcs.forEach((spot, i) => {
      const look: NpcLook = spot.look ?? avatars.NPC_LOOKS?.[spot.id] ?? { ...DEFAULT_LOOK, skin: (i * 2 + 1) % 5, topColour: i + 1 };
      const avatar = avatars.createAvatar(look);
      avatar.object.position.copy(spot.position);
      avatar.object.rotation.y = spot.yaw;
      const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.markerTex.offer, depthWrite: false, transparent: true }));
      marker.scale.setScalar(0.42);
      marker.position.copy(spot.position).setY(spot.position.y + avatar.height + 0.45);
      // the character and the marker share a group, so both can be left out of the picture from far away
      const group = new THREE.Group();
      group.add(avatar.object, marker);
      hall.layer(spot.hall ?? 'campus').add(group);
      const tag: LabelAnchor = { id: spot.id, kind: 'npc', hall: spot.hall ?? 'campus', title: spot.name, sub: spot.role, position: spot.position.clone().setY(spot.position.y + avatar.height + 0.1), range: 9, visible: () => this.shown(spot.hall ?? 'campus') };
      this.anchors.push(tag);
      const npc: Npc = { spot, avatar, yaw: spot.yaw, marker, group, tag, runner: null };
      this.npcs.push(npc);
      this.interactables.push({ id: spot.id, kind: 'talk', position: spot.position, radius: 2.6, prompt: `Talk to ${spot.name}`, enabled: () => !npc.runner, onInteract: () => this.talk(spot.id) });
    });

    // a film waits for a student who has turned to another page
    document.addEventListener('visibilitychange', () => document.hidden && this.pauseFilm(true));

    // the rings of the stations, and of the mini-games whose stand has one
    this.ringed = [
      ...this.stations.map((s) => ({ id: s.id, position: s.position, hall: s.hall })),
      ...hall.minigames.flatMap((m) => {
        const hallOf = d.stations.find((s) => s.id === MINIGAMES.find((g) => g.id === m.id)?.requires)?.hall;
        return m.ring && hallOf ? [{ id: `game:${m.id}`, position: m.ring, hall: hallOf }] : [];
      }),
    ];
    this.rings = new StationRings(this.ringed);
    hall.dynamic.add(this.rings.object);
    for (const s of this.stations) {
      this.rings.get(s.id)?.setComplete(!!store.data.stamps[s.id]);
      this.interactables.push({
        id: s.id,
        kind: 'station',
        position: new THREE.Vector3(...s.position),
        radius: 2,
        prompt: this.stationPrompt(s),
        onInteract: () => this.beginStation(s.id),
      });
      this.anchors.push({ id: s.id, kind: 'station', hall: s.hall, title: s.title, sub: this.stationSub(s), position: new THREE.Vector3(s.position[0], s.position[1] + 2.1, s.position[2]), range: 11, visible: () => this.shown(s.hall) });
    }

    // herbs to find and gateways to visit
    this.readFound();
    for (const h of hall.finds) {
      this.interactables.push({
        id: h.id,
        kind: 'find',
        position: h.position,
        radius: 2.3,
        prompt: this.found.has(h.id) ? `Look again: ${h.name}` : 'Take a close look',
        onInteract: () => this.find(h.id, h.name),
      });
      this.anchors.push({ id: h.id, kind: 'herb', title: h.name, position: h.position.clone().setY(h.position.y + 1.35), range: 10, visible: () => this.found.has(h.id) });
    }
    // the way into each hall: walking there counts for the grand tour
    for (const g of hall.visits) {
      for (const [i, position] of [g.position, ...(g.alsoFrom ?? [])].entries())
        this.interactables.push({ id: i ? `${g.id}@${i}` : g.id, kind: 'visit', position, radius: 5, prompt: g.name, auto: true, onInteract: () => this.visit(g.id, g.name) });
      this.anchors.push({ id: g.id, kind: 'hall', title: g.name, sub: store.data.halls.includes(g.id) ? VISITED : undefined, position: g.nameAt ?? g.position.clone().setY(3.4), range: 26, visible: () => true });
    }
    // lifts, hatches and other things the halls let the student use
    this.interactables.push(...hall.interactables);

    // mini-games: a challenge post beside each experiment, open once its station is stamped
    for (const m of hall.minigames) {
      const def = MINIGAMES.find((g) => g.id === m.id);
      if (!def || !(MINI_SIMS[m.id] || def.page)) continue;
      this.interactables.push({ id: `game:${m.id}`, kind: 'game', position: m.ring ? new THREE.Vector3(...m.ring) : m.position, radius: 2, prompt: def.prompt ?? `Play ${def.title}`, onInteract: () => this.beginMini(m.id) });
      this.anchors.push({ id: `game:${m.id}`, kind: 'game', title: def.title, sub: '', position: m.position.clone().setY(2.3), range: 11, visible: () => true });
    }
    if (hall.leaderboard) {
      this.interactables.push({ id: 'leaderboard', kind: 'use', position: hall.leaderboard, radius: 2.4, prompt: 'Look at the leaderboard', onInteract: () => this.events.emit('use', 'boards') });
      this.anchors.push({ id: 'leaderboard', kind: 'board', title: 'Leaderboard', position: hall.leaderboard.clone().setY(2.7), range: 12, visible: () => true });
    }
    this.refreshGames();
    this.refreshHours();

    hall.attach(this.host());
    d.input.on('interact', () => this.interact());
    d.input.on('jump', () => (this.mode === 'explore' || this.onFoot) && !this.dark && this.player.jump());
    // a game played on foot works some of its controls with the arrow keys (the balloon's burner, the lines of the parachute):
    // those keys are the game's while it is played, and do not turn the view as well
    d.input.taken = (code) => this.mini?.phase === 'play' && this.mini.sim.hud().controls.some((c) => !!c.keys?.includes(code));
    this.applySettings();
    this.refreshMarkers();
  }

  /** Stations that have an exhibit in this world. A station whose exhibit is not built yet is left out. */
  get stations(): Station[] {
    return this.d.stations.filter((s) => s.id in this.d.hall.rigs);
  }

  /** True while a part of the museum is being drawn (the inside of a hall is hidden from far away). */
  private shown(hall: HallId): boolean {
    const layer = this.d.hall.layer(hall);
    return layer.visible && (layer.parent?.visible ?? true);
  }

  /** What the button at a station says. */
  private stationPrompt(s: Station): string {
    if (!this.clock.open(s.hours)) return OPENS;
    return this.d.store.data.stamps[s.id] ? 'Do the station again' : 'Start the station';
  }
  private stationSub(s: Station): string {
    if (!this.clock.open(s.hours)) return OPENS;
    return this.d.store.data.stamps[s.id] ? 'Station complete' : 'Station';
  }
  /** A station's ring, button and tag, after its stamp or the time of day has changed. */
  private refreshStation(s: Station): void {
    const ring = this.rings.get(s.id);
    ring?.setComplete(!!this.d.store.data.stamps[s.id]);
    ring?.setOpen(this.clock.open(s.hours));
    const it = this.interactables.find((x) => x.id === s.id);
    if (it) it.prompt = this.stationPrompt(s);
    const tag = this.anchors.find((a) => a.id === s.id);
    if (tag) tag.sub = this.stationSub(s);
  }
  /** The night stations open in the evening and close in the morning. */
  private refreshHours(): void {
    for (const s of this.stations) if (s.hours) this.refreshStation(s);
  }

  /** What the halls may ask of the game. */
  private host(): Host {
    return {
      player: this.player,
      camera: this.camera,
      exploring: () => this.mode === 'explore',
      hold: (on) => {
        this.held = on;
        if (this.mode === 'explore') this.player.frozen = on;
        if (on) this.player.walkTo(null);
      },
      setShot: (shot) => this.player.setShot(shot),
      wear: (bone, object) => {
        const at = this.avatar.object.getObjectByName(bone);
        if (at) at.add(object);
        else if (bone === 'handL' || bone === 'handR') this.avatar.object.add(object);
        else {
          // a stand-in character has no bones: hang it at about the right height instead
          object.position.y += bone === 'head' ? 1.42 : 1.16;
          this.avatar.object.add(object);
        }
      },
      note: (title, text) => this.events.emit('note', { title, text }),
      clock: () => ({ day: this.clock.day, minutes: this.clock.minutes, night: this.clock.night, bedtime: this.clock.bedtime }),
      open: (page) => this.events.emit('use', page),
      sleep: () => this.sleep(),
      respawn: () => this.respawn(),
      play: (id) => this.beginMini(id),
      aside: (id) => this.stepAside(id),
      fetch: (errand) => this.fetch(errand),
      film: {
        show: (id, at) => this.showFilm(id, at),
        now: () => (this.film && this.projector ? { view: this.film.view, glow: this.projector.reel.glow, light: this.projector.reel.light, backdrop: this.projector.backdrop } : null),
      },
      passTime: (minutes) => this.clock.pass(minutes),
      stamped: (id) => !!this.d.store.data.stamps[id],
      badges: () => this.d.store.data.badges,
      did: (id) => {
        // (a hall may say so on every frame while the student stands there: only news is written down and sent)
        const { store } = this.d;
        const known = store.data.seen.length;
        const news = report(store.data, { kind: 'visit', id });
        if (news.length) this.give(news);
        else if (store.data.seen.length > known) store.save();
      },
      sound: (name) => this.events.emit('sound', name),
      voice,
    };
  }

  /** What an experiment or a mini-game needs from the app. */
  private simContext(station: Station): SimContext {
    const { hall } = this.d;
    return {
      world: hall,
      station,
      rig: hall.rigs[station.id],
      shot: hall.shots[station.id],
      camera: this.camera,
      canvas: this.d.canvas,
      input: this.d.input,
      reducedMotion: this.reducedMotion,
      sound: (name) => this.events.emit('sound', name),
      voice,
      done: () => this.run?.sim?.solved ?? false,
    };
  }

  /** Herbs found in an earlier visit keep their names. */
  private readFound(): void {
    this.found.clear();
    for (const q of QUESTS) {
      const sv = this.d.store.data.quests[q.id];
      if (!sv) continue;
      q.steps.forEach((step, i) => {
        if (step.kind !== 'find') return;
        const past = sv.status === 'done' || sv.step > i;
        for (const t of past ? step.targets : sv.step === i ? sv.got : []) this.found.add(t);
      });
    }
  }

  /** Each challenge post says whether its game is open yet. */
  private refreshGames(): void {
    for (const def of MINIGAMES) {
      const tag = this.anchors.find((a) => a.id === `game:${def.id}`);
      const station = this.d.stations.find((s) => s.id === def.requires);
      if (tag) tag.sub = def.open || this.d.store.data.stamps[def.requires] ? 'Mini-game' : station ? closedTag(station) : 'Not open yet';
      this.rings.get(`game:${def.id}`)?.setComplete(!!this.d.store.data.scores[def.id]);
    }
  }

  /**
   * The progress in the store has been replaced (a sign-in, a sign-out, or progress arriving from another
   * device): bring the world into line with it.
   */
  reloadProgress(): void {
    const { store, hall } = this.d;
    const save = store.data;
    this.avatar.setLook(save.look ?? DEFAULT_LOOK);
    for (const s of this.stations) this.refreshStation(s);
    this.readFound();
    for (const h of hall.finds) {
      const it = this.interactables.find((x) => x.id === h.id);
      if (it) it.prompt = this.found.has(h.id) ? `Look again: ${h.name}` : 'Take a close look';
    }
    this.visited.clear();
    for (const a of this.anchors) if (a.kind === 'hall') a.sub = save.halls.includes(a.id) ? VISITED : undefined;
    this.refreshMarkers();
    this.refreshGames();
    this.events.emit('save', save);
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

  get canvas(): HTMLCanvasElement {
    return this.d.canvas;
  }

  /**
   * Where a world position falls on the canvas, in CSS pixels from its top-left corner.
   * Returns false when the point is behind the camera.
   */
  toScreen(world: THREE.Vector3, out: { x: number; y: number }): boolean {
    const v = this.tmp.copy(world).project(this.camera);
    out.x = (v.x * 0.5 + 0.5) * this.d.canvas.clientWidth;
    out.y = (-v.y * 0.5 + 0.5) * this.d.canvas.clientHeight;
    return v.z < 1 && v.z > -1;
  }

  /**
   * Can a name that floats at a place be seen from the camera, or does a building or a wall stand before it? Three
   * lines are tried, to the middle and the two ends of the name, which is w by h CSS pixels and stands on its place.
   * A closed building may not cover any of it. Of other things in the way (a wall, an exhibit) two lines must meet
   * one, so that a lamp post does not make a name blink.
   */
  inSight(world: THREE.Vector3, w: number, h: number): boolean {
    const eye = this.camera.getWorldPosition(this.sightEye);
    const metres = (eye.distanceTo(world) * 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / Math.max(1, this.d.canvas.clientHeight);
    const e = this.camera.matrixWorld.elements;
    const bvh = (this.d.hall.collision.geometry as THREE.BufferGeometry & { boundsTree?: MeshBVH }).boundsTree;
    let met = 0;
    for (const side of [0, -1, 1]) {
      const at = this.sightAt.set(e[0], e[1], e[2]).multiplyScalar((side * w * metres) / 2).add(world);
      at.y += (h * metres) / 2;
      if (shutOff(this.d.hall.solids ?? [], eye, at)) return false;
      this.ray.origin.copy(eye);
      this.ray.direction.copy(at).sub(eye);
      // (the last bit of the way is left out: names stand close to boards, posts and doorways of their own)
      const len = this.ray.direction.length() - (side ? 1.2 : 0.5);
      this.ray.direction.normalize();
      const hit = len > 0.3 ? bvh?.raycastFirst(this.ray, THREE.DoubleSide) : null;
      if (hit && hit.distance < len && ++met > 1) return false;
    }
    return true;
  }
  private readonly sightEye = new THREE.Vector3();
  private readonly sightAt = new THREE.Vector3();

  /**
   * Slide the whole picture left by x and up by y CSS pixels, so the thing the camera looks at sits in the
   * middle of the screen area that panels leave free. (0, 0) puts it back. A zoom under 1 shows more round it,
   * where that area is narrow; one over 1 looks closer. It glides there, or is there at once (`now`) under a moving finger.
   */
  setViewShift(x: number, y: number, zoom = 1, now = false): void {
    const sh = this.shift;
    sh.tzoom = zoom;
    sh.tx = Math.round(x);
    sh.ty = Math.round(y);
    if (now) Object.assign(sh, { x: sh.tx, y: sh.ty, zoom, moved: true });
  }

  /** true once the picture has finished sliding */
  get viewSettled(): boolean {
    const sh = this.shift;
    return !sh.moved && sh.x === sh.tx && sh.y === sh.ty && sh.zoom === sh.tzoom;
  }

  private slideView(frameSeconds: number): void {
    const sh = this.shift;
    if (this.viewSettled && !sh.x && !sh.y && sh.zoom === 1) return;
    const k = this.reducedMotion ? 1 : 1 - Math.exp(-frameSeconds * 8);
    sh.x += (sh.tx - sh.x) * k;
    sh.y += (sh.ty - sh.y) * k;
    if (Math.abs(sh.tx - sh.x) < 0.5) sh.x = sh.tx;
    if (Math.abs(sh.ty - sh.y) < 0.5) sh.y = sh.ty;
    sh.zoom += (sh.tzoom - sh.zoom) * k;
    if (Math.abs(sh.tzoom - sh.zoom) < 0.002) sh.zoom = sh.tzoom;
    sh.moved = false;
    this.camera.zoom = sh.zoom;
    const w = this.d.canvas.clientWidth;
    const h = this.d.canvas.clientHeight;
    if (!sh.x && !sh.y) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, sh.x, sh.y, w, h);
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
    this.player.frozen = mode !== 'explore' || this.held;
    this.d.input.enabled = mode === 'explore' || mode === 'film';
    this.d.input.walks = this.d.input.explores = mode === 'explore';
    if (mode !== 'explore') this.player.walkTo(null);
    this.events.emit('mode', mode);
  }

  /** Open or close the menu (Esc). While a station or a chat is open, Esc leaves that instead. */
  toggleMenu(): void {
    if (this.mode === 'station') this.leaveStation();
    else if (this.mode === 'minigame') this.leaveMini();
    else if (this.mode === 'dialogue') this.endDialogue();
    else if (this.mode === 'film') this.leaveFilm();
    else this.setMode(this.mode === 'menu' ? 'explore' : 'menu');
  }

  /** a panel or a page lies over the picture and hides it: it is then hardly drawn, and the device has its strength for the page (see main.ts) */
  covered = false;

  /** For panels that are not the menu (passport, character designer): pause and resume exploring. */
  pause(on: boolean): void {
    if (on && this.mode === 'explore') this.setMode('menu');
    else if (!on && this.mode === 'menu') this.setMode('explore');
  }

  /* ------------------------------------------------------------------ interacting */

  interact(): void {
    if (this.mode === 'explore' && !this.dark && this.nearest && !this.nearest.auto) this.nearest.onInteract();
  }

  private give(rewards: Reward[]): void {
    this.d.store.save();
    this.refreshMarkers();
    this.events.emit('save', this.d.store.data);
    if (rewards.length) this.events.emit('rewards', rewards);
  }

  private find(id: string, name: string): void {
    const rewards = report(this.d.store.data, { kind: 'find', id });
    this.found.add(id);
    const it = this.interactables.find((x) => x.id === id);
    if (it) it.prompt = `Look again: ${name}`;
    this.events.emit('note', { title: name, text: rewards.length ? 'Found for the herb hunt.' : 'Growing in the herb garden.' });
    this.give(rewards);
  }

  private visit(id: string, name: string): void {
    const save = this.d.store.data;
    // welcomed on coming from somewhere else, not on the way out again
    if (this.lastPlace !== id) {
      this.lastPlace = id;
      const first = !save.halls.includes(id);
      if (first) save.halls.push(id);
      const tag = this.anchors.find((a) => a.kind === 'hall' && a.id === id);
      if (tag) tag.sub = VISITED;
      this.events.emit('arrive', { id, name, first, stations: this.stations.filter((s) => s.hall === id).length, places: this.d.hall.visits.map((v) => v.id), seen: [...save.halls] });
    }
    if (this.visited.has(id)) return;
    this.visited.add(id);
    this.give(report(save, { kind: 'visit', id }));
  }

  /* ------------------------------------------------------------------ talking */

  talk(characterId: string): void {
    if (this.mode !== 'explore') return;
    const r = talk(this.d.store.data, characterId);
    this.pendingRewards = r.rewards;
    this.d.store.save();
    this.say({ characterId, name: r.name, role: r.role, lines: r.lines, index: 0 });
  }

  /** Open a chat with somebody. */
  private say(chat: DialogueState): void {
    this.dialogue = chat;
    this.setMode('dialogue');
    this.chatWith = this.npcs.find((n) => n.spot.id === chat.characterId) ?? null;
    const shot = this.chatWith && this.chatShot(this.chatWith);
    if (shot) this.player.setShot(shot);
    this.events.emit('dialogue', this.dialogue);
  }

  /** A view over the player's shoulder at the character, from whichever side is clear. */
  private chatShot(npc: Npc): CameraShot | null {
    const p = this.player.position;
    const n = npc.spot.position;
    let ux = n.x - p.x;
    let uz = n.z - p.z;
    const d = Math.hypot(ux, uz);
    if (d < 0.4) return null;
    ux /= d;
    uz /= d;
    const face = new THREE.Vector3(n.x, n.y + npc.avatar.height * 0.88, n.z);
    const bvh = (this.d.hall.collision.geometry as THREE.BufferGeometry & { boundsTree?: MeshBVH }).boundsTree;
    for (const side of [1, -1]) {
      const pos = new THREE.Vector3(p.x - ux * 1.7 - uz * 0.95 * side, p.y + 1.72, p.z - uz * 1.7 + ux * 0.95 * side);
      this.ray.origin.copy(face);
      this.ray.direction.copy(pos).sub(face);
      const len = this.ray.direction.length();
      this.ray.direction.normalize();
      const hit = bvh?.raycastFirst(this.ray, THREE.DoubleSide);
      if (hit && hit.distance < len + 0.3) continue;
      // aim a little below the face, so the head sits above the dialogue box
      return { position: pos, target: new THREE.Vector3(n.x, n.y + npc.avatar.height * 0.7, n.z), fov: 46 };
    }
    return null;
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
    const errand = this.chatWith?.runner;
    this.chatWith = null;
    this.player.setShot(null);
    this.events.emit('dialogue', null);
    this.setMode('explore');
    const r = this.pendingRewards;
    this.pendingRewards = [];
    this.give(r);
    if (errand?.state === 'talk') {
      errand.leave();
      errand.errand.done?.();
    }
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
    if (!station || this.mode !== 'explore' || this.dark) return;
    // a night station by day: the clock's panel says when it opens, and lets the afternoon pass
    if (!this.clock.open(station.hours)) return void this.events.emit('use', 'clock');
    const make = SIMS[station.sim];
    const sim = make ? make(this.simContext(station)) : null;
    this.run = { station, phase: 'question', sim, checkIndex: 0, attempts: station.checks.map(() => 0), right: station.checks.map(() => false), rewards: [], repeat: !!this.d.store.data.stamps[id] };
    this.setMode('station');
    this.rings.get(id)?.setActive(true);
    if (sim) {
      const shot = sim.shot;
      this.shotAspect = this.camera.aspect;
      this.player.setShot(shot);
      // the player steps into the ring and turns to watch, so the character is clear of the view
      if (!this.waiting) this.settle = { t: 0, at: new THREE.Vector3(...station.position), face: shot.target.clone(), done: false };
      this.player.frozen = !!this.waiting;
      if (this.settle) this.player.walkTo(this.settle.at);
    }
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

  /** From a check back to the explanation, to read it again. Answers already given are kept. */
  stationBack(): void {
    if (this.run?.phase === 'check') this.setPhase('explain');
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
    this.refreshStation(r.station);
    this.refreshMarkers();
    this.refreshGames();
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
    this.settle = null;
    this.run = null;
    this.events.emit('station', null);
    this.setMode('explore');
    const m = this.waiting;
    if (!m) return;
    // back to the game that waited while the station ran
    this.waiting = null;
    this.mini = m;
    this.setMode('minigame');
    this.player.frozen = false;
    this.d.input.enabled = true;
    m.sim.pause?.(false);
    this.events.emit('minigame', m);
  }

  /** a game that waits as it is while the student does a station in the middle of it */
  private waiting: MiniRun | null = null;
  /** A station in the middle of a game (see Host.aside). */
  private stepAside(id: string): boolean {
    const m = this.mini;
    if (!m || m.phase !== 'play' || !m.sim.pause || this.waiting || this.dark) return false;
    if (!this.d.stations.some((s) => s.id === id)) return false;
    m.sim.pause(true);
    this.waiting = m;
    this.mini = null;
    this.events.emit('minigame', null);
    this.setMode('explore');
    this.beginStation(id);
    return true;
  }

  /* ------------------------------------------------------------------ mini-games */

  /** Walk up to a challenge post and start its game. The same seed gives the same rounds (tests use that). */
  beginMini(id: string, seed = Math.floor(Math.random() * 2 ** 31)): void {
    const game = MINIGAMES.find((g) => g.id === id);
    const make = MINI_SIMS[id];
    const spot = this.d.hall.minigames.find((m) => m.id === id);
    if (!game || !(make || game.page) || !spot || this.mode !== 'explore' || this.dark) return;
    const station = this.d.stations.find((s) => s.id === game.requires);
    if (!station || (!game.open && !this.d.store.data.stamps[game.requires])) {
      // which station it is, and a light on it to walk to: the post does not always stand beside it
      const open = !!station && this.clock.open(station.hours);
      if (station) this.rings.get(station.id)?.call(this.time + CALLED);
      this.events.emit('note', { title: game.title, text: station ? closedNote(station, placeOf(station.hall).name, open) : 'This game is not open yet.', seconds: station ? 8 : 3 });
      return;
    }
    if (game.page) return void this.events.emit('use', game.page);
    const sim = make(this.simContext(station), seed);
    this.mini = { game, phase: 'intro', sim, score: 0, before: this.d.store.data.scores[id] ?? 0, rewards: [] };
    this.setMode('minigame');
    this.shotAspect = this.camera.aspect;
    this.player.setShot(sim.shot);
    // the challenge post stands on the spot itself: stop a step short of it, on the side the player came from,
    // but never on the side nearest what the game looks at, so a wide screen does not show the player at its edge
    const out = spot.position.clone().sub(sim.shot.target).setY(0).normalize();
    const away = this.tmp.copy(this.player.position).sub(spot.position).setY(0);
    if (away.lengthSq() < 1e-4) away.copy(out);
    away.normalize();
    const lean = away.dot(out);
    if (lean < 0.2) away.addScaledVector(out, 0.2 - lean);
    if (away.lengthSq() < 1e-4) away.set(-out.z, 0, out.x);
    const at = spot.position.clone().addScaledVector(away.normalize(), 0.95);
    this.settle = { t: 0, at, face: sim.shot.target.clone(), done: false };
    this.player.frozen = false;
    this.player.walkTo(this.settle.at);
    this.events.emit('minigame', this.mini);
  }

  /** Take the student straight to a challenge post and open its start card, or its page at one of its parts, wherever they are. */
  returnToMini(id: string, part?: string): void {
    const spot = this.d.hall.minigames.find((m) => m.id === id);
    if (!spot || this.mode !== 'explore') return;
    this.player.teleport(spot.position.x + 1.1, spot.position.z + 0.6, 0);
    const page = MINIGAMES.find((g) => g.id === id)?.page;
    if (page && part) this.events.emit('use', `${page}#${part}`);
    else this.beginMini(id);
  }

  /** From the start card: the clock starts. */
  miniStart(how?: MiniMode): void {
    const m = this.mini;
    if (!m || m.phase !== 'intro') return;
    m.sim.start(how);
    this.mini = { ...m, phase: 'play', how };
    this.setOff(m.sim);
    this.events.emit('minigame', this.mini);
  }

  /** true while the student plays a game on their own feet (see MiniGameSim.foot) */
  get onFoot(): boolean {
    return this.mini?.phase === 'play' && !!this.mini.sim.foot;
  }
  /** A game on foot starts: the camera goes back behind the student, who stands on the starting line and can move. */
  private setOff(sim: MiniGameSim): void {
    if (!sim.foot) return;
    const { x, z, yaw } = sim.foot.from;
    this.settle = null;
    this.player.setShot(null);
    this.player.teleport(x, z, yaw);
    this.player.frozen = false;
    this.d.input.enabled = true;
    // (on a touch screen the thumb stick, unless the game carries the student)
    this.d.input.walks = !sim.foot.carried;
  }

  /** The score of a game played on a page of its own (see MiniGame.page): kept, and rewarded, like any other. */
  scorePage(id: string, score: number): { best: number; rewards: Reward[] } {
    const { store } = this.d;
    const rewards = recordScore(store.data, id, score);
    if (score > 0) rewards.push(...report(store.data, { kind: 'visit', id: `mini-${id}` }));
    this.give(rewards);
    this.refreshGames();
    return { best: store.data.scores[id] ?? 0, rewards };
  }
  /** Something done on a page that a quest may be waiting for (see Host.did). */
  didOnPage(id: string): void {
    this.give(report(this.d.store.data, { kind: 'visit', id }));
  }

  private finishMini(): void {
    const m = this.mini;
    if (!m) return;
    const score = m.sim.score;
    const points = m.sim.breakdown?.();
    m.sim.stop();
    const rewards = recordScore(this.d.store.data, m.game.id, score);
    if (score > 0) this.give(report(this.d.store.data, { kind: 'visit', id: `mini-${m.game.id}` }));
    this.d.store.save();
    if (m.sim.foot) {
      this.player.frozen = true;
      this.player.walkTo(null);
      this.d.input.enabled = this.d.input.walks = false;
    }
    this.mini = { ...m, phase: 'result', score, rewards, points };
    this.events.emit('save', this.d.store.data);
    this.events.emit('minigame', this.mini);
  }

  /** From the result: play again straight away, with new rounds. */
  miniAgain(seed = Math.floor(Math.random() * 2 ** 31)): void {
    const m = this.mini;
    const make = m && MINI_SIMS[m.game.id];
    if (!m || !make || m.phase !== 'result') return;
    const station = this.d.stations.find((s) => s.id === m.game.requires);
    if (!station) return;
    const sim = make(this.simContext(station), seed);
    if (!sim.foot) this.player.setShot(sim.shot);
    sim.start(m.how);
    this.mini = { game: m.game, how: m.how, phase: 'play', sim, score: 0, before: this.d.store.data.scores[m.game.id] ?? 0, rewards: [] };
    this.setOff(sim);
    this.events.emit('minigame', this.mini);
  }

  leaveMini(): void {
    const m = this.mini;
    if (!m) return;
    // the game itself is over and only its look back is still open: leaving that is no reason to lose the score
    if (m.phase === 'play' && m.sim.landed) return this.finishMini();
    if (m.phase !== 'result') m.sim.stop();
    this.player.setShot(null);
    this.settle = null;
    this.mini = null;
    this.events.emit('minigame', null);
    this.setMode('explore');
  }

  /* ------------------------------------------------------------------ the dome theatre */

  /**
   * Dim the lights and show a film to the student, who sits on `seat`. Time passes on the clock until the show begins.
   * `done` is called once they are up again, with whether they saw it to the end.
   */
  private showFilm(id: FilmId, at: { seat: THREE.Object3D; starts: number; title: string; text: string; done: (seen: boolean) => void }): void {
    if (this.mode !== 'explore' || this.dark || this.film) return;
    this.filmDone = at.done;
    // the screen stays dark until the film is ready
    let ready = false;
    const manual = new URLSearchParams(location.search).has('manual');
    // (a phone lets the sound start later only if it is first touched off by the tap that began all this, so before the film is here)
    const sound = manual ? null : openSound(id);
    const coming = loadFilm(id).then((film) => {
      const p = new Projector(film, { renderer: this.d.engine.renderer, quality: this.quality, reducedMotion: this.reducedMotion }, sound);
      p.view = this.filmView;
      return p;
    });
    const p = this.player;
    this.fade(at.title, at.text, () => {
      this.clock.minutes = Math.max(this.clock.minutes, at.starts);
      at.seat.getWorldPosition(p.position);
      const way = at.seat.getWorldDirection(new THREE.Vector3());
      p.facing = Math.atan2(way.x, way.z);
      p.camYaw = p.facing + Math.PI;
      p.camPitch = -0.2;
      p.kinematic = true;
      p.seat = at.seat;
      p.eyes = { height: 1.22, fov: 72 };
      this.held = true;
      void coming
        .then((projector) => {
          projector.prepare(this.quality);
          this.projector = projector;
          this.film = { id, view: projector.view, playing: false, time: 0, seconds: projector.film.seconds, caption: '', waits: false };
          this.d.hall.dynamic.add(projector.backdrop);
          this.setMode('film');
          this.filmBegun = false;
          ready = true;
        })
        .catch((e) => {
          console.error(e);
          ready = true;
          this.events.emit('note', { title: 'The film did not start', text: 'Please take your seat again.' });
          this.getUp(false);
        });
    }, () => !ready);
  }
  private get soundLevel(): number {
    const s = this.d.store.data.settings;
    return s.muted ? 0 : s.volume;
  }

  pauseFilm(on: boolean): void {
    if (!this.projector || !this.film || !this.filmBegun) return;
    if (on) this.projector.pause();
    else this.projector.play();
    this.film.playing = this.projector.playing;
    this.events.emit('film', this.film);
  }
  setFilmView(view: FilmView): void {
    this.filmView = view;
    if (!this.projector || !this.film) return;
    this.projector.view = this.film.view = view;
    this.events.emit('film', this.film);
  }
  /** forwards or back by some seconds */
  windFilm(seconds: number): void {
    this.projector?.seek(this.projector.time + seconds);
  }
  /** Get up before the end. */
  leaveFilm(): void {
    if (this.film) this.getUp(!!this.projector?.over);
  }
  private getUp(seen: boolean): void {
    if (!this.film && !this.filmDone) return;
    this.projector?.dispose();
    this.projector = null;
    this.film = null;
    this.events.emit('film', null);
    this.held = false;
    this.player.seat = null;
    this.player.kinematic = false;
    this.player.eyes = null;
    this.player.camPitch = 0.25;
    this.setMode('explore');
    this.player.frozen = !!this.dark;
    const done = this.filmDone;
    this.filmDone = null;
    done?.(seen);
  }

  /* ------------------------------------------------------------------ night and morning */

  /** The clock runs while the student walks about. It stands still in the water, on a ride and while someone is fetching them. */
  private tellTime(dt: number): void {
    const { hall } = this.d;
    const c = this.clock;
    const free = this.mode === 'explore' && !this.dark && !this.held && !this.player.seat && !this.player.swim && !this.npcs.some((n) => n.runner && n.runner.state !== 'back');
    if (free) c.tick(dt);
    hall.setTime?.(c.minutes);
    const minute = Math.floor(c.minutes);
    if (c.night !== this.wasNight) {
      this.wasNight = c.night;
      this.refreshHours();
      if (c.night) this.events.emit('note', { title: 'Evening', text: 'The night stations at the camp and the campfire on the beach are open until midnight.' });
    }
    if (minute !== this.lastMinute) {
      this.lastMinute = minute;
      this.events.emit('clock', c);
    }
    if (!free) return;
    if (c.minutes >= BEDTIME && !this.reminded.bed && hall.bed) {
      this.reminded.bed = true;
      this.events.emit('note', { title: '8 pm', text: 'The beds at the hotel are made. Be in one before midnight.' });
    }
    if (c.minutes >= LAST_CALL && !this.reminded.last && hall.bed) {
      this.reminded.last = true;
      this.events.emit('note', { title: '11 pm', text: 'One hour left before midnight. Time to walk to the hotel and find a bed.' });
      this.events.emit('sound', 'bell');
    }
    if (c.over && this.player.grounded) this.nodOff();
  }

  /** Let the afternoon pass (from the clock's panel). */
  waitForEvening(): void {
    this.clock.toEvening();
  }

  private fade(title: string, text: string, then: () => void, wait?: () => boolean): void {
    if (this.dark) return;
    this.dark = { t: 0, then, wait };
    this.player.frozen = true;
    this.player.walkTo(null);
    this.events.emit('dark', { title, text });
  }
  private wake(at: number): void {
    this.clock.wake(at);
    this.reminded = { bed: false, last: false };
    const b = this.d.hall.bed ?? this.d.hall.spawn;
    this.player.teleport(b.x, b.z, b.yaw);
  }

  /** true while the screen is dark and the student is being taken somewhere */
  get asleep(): boolean {
    return !!this.dark;
  }

  /** To bed. False, with a word about when, before the beds are open. */
  private sleep(): boolean {
    if (!this.clock.bedtime) {
      this.events.emit('note', { title: 'Not yet', text: 'The beds are for the night. They are made up from 8 pm.' });
      return false;
    }
    this.fade('Good night', `Day ${this.clock.day} at the science centre`, () => {
      this.wake(EARLY);
      this.give(report(this.d.store.data, { kind: 'visit', id: 'slept' }));
    });
    return true;
  }
  /** Midnight, and not in bed: they are found asleep on their feet and carried to the hotel. */
  private nodOff(): void {
    this.fade('You fell asleep on your feet', 'Someone from the hotel found you just after midnight and carried you in. You slept late.', () => this.wake(LATE));
  }

  /** Back to where everybody first comes in. */
  respawn(): void {
    this.events.emit('taken', null);
    if (this.waiting) {
      this.waiting.sim.stop();
      this.waiting = null;
    }
    if (this.run) this.leaveStation();
    if (this.mini) this.leaveMini();
    if (this.mini) this.leaveMini(); // (the first may only have brought its result card)
    if (this.dialogue) this.endDialogue();
    this.leaveFilm();
    this.held = false;
    this.player.seat = null;
    this.player.flight = null;
    this.player.kinematic = false;
    this.player.setShot(null);
    if (this.mode === 'explore') this.player.frozen = !!this.dark;
    const { x, z, yaw } = this.d.hall.spawn;
    this.player.teleport(x, z, yaw);
  }

  private readonly down = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  /** The height of the ground at a spot, looking down from just above a given height. */
  private floorAt(x: number, z: number, y: number): number {
    const bvh = (this.d.hall.collision.geometry as THREE.BufferGeometry & { boundsTree?: MeshBVH }).boundsTree;
    this.down.origin.set(x, y + 1, z);
    const hit = bvh?.raycastFirst(this.down, THREE.DoubleSide);
    return hit && hit.distance < 3 ? hit.point.y : y;
  }

  /** Somebody comes to the student (see Host.fetch). */
  fetch(errand: Errand): void {
    const n = this.npcs.find((x) => x.spot.id === errand.npc);
    if (!n || n.runner) return;
    n.runner = new Runner(errand, n.spot.position, n.spot.yaw, (x, z, y) => this.floorAt(x, z, y));
  }
  private runErrand(n: Npc, dt: number): void {
    const r = n.runner!;
    r.step(dt, this.player.position);
    n.yaw = r.yaw;
    n.tag.position.copy(n.spot.position).setY(n.spot.position.y + n.avatar.height + 0.1);
    n.marker.position.x = n.spot.position.x;
    n.marker.position.z = n.spot.position.z;
    n.avatar.object.position.copy(n.spot.position);
    if (r.state === 'wait' && this.mode === 'explore' && !this.dark && this.player.grounded) {
      r.state = 'talk';
      this.pendingRewards = [];
      this.say({ characterId: n.spot.id, name: n.spot.name, role: n.spot.role, lines: r.errand.lines, index: 0 });
    } else if (r.state === 'home') n.runner = null;
  }

  /* ------------------------------------------------------------------ the frame */

  /** Advance the game by dt seconds (already capped by the caller). */
  tick(dt: number): void {
    const { hall, input, ctx } = this.d;
    this.time += dt;
    ctx.time.value = this.time;
    const frame = input.frame();
    if (this.dark) {
      const k = this.dark;
      k.t += dt;
      if (k.t >= DARK.come && k.then) {
        const then = k.then;
        k.then = null;
        then();
      }
      if (k.t >= DARK.come + DARK.stay && !k.wait?.()) {
        this.dark = null;
        this.events.emit('dark', null);
        this.player.frozen = this.mode !== 'explore' || this.held;
      }
    }
    this.tellTime(dt);

    if ((this.mode === 'explore' || this.onFoot) && !this.dark && !this.player.kinematic && frame.tap) {
      const r = this.d.canvas.getBoundingClientRect();
      const p = this.player.groundAt(((frame.tap.x - r.left) / r.width) * 2 - 1, -((frame.tap.y - r.top) / r.height) * 2 + 1);
      if (p) this.player.walkTo(p, frame.tap.touch);
    }
    if (this.settle) this.settleIn(dt);
    if (this.chatWith) {
      const c = this.chatWith.spot.position;
      this.player.facing = lerpAngle(this.player.facing, Math.atan2(c.x - this.player.position.x, c.z - this.player.position.z), damp(8, dt));
    }
    const staged = this.run?.sim ?? (this.mini && this.mini.phase !== 'result' && !this.onFoot ? this.mini.sim : null);
    if (staged && this.camera.aspect !== this.shotAspect) {
      // the window changed shape: ask the station or the game for a view that still fits
      this.shotAspect = this.camera.aspect;
      this.player.setShot(staged.shot);
    }
    this.player.sprints = !this.onFoot;
    this.player.update(dt, frame);
    // keep the camera's matrices fresh for anything that casts rays before the next drawn frame
    this.camera.updateMatrixWorld();
    const pos = this.player.position;
    // a seat on an experiment's own exhibit (the seesaw): the student sits there, and their place in the ring waits for them
    const onExhibit = this.run?.sim?.seat ?? null;
    const seat = this.player.seat ?? onExhibit;
    if (seat) {
      // on a ride the character belongs to its seat: place and tilt come from it
      this.sitOn(seat);
    } else if (this.player.swim) {
      // a swimmer lies forward, turning about the middle of the body
      const tilt = this.player.swimTilt;
      const c = this.player.swim.middle;
      const f = this.player.facing;
      this.avatar.object.position.set(pos.x - c * Math.sin(tilt) * Math.sin(f), pos.y + c * (1 - Math.cos(tilt)), pos.z - c * Math.sin(tilt) * Math.cos(f));
      this.avatar.object.rotation.set(tilt, f, 0, 'YXZ');
    } else {
      this.avatar.object.position.copy(pos);
      this.avatar.object.rotation.set(0, this.player.facing, 0, 'XYZ');
    }
    // a game may have the student's own character in its picture, in a place and a pose of its own
    const me = this.mini?.sim.me?.();
    if (me) {
      this.avatar.object.position.copy(me.position);
      this.avatar.object.rotation.set(0, me.facing, 0, 'XYZ');
    }
    const afloat = !!seat || !!this.player.swim;
    this.avatar.update(dt, { speed: afloat || me ? 0 : this.player.speed, grounded: afloat || me ? true : this.player.grounded, pose: me?.pose, seated: !!seat && !this.player.flight, astride: !!onExhibit && !this.player.seat, flight: this.player.flight, armsUp: this.player.armsUp, swim: this.player.swim ? this.player.swimKick : undefined });
    if (!!this.player.swim !== this.swimming) {
      this.swimming = !this.swimming;
      this.events.emit('swim', this.swimming);
    }
    // at an experiment the student's character steps out of sight when it would stand between the camera and the exhibit
    // during an experiment the student's own character must not stand in the picture: it is left out when it
    // is close under the camera, or anywhere on the line of sight from the camera to what the shot looks at
    let inTheWay = false;
    if (staged && !me && !onExhibit) {
      const cam = this.camera.position;
      const near = Math.hypot(cam.x - pos.x, cam.z - pos.z) < 3 && cam.y - pos.y < 3.2;
      const tx = staged.shot.target.x - cam.x;
      const tz = staged.shot.target.z - cam.z;
      const len2 = tx * tx + tz * tz;
      const along = len2 > 0 ? ((pos.x - cam.x) * tx + (pos.z - cam.z) * tz) / len2 : 0;
      const off = Math.hypot(pos.x - (cam.x + tx * along), pos.z - (cam.z + tz * along));
      inTheWay = near || (along > 0 && along < 1.05 && off < 0.9);
    }
    this.avatar.object.visible = !inTheWay && !this.player.behindEyes;

    // characters turn to face a nearby player. One that is far off or out of the picture is neither drawn nor
    // moved (a character is never culled by the renderer itself, because it moves away from its resting shape;
    // the sphere is wide enough to take in its shadow, where shadows are drawn)
    this.camera.updateMatrixWorld();
    this.inView.setFromProjectionMatrix(this.viewMatrix.copy(this.camera.matrixWorld).invert().premultiply(this.camera.projectionMatrix));
    const npcReach = this.quality.name === 'low' ? 20 : 70;
    this.npcSphere.radius = this.quality.shadows ? 3 : 1.3;
    for (const n of this.npcs) {
      if (n.runner) this.runErrand(n, dt);
      const dx = pos.x - n.spot.position.x;
      const dz = pos.z - n.spot.position.z;
      this.npcSphere.center.copy(n.spot.position).setY(n.spot.position.y + 0.9);
      n.group.visible = dx * dx + dz * dz < npcReach * npcReach && this.inView.intersectsSphere(this.npcSphere);
      if (!n.group.visible) continue;
      // someone busy with a movement stops only for a player who has come right up to them, and never during a mini-game
      const pose = this.dialogue?.characterId !== n.spot.id && (this.mode === 'minigame' || dx * dx + dz * dz > 9) ? (n.spot.pose?.() ?? null) : null;
      const near = !pose && dx * dx + dz * dz < 25;
      const striding = n.runner?.speed ?? 0;
      if (!n.runner || n.runner.state === 'talk') n.yaw = lerpAngle(n.yaw, near ? Math.atan2(dx, dz) : n.spot.yaw, damp(4, dt));
      n.avatar.object.rotation.y = n.yaw;
      const speaking = this.dialogue?.characterId === n.spot.id;
      n.avatar.update(dt, { speed: striding, grounded: true, talking: speaking, waving: !striding && near && !speaking && n.marker.visible && this.mode === 'explore', pose, distant: dx * dx + dz * dz > 26 * 26 });
      // the marker sits above the head, or above the name tag when one is showing
      let up = 0.45;
      if (this.tagClearance && this.mode === 'explore') {
        const perPx = (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / Math.max(1, this.d.canvas.clientHeight);
        const showing = Math.min(1, Math.max(0, (9 - Math.sqrt(dx * dx + dz * dz)) / 2.25));
        up = Math.max(up, 0.1 + this.camera.position.distanceTo(n.marker.position) * perPx * this.tagClearance * showing + 0.27);
      }
      n.marker.position.y = n.spot.position.y + n.avatar.height + up + (this.reducedMotion ? 0 : Math.sin(this.time * 2.4) * 0.05);
      // no marker over someone who is already talking to you, nor over anyone while a mini-game is being played;
      // and one that hangs right in front of the camera would fill the picture, so it thins out
      const close = clamp((this.camera.position.distanceTo(n.marker.position) - 2) / 1.2, 0, 1);
      (n.marker.material as THREE.SpriteMaterial).opacity = speaking || this.mode === 'minigame' ? 0 : close;
    }

    if (this.run?.phase === 'try') {
      this.run.sim?.update(dt);
      // the exhibit has just moved: so has anyone sitting on it
      if (this.run.sim?.seat) {
        this.sitOn(this.run.sim.seat);
        this.player.trackShot();
        this.camera.updateMatrixWorld();
      }
      // the readout changes as the student works, so tell the interface every frame while the experiment runs
      this.events.emit('station', this.run);
    }

    if (this.mini?.phase === 'play') {
      const { sim } = this.mini;
      sim.foot?.at(pos);
      const from = this.carriedFrom.copy(pos);
      sim.update(dt);
      if (sim.foot?.carried && this.player.kinematic) {
        // the game has just moved the student: the character and the camera come along in the same instant
        if (this.player.seat) this.sitOn(this.player.seat);
        this.camera.position.add(from.subVectors(pos, from));
        this.camera.updateMatrixWorld();
      }
      if (this.mini.sim.over) this.finishMini();
      // the clock and the score change all the time, so tell the interface every frame while the game runs
      else this.events.emit('minigame', this.mini);
    }

    if (this.film && this.projector) {
      // the film begins as the dark lifts
      if (!this.filmBegun && !this.dark) {
        this.filmBegun = true;
        this.pauseFilm(false);
      }
      this.projector.setSound({ level: this.soundLevel });
      this.projector.tick(dt);
      this.film.time = this.projector.time;
      this.film.caption = this.projector.caption?.text ?? '';
      this.film.playing = this.projector.playing;
      this.film.waits = this.projector.refused;
      this.events.emit('film', this.film);
      if (this.projector.over && !this.dark) this.fade('The end', 'The lights come up. The doors are behind you.', () => this.getUp(true));
    }

    // nearest thing to interact with
    let best: Interactable | null = null;
    let bestD = Infinity;
    if (this.mode === 'explore' && !this.dark)
      for (const it of this.interactables) {
        if (it.enabled && !it.enabled()) continue;
        // things on another floor are out of reach
        if (Math.abs(it.position.y - pos.y) > 2.4) continue;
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
      const s = best?.kind === 'station' ? this.stations.find((x) => x.id === best.id) : undefined;
      this.events.emit('prompt', best ? { id: best.id, kind: best.kind, text: best.prompt, station: s && { number: s.number, title: s.title, done: !!this.d.store.data.stamps[s.id], closed: !this.clock.open(s.hours) } } : null);
    }

    // a game with the student's own character in its picture, or one that carries them off, has the scene to itself: no rings shine through it
    const alone = me || (this.mini?.phase === 'play' && this.mini.sim.foot?.carried);
    const eye = this.camera.position;
    this.rings.update(this.time, this.reducedMotion, (i) => {
      const s = this.ringed[i];
      const [x, , z] = s.position;
      return { distance: alone || !this.shown(s.hall) ? Infinity : Math.hypot(x - pos.x, z - pos.z), eye: Math.hypot(x - eye.x, z - eye.z) };
    });
    hall.update(dt, this.time, { camera: this.camera, player: pos, fixed: this.player.inShot });
    const g = hall.gauge();
    const key = g ? `${g.label}|${g.value}` : '';
    if (key !== this.lastGauge) {
      this.lastGauge = key;
      this.events.emit('gauge', g);
    }
  }
  private lastPrompt = '';

  /** Put the student's character on a seat, at the seat's own tilt. */
  private readonly carriedFrom = new THREE.Vector3();
  private sitOn(seat: THREE.Object3D): void {
    seat.updateWorldMatrix(true, false);
    seat.matrixWorld.decompose(this.avatar.object.position, this.avatar.object.quaternion, this.seatScale);
  }

  /** While a station starts: walk into the ring, stop, and turn to face the experiment. */
  private settleIn(dt: number): void {
    const s = this.settle!;
    const p = this.player;
    s.t += dt;
    if (!s.done) {
      const d = Math.hypot(s.at.x - p.position.x, s.at.z - p.position.z);
      if (d < 0.22 || s.t > 1.8) {
        s.done = true;
        p.frozen = true;
        p.walkTo(null);
      }
      return;
    }
    p.facing = lerpAngle(p.facing, Math.atan2(s.face.x - p.position.x, s.face.z - p.position.z), damp(9, dt));
  }

  /** Draw the current state. frameSeconds is the real time since the last draw, for the fps readout. */
  render(frameSeconds: number): void {
    const { engine, hall, canvas } = this.d;
    const fine = this.sharpness.ratio(this.quality.name, window.devicePixelRatio || 1, canvas.clientWidth * canvas.clientHeight, this.mode === 'station');
    engine.resize(this.quality, this.camera, fine);
    this.slideView(frameSeconds);
    aboutToDraw(this.player.position);
    const show = this.projector;
    if (show && this.film) {
      const flat = this.film.view === 'flat';
      engine.renderer.toneMappingExposure = flat ? 1 : hall.exposure;
      engine.render(flat ? show.flat : hall.scene, this.camera, this.quality.bloom ? FILM_BLOOM : null, (r) => show.draw(r, this.camera, this.quality));
    } else {
      engine.renderer.toneMappingExposure = hall.exposure;
      engine.render(hall.scene, this.camera, this.quality.bloom ? hall.bloom : null);
    }
    tendPainted(this.player.position, engine.renderer, PICTURES[this.quality.name], frameSeconds);
    if (!this.covered) this.sharpness.sample(frameSeconds);
    this.fpsAcc += frameSeconds;
    this.fpsN += 1;
    if (this.fpsAcc >= 0.5) {
      this.events.emit('perf', { ...engine.info(), fps: Math.round(this.fpsN / this.fpsAcc), quality: this.quality.name, sharpness: fine });
      this.fpsAcc = 0;
      this.fpsN = 0;
    }
    this.events.emit('frame', frameSeconds);
  }
}
