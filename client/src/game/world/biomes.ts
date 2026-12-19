import { fbm2 } from "./noise";

/** Biome ids map to the eight authored Aurastria macro-regions (PLAN.md §5). */
export type BiomeId =
  | "frozen-dawn-tundra"
  | "sky-cutter-mountains"
  | "verdant-spiritwood"
  | "great-river-spine"
  | "jaguar-veil-rainforest"
  | "painted-desert-wastes"
  | "emberback-archipelago"
  | "storm-coast-archipelago";

export interface TerrainSample {
  elevation: number; // 0..1
  moisture: number; // 0..1
  temperature: number; // 0..1
}

export const SEA_LEVEL = 0.32;
export const MOUNTAIN_LEVEL = 0.74;

/** Pure classifier: authored thresholds, no randomness. */
export function classifyBiome(sample: TerrainSample): BiomeId {
  const { elevation, moisture, temperature } = sample;
  if (elevation < SEA_LEVEL) {
    return temperature > 0.6 && moisture < 0.45 ? "emberback-archipelago" : "storm-coast-archipelago";
  }
  if (elevation >= MOUNTAIN_LEVEL) return "sky-cutter-mountains";
  if (temperature < 0.25) return "frozen-dawn-tundra";
  if (temperature > 0.65 && moisture < 0.35) return "painted-desert-wastes";
  if (temperature > 0.6 && moisture >= 0.6) return "jaguar-veil-rainforest";
  if (moisture >= 0.55) return "verdant-spiritwood";
  return "great-river-spine";
}

export interface WorldNoiseConfig {
  seed: number;
  /** World units per noise feature; larger = broader biomes. */
  scale?: number;
}

export function sampleTerrain(config: WorldNoiseConfig, x: number, y: number): TerrainSample {
  const scale = config.scale ?? 64;
  const nx = x / scale;
  const ny = y / scale;
  return {
    elevation: fbm2(config.seed, nx, ny, { octaves: 5 }),
    moisture: fbm2(config.seed + 7919, nx * 0.8, ny * 0.8, { octaves: 3 }),
    temperature: fbm2(config.seed + 104729, nx * 0.5, ny * 0.5, { octaves: 2 }),
  };
}
