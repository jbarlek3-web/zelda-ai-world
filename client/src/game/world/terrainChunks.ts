import { type BiomeId, type WorldNoiseConfig, classifyBiome, sampleTerrain } from "./biomes";

export const CHUNK_SIZE = 16;

export interface TerrainChunk {
  cx: number;
  cy: number;
  size: number;
  elevation: Float32Array;
  biomes: BiomeId[];
}

export function chunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function generateChunk(config: WorldNoiseConfig, cx: number, cy: number, size = CHUNK_SIZE): TerrainChunk {
  const elevation = new Float32Array(size * size);
  const biomes: BiomeId[] = new Array(size * size);
  for (let ly = 0; ly < size; ly += 1) {
    for (let lx = 0; lx < size; lx += 1) {
      const sample = sampleTerrain(config, cx * size + lx, cy * size + ly);
      elevation[ly * size + lx] = sample.elevation;
      biomes[ly * size + lx] = classifyBiome(sample);
    }
  }
  return { cx, cy, size, elevation, biomes };
}

/** Bounded LRU chunk cache for streaming; evicts least-recently-used chunks beyond `capacity`. */
export class ChunkStore {
  private readonly chunks = new Map<string, TerrainChunk>();

  constructor(private readonly config: WorldNoiseConfig, private readonly capacity = 64) {}

  get(cx: number, cy: number): TerrainChunk {
    const key = chunkKey(cx, cy);
    const hit = this.chunks.get(key);
    if (hit) {
      this.chunks.delete(key);
      this.chunks.set(key, hit);
      return hit;
    }
    const chunk = generateChunk(this.config, cx, cy);
    this.chunks.set(key, chunk);
    while (this.chunks.size > this.capacity) {
      const oldest = this.chunks.keys().next().value as string;
      this.chunks.delete(oldest);
    }
    return chunk;
  }

  /** Chunks within `radius` of the chunk containing world position (x, y). */
  loadAround(x: number, y: number, radius = 1): TerrainChunk[] {
    const ccx = Math.floor(x / CHUNK_SIZE);
    const ccy = Math.floor(y / CHUNK_SIZE);
    const out: TerrainChunk[] = [];
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) out.push(this.get(ccx + dx, ccy + dy));
    }
    return out;
  }

  get size(): number {
    return this.chunks.size;
  }
}
