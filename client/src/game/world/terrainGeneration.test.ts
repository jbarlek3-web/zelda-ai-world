import { describe, expect, it } from "vitest";
import { classifyBiome, sampleTerrain } from "./biomes";
import { fbm2, simplex2 } from "./noise";
import { CHUNK_SIZE, ChunkStore, generateChunk } from "./terrainChunks";

describe("noise", () => {
  it("is deterministic and bounded", () => {
    expect(simplex2(7, 1.3, 2.7)).toBe(simplex2(7, 1.3, 2.7));
    for (let i = 0; i < 500; i += 1) {
      const v = fbm2(42, i * 0.37, i * 0.91);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
  it("varies with seed", () => {
    expect(fbm2(1, 3.3, 4.4)).not.toBe(fbm2(2, 3.3, 4.4));
  });
});

describe("classifyBiome", () => {
  it("maps authored thresholds to regions", () => {
    expect(classifyBiome({ elevation: 0.8, moisture: 0.5, temperature: 0.5 })).toBe("sky-cutter-mountains");
    expect(classifyBiome({ elevation: 0.5, moisture: 0.5, temperature: 0.1 })).toBe("frozen-dawn-tundra");
    expect(classifyBiome({ elevation: 0.5, moisture: 0.2, temperature: 0.8 })).toBe("painted-desert-wastes");
    expect(classifyBiome({ elevation: 0.5, moisture: 0.8, temperature: 0.8 })).toBe("jaguar-veil-rainforest");
    expect(classifyBiome({ elevation: 0.5, moisture: 0.7, temperature: 0.5 })).toBe("verdant-spiritwood");
    expect(classifyBiome({ elevation: 0.5, moisture: 0.4, temperature: 0.5 })).toBe("great-river-spine");
    expect(classifyBiome({ elevation: 0.1, moisture: 0.2, temperature: 0.8 })).toBe("emberback-archipelago");
    expect(classifyBiome({ elevation: 0.1, moisture: 0.5, temperature: 0.5 })).toBe("storm-coast-archipelago");
  });
  it("produces several biomes across a large world", () => {
    const seen = new Set<string>();
    for (let y = -400; y < 400; y += 16) {
      for (let x = -400; x < 400; x += 16) seen.add(classifyBiome(sampleTerrain({ seed: 415 }, x, y)));
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });
});

describe("chunks", () => {
  it("generates identical chunks for the same seed and is seamless at borders", () => {
    const a = generateChunk({ seed: 9 }, 2, -1);
    expect(generateChunk({ seed: 9 }, 2, -1)).toEqual(a);
    const direct = sampleTerrain({ seed: 9 }, 2 * CHUNK_SIZE, -1 * CHUNK_SIZE);
    expect(a.elevation[0]).toBeCloseTo(direct.elevation, 5);
  });
  it("streams a bounded LRU window", () => {
    const store = new ChunkStore({ seed: 1 }, 10);
    expect(store.loadAround(0, 0, 1)).toHaveLength(9);
    store.loadAround(500, 500, 1);
    expect(store.size).toBeLessThanOrEqual(10);
  });
});
