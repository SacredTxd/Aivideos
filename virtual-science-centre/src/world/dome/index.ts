// The dome theatre: a white dome at the end of the walk across the green. Outside stand the ticket machine and the posters;
// inside, the seats look up into a screen that goes all the way round. The films are in src/films.
//
// What is drawn when: the dome and its forecourt (the shell) while the student is within sight of them; the hall inside only
// while the camera is in it or looks in at the doors. During a film nothing outside the hall is drawn at all.
import * as THREE from 'three';
import type { Atmosphere, Host, Interactable, Quality, ViewInfo, Zone } from '../../core/types';
import { nextShow, pocket, SHOW, showing, standing } from '../../films/programme';
import { clockText } from '../../game/clock';
import { Batch } from '../campus/base/kit';
import { addBatches, makeBatches, placeExhibits, type HallCtx } from '../hall';
import { makeGreen } from '../gate/green';
import { buildHall } from './inside';
import { ANCHORS, AREA, DOME, DOOR, ENTRANCE, MACHINE, NAME, ROWS, USHER } from './layout';
import { buildMachine } from './machine';
import { buildForecourt, buildName, buildPorch, buildPosters, buildSkin } from './outside';

export function buildDome(h: HallCtx): Zone {
  const object = new THREE.Group();
  object.name = 'dome';
  const shell = new THREE.Group();
  shell.name = 'dome-shell';
  const interior = new THREE.Group();
  interior.name = 'dome-interior';
  const indoor = new THREE.Group();
  indoor.name = 'dome-hall';
  object.add(shell, interior);
  interior.add(indoor);
  const colliders: THREE.BufferGeometry[] = [];
  const posts: THREE.Vector3[] = [];

  /* ---- outside ---- */
  const smooth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.04 });
  const out = { ...makeBatches(h.mats, 'dome'), paint: new Batch('dome-paint', smooth) };
  const green = makeGreen(h, out, 'dome', colliders, posts, 20261225);
  buildSkin(out);
  buildPorch(out, colliders);
  buildPosters(out, colliders);
  buildForecourt(out, green, colliders, posts);
  const machine = buildMachine(out, colliders);
  // the popcorn stand: small, so drawn only from nearby
  const near = makeBatches(h.mats, 'dome-near', { cast: false });
  const placed = placeExhibits('dome', ANCHORS, h, near, colliders);
  const stand = new THREE.Group();
  stand.name = 'dome-stand';
  addBatches(near, stand);
  stand.add(placed.object);
  interior.add(stand);
  addBatches(out, shell);
  green.into(shell);
  shell.add(buildName(), machine.screen);

  // while the hall is not drawn, a dim panel behind the doors keeps the grass and the sky beyond it from showing through them
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.half * 2 + 1.4, DOOR.height + 0.8).rotateY(-Math.PI / 2).translate(DOOR.wall + 1.2, DOOR.height / 2 + 0.4, DOME.z), new THREE.MeshBasicMaterial({ color: 0x24161b }));
  dim.name = 'dome-dim';
  dim.userData.live = true;
  shell.add(dim);

  /* ---- inside ---- */
  const inn = { ...makeBatches(h.mats, 'dome-hall', { cast: false }), paint: new Batch('dome-hall-paint', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), { cast: false }) };
  const hall = buildHall(inn, colliders, h.ctx.reducedMotion);
  addBatches(inn, indoor);
  indoor.add(...hall.meshes, hall.screen, hall.leaves);
  hall.setQuality(h.ctx.quality);

  let host: Host | null = null;
  const seat = new THREE.Object3D();
  seat.rotation.y = Math.PI / 2;
  object.add(seat);
  const inRound = (p: THREE.Vector3): boolean => (p.x > DOOR.porch + 1.2 && p.x < DOOR.wall + 0.6 && Math.abs(p.z - DOME.z) < DOOR.half + 0.4 && p.y < DOOR.height + 0.4) || Math.hypot(p.x - DOME.x, p.z - DOME.z) < DOME.screen + 0.2;

  /* ---- the doors: can the camera see through them? ---- */
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4();
  const doorway = new THREE.Box3(new THREE.Vector3(DOOR.porch, 0, DOME.z - DOOR.half), new THREE.Vector3(DOOR.wall, DOOR.height, DOME.z + DOOR.half));
  const doorInView = (camera: THREE.PerspectiveCamera): boolean => {
    camera.updateMatrixWorld();
    return frustum.setFromProjectionMatrix(matrix.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix)).intersectsBox(doorway);
  };

  const now = () => host?.clock() ?? { day: 1, minutes: 600, night: false, bedtime: false };
  const takeSeat: Interactable = {
    id: 'dome-seat',
    kind: 'use',
    position: new THREE.Vector3(),
    radius: 1.5,
    prompt: 'Sit down',
    enabled: () => !!host?.exploring() && inRound(host.player.position) && host.player.position.x < ROWS.front + 1,
    onInteract: () => {
      if (!host) return;
      const t = pocket.ticket;
      if (!t) return host.note('A ticket first', 'The ticket machine is in front of the dome, beside the walk. Tickets are free.');
      if (standing(t, now()) === 'over') return host.note('Too late for this ticket', `It was for ${clockText(t.time)}. The machine outside changes it for a later show.`);
      const s = hall.nearest(host.player.position);
      seat.position.set(s.x, s.y, s.z);
      host.film.show(t.film, {
        seat,
        starts: t.time,
        title: showing(t.film).title,
        text: 'Please take your seats. The show is about to begin.',
        done: (seen) => {
          // back on their feet in front of the seat, facing the way out along the row
          host!.player.teleport(s.x + 0.72, s.z, Math.PI / 2, s.y);
          if (!seen) return;
          pocket.ticket = null;
          host!.passTime(SHOW);
          host!.did(`film-${t.film}`);
        },
      });
    },
  };
  const tickets: Interactable = {
    id: 'dome-tickets',
    kind: 'use',
    position: new THREE.Vector3(MACHINE.x + Math.sin(MACHINE.yaw) * 0.9, 0, MACHINE.z + Math.cos(MACHINE.yaw) * 0.9),
    radius: 2.1,
    prompt: 'Get a ticket',
    onInteract: () => host?.open('tickets'),
  };

  const air: Partial<Atmosphere> = {};
  const glow = new THREE.Color();
  const HOUSE: [number, number, number] = [141, 8.2, 32];
  let inHall = false;
  let slow = 0;

  return {
    id: 'dome',
    name: NAME,
    object,
    shell,
    shellWithin: 130,
    interior,
    showWithin: 22,
    colliders,
    inside: [AREA],
    // (the biggest box that fits in the round dome)
    solids: [{ minX: DOME.x - 9.6, maxX: DOME.x + 9.6, minZ: DOME.z - 9.6, maxZ: DOME.z + 9.6, height: 5.5, doors: [{ ax: DOME.x - 9.6, az: DOME.z - DOOR.half, bx: DOME.x - 9.6, bz: DOME.z + DOOR.half }] }],
    get othersWithin() {
      return inHall ? 0 : 20;
    },
    campus: (view: ViewInfo) => (host?.film.now() || (inRound(view.camera.position) && !doorInView(view.camera)) ? 'hidden' : 'far'),
    entrance: ENTRANCE,
    nameAt: { x: ENTRANCE.x - 3.4, y: 3.6, z: 32 },
    rigs: placed.rigs,
    shots: placed.shots,
    posts,
    npcs: [
      {
        id: USHER.id,
        name: USHER.name,
        role: USHER.role,
        position: new THREE.Vector3(USHER.x, 0, USHER.z),
        yaw: USHER.yaw,
        look: { skin: 1, hair: 2, hairColour: 0, headwear: 0, glasses: 0, outfit: 0, topColour: 0, bottomColour: 0, adult: true, extras: ['lanyard'] },
      },
    ],
    interactables: [tickets, takeSeat],
    atmosphere(view) {
      const film = host?.film.now();
      if (film) {
        // only the picture lights the hall
        glow.copy(film.glow);
        const k = Math.max(glow.r, glow.g, glow.b, 1e-4);
        const strength = k * film.light;
        const colour = glow.multiplyScalar(1 / k).getHex();
        return Object.assign(air, { fog: 0x000000, fogDensity: 0, exposure: 1, sun: 0, fill: 0.05 + strength * 0.2, fillSky: colour, fillGround: 0x050406, env: 0.02, sky: false, background: 0x000000, lamps: [{ position: [150, 7, 32], colour, intensity: 60 * strength, distance: 30 }, { position: [139, 11, 32], colour, intensity: 26 * strength, distance: 24 }] } satisfies Partial<Atmosphere>);
      }
      if (!inRound(view.camera.position) && !inRound(view.player)) return null;
      const looksOut = doorInView(view.camera);
      return Object.assign(air, { fog: 0x1a1418, fogDensity: 0.002, exposure: 1.02, sun: looksOut && !inRound(view.camera.position) ? 0.5 : 0.02, fill: 0.62, fillSky: 0xffe7cc, fillGround: 0x4a2a30, env: 0.22, sky: looksOut, background: 0x120c10, lamps: [{ position: HOUSE, colour: 0xffdcae, intensity: 62, distance: 26 }, { position: [131, 3.4, 32], colour: 0xffc98a, intensity: 10, distance: 9 }] } satisfies Partial<Atmosphere>);
    },
    gauge() {
      const t = pocket.ticket;
      return t && !host?.film.now() ? { label: 'Your ticket', value: clockText(t.time) } : null;
    },
    attach(to) {
      host = to;
      pocket.now = () => ({ day: to.clock().day, minutes: to.clock().minutes });
    },
    update(dt, t0, view) {
      placed.update(dt, t0, view);
      const film = host?.film.now() ?? null;
      const cam = view.camera.position;
      inHall = inRound(cam);
      const looksIn = !inHall && cam.x < DOOR.wall && doorInView(view.camera);
      indoor.visible = inHall || inRound(view.player) || looksIn;
      hall.screen.visible = !film;
      hall.leaves.visible = !!film;
      // the dome's own skin is behind the screen (whether its stand-in from afar is drawn, the museum decides)
      for (const o of shell.children) if (!o.userData.farShell) o.visible = !film;
      stand.visible = !inHall;
      dim.visible = !film && !(interior.visible && indoor.visible);
      slow -= dt;
      if (slow <= 0) {
        slow = 0.5;
        const c = now();
        if (Math.hypot(view.player.x - MACHINE.x, view.player.z - MACHINE.z) < 26) machine.tell(c.minutes);
        if (indoor.visible) hall.announce(nextShow(c.minutes));
        const t = pocket.ticket;
        tickets.prompt = t ? (standing(t, c) === 'over' ? 'Change your ticket' : 'Look at your ticket') : 'Get a ticket';
        takeSeat.prompt = t && standing(t, c) !== 'over' ? `Take a seat for the ${clockText(t.time)} show` : 'Sit down';
      }
      if (inRound(view.player)) {
        const s = hall.nearest(view.player);
        takeSeat.position.set(s.x + 0.4, s.y, s.z);
      }
    },
    setQuality(q: Quality) {
      green.setQuality(q);
      placed.setQuality(q);
      hall.setQuality(q);
    },
    dispose() {
      hall.dispose();
      placed.dispose();
    },
  };
}
