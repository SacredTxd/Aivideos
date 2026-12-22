// Small tools shared by the garden's hands-on exhibits (the indicator bench, the scent tubes and the pond).
import * as THREE from 'three';
import { merge, tint } from '../../../core/geo';

/** A material for parts coloured by vertex, shared by an exhibit's moving pieces. */
export const partMaterial = (rough = 0.6): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, side: THREE.DoubleSide });

/** Clear glass for jugs, glasses and tubes: one mesh, drawn after everything solid. */
export const clearGlass = (opacity = 0.24): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: 0xdff0f5, transparent: true, opacity, roughness: 0.06, metalness: 0.15, depthWrite: false, side: THREE.DoubleSide });

/** One mesh from tinted pieces. Every piece needs the same attributes (position, normal, uv, colour). */
export function partsMesh(pieces: [THREE.BufferGeometry, THREE.ColorRepresentation][], material: THREE.Material, shadow = true): THREE.Mesh {
  const mesh = new THREE.Mesh(merge(pieces.map(([g, c]) => tint(g, c))), material);
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  for (const [g] of pieces) g.dispose();
  return mesh;
}

/**
 * Something to take hold of that is never drawn: a box the size of the thing, so the hands-on tools can find
 * it on the screen. Used where many things share one instanced mesh, which cannot be grabbed piece by piece.
 */
export class Ghosts {
  private geometry = new THREE.BoxGeometry(1, 1, 1);
  private material = new THREE.MeshBasicMaterial({ visible: false });

  make(w: number, h: number, d: number, into: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Mesh {
    const m = new THREE.Mesh(this.geometry, this.material);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    into.add(m);
    return m;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

/** A small screen drawn on a canvas: a meter's display or a board that changes. */
export interface Screen {
  mesh: THREE.Mesh;
  c: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** call after drawing */
  changed(): void;
  dispose(): void;
}

export function makeScreen(pxW: number, pxH: number, width: number, height: number, lit = true): Screen {
  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = lit ? new THREE.MeshBasicMaterial({ map, toneMapped: false }) : new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  return {
    mesh,
    c: canvas.getContext('2d')!,
    w: pxW,
    h: pxH,
    changed: () => (map.needsUpdate = true),
    dispose() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}

/** Free a mesh made for one run of an experiment. Materials shared with the exhibit are left alone. */
export function freeMesh(mesh: THREE.Mesh | THREE.InstancedMesh | null, ownMaterial = false): void {
  if (!mesh) return;
  mesh.removeFromParent();
  mesh.geometry.dispose();
  if (ownMaterial) (mesh.material as THREE.Material).dispose();
  if ((mesh as THREE.InstancedMesh).isInstancedMesh) (mesh as THREE.InstancedMesh).dispose();
}
