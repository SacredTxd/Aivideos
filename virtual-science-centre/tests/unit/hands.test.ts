// Taking hold of the parts of an exhibit: what a handle is told when it is tapped, dragged, or touched by mistake.
import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Hands, type Handle } from '../../src/stations/hands';

// (the ring is painted on a canvas, which these tests do without)
vi.mock('../../src/core/textures', () => ({ glowTex: () => null }));

const SIZE = 400;
class Canvas extends EventTarget {
  style = { cursor: '' };
  getBoundingClientRect(): object {
    return { left: 0, top: 0, width: SIZE, height: SIZE };
  }
}

let layer: THREE.Group;
let input: { grab: ((type: 'down' | 'move' | 'up', x: number, y: number) => boolean) | null; grips: ((x: number, y: number) => boolean) | null };
let hands: Hands;
let told: string[];
let part: Handle;
const ring = (): boolean => {
  hands.update(1 / 60);
  return layer.children.some((o) => o instanceof THREE.Sprite && o.visible);
};

beforeEach(() => {
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(0, 0, 5);
  camera.updateMatrixWorld();
  layer = new THREE.Group();
  input = { grab: null, grips: null };
  hands = new Hands({ camera, canvas: new Canvas() as unknown as HTMLCanvasElement, input: input as never, reducedMotion: false }, layer);
  told = [];
  const object = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5));
  layer.add(object);
  part = hands.add({
    object,
    hint: true,
    onGrab: () => told.push('grab'),
    onDrag: () => told.push('drag'),
    onRelease: (meant) => told.push(meant ? 'release' : 'left alone'),
    onTap: () => told.push('tap'),
  });
  hands.start();
});
const M = SIZE / 2;

describe('a part of an exhibit', () => {
  it('is found under the finger, and nothing beside it', () => {
    expect(input.grips!(M, M)).toBe(true);
    expect(input.grips!(20, 20)).toBe(false);
    expect(input.grab!('down', 20, 20)).toBe(false);
    expect(told).toEqual([]);
    (part.object as THREE.Mesh).visible = false;
    expect(input.grips!(M, M)).toBe(false);
  });

  it('is tapped: its ring has done its work', () => {
    expect(ring()).toBe(true);
    input.grab!('down', M, M);
    expect(hands.held).toBe(part);
    input.grab!('up', M, M);
    expect(told).toEqual(['grab', 'release', 'tap']);
    expect(hands.held).toBeNull();
    expect(ring()).toBe(false);
  });

  it('is dragged: that is no tap', () => {
    input.grab!('down', M, M);
    input.grab!('move', M + 2, M);
    input.grab!('move', M + 30, M);
    input.grab!('up', M + 30, M);
    expect(told).toEqual(['grab', 'drag', 'release']);
    expect(ring()).toBe(false);
  });

  it('is let go when a second finger comes: nothing is set off, and the ring stays', () => {
    input.grab!('down', M, M);
    hands.letGo();
    expect(told).toEqual(['grab', 'left alone']);
    expect(ring()).toBe(true);
    // a part that was in use before does not get its ring back
    input.grab!('down', M, M);
    input.grab!('up', M, M);
    input.grab!('down', M, M);
    hands.letGo();
    expect(ring()).toBe(false);
  });

  it('is let go when the station ends or the part is taken away: nothing is set off then either', () => {
    input.grab!('down', M, M);
    hands.stop();
    expect(told).toEqual(['grab', 'left alone']);
    expect(input.grab).toBeNull();
    expect(input.grips).toBeNull();
    expect(Hands.working).toBeNull();
    told = [];
    hands.start();
    input.grab!('down', M, M);
    hands.remove(part);
    expect(told).toEqual(['grab', 'left alone']);
    expect(input.grips!(M, M)).toBe(false);
  });
});
