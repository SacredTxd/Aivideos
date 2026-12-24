// The shadow of the museum's model on itself and on the lawn round it (see aloft.ts): a picture of how far each thing is
// from the Sun, and the lines a surface needs in its shader to look itself up in it.
import * as THREE from 'three';

export interface Shade {
  map: { value: THREE.Texture | null };
  matrix: { value: THREE.Matrix4 };
  /** 1 once there is a picture */
  has: { value: number };
}

/** the picture's side in points */
export const SHADE_SIZE = 1536;

type Shader = { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string };

/** @param at the point in world space that is looked up, as the vertex shader knows it */
export function takeShade(shader: Shader, shade: Shade, at: string): void {
  Object.assign(shader.uniforms, { shadeMap: shade.map, shadeMatrix: shade.matrix, shadeHas: shade.has });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec4 vShade; uniform mat4 shadeMatrix;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>\nvShade = shadeMatrix * vec4(${at}, 1.0);`);
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      varying vec4 vShade; uniform sampler2D shadeMap; uniform float shadeHas;
      float shadeAt(vec2 at, float z){ return step(z, dot(texture2D(shadeMap, at), vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 0.0))); }`,
    )
    .replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      {
        vec3 q = vShade.xyz * 0.5 + 0.5;
        if (shadeHas > 0.0 && q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
          const float t = 0.5 / ${SHADE_SIZE.toFixed(1)};
          float z = q.z - 0.0014;
          float light = (shadeAt(q.xy + vec2(-t, -t), z) + shadeAt(q.xy + vec2(t, -t), z) + shadeAt(q.xy + vec2(-t, t), z) + shadeAt(q.xy + vec2(t, t), z)) * 0.25;
          reflectedLight.directDiffuse *= light;
          reflectedLight.directSpecular *= light;
        }
      }`,
    );
}

/** Draws the picture: `model` as it is seen from the Sun, in a box round `middle` with `half` metres to each side. */
export function drawShade(renderer: THREE.WebGLRenderer, model: THREE.BatchedMesh, light: THREE.Vector3, middle: THREE.Vector3, half: number, into: THREE.WebGLRenderTarget, shade: Shade): void {
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 60, 760);
  cam.position.copy(middle).addScaledVector(light, 400);
  cam.up.set(0, 0, 1);
  cam.lookAt(middle);
  cam.updateMatrixWorld();
  const depth = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'void main(){ gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `void main(){
      vec3 e = fract(gl_FragCoord.z * vec3(1.0, 255.0, 65025.0));
      e -= e.yzz * vec3(1.0 / 255.0, 1.0 / 255.0, 0.0);
      gl_FragColor = vec4(e, 1.0);
    }`,
  });
  const { material, parent, perObjectFrustumCulled } = model;
  const alone = new THREE.Scene();
  model.material = depth;
  model.perObjectFrustumCulled = false;
  alone.add(model);
  const before = renderer.getRenderTarget();
  const colour = renderer.getClearColor(new THREE.Color());
  const alpha = renderer.getClearAlpha();
  renderer.setClearColor(0xffffff, 1);
  renderer.setRenderTarget(into);
  renderer.clear();
  renderer.render(alone, cam);
  renderer.setRenderTarget(before);
  renderer.setClearColor(colour, alpha);
  model.material = material;
  model.perObjectFrustumCulled = perObjectFrustumCulled;
  parent?.add(model);
  depth.dispose();
  shade.map.value = into.texture;
  shade.matrix.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  shade.has.value = 1;
}
