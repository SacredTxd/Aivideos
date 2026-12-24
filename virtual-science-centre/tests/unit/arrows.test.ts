import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARROW, fitShot, ForceArrow } from '../../src/stations/arrows';
import type { Input } from '../../src/core/input';
import { Hands } from '../../src/stations/hands';

describe('a force arrow', () => {
  it('is not shown until it has been given a place and a length', () => {
    const a = new ForceArrow(ARROW.push);
    expect(a.object.visible).toBe(false);
    a.set(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0), 0.4);
    expect(a.object.visible).toBe(true);
    a.set(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 0);
    expect(a.object.visible).toBe(false);
  });
});

describe('a shot on a narrow window', () => {
  const base = { position: new THREE.Vector3(0, 1.9, 4), target: new THREE.Vector3(0, 1.4, 0), fov: 40 };
  /** how far across the picture a point is: 1 is the edge */
  const across = (shot: { position: THREE.Vector3; target: THREE.Vector3; fov?: number }, aspect: number, p: THREE.Vector3): number => {
    const eye = new THREE.PerspectiveCamera(shot.fov ?? 60, aspect, 0.05, 100);
    eye.position.copy(shot.position);
    eye.lookAt(shot.target);
    eye.updateMatrixWorld();
    return Math.abs(p.clone().project(eye).x);
  };

  it('stays as it is where there is room', () => {
    expect(fitShot(base, 16 / 9, 1.6)).toBe(base);
  });

  it('shows the whole width of the exhibit on a phone held upright', () => {
    for (const aspect of [411 / 736, 360 / 640]) {
      const edge = new THREE.Vector3(1.6, 1.4, 0);
      expect(across(base, aspect, edge)).toBeGreaterThan(1);
      expect(across(fitShot(base, aspect, 1.6), aspect, edge)).toBeLessThanOrEqual(1.02);
    }
  });

  it('keeps the eye under a roof', () => {
    for (const top of [2.2, 2.6, 3.4]) {
      const shot = fitShot(base, 411 / 736, 1.6, top);
      expect(shot.position.y).toBeLessThanOrEqual(top + 1e-6);
      expect(across(shot, 411 / 736, new THREE.Vector3(1.6, 1.4, 0))).toBeLessThanOrEqual(1.02);
    }
  });
});

describe('how far out the things to take hold of are', () => {
  const canvas = { style: { cursor: '' }, addEventListener: () => {}, removeEventListener: () => {} } as unknown as HTMLCanvasElement;
  const ball = (x: number, y: number): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.05));
    m.position.set(x, y, 0);
    return m;
  };
  const shot = { position: new THREE.Vector3(0, 1, 4), target: new THREE.Vector3(0, 1, 0), fov: 60 };
  const edge = Math.tan(Math.PI / 6) * 4; // half of the picture's width at the exhibit, in a square window
  const setUp = (): { hands: Hands; scene: THREE.Scene; put(m: THREE.Mesh, enabled?: () => boolean): void } => {
    const scene = new THREE.Scene();
    const hands = new Hands({ canvas, camera: new THREE.PerspectiveCamera(), input: {} as Input, reducedMotion: false }, scene);
    return { hands, scene, put: (m, enabled) => (scene.add(m), hands.add({ object: m, enabled, hint: false })) };
  };

  it('is that of the outermost one', () => {
    const { hands, put } = setUp();
    put(ball(0.5, 1));
    put(ball(-1.8, 1));
    expect(hands.span(shot, 1, 1)).toBeCloseTo(1.8 / edge, 3);
    // a window half as wide shows half as much
    expect(hands.span(shot, 0.5, 1, 9)).toBeCloseTo((2 * 1.8) / edge, 3);
  });

  it('leaves out what is off, out of sight, above the free part or in another view', () => {
    const { hands, put } = setUp();
    put(ball(0.4, 1));
    put(ball(1.5, 1), () => false);
    const hidden = ball(1.4, 1);
    hidden.visible = false;
    put(hidden);
    put(ball(1.2, 1 + 0.9 * edge));
    put(ball(2.2 * edge, 1));
    expect(hands.span(shot, 1, 0.7)).toBeCloseTo(0.4 / edge, 3);
  });
});
