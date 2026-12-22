// The two typefaces, bundled with the app so it works offline. Only the Latin files are included.
import bricolage from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2?url';
import atkinson from '@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?url';

/** Resolves when both typefaces are ready, or straight away if they cannot load (system fonts are used instead). */
export async function loadFonts(): Promise<void> {
  if (typeof FontFace === 'undefined' || !document.fonts) return;
  const faces = [new FontFace('Bricolage Grotesque', `url(${bricolage}) format('woff2')`, { weight: '200 800' }), new FontFace('Atkinson Hyperlegible Next', `url(${atkinson}) format('woff2')`, { weight: '200 800' })];
  await Promise.all(
    faces.map(async (f) => {
      try {
        document.fonts.add(await f.load());
      } catch {}
    }),
  );
}
