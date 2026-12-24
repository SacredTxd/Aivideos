// The pictures of the boards and signs: how they are put on one sheet, when they are painted, and which are taken off
// the graphics card when there are too many.
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetPainted, pack, Painted, paintedNow, paintedTexture, paintingsLost, tendPainted, type Stroke } from '../../src/core/painted';

const MB = 1024 * 1024;

describe('one sheet for many pictures', () => {
  const clear = (sizes: { w: number; h: number }[], sheet: ReturnType<typeof pack>): void => {
    sheet.at.forEach((a, i) => {
      if (!a) return;
      expect(a[0] >= 0 && a[1] >= 0 && a[0] + sizes[i].w <= sheet.width && a[1] + sizes[i].h <= sheet.height).toBe(true);
      sheet.at.forEach((b, j) => {
        if (!b || j <= i) return;
        // two pixels stay free between any two
        const apart = a[0] + sizes[i].w + 2 <= b[0] || b[0] + sizes[j].w + 2 <= a[0] || a[1] + sizes[i].h + 2 <= b[1] || b[1] + sizes[j].h + 2 <= a[1];
        expect(apart, `${i} and ${j}`).toBe(true);
      });
    });
  };

  it('gives every picture a place of its own', () => {
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const sizes = Array.from({ length: 60 }, () => ({ w: 40 + Math.round(r() * 700), h: 20 + Math.round(r() * 240) }));
    const sheet = pack(sizes, 2048);
    expect(sheet.at.every(Boolean)).toBe(true);
    clear(sizes, sheet);
    const used = sizes.reduce((s, z) => s + z.w * z.h, 0);
    expect(used / (sheet.width * sheet.height)).toBeGreaterThan(0.75);
  });

  it('takes no more room than a few pictures need', () => {
    expect(pack([{ w: 300, h: 120 }], 2048)).toMatchObject({ width: 300, height: 120, at: [[0, 0]] });
    const two = pack([{ w: 500, h: 100 }, { w: 500, h: 100 }], 2048);
    expect(two.width * two.height).toBeLessThan(500 * 100 * 2.2);
  });

  it('says which pictures did not fit', () => {
    const sizes = Array.from({ length: 6 }, () => ({ w: 1000, h: 1000 }));
    const sheet = pack(sizes, 1024);
    expect(sheet.height).toBeLessThanOrEqual(4096);
    expect(sheet.at.filter(Boolean)).toHaveLength(4);
    clear(sizes, sheet);
  });
});

/** A stand-in for the graphics card: it takes a picture the way three.js does. */
class Card {
  uploads: string[] = [];
  initTexture(t: THREE.Texture): void {
    const canvas = t.image as { width: number };
    expect(canvas.width).toBeGreaterThan(0);
    this.uploads.push(t.name);
    t.onUpdate?.(t);
  }
  /** a frame in which this board is in view */
  draw(mesh: THREE.Mesh, p: Painted): void {
    mesh.onBeforeRender(null as never, null as never, null as never, null as never, null as never, null as never);
    if (!p.held) this.initTexture(p.texture);
  }
}

describe('a picture that is painted when it is wanted', () => {
  let canvases: { width: number; height: number }[] = [];
  let painted: string[] = [];
  const at = new THREE.Vector3();
  const board = (name: string, x: number, size = 1024, strokes = 1): { p: Painted; mesh: THREE.Mesh } => {
    const p = new Painted(name, size, size, Array.from({ length: strokes }, (): Stroke => () => void painted.push(name)));
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1));
    mesh.position.x = x;
    mesh.updateMatrixWorld(true);
    p.on(mesh);
    return { p, mesh };
  };
  const wait = (card: Card, seconds: number, room: number): void => {
    for (let t = 0; t < seconds; t += 0.1) tendPainted(at, card, room, 0.1);
  };

  beforeEach(() => {
    canvases = [];
    painted = [];
    at.set(0, 0, 0);
    vi.stubGlobal('document', {
      createElement: () => {
        const c = { width: 0, height: 0, getContext: () => ({}) };
        canvases.push(c);
        return c;
      },
    });
  });
  afterEach(() => {
    forgetPainted();
    vi.unstubAllGlobals();
  });

  it('costs nothing until it is drawn, and gives its canvas back when the graphics card has it', () => {
    const { p, mesh } = board('a', 200);
    expect(canvases).toHaveLength(0);
    const card = new Card();
    card.draw(mesh, p);
    expect(painted).toEqual(['a']);
    expect(p.held).toBe(true);
    expect(canvases.map((c) => c.width)).toEqual([0]);
    expect(paintedNow()).toMatchObject({ canvas: 0, count: 1 });
  });

  it('is made ready while the student walks towards it, one part at a time', () => {
    const { p } = board('near', 20, 1024, 5);
    board('far', 60);
    const card = new Card();
    wait(card, 1, 100);
    expect(p.held).toBe(true);
    expect(painted).toEqual(['near', 'near', 'near', 'near', 'near']);
    expect(card.uploads).toEqual(['near']);
  });

  it('makes room for others when it has not been seen for a while, the longest unseen first', () => {
    const card = new Card();
    const size = (1024 * 1024 * 4 * 4) / 3 / MB;
    const list = ['a', 'b', 'c'].map((n, i) => board(n, 100 + i * 100));
    for (const l of list) {
      card.draw(l.mesh, l.p);
      wait(card, 0.5, 1000);
    }
    // all three fit
    wait(card, 10, size * 3.1);
    expect(list.map((l) => l.p.held)).toEqual([true, true, true]);
    // room for two: the one seen longest ago goes
    wait(card, 1, size * 2.1);
    expect(list.map((l) => l.p.held)).toEqual([false, true, true]);
    // and it is painted again when the student is back
    painted = [];
    card.draw(list[0].mesh, list[0].p);
    expect(list[0].p.held).toBe(true);
    expect(painted).toEqual(['a']);
    // what is in view stays, even if there is no room
    for (let i = 0; i < 60; i++) {
      card.draw(list[0].mesh, list[0].p);
      tendPainted(at, card, 1, 0.1);
    }
    expect(list.map((l) => l.p.held)).toEqual([true, false, false]);
  });

  it('does not take a picture that is drawn by something it knows nothing of', () => {
    const card = new Card();
    const t = paintedTexture('cloth', 512, 512, () => void painted.push('cloth'));
    card.initTexture(t);
    wait(card, 20, 0.1);
    expect(painted).toEqual(['cloth']);
    expect(paintedNow().held).toBe(1);
    // thrown away by whoever made it, it is no longer counted
    t.dispose();
    expect(paintedNow().count).toBe(0);
  });

  it('starts again when the graphics card has lost everything', () => {
    const card = new Card();
    const { p } = board('near', 5);
    wait(card, 1, 100);
    expect(p.held).toBe(true);
    paintingsLost();
    expect(p.held).toBe(false);
    wait(card, 1, 100);
    expect(p.held).toBe(true);
    expect(painted).toEqual(['near', 'near']);
  });

  it('goes on when a part cannot be painted', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const p = new Painted('torn', 64, 64, [() => { throw new Error('no'); }, () => void painted.push('rest')]);
    new Card().initTexture(p.texture);
    expect(painted).toEqual(['rest']);
    expect(error).toHaveBeenCalledOnce();
    error.mockRestore();
  });
});
