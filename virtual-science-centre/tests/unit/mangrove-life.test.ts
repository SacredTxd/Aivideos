import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { archerAt, BANK_LEGS, climbTo, HOME_LEGS, legAt, legsLength, ROUND_SECONDS, SEEN, skipperAt, smoothWay, SPIT } from '../../src/world/mangrove/behaviour';
import { fiddler, Herd, heron } from '../../src/world/mangrove/creatures';
import { groundAt, tideAt } from '../../src/world/mangrove/forest';
import { SEA, TIDE } from '../../src/world/mangrove/layout';

describe('the giant mudskipper’s round', () => {
  it('waits below, comes up, goes out and goes back down its own burrow', () => {
    expect(skipperAt(0).up).toBe(0);
    expect(skipperAt(SEEN.from + 0.3).up).toBeGreaterThan(0.6);
    expect(skipperAt(SEEN.to + 0.2).up).toBeLessThan(0.6);
    let far = 0;
    let fin = 0;
    let blink = 0;
    for (let t = 0; t < ROUND_SECONDS; t += 0.02) {
      const p = skipperAt(t);
      far = Math.max(far, p.along);
      fin = Math.max(fin, p.fin);
      blink = Math.max(blink, p.blink);
      // it never leaves its hole while it is under the ground, and never hops there
      if (p.up < 1) expect(p.along + p.air).toBeCloseTo(0);
    }
    expect(far).toBeCloseTo(1);
    expect(fin).toBeGreaterThan(0.95);
    expect(blink).toBeGreaterThan(0.9);
  });
  it('moves without a jump, and repeats', () => {
    for (let t = 0; t < ROUND_SECONDS * 1.2; t += 0.02) {
      const a = skipperAt(t);
      const b = skipperAt(t + 0.02);
      expect(Math.abs(a.along - b.along)).toBeLessThan(0.05);
      expect(Math.abs(a.up - b.up)).toBeLessThan(0.05);
    }
    expect(skipperAt(8).look).toBeCloseTo(skipperAt(8 + ROUND_SECONDS).look);
  });
});

describe('the birds and the fish', () => {
  it('kingfisher: every leg starts where the last one ended', () => {
    for (const legs of [HOME_LEGS, BANK_LEGS]) {
      legs.forEach((l, i) => expect(l.from).toBe(legs[(i + legs.length - 1) % legs.length].to));
      expect(legAt(legs, legsLength(legs) + 0.1).index).toBe(0);
      // it dives, so it comes up out of the water again
      expect(legs.some((l) => l.kind === 'dive' && l.to === 2) && legs.some((l) => l.kind === 'rise' && l.from === 2)).toBe(true);
    }
  });
  it('archerfish: the fly falls after the jet, not before', () => {
    let jet = 0;
    let fell = 0;
    for (let t = 0; t < SPIT.every; t += 0.01) {
      const p = archerAt(t);
      if (p.jet > 0 && !jet) jet = t;
      if (p.fly === 'falls' && !fell) fell = t;
    }
    expect(jet).toBeGreaterThan(SPIT.aim);
    expect(fell).toBeGreaterThan(jet);
    expect(archerAt(0).fly).toBe('sits');
  });
});

describe('the tide', () => {
  it('rises and falls once in its period, and the tree crabs stay above it', () => {
    expect(tideAt(0)).toBeCloseTo(SEA + 0.012);
    expect(tideAt(TIDE.period / 2)).toBeCloseTo(SEA + 0.012 + TIDE.rise);
    expect(tideAt(TIDE.period)).toBeCloseTo(tideAt(0));
    const foot = -0.7;
    for (let t = 0; t <= TIDE.period; t += 5)
      for (const w of [-1, 0, 1]) expect(foot + climbTo(tideAt(t) - foot, w, 2)).toBeGreaterThan(Math.max(foot, tideAt(t)) + 0.05);
    expect(climbTo(0.2, 0, 2)).toBeGreaterThan(climbTo(0, 0, 2));
  });
});

describe('ways through the mangrove', () => {
  it('keep clear of the trees and run at a steady speed', () => {
    const way = smoothWay([[0, 0], [4, 0], [4, 4], [0, 4]], true, [[2, 0, 0.7]]);
    for (let s = 0; s < way.length; s += 0.05) {
      const a = way.place(s);
      const b = way.place(s + 0.05);
      expect(Math.hypot(a.x - 2, a.z)).toBeGreaterThan(0.62);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.0501);
    }
    const open = smoothWay([[0, 0], [0, 10]], false);
    expect(open.length).toBeCloseTo(10, 1);
    expect(open.place(5).yaw).toBeCloseTo(0);
  });
  it('the mud’s height is the height of its triangles', () => {
    // half way between two places the height never leaves the range of its neighbours by more than a cell can hold
    for (const [x, z] of [[-108, -60], [-84.3, -46.2], [-91, -40]]) {
      expect(Math.abs(groundAt(x, z) - groundAt(x + 0.01, z + 0.01))).toBeLessThan(0.02);
      expect(groundAt(x, z)).toBeGreaterThan(SEA);
    }
  });
});

describe('the animals are one mesh', () => {
  it('and only those that are out and near enough are drawn', () => {
    const [big, small] = [heron(), fiddler()];
    const herd = new Herd([{ model: big, count: 1 }, { model: small, count: 1 }, { model: small, count: 1, extra: true }], new THREE.MeshBasicMaterial());
    const [bird, crab, more] = herd.animals;
    const drawn = (): number => herd.mesh.geometry.drawRange.count;
    const reach = { heron: 60, fiddler: 17 };
    crab.root.position.set(3, 0, 0);
    more.root.position.set(0, 0, 4);
    herd.pick({ x: 0, z: 0 }, reach);
    expect(drawn()).toBe(big.idx.length + 2 * small.idx.length);
    // from 20 m off a crab of 8 cm is a few pixels: only the heron is left
    herd.pick({ x: 20, z: 5 }, reach);
    expect(drawn()).toBe(big.idx.length);
    expect(Array.from(herd.mesh.geometry.index!.array.slice(0, 6))).toEqual(big.idx.slice(0, 6));
    // the heron hides: the crabs' triangles come first, and point at the crabs' own corners
    herd.hide(bird);
    herd.pick({ x: 0, z: 0 }, reach);
    expect(drawn()).toBe(2 * small.idx.length);
    expect(herd.mesh.geometry.index!.array[0]).toBe(small.idx[0] + big.pos.length / 3);
    herd.setLow(true);
    herd.pick({ x: 0, z: 0 }, reach);
    expect(drawn()).toBe(small.idx.length);
    herd.dispose();
  });
});
