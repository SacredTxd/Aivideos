// The typefaces, bundled with the app so it works offline: two for everything in English (only their Latin files are
// included), and one for Chinese, cut down to the characters the game shows (see tools/zh-font.py).
import bricolage from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2?url';
import atkinson from '@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?url';
import notoSC from './fonts-zh/noto-serif-sc-subset.woff2?url';

/** Resolves when the typefaces are ready, or straight away if they cannot load (system fonts are used instead). */
export async function loadFonts(): Promise<void> {
  if (typeof FontFace === 'undefined' || !document.fonts) return;
  // Atkinson draws its zero with a slash, which reads badly in "300 N", so body text takes its digits from Bricolage.
  const faces = [
    new FontFace('Bricolage Grotesque', `url(${bricolage}) format('woff2')`, { weight: '200 800' }),
    new FontFace('Atkinson Hyperlegible Next', `url(${atkinson}) format('woff2')`, { weight: '200 800', unicodeRange: 'U+0-2F, U+3A-10FFFF' }),
    new FontFace('Atkinson Hyperlegible Next', `url(${bricolage}) format('woff2')`, { weight: '200 800', unicodeRange: 'U+30-39' }),
    new FontFace('Noto Serif SC', `url(${notoSC}) format('woff2')`, { weight: '200 900', unicodeRange: 'U+3000-303F, U+4E00-9FFF, U+FF00-FFEF' }),
  ];
  await Promise.all(
    faces.map(async (f) => {
      try {
        document.fonts.add(await f.load());
      } catch {}
    }),
  );
}
