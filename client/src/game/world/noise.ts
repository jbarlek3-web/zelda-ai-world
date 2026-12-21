import { hashCoordinates } from "./prng";

/** Deterministic 2D value-gradient noise in roughly [-1, 1]; seeded, no Math.random. */
const GRADIENTS: readonly (readonly [number, number])[] = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071],
];

const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;

function corner(seed: number, ix: number, iy: number, dx: number, dy: number): number {
  const t = 0.5 - dx * dx - dy * dy;
  if (t <= 0) return 0;
  const g = GRADIENTS[hashCoordinates(seed, ix, iy) & 7];
  const t2 = t * t;
  return t2 * t2 * (g[0] * dx + g[1] * dy);
}

/** 2D simplex noise, output normalized to approximately [-1, 1]. */
export function simplex2(seed: number, x: number, y: number): number {
  const s = (x + y) * F2;
  const i = Math.floor(x + s);
  const j = Math.floor(y + s);
  const t = (i + j) * G2;
  const x0 = x - (i - t);
  const y0 = y - (j - t);
  const i1 = x0 > y0 ? 1 : 0;
  const j1 = x0 > y0 ? 0 : 1;
  const n =
    corner(seed, i, j, x0, y0) +
    corner(seed, i + i1, j + j1, x0 - i1 + G2, y0 - j1 + G2) +
    corner(seed, i + 1, j + 1, x0 - 1 + 2 * G2, y0 - 1 + 2 * G2);
  return Math.max(-1, Math.min(1, n * 70));
}

export interface FbmOptions {
  octaves?: number;
  lacunarity?: number;
  gain?: number;
}

/** Fractal Brownian motion over simplex noise, normalized to [0, 1]. */
export function fbm2(seed: number, x: number, y: number, options: FbmOptions = {}): number {
  const { octaves = 4, lacunarity = 2, gain = 0.5 } = options;
  let amplitude = 1;
  let frequency = 1;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < octaves; o += 1) {
    sum += amplitude * simplex2(seed + o * 101, x * frequency, y * frequency);
    norm += amplitude;
    amplitude *= gain;
    frequency *= lacunarity;
  }
  return Math.max(0, Math.min(1, (sum / norm + 1) / 2));
}
