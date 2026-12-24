// The renderer and its HDR pipeline: scene -> half-float target (MSAA) -> bloom chain -> tone-mapped output.
import * as THREE from 'three';
import { paintingsLost } from './painted';
import type { Quality } from './types';

export interface Bloom {
  strength: number;
  threshold: number;
}

export interface FrameInfo {
  calls: number;
  triangles: number;
  textures: number;
  geometries: number;
}

export interface Engine {
  renderer: THREE.WebGLRenderer;
  /** match the drawing buffer to the canvas size, the preset and the pixels wanted for each CSS pixel (see sharpness.ts); call every frame */
  resize(q: Quality, camera: THREE.PerspectiveCamera, ratio?: number): void;
  /** `before` draws something the scene needs into a texture of its own first (a film), and counts towards the frame's figures */
  render(scene: THREE.Scene, camera: THREE.Camera, bloom: Bloom | null, before?: (renderer: THREE.WebGLRenderer) => void): void;
  envFromScene(scene: THREE.Scene, at: THREE.Vector3, size?: number): THREE.Texture;
  /** figures for the last rendered frame, shadow and post passes included */
  info(): FrameInfo;
  dispose(): void;
}

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export function createEngine(canvas: HTMLCanvasElement): Engine {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.info.autoReset = false;
  canvas.addEventListener('webglcontextrestored', paintingsLost);

  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(tri, undefined);
  quad.frustumCulled = false;
  const ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mk = (fs: string, uniforms: Record<string, THREE.IUniform>) =>
    new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });

  const down = mk(
    `uniform sampler2D tex; uniform vec2 px; uniform float thr; varying vec2 vUv;
     void main(){
       vec3 c = (texture2D(tex, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(tex, vUv + px * vec2(1.0, -1.0)).rgb
               + texture2D(tex, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(tex, vUv + px * vec2(1.0, 1.0)).rgb) * 0.25;
       if (thr > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(thr, thr + 0.7, l); c = min(c, vec3(14.0)); }
       gl_FragColor = vec4(c, 1.0);
     }`,
    { tex: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 1 } },
  );
  const blur = mk(
    `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
     void main(){
       vec3 c = texture2D(tex, vUv).rgb * 0.227027;
       c += (texture2D(tex, vUv + dir * 1.384615).rgb + texture2D(tex, vUv - dir * 1.384615).rgb) * 0.316216;
       c += (texture2D(tex, vUv + dir * 3.230769).rgb + texture2D(tex, vUv - dir * 3.230769).rgb) * 0.070270;
       gl_FragColor = vec4(c, 1.0);
     }`,
    { tex: { value: null }, dir: { value: new THREE.Vector2() } },
  );
  const comp = mk(
    `uniform sampler2D tex; uniform sampler2D b0; uniform sampler2D b1; uniform sampler2D b2; uniform sampler2D b3;
     uniform float strength; uniform float vig; varying vec2 vUv;
     void main(){
       vec3 c = texture2D(tex, vUv).rgb;
       c += (texture2D(b0, vUv).rgb * 0.35 + texture2D(b1, vUv).rgb * 0.3 + texture2D(b2, vUv).rgb * 0.2 + texture2D(b3, vUv).rgb * 0.15) * strength;
       vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * vig;
       gl_FragColor = vec4(c, 1.0);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
    { tex: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, strength: { value: 0.6 }, vig: { value: 0.35 } },
  );

  interface Level {
    w: number;
    h: number;
    a: THREE.WebGLRenderTarget;
    b: THREE.WebGLRenderTarget;
  }
  let rt: THREE.WebGLRenderTarget | null = null;
  let levels: Level[] = [];
  let W = 0;
  let H = 0;
  let samples = -1;
  const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const;

  function size(w: number, h: number, msaa: number): void {
    if (w === W && h === H && msaa === samples) return;
    W = w;
    H = h;
    samples = msaa;
    rt?.dispose();
    levels.forEach((l) => {
      l.a.dispose();
      l.b.dispose();
    });
    rt = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: true, samples: msaa });
    levels = [2, 4, 8, 16].map((d) => {
      const lw = Math.max(2, (w / d) | 0);
      const lh = Math.max(2, (h / d) | 0);
      return { w: lw, h: lh, a: new THREE.WebGLRenderTarget(lw, lh, opt), b: new THREE.WebGLRenderTarget(lw, lh, opt) };
    });
  }
  function pass(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(quad, ocam);
  }

  const last: FrameInfo = { calls: 0, triangles: 0, textures: 0, geometries: 0 };

  return {
    renderer,
    resize(q, camera, ratio = 1) {
      const w = Math.max(2, Math.floor(canvas.clientWidth * ratio));
      const h = Math.max(2, Math.floor(canvas.clientHeight * ratio));
      if (canvas.width !== w || canvas.height !== h) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      size(w, h, q.msaa);
    },
    render(scene, camera, bloom, before) {
      if (!rt) return;
      renderer.info.reset();
      before?.(renderer);
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      if (bloom && bloom.strength > 0) {
        let src = rt.texture;
        let sw = W;
        let sh = H;
        levels.forEach((l, i) => {
          down.uniforms.tex.value = src;
          down.uniforms.px.value.set(0.5 / sw, 0.5 / sh);
          down.uniforms.thr.value = i === 0 ? bloom.threshold : 0;
          pass(down, l.a);
          blur.uniforms.tex.value = l.a.texture;
          blur.uniforms.dir.value.set(1 / l.w, 0);
          pass(blur, l.b);
          blur.uniforms.tex.value = l.b.texture;
          blur.uniforms.dir.value.set(0, 1 / l.h);
          pass(blur, l.a);
          src = l.a.texture;
          sw = l.w;
          sh = l.h;
        });
      }
      comp.uniforms.tex.value = rt.texture;
      levels.forEach((l, i) => {
        comp.uniforms['b' + i].value = l.a.texture;
      });
      comp.uniforms.strength.value = bloom ? bloom.strength : 0;
      pass(comp, null);
      last.calls = renderer.info.render.calls;
      last.triangles = renderer.info.render.triangles;
      last.textures = renderer.info.memory.textures;
      last.geometries = renderer.info.memory.geometries;
    },
    envFromScene(scene, at, cubeSize = 128) {
      const crt = new THREE.WebGLCubeRenderTarget(cubeSize, { type: THREE.HalfFloatType });
      const cc = new THREE.CubeCamera(0.1, 800, crt);
      cc.position.copy(at);
      const pm = new THREE.PMREMGenerator(renderer);
      cc.update(renderer, scene);
      const tex = pm.fromCubemap(crt.texture).texture;
      crt.dispose();
      pm.dispose();
      renderer.setRenderTarget(null);
      return tex;
    },
    info: () => last,
    dispose() {
      rt?.dispose();
      levels.forEach((l) => {
        l.a.dispose();
        l.b.dispose();
      });
      [down, blur, comp].forEach((m) => m.dispose());
      tri.dispose();
      renderer.dispose();
    },
  };
}
