// The pulsing ring that marks a station: an open cyan ring until visited, a green ring with a tick once complete,
// with a faint beam above it so students can find it from a distance (section 2 of the brief).
import * as THREE from 'three';

export interface StationRing {
  object: THREE.Group;
  setComplete(done: boolean): void;
  /** a station that opens at another time of day has a dim ring and no beam until then */
  setOpen(open: boolean): void;
  /** hide the ring and beam while its own station is running */
  setActive(active: boolean): void;
  /**
   * distance: metres from the student. Far rings show only their beam; very far ones are not drawn at all.
   * eye: metres from the camera. The beam goes out as the student or the camera comes into it, so that it never
   * veils the exhibit.
   */
  update(t: number, reducedMotion: boolean, distance?: number, eye?: number): void;
  dispose(): void;
}

/** the ring on the ground fades out over the last few metres before this distance; its beam is seen from further off */
const NEAR = 20;

const CYAN = new THREE.Color(0.08, 1.9, 2.4);
const GREEN = new THREE.Color(0.25, 2.1, 0.75);

function tickShape(): THREE.BufferGeometry {
  // a tick drawn as one flat outline, about 0.7 m wide, lying on the ground
  const s = new THREE.Shape();
  const pts: [number, number][] = [[-0.34, 0.02], [-0.24, 0.12], [-0.1, -0.02], [0.24, 0.3], [0.34, 0.2], [-0.1, -0.22]];
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  return g;
}

export function createRing(position: readonly [number, number, number]): StationRing {
  const object = new THREE.Group();
  object.position.set(position[0], position[1], position[2]);

  const ringGeo = new THREE.RingGeometry(0.63, 0.75, 72);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: CYAN.clone(), transparent: true, opacity: 0.95, depthWrite: false, toneMapped: true });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.03;
  ring.renderOrder = 3;

  const glowGeo = new THREE.CircleGeometry(0.9, 48);
  glowGeo.rotateX(-Math.PI / 2);
  const glowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { col: { value: CYAN.clone() }, k: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 col; uniform float k; varying vec2 vUv; void main(){ float r = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.55, r) * smoothstep(0.2, 0.7, r) * 0.16 * k; gl_FragColor = vec4(col * a, 1.0); }',
  });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  glow.position.y = 0.02;
  glow.renderOrder = 2;

  const tickMat = new THREE.MeshBasicMaterial({ color: GREEN.clone(), transparent: true, opacity: 0.95, depthWrite: false });
  const tick = new THREE.Mesh(tickShape(), tickMat);
  tick.position.y = 0.035;
  tick.renderOrder = 3;
  tick.visible = false;

  const beamGeo = new THREE.CylinderGeometry(0.62, 0.72, 7, 40, 1, true);
  beamGeo.translate(0, 3.5, 0);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { col: { value: CYAN.clone() }, k: { value: 1 } },
    vertexShader: 'varying float vH; void main(){ vH = position.y / 7.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 col; uniform float k; varying float vH; void main(){ float a = pow(1.0 - vH, 2.2) * 0.07 * k; gl_FragColor = vec4(col * a, 1.0); }',
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.renderOrder = 2;

  object.add(glow, ring, tick, beam);
  let complete = false;
  let active = false;
  let open = true;

  return {
    object,
    setComplete(done) {
      complete = done;
      const c = done ? GREEN : CYAN;
      ringMat.color.copy(c);
      glowMat.uniforms.col.value.copy(c);
      beamMat.uniforms.col.value.copy(c);
      tick.visible = done;
    },
    setOpen(on) {
      open = on;
    },
    setActive(on) {
      active = on;
      object.visible = !on;
    },
    update(t, reducedMotion, distance = 0, eye = Infinity) {
      // 76 rings would be some 300 draw calls: from afar only the beam is worth drawing, and from very far nothing
      object.visible = !active && distance < 75;
      if (!object.visible) return;
      const fade = THREE.MathUtils.clamp((NEAR - distance) / 4, 0, 1);
      glow.visible = ring.visible = fade > 0;
      tick.visible = fade > 0 && complete;
      // about one cycle every 1.2 s; half that speed with reduced motion
      const w = Math.sin((t * Math.PI * 2) / (reducedMotion ? 2.4 : 1.2)) * 0.5 + 0.5;
      const k = complete ? 0.7 + w * 0.15 : 0.75 + w * 0.5;
      ringMat.opacity = (open ? 0.6 + k * 0.3 : 0.22) * fade;
      tickMat.opacity = (open ? 0.95 : 0.4) * fade;
      glowMat.uniforms.k.value = k * fade;
      glow.visible &&= open;
      const clear = THREE.MathUtils.clamp((Math.min(distance, eye) - 1) / 2.5, 0, 1);
      beam.visible = open && clear > 0;
      beamMat.uniforms.k.value = (complete ? 0.5 : k) * clear;
      const s = complete || reducedMotion || !open ? 1 : 1 + w * 0.05;
      ring.scale.set(s, 1, s);
    },
    dispose() {
      ringGeo.dispose();
      glowGeo.dispose();
      beamGeo.dispose();
      tick.geometry.dispose();
      ringMat.dispose();
      glowMat.dispose();
      tickMat.dispose();
      beamMat.dispose();
    },
  };
}
