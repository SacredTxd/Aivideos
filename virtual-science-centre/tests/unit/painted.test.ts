// The pictures of the boards and signs: how they are put on one sheet, when they are painted, and which are taken off
// the graphics card when there are too many.
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aboutToDraw, forgetPainted, pack, Painted, paintedNow, paintedTexture, paintingsLost, paintSoon, paintWhole, shownOn, sparePaintings, tendPainted, type Stroke } from '../../src/core/painted';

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
  /** a frame in which this board is in view. True if its picture was on it. */
  draw(mesh: THREE.Mesh, p: Painted): boolean {
    const m = mesh.material as THREE.MeshStandardMaterial;
    const say = (f: 'onBeforeRender' | 'onAfterRender'): void => mesh[f](null as never, null as never, null as never, mesh.geometry, m, null as never);
    say('onBeforeRender');
    const shown = m.map === p.texture;
    if (shown && !p.held) this.initTexture(p.texture);
    say('onAfterRender');
    // whatever was drawn, the board has its own picture again
    expect([m.map, m.emissiveMap ?? null]).toEqual([p.texture, null]);
    return shown;
  }
}

describe('a picture that is painted when it is wanted', () => {
  let canvases: { width: number; height: number }[] = [];
  let painted: string[] = [];
  const at = new THREE.Vector3();
  const board = (name: string, x: number, size = 1024, strokes = 1): { p: Painted; mesh: THREE.Mesh } => {
    const p = new Painted(name, size, size, Array.from({ length: strokes }, (): Stroke => () => void painted.push(name)));
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: p.texture }));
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
    paintWhole(false);
    vi.unstubAllGlobals();
  });

  it('costs nothing until it is drawn, and gives its canvas back when the graphics card has it', () => {
    paintWhole(true);
    const { p, mesh } = board('a', 200);
    expect(canvases).toHaveLength(0);
    const card = new Card();
    expect(card.draw(mesh, p)).toBe(true);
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

  it('is painted a little in each frame when its board is suddenly in view, and the board is plain for as long', () => {
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    aboutToDraw(at);
    aboutToDraw(at);
    const card = new Card();
    const slow = (name: string, x: number, strokes: number) => {
      const b = board(name, x, 1024, 0);
      (b.p as unknown as { strokes: Stroke[] }).strokes.push(...Array.from({ length: strokes }, (): Stroke => () => {
        painted.push(name);
        now += 5;
      }));
      return b;
    };
    const far = slow('far', 80, 6);
    const near = slow('near', 9, 6);
    slow('behind', 5, 1);
    // each frame paints two parts of a far board or three of a near one, and never both
    const frames: string[] = [];
    for (let i = 0; i < 5; i++) {
      const before = painted.length;
      const shown = [far, near].map((b) => card.draw(b.mesh, b.p));
      expect(painted.length, 'nothing is painted while the frame is drawn').toBe(before);
      tendPainted(at, card, 100, 0.03);
      frames.push(`${shown.map(Number).join('')} ${painted.slice(before).join(' ')}`.trim());
    }
    expect(frames).toEqual(['00 near near near', '00 near near near', '01 far far', '01 far far', '01 far far']);
    expect([far, near].map((b) => card.draw(b.mesh, b.p))).toEqual([true, true]);
    // only then is there time for what nobody looks at
    wait(card, 1, 100);
    expect(painted.at(-1)).toBe('behind');
    vi.mocked(performance.now).mockRestore();
  });

  it('is there at once when the student is put down in another place', () => {
    const card = new Card();
    const [a, b] = [board('beside', 104), board('across', 160)];
    aboutToDraw(at);
    aboutToDraw(at);
    at.set(100, 0, 0);
    aboutToDraw(at);
    expect([a, b].map((l) => card.draw(l.mesh, l.p))).toEqual([true, false]);
    aboutToDraw(at);
    expect(card.draw(b.mesh, b.p)).toBe(false);
    wait(card, 0.3, 100);
    expect(card.draw(b.mesh, b.p)).toBe(true);
  });

  it('leaves the graphics card to a camera, but for what is in view', () => {
    const card = new Card();
    const [a, b] = [board('seen', 5), board('behind', 8)];
    wait(card, 3, 100);
    expect([a.p.held, b.p.held]).toEqual([true, true]);
    const look = (seconds: number): void => {
      for (let t = 0; t < seconds; t += 0.1) {
        card.draw(a.mesh, a.p);
        tendPainted(at, card, 100, 0.1);
      }
    };
    look(1);
    sparePaintings(true);
    expect([a.p.held, b.p.held]).toEqual([true, false]);
    look(8);
    expect([a.p.held, b.p.held]).toEqual([true, false]);
    // the camera is off: what stands near is made ready again
    sparePaintings(false);
    look(2);
    expect([a.p.held, b.p.held]).toEqual([true, true]);
  });

  it('goes on doing what its mesh does before it is drawn', () => {
    const t = paintedTexture('wide', 256, 256, () => void painted.push('wide'));
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t }));
    const calls: string[] = [];
    mesh.onBeforeRender = () => void calls.push('before');
    mesh.onAfterRender = () => void calls.push('after');
    shownOn(t, mesh);
    const say = (f: 'onBeforeRender' | 'onAfterRender'): void => mesh[f](null as never, null as never, null as never, mesh.geometry, mesh.material, null as never);
    say('onBeforeRender');
    say('onAfterRender');
    expect(calls).toEqual(['before', 'after']);
    // named, it can be taken away again
    const card = new Card();
    wait(card, 1, 100);
    expect(paintedNow().held).toBeGreaterThanOrEqual(0);
    expect(painted).toEqual(['wide']);
    at.set(500, 0, 0);
    wait(card, 8, 0);
    wait(card, 1, 100);
    at.set(0, 0, 0);
    wait(card, 1, 100);
    expect(painted).toEqual(['wide', 'wide']);
  });

  it('is not painted for the shadow of its board, which is drawn before the board', () => {
    const { p, mesh } = board('sign', 9);
    const card = new Card();
    const depth = new THREE.MeshDepthMaterial();
    const shadow = (): boolean => {
      depth.map = p.texture; // as three does before each shadow
      mesh.onBeforeShadow(null as never, null as never, null as never, null as never, mesh.geometry, depth, null as never);
      return depth.map === p.texture;
    };
    aboutToDraw(at);
    aboutToDraw(at);
    expect(shadow()).toBe(false);
    expect([p.held, painted.length]).toEqual([false, 0]);
    wait(card, 1, 100);
    expect([p.held, shadow()]).toEqual([true, true]);
    // so it is known when it was seen, and it can make room for others
    wait(card, 8, 0);
    expect(p.held).toBe(false);
  });

  it('gives a canvas back that was only asked for, also when the graphics card has the picture', () => {
    const { p } = board('floor', 5);
    const card = new Card();
    wait(card, 1, 100);
    expect(p.held).toBe(true);
    // somebody wants the mean colour of the surface
    void p.texture.image;
    expect(p.waiting).toBe(true);
    wait(card, 7, 100);
    expect([p.waiting, p.held]).toEqual([false, true]);
  });

  it('makes room for others when it has not been seen for a while, the longest unseen first', () => {
    paintWhole(true);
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

  it('gets the surfaces of a part ready while the student comes to it, a little in each frame, and leaves them there', () => {
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const card = new Card();
    const say = (name: string) => (): void => {
      painted.push(name);
      now += 5;
    };
    const [stone, rough, wood] = ['stone', 'rough', 'wood'].map((n) => paintedTexture(n, 512, 512, [say(n), say(n)]));
    const wall = new THREE.MeshStandardMaterial({ map: stone, normalMap: rough });
    const part = new THREE.Group();
    for (const m of [wall, wall, new THREE.MeshStandardMaterial({ map: wood })]) part.add(new THREE.Mesh(new THREE.BoxGeometry(), m));
    part.children[2].visible = false;
    part.add(new THREE.Mesh(new THREE.BoxGeometry(), [wall, new THREE.MeshBasicMaterial()]));
    paintSoon(part);
    paintSoon(part);
    expect(painted).toEqual([]);
    aboutToDraw(at);
    aboutToDraw(at);
    const { p, mesh } = board('notice', 9, 256, 0);
    (p as unknown as { strokes: Stroke[] }).strokes.push(say('notice'), say('notice'));
    const frame = (): string => {
      const before = painted.length;
      tendPainted(at, card, 100, 0.03);
      return painted.slice(before).join(' ');
    };
    expect([frame(), frame()]).toEqual(['', 'stone']);
    // a board in view without its picture goes first; then the wall is finished
    card.draw(mesh, p);
    expect(Array.from({ length: 12 }, frame).filter(Boolean)).toEqual(['notice notice', 'stone', 'rough', 'rough', 'wood', 'wood']);
    vi.mocked(performance.now).mockRestore();
    expect(card.uploads).toEqual(['notice', 'stone', 'rough', 'wood']);
    // nobody can tell when a wall is seen: its surface is never taken away, and is not painted twice
    wait(card, 20, 0.1);
    paintSoon(part);
    wait(card, 2, 100);
    expect(card.uploads.filter((n) => n !== 'notice')).toEqual(['stone', 'rough', 'wood']);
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
