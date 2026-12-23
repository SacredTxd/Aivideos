// The numbers of the wall of sizes. The wall is a scale of lengths: the middle of each picture stands where
// its size falls, and each metre along the wall is a factor of ten. Pure data, so that a test can check it.

/** the powers of ten at the two ends of the wall, which is as many metres long as there are powers between them */
export const FROM = -10.6;
export const TO = 9.6;

export interface Sized {
  id: string;
  /** what is measured, as it is written on the wall */
  label: string;
  /** the size in metres, as (number, power of ten) in standard form */
  size: [number, number];
  /** the size again in everyday units */
  everyday: string;
  /** which side of the scale the picture is on */
  above: boolean;
}

export const SIZES: Sized[] = [
  { id: 'atom', label: 'An atom', size: [1, -10], everyday: '0.1 nm', above: true },
  { id: 'dna', label: 'DNA, across', size: [2, -9], everyday: '2 nm', above: false },
  { id: 'virus', label: 'A flu virus', size: [1, -7], everyday: '100 nm', above: true },
  { id: 'cell', label: 'A red blood cell', size: [8, -6], everyday: '8 µm', above: false },
  { id: 'hair', label: 'A hair, across', size: [7, -5], everyday: '0.07 mm', above: true },
  { id: 'ant', label: 'An ant', size: [5, -3], everyday: '5 mm', above: false },
  { id: 'hand', label: 'A hand, across', size: [8, -2], everyday: '8 cm', above: true },
  { id: 'student', label: 'A student', size: [1.6, 0], everyday: '1.6 m', above: false },
  { id: 'bus', label: 'A bus', size: [1.2, 1], everyday: '12 m', above: true },
  { id: 'hill', label: 'Bukit Timah Hill', size: [1.64, 2], everyday: '164 m', above: false },
  { id: 'everest', label: 'Mount Everest', size: [8.85, 3], everyday: '8.85 km', above: true },
  { id: 'island', label: 'Singapore, east to west', size: [5, 4], everyday: '50 km', above: false },
  { id: 'earth', label: 'The Earth, across', size: [1.3, 7], everyday: '13 000 km', above: true },
  { id: 'jupiter', label: 'Jupiter, across', size: [1.4, 8], everyday: '140 000 km', above: false },
  { id: 'sun', label: 'The Sun, across', size: [1.4, 9], everyday: '1.4 million km', above: true },
];

export const metres = (s: Sized): number => s.size[0] * 10 ** s.size[1];
/** how far along the wall a size falls, in metres from its left end */
export const along = (size: number): number => Math.log10(size) - FROM;
