import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bake, bakeable, FarShell, type Tone } from '../../src/world/far';

const grey: Tone = { r: 0.5, g: 0.5, b: 0.5 };

function wall(colour: number, o: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  const g = new THREE.BoxGeometry(2, 2, 2).toNonIndexed();
  const col = new Float32Array(g.attributes.position.count * 3).fill(0.5);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, vertexColors: true, ...o }));
}

describe('what can be baked into a far shell', () => {
  it('takes a plain lit surface', () => {
    expect(bakeable(wall(0xffffff))).toEqual({ r: 1, g: 1, b: 1 });
  });
  it('takes a tiling texture as its mean colour, and leaves a picture alone', () => {
    const tex = new THREE.Texture();
    const m = wall(0xffffff, { map: tex });
    expect(bakeable(m, () => grey)).toEqual(grey);
    expect(bakeable(m, () => null)).toBeNull();
  });
  it('leaves what glows, lets light through, sways or is marked as moving', () => {
    expect(bakeable(wall(0xffffff, { emissive: 0xffffff, emissiveIntensity: 1 }))).toBeNull();
    expect(bakeable(wall(0xffffff, { transparent: true, opacity: 0.4 }))).toBeNull();
    expect(bakeable(wall(0xffffff, { alphaTest: 0.5 }))).toBeNull();
    const swaying = wall(0xffffff);
    (swaying.material as THREE.Material).onBeforeCompile = () => {};
    expect(bakeable(swaying)).toBeNull();
    const live = wall(0xffffff);
    live.userData.live = true;
    expect(bakeable(live)).toBeNull();
    expect(bakeable(new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(), 2))).toBeNull();
    expect(bakeable(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()))).toBeNull();
  });
  it('lets the faint glow behind glass go', () => {
    expect(bakeable(wall(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.22 }))).not.toBeNull();
  });
});

describe('baking', () => {
  it('joins the pieces where they stand, with colour, roughness and metalness in the vertices', () => {
    const root = new THREE.Group();
    const a = wall(0xffffff, { roughness: 0.86, metalness: 0 });
    a.position.set(10, 1, 0);
    const b = wall(0xffffff, { roughness: 0.06, metalness: 0.88 });
    b.position.set(-10, 1, 0);
    root.add(a, b);
    root.updateWorldMatrix(true, true);
    const g = bake(
      [
        { mesh: a, tone: grey },
        { mesh: b, tone: { r: 1, g: 1, b: 1 } },
      ],
      root,
    );
    expect(g.attributes.position.count).toBe(72);
    expect(g.index!.count).toBe(72);
    g.computeBoundingBox();
    expect(g.boundingBox!.min.x).toBeCloseTo(-11);
    expect(g.boundingBox!.max.x).toBeCloseTo(11);
    expect(g.boundingBox!.max.y).toBeCloseTo(2);
    // a: vertex colour 0.5 x tone 0.5; b: vertex colour 0.5 x white
    expect(g.attributes.color.getX(0)).toBeCloseTo(0.25, 3);
    expect(g.attributes.color.getX(36)).toBeCloseTo(0.5, 3);
    expect(g.attributes.pbr.getX(0)).toBeCloseTo(0.86, 2);
    expect(g.attributes.pbr.getY(0)).toBeCloseTo(0, 2);
    expect(g.attributes.pbr.getX(36)).toBeCloseTo(0.06, 2);
    expect(g.attributes.pbr.getY(36)).toBeCloseTo(0.88, 2);
    // normals stay unit length and point the way the faces do
    expect(Math.hypot(g.attributes.normal.getX(0), g.attributes.normal.getY(0), g.attributes.normal.getZ(0))).toBeCloseTo(1, 2);
  });
  it('keeps faces the right way out when a piece is mirrored', () => {
    const root = new THREE.Group();
    const a = wall(0xffffff);
    a.scale.x = -1;
    root.add(a);
    root.updateWorldMatrix(true, true);
    const g = bake([{ mesh: a, tone: grey }], root);
    const p = g.attributes.position;
    const [i0, i1, i2] = [g.index!.getX(0), g.index!.getX(1), g.index!.getX(2)];
    const A = new THREE.Vector3().fromBufferAttribute(p, i0);
    const B = new THREE.Vector3().fromBufferAttribute(p, i1);
    const C = new THREE.Vector3().fromBufferAttribute(p, i2);
    const face = B.sub(A).cross(C.sub(A)).normalize();
    const n = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, i0);
    expect(face.dot(n)).toBeGreaterThan(0.9);
  });
});

describe('a far shell', () => {
  const build = () => {
    const shell = new THREE.Group();
    const a = wall(0xffffff);
    const b = wall(0xff0000);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial());
    const nearby = new THREE.Group();
    nearby.add(b);
    shell.add(a, nearby, sign);
    return { shell, a, b, sign, nearby, far: new FarShell(shell, 'test') };
  };
  const stand = (shell: THREE.Object3D) => shell.children.filter((c) => c.userData.farShell) as THREE.Mesh[];
  const camera = new THREE.Layers();

  it('stands in for the plain surfaces and leaves the rest', () => {
    const { shell, a, b, sign, far } = build();
    far.set(true, 0);
    expect(stand(shell)).toHaveLength(1);
    expect(stand(shell)[0].visible).toBe(true);
    expect(a.layers.test(camera)).toBe(false);
    expect(b.layers.test(camera)).toBe(false);
    expect(sign.layers.test(camera)).toBe(true);
    expect(stand(shell)[0].geometry.attributes.position.count).toBe(72);
  });
  it('hands back to the real surfaces close to', () => {
    const { shell, a, far } = build();
    far.set(true, 0);
    far.set(false, 1);
    expect(stand(shell)[0].visible).toBe(false);
    expect(a.layers.test(camera)).toBe(true);
  });
  it('bakes again when the part thins itself out', () => {
    const { shell, nearby, far } = build();
    far.set(true, 0);
    nearby.visible = false;
    far.set(true, 1);
    expect(stand(shell)).toHaveLength(1);
    expect(stand(shell)[0].geometry.attributes.position.count).toBe(36);
  });
  it('lets go of a piece that moves', () => {
    const { shell, a, far } = build();
    far.set(true, 0);
    a.position.x = 3;
    shell.updateWorldMatrix(true, true);
    far.set(true, 1);
    expect(a.layers.test(camera)).toBe(true);
    expect(stand(shell)[0].geometry.attributes.position.count).toBe(36);
  });
  it('forgets everything on reset', () => {
    const { shell, a, far } = build();
    far.set(true, 0);
    far.reset();
    expect(stand(shell)).toHaveLength(0);
    expect(a.layers.test(camera)).toBe(true);
  });
});
