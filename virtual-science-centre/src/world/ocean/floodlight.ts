// The submarine's floodlights: a broad beam of white light from above the bow window, pointing ahead.
// The hall's three lamps shine through walls, so they would light the cabin from outside. This beam is added
// instead to the materials of things in the sea (rock, corals, fish, the colour tiles of the Fading light
// station), and to nothing else. Wrap a material with `floodLit` and it is lit while the lamps are on.
//
// A wrapped material also loses the reflected light of the campus sky, which every other material in the
// museum has, and under water the light of the cabin's lamps. So things in the sea are lit only by what is
// left of the sunlight (the world's fill light and `sun`, which the hall colours by depth) and by this beam:
// that is what makes a red thing look grey at depth.
import * as THREE from 'three';
import { SUB, WINDOW } from './layout';

/** Shared by every flood-lit material. The hall eases `level` between 0 (off) and 1 (on). */
export const FLOOD = {
  level: { value: 0 },
  origin: { value: new THREE.Vector3(WINDOW.x - 0.9, WINDOW.maxY + 0.9, SUB.z) },
  colour: { value: new THREE.Color(1, 0.98, 0.94) },
  /** the sunlight left at the cabin's depth, as a colour: it falls from above. The hall sets it; black at the dock. */
  sun: { value: new THREE.Color(0, 0, 0) },
  /** 1 while the cabin is under water: the cabin's own lamps then light nothing in the sea */
  under: { value: 0 },
};

/** Make a standard material answer to the floodlights. Returns the same material. */
export function floodLit<T extends THREE.MeshStandardMaterial>(material: T): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFlood = FLOOD.level;
    shader.uniforms.uFloodAt = FLOOD.origin;
    shader.uniforms.uFloodColour = FLOOD.colour;
    shader.uniforms.uSeaSun = FLOOD.sun;
    shader.uniforms.uUnder = FLOOD.under;
    shader.fragmentShader = shader.fragmentShader
      // no light from the sky's reflection under water
      .replace('#include <lights_fragment_maps>', '')
      .replace('#include <common>', '#include <common>\nuniform float uFlood;\nuniform vec3 uFloodAt;\nuniform vec3 uFloodColour;\nuniform vec3 uSeaSun;\nuniform float uUnder;')
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        {
          // under water the hall's lamps, which shine through the hull, light nothing out here
          reflectedLight.directDiffuse *= 1.0 - uUnder;
          reflectedLight.directSpecular *= 1.0 - uUnder;
          // from this point on the surface to the lamp, in view space
          vec3 toLamp = (viewMatrix * vec4(uFloodAt, 1.0)).xyz + vViewPosition;
          float far = length(toLamp);
          vec3 dirLamp = toLamp / max(far, 0.001);
          vec3 ahead = (viewMatrix * vec4(-1.0, 0.0, 0.0, 0.0)).xyz;
          float beam = smoothstep(-0.15, 0.45, dot(-dirLamp, ahead));
          float reach = 5.0 / (1.0 + 0.012 * far * far);
          float facing = max(dot(normal, dirLamp), 0.0) * 0.85 + 0.15;
          reflectedLight.directDiffuse += uFlood * beam * reach * facing * uFloodColour * diffuseColor.rgb * RECIPROCAL_PI;
          // what is left of the sunlight comes down from the surface
          vec3 above = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
          reflectedLight.indirectDiffuse += uSeaSun * (0.62 + 0.38 * dot(normal, above)) * diffuseColor.rgb * RECIPROCAL_PI;
        }`,
      );
  };
  material.customProgramCacheKey = () => 'ocean-flood';
  return material;
}
