// The wind on the beach. It comes from the same model as the breeze station's tank (beach-breeze.model.ts), read at the
// game's own clock: from the sea to the land through the day, from the land to the sea, more weakly, at night, and slack
// in between. Flags, kites, palm fronds, the parasols' fringes and the campfire's smoke all follow this one number.
import type * as THREE from 'three';
import type { Ctx } from '../../core/types';
import { breeze } from '../../stations/sims/beach/beach-breeze.model';

/** the breeze now, from -1 to 1: positive blows towards +x, from the sea to the land. A shared uniform, and a number for the rest. */
export const BREEZE = { value: 0 };

/** Set the beach's wind by the clock (minutes since midnight). `dt` eases it, so that a jump of the clock does not snap the flags. */
export function setBreeze(minutes: number, dt: number): void {
  const want = breeze(minutes);
  BREEZE.value += (want - BREEZE.value) * (dt <= 0 ? 1 : 1 - Math.exp(-dt * 0.8));
}

export interface BlowOptions {
  /** how far the top is pushed in the strongest breeze, in metres */
  amount: number;
  /** object-space height where the thing starts to bend, and where it bends fully */
  from: number;
  to: number;
  /** a small flutter besides, in metres */
  flutter?: number;
}

/**
 * Like `swayMaterial`, for the plants of the beach: they lean to where its own wind blows, and stand straight when it is
 * slack. The push is along the world's x, turned into the space of each instance.
 */
export function blowMaterial<T extends THREE.Material>(material: T, ctx: Ctx, o: BlowOptions): T {
  const earlier = material.onBeforeCompile;
  const calm = ctx.reducedMotion ? 0.12 : 1;
  material.onBeforeCompile = (shader, renderer) => {
    earlier?.call(material, shader, renderer);
    shader.uniforms.uBlowTime = ctx.time;
    shader.uniforms.uBreeze = BREEZE;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uBlowTime;\nuniform float uBreeze;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            mat3 blowM = mat3(instanceMatrix);
            vec3 blowAt = instanceMatrix[3].xyz;
          #else
            mat3 blowM = mat3(1.0);
            vec3 blowAt = position;
          #endif
          float blowK = smoothstep(${o.from.toFixed(3)}, ${o.to.toFixed(3)}, position.y);
          float blowT = uBlowTime * ${(1.5 * calm).toFixed(3)} + blowAt.x * 0.31 + blowAt.z * 0.23;
          float hard = abs(uBreeze);
          float gust = sin(blowT) * 0.5 + sin(blowT * 2.3 + 1.7) * 0.3;
          vec3 push = vec3(uBreeze * (0.8 + 0.2 * gust), -0.12 * hard, 0.06 * gust * (0.25 + hard)) * ${o.amount.toFixed(4)};
          push += vec3(0.035, 0.0, 0.03) * sin(blowT * 0.8 + position.y) * ${o.amount.toFixed(4)};
          // the world's push in the space of this copy (its matrix is a turn times a scale)
          transformed += (push * blowM) / dot(blowM[0], blowM[0]) * blowK * blowK;
          ${o.flutter ? `transformed += vec3(sin(blowT * 5.1 + position.x * 9.0), sin(blowT * 4.3 + position.z * 8.0), cos(blowT * 4.7 + position.y * 7.0)) * blowK * ${o.flutter.toFixed(4)} * (0.1 + hard);` : ''}
        }`,
      );
  };
  const key = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${key ? key() : ''}blow:${o.amount}:${o.from}:${o.to}:${o.flutter ?? 0}:${calm}`;
  return material;
}
