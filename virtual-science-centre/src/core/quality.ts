import type { Quality, QualityName } from './types';

export const QUALITY: Record<QualityName, Quality> = {
  // Low: no shadows or bloom, reduced pixel ratio and much thinner vegetation (section 11 of the brief).
  low: { name: 'low', pixelRatio: 0.75, msaa: 0, bloom: false, shadows: false, shadowSize: 1024, density: 0.3 },
  medium: { name: 'medium', pixelRatio: 1, msaa: 4, bloom: true, shadows: true, shadowSize: 1536, density: 0.65 },
  high: { name: 'high', pixelRatio: 2, msaa: 4, bloom: true, shadows: true, shadowSize: 2048, density: 1 },
};

export const isQualityName = (v: unknown): v is QualityName => v === 'low' || v === 'medium' || v === 'high';

/**
 * First guess at a preset from the GPU string. The app refines it with a short frame-time benchmark
 * (see main.ts) and the student can always override it in Settings.
 */
export function guessQuality(gl: WebGLRenderingContext | WebGL2RenderingContext): QualityName {
  let gpu = '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
  } catch {}
  if (/swiftshader|llvmpipe|software|basic render/.test(gpu)) return 'low';
  if (/intel|uhd|hd graphics|iris|mali|adreno|powervr|apple gpu/.test(gpu)) return /iris xe|apple m\d|apple gpu/.test(gpu) ? 'medium' : 'low';
  if (/rtx|radeon rx|geforce gtx 1[06-9]|arc/.test(gpu)) return 'high';
  return 'medium';
}

/**
 * Steps the preset down when the measured frame rate stays low. Feed it every frame's real duration.
 * Returns the preset to switch to, or null to stay.
 */
export class AutoQuality {
  private slow = 0;
  private settle = 0;
  constructor(private threshold = 1 / 24, private patience = 4) {}
  sample(current: QualityName, frameSeconds: number): QualityName | null {
    this.settle += frameSeconds;
    if (this.settle < 3) return null; // ignore start-up hitches
    this.slow = frameSeconds > this.threshold ? this.slow + frameSeconds : Math.max(0, this.slow - frameSeconds * 2);
    if (this.slow < this.patience) return null;
    this.slow = 0;
    this.settle = 0;
    return current === 'high' ? 'medium' : current === 'medium' ? 'low' : null;
  }
}
