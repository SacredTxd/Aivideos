// One wind for every plant. swayMaterial() patches a standard material so its vertices lean and flutter in
// ctx.wind, more the higher they are above the plant's base. Works with plain and instanced meshes.
import * as THREE from 'three';
import type { Ctx } from '../core/types';

export interface SwayOptions {
  /** how far the top moves in a full gust, in metres (object space) */
  amount?: number;
  /** object-space height where the plant starts to bend, and where it bends fully */
  from?: number;
  to?: number;
  /** extra small flutter for leaves, in metres */
  flutter?: number;
}

export function swayMaterial<T extends THREE.Material>(material: T, ctx: Ctx, opts: SwayOptions = {}): T {
  const { amount = 0.12, from = 0, to = 1, flutter = 0 } = opts;
  const key = `sway:${amount}:${from}:${to}:${flutter}`;
  const earlier = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    earlier?.call(material, shader, renderer);
    shader.uniforms.uSwayTime = ctx.time;
    shader.uniforms.uSwayWind = ctx.wind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uSwayTime;\nuniform vec3 uSwayWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            vec3 swayAt = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          #else
            vec3 swayAt = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          #endif
          float swayK = smoothstep(${from.toFixed(3)}, ${to.toFixed(3)}, position.y);
          float swayT = uSwayTime * (0.9 + uSwayWind.y * 1.4) + swayAt.x * 0.31 + swayAt.z * 0.23;
          float gust = sin(swayT) * 0.6 + sin(swayT * 2.3 + 1.7) * 0.25 + 0.35;
          vec2 dir = normalize(uSwayWind.xz + vec2(1e-4));
          transformed.xz += dir * gust * swayK * swayK * ${amount.toFixed(4)} * (0.35 + uSwayWind.y);
          ${flutter > 0 ? `transformed.xyz += vec3(sin(swayT * 5.1 + position.x * 9.0), sin(swayT * 4.3 + position.z * 8.0), cos(swayT * 4.7 + position.y * 7.0)) * swayK * ${flutter.toFixed(4)} * (0.3 + uSwayWind.y);` : ''}
        }`,
      );
  };
  const earlierKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => (earlierKey ? earlierKey() : '') + key;
  return material;
}
