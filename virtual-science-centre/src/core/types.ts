import type { BodyPose } from '../pose/body';
import type * as THREE from 'three';
import type { NpcLook } from '../player/avatarTypes';
import type { FilmId, FilmView } from '../films/types';

export type QualityName = 'low' | 'medium' | 'high';

export interface Quality {
  name: QualityName;
  /** MSAA samples on the HDR render target */
  msaa: number;
  bloom: boolean;
  shadows: boolean;
  shadowSize: number;
  /** 0..1 scale for grass blades, leaves and particles */
  density: number;
}

/** Shared services handed to every world builder. */
export interface Ctx {
  renderer: THREE.WebGLRenderer;
  /** shader clock in seconds, shared by every animated material */
  time: { value: number };
  /** wind for vegetation shaders: xz = direction, y = strength 0..1 */
  wind: { value: THREE.Vector3 };
  quality: Quality;
  reducedMotion: boolean;
  /** capture a scene's sky and lights into a prefiltered environment map */
  envFromScene(scene: THREE.Scene, at: THREE.Vector3, size?: number): THREE.Texture;
}

export interface ViewInfo {
  camera: THREE.PerspectiveCamera;
  /** the player's feet, in world space */
  player: THREE.Vector3;
  /** true while the camera is held in a fixed view (a station's, a class's), not following the player */
  fixed?: boolean;
}

export type Aloft = 'ground' | 'ready' | 'low' | 'high';
/** how much of the campus is drawn from inside a part: see `Zone.campus` */
export type CampusView = 'full' | 'lean' | 'far' | 'bare' | 'hidden';

/** A doorway in a wall, as the two ends of its opening on the map. */
export interface Door {
  ax: number;
  az: number;
  bx: number;
  bz: number;
}

/**
 * A building that cannot be seen through: its outer walls on the map, the height up to which they are solid
 * all the way round, and its open doorways. The museum uses these to leave undrawn what a wall hides (see
 * `src/world/sight.ts`). A building with glass that shows the other side is not one of these.
 */
export interface Solid {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** the walls are solid from the ground up to here (the eaves, not the ridge) */
  height: number;
  doors: Door[];
}

/** One buildable piece of a hall or of the campus. */
export interface WorldPart {
  object: THREE.Object3D;
  /**
   * Static collision shapes in world space. They are merged into the hall's collision mesh, which the
   * player's capsule (radius 0.3 m) slides against. Use simple boxes and cylinders, and a ramp for any step
   * higher than 0.15 m.
   */
  colliders?: THREE.BufferGeometry[];
  update?(dt: number, t: number, view: ViewInfo): void;
  setQuality?(q: Quality): void;
  dispose?(): void;
}

/** The interactive seesaw in the playground. The station simulation drives it; the world part only draws it. */
export interface SeesawRig {
  /** on the ground under the pivot; the beam runs along the rig's local x axis (+x = east = clockwise side seen from the south) */
  root: THREE.Object3D;
  /** height of the pivot above the ground, in metres */
  pivotHeight: number;
  /** usable beam length each side of the pivot, in metres (at least 2.2) */
  beamHalfLength: number;
  /** largest tilt before an end touches the ground, in radians */
  maxTilt: number;
  /** tilt in radians: positive = east end down (clockwise seen from the south) */
  setTilt(angle: number): void;
  /** slide a crate along the beam. distance is metres from the pivot: the heavy crate sits west, the light crate east */
  setCrate(which: 'heavy' | 'light', distance: number): void;
  /** the crate meshes, for ray picking and highlights */
  crates: { heavy: THREE.Object3D; light: THREE.Object3D };
  /** glow on a crate while it can be pushed or is being held */
  setHighlight(which: 'heavy' | 'light' | null): void;
  /**
   * Repaint the weight on a crate, e.g. "250 N", for games that change the loads. Passing null puts the
   * station's own label back. The plain-blocks campus has no labels and leaves this out.
   */
  setLabel?(which: 'heavy' | 'light', text: string | null): void;
  /** Bring out the seat and the sandbags that let the student be one of the loads. The plain-blocks campus has none. */
  openRide?(): SeesawRide;
}

/**
 * A seat and sandbags beside the seesaw, there only while a student uses the station. They wait on the ground in
 * front of the beam until the student sits down; then they take the crates' places and the crates stand aside.
 */
export interface SeesawRide {
  /** true: the seat and the sandbags are on the beam. false: the crates are */
  setSeated(on: boolean): void;
  /** slide the seat: metres from the pivot to its middle, on the west side */
  setSeat(distance: number): void;
  /** sandbags on the beam, and metres from the pivot to their middle, on the east side; the others lie on the ground */
  setBags(count: number, distance: number): void;
  /** show the spare sandbag in the student's hand, its middle at this place in the seesaw's own space, or put it down (null) */
  carry(at: THREE.Vector3 | null): void;
  /** where the student's character sits, facing the pivot (see Host.player.seat for what its origin is) */
  readonly place: THREE.Object3D;
  /** what the student takes hold of: the seat on the ground, themselves on the beam, the sandbags on the beam and the spare one */
  readonly grips: { chair: THREE.Object3D; rider: THREE.Object3D; stack: THREE.Object3D; spare: THREE.Object3D };
  /** put the crates back and take everything else away */
  close(): void;
}

/** Something the player can walk up to and use with E or the Interact button. */
export interface Interactable {
  id: string;
  kind: 'talk' | 'station' | 'find' | 'visit' | 'use' | 'game';
  /** world position of the thing itself */
  position: THREE.Vector3;
  /** how close the player must be, in metres */
  radius: number;
  /** short verb phrase for the prompt, e.g. "Talk to Kai" */
  prompt: string;
  /** hide the prompt while false */
  enabled?: () => boolean;
  /** 'visit' and 'find' kinds fire by walking close, without a key press, when this is true */
  auto?: boolean;
  onInteract(): void;
}

export interface CameraShot {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov?: number;
}

export type HallId = 'campus' | 'plane' | 'rocket' | 'ocean' | 'body' | 'chem' | 'light' | 'power' | 'fair' | 'mangrove' | 'tcm' | 'main' | 'gate' | 'aqua' | 'hotel' | 'camp' | 'dome' | 'sky' | 'beach';
export type ZoneId = Exclude<HallId, 'campus'>;

/** A box on the map, in metres. The heights are optional, for places with more than one floor. */
export interface Area {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

/**
 * Where an exhibit stands: its origin on the floor and the way its front faces (yaw about y; 0 = the front
 * looks towards +z, south). The station's ring lies in front of it, at `ring` (sideways, forwards) in the
 * exhibit's own space; the default is 2.6 m in front.
 */
export interface Anchor {
  x: number;
  y: number;
  z: number;
  yaw: number;
  ring?: [number, number];
}

/** A lamp inside a hall. The world has three and lends them to the hall the student is in. */
export interface Lamp {
  position: [number, number, number];
  colour: number;
  intensity: number;
  /** reach in metres */
  distance: number;
}

/** Light and air in one part of the museum. The world blends from one to the next in about a second. */
export interface Atmosphere {
  /** haze colour and thickness (exponential fog) */
  fog: number;
  fogDensity: number;
  exposure: number;
  /** strength of the sun and of the soft fill light */
  sun: number;
  fill: number;
  fillSky: number;
  fillGround: number;
  /** false where no sky can be seen: indoors with no view out, or under water */
  sky: boolean;
  /** with `sky` false: the doorway through which the sky shows all the same, in a wall that runs from west to east */
  door: { west: number; east: number; top: number; z: number } | null;
  /** colour where nothing is drawn */
  background: number;
  /** up to three lamps */
  lamps: Lamp[];
  /** strength of the reflections of the sky and of the light it sheds all round: 1 by day, close to nothing on a dark night */
  env: number;
}

/**
 * Water the student swims in. A hall sets `player.swim` to one of these: the controller then moves the student
 * in three dimensions with neutral buoyancy (W A S D where the camera looks, Space to rise, C to sink), leaves
 * the walking collision alone and keeps to these limits instead.
 */
export interface SwimWater {
  /** speeds in m/s: steady, with Shift held, and straight up or down */
  speed: number;
  fast: number;
  rise: number;
  /** how quickly the swimmer gathers speed and glides to rest, per second */
  drag: number;
  /** height of the middle of the swimmer's body above `position`: the body turns about it and the camera looks at it */
  middle: number;
  /**
   * Keep the swimmer in the water: move the position (the feet of the upright capsule) back inside the limits.
   * `tilt` is how far the body lies forward, in radians from upright: a swimmer lying flat can pass closer to the bottom.
   */
  confine(position: THREE.Vector3, tilt: number): void;
  /** keep the camera in the water */
  confineCamera(position: THREE.Vector3): void;
}

/** Somebody comes to the student instead of waiting to be spoken to (see `Host.fetch`). */
export interface Errand {
  /** id of the character, whose place is in one of the museum's parts */
  npc: string;
  /** the way from their place to near the student, as (x, z) in metres, clear of walls; the last few metres to the student are added */
  path: [number, number][];
  /** what they say, one line at a time */
  lines: string[];
  /** called when they have finished talking */
  done?(): void;
}

/** How far the camera may hang from the student's head on the side `dir`; `far` is as far as it would like. */
export type CameraLimit = (head: THREE.Vector3, dir: THREE.Vector3, far: number) => number;

/** What the halls may ask of the game: the student, the camera and short notes. */
export interface Host {
  /**
   * The student. Set `kinematic` to carry them yourself (a lift, a vehicle): the controller then leaves
   * `position` alone and only the camera follows. `gravityScale` and `speedScale` are 1 on Earth and on foot.
   */
  player: {
    readonly position: THREE.Vector3;
    facing: number;
    kinematic: boolean;
    /** the camera passes through walls (see Player.freeCamera) */
    freeCamera: boolean;
    /**
     * Seat the student on something that moves (a ride): while set, their character sits at this object's
     * origin, facing its +z, and follows its position and tilt. The origin is the floor under the seat: the
     * seat's top is about 0.40 m up and the feet rest about 0.38 m ahead. Set `kinematic` as well and move
     * `position` with the ride so the camera and the rest of the game follow. Null to stand up again.
     */
    seat: THREE.Object3D | null;
    /** both arms in the air, as on a ride's drop */
    armsUp: boolean;
    /**
     * In the air on nothing to sit on: lying on the wind, hanging under a parachute, or standing in a basket, with what
     * each hand does (see AvatarState.flight). With a `seat` set, its origin is then the soles of the feet.
     */
    flight: { pose: 'fall' | 'hang' | 'stand' | 'float'; left: number; right: number } | null;
    /**
     * Water to swim in, or null on land. Set it once the student is in the water and clear it before they
     * climb out. A teleport clears it, so check that it is still yours.
     */
    swim: SwimWater | null;
    gravityScale: number;
    speedScale: number;
    /** keeps the camera out of something that is not in the collision mesh, or null */
    cameraLimit?: CameraLimit | null;
    /** while a place wants something high up to be seen: how steeply the view looks down (0 is level), from where the camera is; or null */
    tilt?: number | null;
    /** the camera behind the student: its bearing from them (0 = south of them), how high it looks down from, and how far off it is */
    camYaw: number;
    camPitch: number;
    camDist: number;
    teleport(x: number, z: number, yaw?: number, y?: number): void;
  };
  camera: THREE.PerspectiveCamera;
  /** true while the student walks freely: no panel, chat, station or game is open */
  exploring(): boolean;
  /** keep the student from walking (a ride), or let them go again */
  hold(on: boolean): void;
  /** hand the camera to a fixed shot, or null to give it back to the student */
  setShot(shot: CameraShot | null): void;
  /**
   * Hang something on the student's character, such as a diving mask: it follows the head, the chest or a hand until
   * you take it off again with `object.removeFromParent()`. Place it in that bone's own space (metres, +z ahead).
   */
  wear(bone: 'head' | 'chest' | 'handL' | 'handR', object: THREE.Object3D): void;
  /** a short note at the top of the screen */
  note(title: string, text: string): void;
  /** the time in the centre: minutes since midnight, whether the night stations are open, and whether the hotel's beds are */
  clock(): { day: number; minutes: number; night: boolean; bedtime: boolean };
  /**
   * Open something of the interface: a page of `src/pages` by its file name (a chart to press on, a reading, a
   * full-screen activity), or a panel by its id ('designer', 'boards', 'map', 'clock').
   */
  open(page: string): void;
  /** Go to bed: the screen darkens and it is the next morning. Only once the hotel's beds are open (`clock().bedtime`): before that it says so and returns false. */
  sleep(): boolean;
  /** put the student back at the start of the centre, where they first came in */
  respawn(): void;
  /** The dome theatre: show a film to the student, and what is on now. */
  film: {
    /**
     * The screen goes dark behind `title` and `text`, the clock moves on to `starts` (if that is still to come), and the film
     * begins with the student on `seat` (facing its +z). `done` is called when they get up, with whether they saw it to the end.
     */
    show(id: FilmId, at: { seat: THREE.Object3D; starts: number; title: string; text: string; done: (seen: boolean) => void }): void;
    /** the film that is on, with the light of its picture on the hall, or null */
    now(): { view: FilmView; glow: THREE.Color; light: number; backdrop: THREE.Object3D } | null;
  };
  /** move the clock on by some minutes: a show in the dome theatre takes time */
  passTime(minutes: number): void;
  /** Open a mini-game's start card, as its challenge post does. Only while the student is exploring. */
  play(gameId: string): void;
  /**
   * Do a station in the middle of a game: the game waits as it is while the station runs, and goes on from there when
   * the student leaves the station. False if it cannot be opened now.
   */
  aside(stationId: string): boolean;
  /** Someone runs up to the student, says something and goes back to their place. */
  fetch(errand: Errand): void;
  /** true once a station has its stamp */
  stamped(stationId: string): boolean;
  /** the ids of the badges the student has earned */
  badges(): readonly string[];
  /**
   * Tell the game the student has done something that is not a station, such as finishing a ride. A quest
   * step of kind 'visit' that names this id then counts it. Safe to call every time it happens.
   */
  did(id: string): void;
  /** a short sound: interface sounds and the sounds of exhibits */
  sound(name: 'click' | 'open' | 'close' | 'right' | 'wrong' | 'find' | 'pop' | 'ping' | 'bell' | 'hiss' | 'thud' | 'splash' | 'tick' | 'whoosh'): void;
  /** a sound that goes on until stopped, e.g. a lift motor or a rocket's roar: set its level (0..1) as it runs */
  voice(kind: 'sine' | 'triangle' | 'square' | 'sawtooth' | 'noise', freq: number): { set(level: number, freq?: number): void; stop(): void };
}

/**
 * One exhibit: the thing a station's experiment is done on. It is built around its own origin (floor at
 * y = 0, the visitor stands on the +z side, 1 unit = 1 metre) and the hall moves it to its anchor.
 * Parts that never move go into the kit's shared batches; `object` holds only what moves or changes.
 */
export interface Exhibit<R = unknown> {
  object: THREE.Object3D;
  /** what the station's simulation drives: handles to grab, setters, gauges */
  rig: R;
  /** camera for the station, in the exhibit's own space */
  shot: { position: [number, number, number]; target: [number, number, number]; fov?: number };
  update?(dt: number, t: number, view: ViewInfo): void;
  setQuality?(q: Quality): void;
  dispose?(): void;
}

export interface FindSpot {
  id: string;
  name: string;
  position: THREE.Vector3;
}

/** Where a mini-game starts. `ring`: the middle of a glowing ring on the floor, for a stand that is to be found as easily as a station. */
export interface MiniSpot {
  id: string;
  position: THREE.Vector3;
  ring?: [number, number, number];
}

/** A hall joined to the campus. The student walks in: there is no door to load behind. */
export interface Zone {
  id: ZoneId;
  name: string;
  /** everything of the hall; holds `shell` and `interior` */
  object: THREE.Object3D;
  /** what can be seen of the hall from outside it. Drawn while the student is within `shellWithin` metres, so keep it light. */
  shell: THREE.Object3D;
  /**
   * How far from the hall's ground (the `inside` boxes) the shell is still drawn; 150 m if left out. Infinity
   * keeps a landmark that is meant to be seen from everywhere.
   */
  shellWithin?: number;
  /** the inside and its exhibits. Drawn only while the student is inside or within `showWithin` metres. */
  interior: THREE.Object3D;
  /** static collision shapes in world space, floors and boundary walls included */
  colliders: THREE.BufferGeometry[];
  /** the student counts as inside the hall in any of these boxes */
  inside: Area[];
  /** how far outside those boxes the interior is still drawn; 34 m if left out */
  showWithin?: number;
  /**
   * The part's closed buildings, if it has any: from inside one, the other parts are drawn only where a
   * doorway shows them, and from outside it hides the parts that stand wholly behind it.
   */
  solids?: Solid[];
  /**
   * How much of the campus is drawn while the student is inside: 'lean' leaves out only what cannot be made out
   * over the fence of a court on the campus itself, 'far' keeps its buildings, trees and ground, 'bare' leaves
   * out the trees' leaves and fronds too (where other buildings stand before them),
   * 'hidden' draws none of it (only where no sight line reaches the campus).
   */
  campus: CampusView | ((view: ViewInfo) => CampusView);
  /** the insides of the other parts are drawn only within this many metres while the student is here (left out: as far as each part says) */
  othersWithin?: number;
  /** the hotel: where a student who stays out past midnight wakes up */
  bed?: { x: number; z: number; yaw: number };
  /** where the path from the campus arrives; the grand tour quest sends the student here */
  entrance: { x: number; z: number };
  /** where the part's name floats, if not over the entrance: in front of its doors, y metres up */
  nameAt?: { x: number; y: number; z: number };
  /** other ways in: whoever comes by one of these has been to the part as well */
  alsoFrom?: { x: number; z: number }[];
  /** by station id: what each station's simulation drives, and its camera shot in world space */
  rigs: Record<string, unknown>;
  shots: Record<string, CameraShot>;
  npcs: NpcSpot[];
  finds?: FindSpot[];
  /** lamp-posts on the part's open ground, each where its light hangs: at night the three nearest the student light the ground */
  posts?: THREE.Vector3[];
  /** the challenge post of each mini-game played in this part; ids match MINIGAMES */
  minigames?: MiniSpot[];
  /** things to use that are not stations: a lift, a hatch, a launch lever */
  interactables?: Interactable[];
  /** light and air while the student is inside; anything left out stays as it is outdoors */
  atmosphere?(view: ViewInfo): Partial<Atmosphere> | null;
  /**
   * Where this part has the student (the flying field): on the 'ground'; 'ready' to take off, so that the view from the
   * air is prepared; flying 'low', drawn as from the ground, with this part having the say over the light and air
   * wherever they are on the map; or 'high', when the museum is drawn as it looks from the air, in the land round it.
   */
  aloft?(): Aloft;
  /** a figure to keep on screen while inside, e.g. the depth */
  gauge?(): { label: string; value: string } | null;
  /** called once, when the game is ready */
  attach?(host: Host): void;
  update?(dt: number, t: number, view: ViewInfo): void;
  setQuality?(q: Quality): void;
  dispose?(): void;
}

export interface NpcSpot {
  id: string;
  name: string;
  role: string;
  /** feet, in world space */
  position: THREE.Vector3;
  /** facing, radians about y (0 = towards +z, south) */
  yaw: number;
  /** which part of the museum the character stands in; 'campus' if left out */
  hall?: HallId;
  /** how the character looks; one of the stock looks if left out */
  look?: NpcLook;
  /** a pose the character holds while nobody is close enough to talk to (the class leader's movements) */
  pose?(): BodyPose | null;
}

/** The whole museum: the campus and the halls joined to it, in one scene. */
export interface World {
  scene: THREE.Scene;
  /** merged static collision mesh with a bounds tree, in world space */
  collision: THREE.Mesh;
  /** the closed buildings, for what cannot be seen through them (see world/sight.ts) */
  solids?: Solid[];
  spawn: { x: number; z: number; yaw: number };
  /** tone-mapping exposure; follows the atmosphere of where the student is */
  exposure: number;
  /** set the time of day, in minutes since midnight: the sky, the light and the lamps follow */
  setTime?(minutes: number): void;
  /** where a student who stays out too late wakes up, if this world has a hotel */
  bed?: { x: number; z: number; yaw: number } | null;
  bloom: { strength: number; threshold: number };
  zones: Zone[];
  /** the hall the student is in, or null on the campus */
  current: Zone | null;
  /** by station id: what each station's simulation drives, and its camera shot */
  rigs: Record<string, unknown>;
  shots: Record<string, CameraShot>;
  npcs: NpcSpot[];
  /** things to find for quests, such as the herb beds */
  finds: FindSpot[];
  /** places the grand tour quest visits: the way into each hall */
  visits: { id: string; name: string; position: THREE.Vector3; nameAt?: THREE.Vector3; alsoFrom?: THREE.Vector3[] }[];
  interactables: Interactable[];
  /** where the student's own character goes: always drawn */
  dynamic: THREE.Group;
  /** where to put characters, rings and markers that belong to one part of the museum: hidden with that part */
  layer(hall: HallId): THREE.Object3D;
  /** where the player stands to start each mini-game (the world draws a challenge post there); ids match MINIGAMES */
  minigames: MiniSpot[];
  /** the class leaderboard screen on the centre square, or null if this world has none */
  leaderboard: THREE.Vector3 | null;
  /** a figure the hall the student is in wants on screen, or null */
  gauge(): { label: string; value: string } | null;
  attach(host: Host): void;
  update(dt: number, t: number, view: ViewInfo): void;
  setQuality(q: Quality): void;
  dispose(): void;
}
