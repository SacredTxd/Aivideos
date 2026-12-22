// Fuel tanks station, in two parts, both done by hand.
// 1. On the molecule board the student drags an atom away from its partner until the bond breaks (energy is
//    taken in), then pushes each free hydrogen atom onto an oxygen atom to make the bonds of water (energy is
//    given out). The energy level board builds one step for every bond.
// 2. At the cylinder of hydrogen the student pushes the piston's handle down, which squeezes the gas a
//    little, and drags the chiller's wheel round, which cools it until it becomes a liquid.
// Buttons and keys (B, M, P, C) do the same. The model (rocket-fuel-tanks.model.ts) holds the science; this
// file reads the hand and draws the particles.
//
// The cylinder is a particle model, like the ball-bearing models in a school laboratory: its particles are
// drawn far too big (a sign on the bench says they are not to scale), so the packed liquid fills more of the
// cylinder than the real 1/800. The piston stands
// on the packed layer plus the room the gas really needs, and the panel gives the real figures.
import * as THREE from 'three';
import { BOARD, ENERGY, LENGTH, RADIUS, START, TANK, THERMOMETER, type FuelRig } from '../../../world/exhibits/rocket/rocket-fuel-tanks';
import { fittedShot } from '../../arrows';
import { FUEL } from '../../data/rocket/rocket-fuel-tanks';
import { Hands, Turner, alongLine, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { BondModel, TankModel, isOxygen, overall, solved, type Bond } from './rocket-fuel-tanks.model';

const TAU = Math.PI * 2;
/** the particles in the cylinder */
const N = 110;
const R = 0.018;
/** how the packed particles of the liquid are laid out: rings this far apart, in layers this far apart */
const RING = 0.037;
const LAYER_STEP = 0.03;
/** the height of the packed liquid in the model */
const PACKED = 0.07;
/** how fast the particles are drawn moving at room temperature, in m/s */
const SPEED = 0.55;
/** a bond breaks when its atoms are pulled this many times its length apart */
const STRETCH = 1.9;
/** where the two hydrogen atoms sit on an oxygen atom in water */
const SITES = [[-0.118, 0.092], [0.118, 0.092]] as const;
/** how fast the button turns the chiller's wheel, in radians a second */
const WHEEL_RATE = 7;
const NAME = { HH: 'H–H', OO: 'O=O', OH: 'O–H' } as const;

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** its place in the packed liquid: ring radius, angle, height and which way its ring drifts */
  radius: number;
  angle: number;
  height: number;
  drift: number;
}

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as FuelRig;
  let bonds = new BondModel();
  let tank = new TankModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.35);
  const wheelTurner = new Turner(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const boardPoint = new THREE.Vector3();
  const boardNormal = new THREE.Vector3();
  const pistonLine = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const hit = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();

  /* ---- part 1: the atoms ---- */
  const pos = START.map(([x, y]) => ({ x, y }));
  const goal = START.map(([x, y]) => ({ x, y }));
  /** which of the two places on its oxygen atom each bonded hydrogen atom has */
  const site = new Map<number, number>();
  let heldAtom = -1;
  let grabX = 0;
  let grabY = 0;
  /** true once the held atom has snapped onto another: it no longer follows the hand */
  let snapped = false;
  const moleculeTags = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const energyTag = new THREE.Vector3();

  const clampX = (x: number, r: number) => Math.max(BOARD.minX + r - 0.06, Math.min(BOARD.maxX - r + 0.06, x));
  const clampY = (y: number, r: number) => Math.max(BOARD.minY + r - 0.06, Math.min(BOARD.maxY - r + 0.06, y));
  const place = (i: number, x: number, y: number) => {
    goal[i].x = clampX(x, RADIUS[i]);
    goal[i].y = clampY(y, RADIUS[i]);
  };
  const partner = (bond: Bond, atom: number) => (bond.a === atom ? bond.b : bond.a);

  const breakBond = (bond: Bond, apart: boolean) => {
    if (!bonds.breakBond(bond)) return;
    ctx.sound('pop');
    if (apart) {
      // the button's way: the two atoms move apart along the line of the bond
      const dx = pos[bond.b].x - pos[bond.a].x;
      const dy = pos[bond.b].y - pos[bond.a].y;
      const d = Math.hypot(dx, dy) || 1;
      const push = bond.kind === 'OO' ? 0.1 : 0.07;
      place(bond.a, pos[bond.a].x - (dx / d) * push, pos[bond.a].y - (dy / d) * push);
      place(bond.b, pos[bond.b].x + (dx / d) * push, pos[bond.b].y + (dy / d) * push);
    }
  };
  const makeBond = (hydrogen: number, oxygen: number) => {
    // the places on this oxygen atom that its other hydrogen atom, if it has one, already holds
    const taken = bonds.bonds.filter((b) => b.kind === 'OH' && b.b === oxygen).map((b) => site.get(b.a));
    if (!bonds.makeBond(hydrogen, oxygen)) return false;
    site.set(hydrogen, taken.includes(0) ? 1 : 0);
    ctx.sound(bonds.done ? 'bell' : 'ping');
    return true;
  };

  RADIUS.forEach((_, i) => {
    hands.add({
      object: rig.atoms[i],
      hint: i === 1,
      // a hydrogen atom that is part of water stays on its oxygen atom: move the oxygen to move the molecule
      enabled: () => isOxygen(i) || !bonds.bonds.some((b) => b.kind === 'OH' && b.a === i),
      onGrab(ray) {
        heldAtom = i;
        snapped = false;
        const at = onPlane(ray, boardPoint, boardNormal, hit);
        if (at) rig.root.worldToLocal(at);
        grabX = at ? pos[i].x - at.x : 0;
        grabY = at ? pos[i].y - at.y : 0;
      },
      onDrag(ray) {
        if (snapped) return;
        const at = onPlane(ray, boardPoint, boardNormal, hit);
        if (!at) return;
        rig.root.worldToLocal(at);
        pos[i].x = goal[i].x = clampX(at.x + grabX, RADIUS[i]);
        pos[i].y = goal[i].y = clampY(at.y + grabY, RADIUS[i]);
        const old = bonds.oldBond(i);
        if (old) {
          // pulled far enough from its partner, the bond breaks
          const other = partner(old, i);
          if (Math.hypot(pos[i].x - pos[other].x, pos[i].y - pos[other].y) > LENGTH[old.kind] * STRETCH) breakBond(old, false);
          return;
        }
        // a free hydrogen atom brought up to an oxygen atom with room bonds to it; so does a free oxygen brought up to a hydrogen
        for (const h of isOxygen(i) ? [0, 1, 2, 3] : [i])
          for (const o of isOxygen(i) ? [i] : [4, 5])
            if (bonds.canMake(h, o) && Math.hypot(pos[h].x - pos[o].x, pos[h].y - pos[o].y) < RADIUS[h] + RADIUS[o] + 0.035) {
              if (makeBond(h, o) && !isOxygen(i)) snapped = true;
            }
      },
      onRelease() {
        heldAtom = -1;
        const old = bonds.oldBond(i);
        if (!old) return;
        // let go before the bond broke: the atom springs back to its bond length
        const other = partner(old, i);
        const dx = pos[i].x - pos[other].x;
        const dy = pos[i].y - pos[other].y;
        const d = Math.hypot(dx, dy) || 1;
        place(i, pos[other].x + (dx / d) * LENGTH[old.kind], pos[other].y + (dy / d) * LENGTH[old.kind]);
      },
    });
  });

  /* ---- part 2: the cylinder ---- */
  const particles: Particle[] = [];
  let dots: THREE.InstancedMesh | null = null;
  let wheelAngle = 0.5;
  /** radians the button has still to turn the wheel: positive cools */
  let wheelOwed = 0;
  let clicks = 0;
  let pistonHeld = false;
  let pistonGrab = 0;
  let pistonStart = 0;
  let pushTimer = 0;
  let pistonShown = TANK.height;
  let wasLiquid = false;
  let clock = 0;
  const thermoTag = new THREE.Vector3();

  /** Height of the piston above the cylinder's floor: the packed layer plus the room the gas needs. */
  const pistonHeight = (volume: number) => PACKED + (TANK.height - PACKED) * Math.min(1, volume);
  const chill = (turns: number) => {
    const before = tank.temperature;
    tank.turn(turns);
    const now = Math.floor((tank.chill * FUEL.chillTurns * TAU) / (Math.PI / 2));
    if (now !== clicks && tank.temperature !== before) {
      clicks = now;
      ctx.sound('tick');
    }
  };

  hands.add({
    object: rig.piston,
    hint: true,
    onGrab(ray) {
      pistonHeld = true;
      pushTimer = 0;
      pistonGrab = alongLine(ray, pistonLine, UP);
      pistonStart = pistonShown;
    },
    onDrag(ray) {
      // the piston follows the hand down until the gas is at 5 times atmospheric pressure: as hard as you can push
      const want = pistonStart + (alongLine(ray, pistonLine, UP) - pistonGrab);
      const free = pistonHeight(tank.unpushed);
      const room = Math.max(1e-4, (Math.min(free, want) - PACKED) / (free - PACKED || 1));
      const ratio = tank.liquid ? 1 + Math.max(0, free - want) * 20 : 1 / room;
      tank.setPush((Math.min(FUEL.maxSqueeze, Math.max(1, ratio)) - 1) / (FUEL.maxSqueeze - 1));
    },
    onRelease() {
      pistonHeld = false;
    },
    // a tap pushes it for you
    onTap() {
      controlPush();
    },
  });
  hands.add({
    object: rig.wheel,
    hint: true,
    onGrab(ray) {
      rig.frame(wheelTurner.centre, wheelTurner.axis, wheelTurner.zero);
      wheelTurner.grab(ray);
      wheelOwed = 0;
    },
    onDrag(ray) {
      // clockwise, as the visitor sees it, cools; the other way warms
      const d = wheelTurner.drag(ray);
      wheelAngle += d;
      chill(-d / TAU);
    },
  });

  const controlBreak = () => {
    const bond = bonds.nextBreak();
    if (bond) breakBond(bond, true);
  };
  const controlMake = () => {
    const pair = bonds.nextMake();
    if (pair) makeBond(pair[0], pair[1]);
  };
  function controlPush(): void {
    if (pushTimer > 0) return;
    pushTimer = 1.7;
    ctx.sound('click');
  }
  const controlChill = () => {
    wheelOwed = tank.liquid ? -FUEL.chillTurns * TAU : Math.min(Math.max(0, wheelOwed) + TAU, FUEL.chillTurns * TAU);
    ctx.sound('click');
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.code === 'KeyB') controlBreak();
    else if (e.code === 'KeyM') controlMake();
    else if (e.code === 'KeyP') controlPush();
    else if (e.code === 'KeyC') controlChill();
    else return;
    e.preventDefault();
  };

  const toWorld = (out: THREE.Vector3, x: number, y: number, z: number) => rig.root.localToWorld(out.set(x, y, z));

  const seed = () => {
    particles.length = 0;
    let ring = 0;
    let inRing = 0;
    let layer = 0;
    for (let i = 0; i < N; i++) {
      const count = Math.max(1, ring * 6);
      const a = Math.random() * TAU;
      const k = Math.sqrt(Math.random()) * (TANK.radius - R - 0.01);
      const b = Math.random() * TAU;
      const up = Math.random() * 2 - 1;
      const flat = Math.sqrt(1 - up * up);
      particles.push({
        x: TANK.x + Math.cos(a) * k,
        y: TANK.floor + R + Math.random() * (TANK.height - 2 * R),
        z: TANK.z + Math.sin(a) * k,
        vx: Math.cos(b) * flat,
        vy: up,
        vz: Math.sin(b) * flat,
        radius: ring * RING,
        angle: (inRing / count) * TAU + layer * 0.5,
        height: R + layer * LAYER_STEP,
        drift: (ring % 2 ? 1 : -1) * (layer % 2 ? -1 : 1) * 0.22,
      });
      if (++inRing >= count) {
        inRing = 0;
        if (++ring > 4) {
          ring = 0;
          layer++;
        }
      }
    }
  };

  const fmt = (level: number) => (level === 0 ? '0 kJ' : level > 0 ? `+${level} kJ` : `−${-level} kJ`);
  const celsius = (t: number) => (t < 0 ? `−${Math.abs(t).toFixed(0)} °C` : `${t.toFixed(0)} °C`);

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      bonds = new BondModel();
      tank = new TankModel();
      site.clear();
      START.forEach(([x, y], i) => {
        pos[i].x = goal[i].x = x;
        pos[i].y = goal[i].y = y;
      });
      heldAtom = -1;
      wheelOwed = 0;
      pushTimer = 0;
      pistonHeld = false;
      pistonShown = TANK.height;
      wasLiquid = false;
      seed();
      rig.root.updateWorldMatrix(true, false);
      toWorld(boardPoint, 0, 0, BOARD.z);
      boardNormal.set(0, 0, 1).transformDirection(rig.root.matrixWorld);
      toWorld(pistonLine, TANK.x, 0, TANK.z);
      toWorld(thermoTag, ...THERMOMETER);
      // the particles of the hydrogen: small balls in one mesh, made here and freed in stop()
      dots = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xdff1ff, roughness: 0.4, emissive: 0x24465c }), N);
      dots.frustumCulled = false;
      dots.castShadow = false;
      dots.renderOrder = 2;
      rig.root.add(dots);
      rig.setHighlight(true);
      hands.start();
      addEventListener('keydown', onKey);
    },
    update(dt) {
      clock += dt;

      /* ---- the atoms ---- */
      // a hydrogen atom in water keeps its place on its oxygen atom, wherever that is moved
      for (const b of bonds.bonds) {
        if (b.kind !== 'OH') continue;
        const k = SITES[site.get(b.a) ?? 0];
        goal[b.a].x = pos[b.b].x + k[0];
        goal[b.a].y = pos[b.b].y + k[1];
      }
      const ease = 1 - Math.exp(-dt * 14);
      pos.forEach((at, i) => {
        if (i !== heldAtom || snapped) {
          at.x += (goal[i].x - at.x) * ease;
          at.y += (goal[i].y - at.y) * ease;
        }
        rig.setAtom(i, at.x, at.y);
      });
      rig.setSticks(bonds.bonds.map((b) => ({ ax: pos[b.a].x, ay: pos[b.a].y, bx: pos[b.b].x, by: pos[b.b].y, double: b.kind === 'OO' })));
      rig.setLevels([0, ...bonds.steps.map((x) => x.level)]);
      const n = bonds.steps.length;
      toWorld(energyTag, ENERGY.x0 + n * ENERGY.dx, ENERGY.zero + bonds.level * ENERGY.perKJ + 0.02, ENERGY.z + 0.03);

      /* ---- the chiller and the piston ---- */
      if (wheelOwed !== 0) {
        const turn = Math.sign(wheelOwed) * Math.min(Math.abs(wheelOwed), dt * WHEEL_RATE);
        wheelOwed -= turn;
        wheelAngle -= turn;
        chill(turn / TAU);
      }
      if (!pistonHeld) {
        // the button pushes it down, holds it and lets go; the gas pushes it back up
        pushTimer = Math.max(0, pushTimer - dt);
        const want = pushTimer > 0.5 ? 1 : 0;
        tank.setPush(tank.push + (want - tank.push) * (1 - Math.exp(-dt * 7)));
        if (want === 0 && tank.push < 0.004) tank.setPush(0);
      }
      if (tank.liquid !== wasLiquid) {
        wasLiquid = tank.liquid;
        ctx.sound(wasLiquid ? 'splash' : 'hiss');
        if (!wasLiquid)
          for (const d of particles) {
            // boiling: the particles leave the liquid in every direction
            const b = Math.random() * TAU;
            const up = Math.random();
            const flat = Math.sqrt(1 - up * up);
            d.vx = Math.cos(b) * flat;
            d.vy = up;
            d.vz = Math.sin(b) * flat;
          }
      }
      const height = pistonHeight(tank.volume);
      pistonShown += (height - pistonShown) * (1 - Math.exp(-dt * 16));
      rig.setPiston(pistonShown);
      rig.setWheel(wheelAngle);
      rig.setThermometer(tank.temperature);

      /* ---- the particles ---- */
      if (dots) {
        const top = TANK.floor + Math.max(pistonShown, 2 * R + 0.004) - R;
        const wall = TANK.radius - R - 0.006;
        const speed = SPEED * tank.speed;
        const settle = 1 - Math.exp(-dt * 5);
        particles.forEach((d, i) => {
          if (tank.liquid) {
            // close together, sliding past one another: each ring of the packed layer drifts round
            const a = d.angle + (ctx.reducedMotion ? 0 : d.drift * clock);
            const wobble = ctx.reducedMotion ? 0 : Math.sin(clock * 9 + i * 1.7) * 0.0025;
            d.x += (TANK.x + Math.cos(a) * d.radius - d.x) * settle;
            d.y += (TANK.floor + d.height + wobble - d.y) * settle;
            d.z += (TANK.z + Math.sin(a) * d.radius - d.z) * settle;
          } else {
            if (!ctx.reducedMotion) {
              d.x += d.vx * speed * dt;
              d.y += d.vy * speed * dt;
              d.z += d.vz * speed * dt;
            }
            if (d.y < TANK.floor + R) {
              d.y = TANK.floor + R;
              d.vy = Math.abs(d.vy);
            } else if (d.y > top) {
              d.y = top;
              d.vy = -Math.abs(d.vy);
            }
            const ox = d.x - TANK.x;
            const oz = d.z - TANK.z;
            const far = Math.hypot(ox, oz);
            if (far > wall) {
              const nx = ox / far;
              const nz = oz / far;
              const out = d.vx * nx + d.vz * nz;
              if (out > 0) {
                d.vx -= 2 * out * nx;
                d.vz -= 2 * out * nz;
              }
              d.x = TANK.x + nx * wall;
              d.z = TANK.z + nz * wall;
            }
          }
          m.compose(p.set(d.x, d.y, d.z), q.identity(), s.setScalar(R));
          dots!.setMatrixAt(i, m);
        });
        dots.instanceMatrix.needsUpdate = true;
      }
      hands.update(dt);
    },
    get solved() {
      return solved(bonds, tank);
    },
    hint() {
      if (solved(bonds, tank)) return 'Making the bonds of water gives out more energy than breaking the old bonds takes in. And as a cold liquid the hydrogen takes up about 800 times less room.';
      if (!bonds.done) {
        if (bonds.nextBreak()) return 'On the board, drag an atom away from its partner until the bond breaks. Then push each white hydrogen atom onto a red oxygen atom. Or use the buttons.';
        return 'Push each white hydrogen atom onto a red oxygen atom to make the O–H bonds of water. Watch the energy level fall.';
      }
      if (!tank.squeezed && !tank.liquefied) return 'Now the cylinder of hydrogen. Push the piston down as hard as you can: how far does the gas squeeze?';
      if (!tank.liquefied) return 'Squeezing only goes so far. Now drag the chiller wheel round, clockwise, and watch the particles and the thermometer.';
      return 'Turn the chiller wheel back to warm the hydrogen up, then push the piston down as hard as you can.';
    },
    readout() {
      const v = tank.volume;
      const room = tank.liquid
        ? `About 1/${FUEL.factor} as a liquid at ${celsius(tank.temperature)}`
        : `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}% as a gas at ${celsius(tank.temperature)}, ${tank.pressure.toFixed(0)} kPa`;
      return [
        { label: 'Energy taken in, breaking bonds', value: `${bonds.takenIn} kJ` },
        { label: 'Energy given out, making bonds', value: `${bonds.givenOut} kJ` },
        bonds.done
          ? { label: 'Overall', value: `${overall()} kJ given out: exothermic`, tone: 'ok' as const }
          : { label: 'Overall', value: n0(bonds) },
        tank.squeezed && tank.liquefied && tank.liquid
          ? { label: 'Room the hydrogen takes up', value: room, tone: 'ok' as const }
          : { label: 'Room the hydrogen takes up', value: room },
      ];
    },
    controls() {
      return [
        { id: 'break', label: 'Break a bond', disabled: !bonds.nextBreak(), run: controlBreak },
        { id: 'make', label: 'Make a bond', disabled: !bonds.nextMake(), run: controlMake },
        { id: 'push', label: 'Push the piston', disabled: pushTimer > 0, run: controlPush },
        { id: 'chill', label: tank.liquid && wheelOwed >= 0 ? 'Warm it up again' : 'Turn the chiller', disabled: wheelOwed < 0, run: controlChill },
      ];
    },
    labels(): SimLabel[] {
      if (!dots) return [];
      const out: SimLabel[] = [];
      // the molecules on the board
      let k = 0;
      for (const b of bonds.bonds) {
        if (b.kind === 'OH' || k >= moleculeTags.length) continue;
        toWorld(moleculeTags[k], (pos[b.a].x + pos[b.b].x) / 2, Math.max(pos[b.a].y, pos[b.b].y) + RADIUS[b.a] + 0.02, BOARD.z);
        out.push({ id: `molecule-${b.a}`, position: moleculeTags[k++], text: b.kind === 'HH' ? 'H₂' : 'O₂' });
      }
      for (const o of [4, 5]) {
        if (bonds.hydrogensOn(o) < 2 || k >= moleculeTags.length) continue;
        toWorld(moleculeTags[k], pos[o].x, pos[o].y + SITES[0][1] + RADIUS[0] + 0.02, BOARD.z);
        out.push({ id: `molecule-${o}`, position: moleculeTags[k++], text: 'H₂O' });
      }
      // the energy level, and what the last step did
      const last = bonds.steps[bonds.steps.length - 1];
      out.push({
        id: 'energy',
        position: energyTag,
        text: fmt(bonds.level),
        sub: bonds.done ? `2H₂O: ${overall()} kJ given out overall` : last ? `${NAME[last.kind]} ${last.made ? 'made' : 'broken'}: ${last.energy} kJ ${last.made ? 'given out' : 'taken in'}` : 'the start',
      });
      // the thermometer's tag also says what state the hydrogen is in
      out.push({
        id: 'thermometer',
        position: thermoTag,
        text: celsius(tank.temperature),
        sub: tank.liquid ? (tank.push > 0.3 ? 'liquid: it can hardly be squeezed' : 'liquid: particles close together') : tank.push > 0.02 ? `gas at ${tank.pressure.toFixed(0)} kPa: it pushes back` : 'gas: particles far apart',
      });
      return out;
    },
    stop() {
      removeEventListener('keydown', onKey);
      hands.dispose();
      if (dots) {
        dots.removeFromParent();
        dots.geometry.dispose();
        (dots.material as THREE.Material).dispose();
        dots.dispose();
        dots = null;
      }
      // put the exhibit back as the next visitor should find it
      START.forEach(([x, y], i) => rig.setAtom(i, x, y));
      rig.setSticks([
        { ax: START[0][0], ay: START[0][1], bx: START[1][0], by: START[1][1], double: false },
        { ax: START[2][0], ay: START[2][1], bx: START[3][0], by: START[3][1], double: false },
        { ax: START[4][0], ay: START[4][1], bx: START[5][0], by: START[5][1], double: true },
      ]);
      rig.setLevels([0]);
      rig.setPiston(TANK.height);
      rig.setThermometer(FUEL.room);
      rig.setHighlight(false);
    },
  };
}

/** What the "Overall" line says before the water is made. */
function n0(bonds: BondModel): string {
  if (!bonds.steps.length) return 'Break and make the bonds to find out';
  const level = bonds.level;
  return level >= 0 ? `${level} kJ taken in so far` : `${-level} kJ given out so far`;
}
