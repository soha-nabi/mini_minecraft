import type { BlockType } from '../types/sandbox';

export interface VoxelBlock {
  type: BlockType;
  meshIndex: number;
}

export class WorldGenerator3D {
  public static readonly CHUNK_SIZE = 36;
  public static readonly WORLD_HEIGHT = 16;
  public static readonly WATER_LEVEL = 2;

  // Discrete voxel map: key is "x,y,z"
  public blocks: Map<string, BlockType> = new Map();

  constructor() {
    this.generateTerrain();
  }

  public getBlockKey(x: number, y: number, z: number): string {
    return `${Math.round(x)},${Math.round(y)},${Math.round(z)}`;
  }

  public getBlock(x: number, y: number, z: number): BlockType | null {
    return this.blocks.get(this.getBlockKey(x, y, z)) ?? null;
  }

  public setBlock(x: number, y: number, z: number, type: BlockType): void {
    this.blocks.set(this.getBlockKey(x, y, z), type);
  }

  public removeBlock(x: number, y: number, z: number): BlockType | null {
    const key = this.getBlockKey(x, y, z);
    const existing = this.blocks.get(key);
    if (existing) {
      this.blocks.delete(key);
      return existing;
    }
    return null;
  }

  private generateTerrain(): void {
    const half = Math.floor(WorldGenerator3D.CHUNK_SIZE / 2);

    for (let x = -half; x <= half; x++) {
      for (let z = -half; z <= half; z++) {
        // Distance from island center
        const dist = Math.hypot(x, z);
        const islandMask = Math.max(0, 1 - dist / (half * 0.95));

        // Procedural elevation with undulating hills & stone ridges
        const hill =
          Math.sin(x * 0.22) * Math.cos(z * 0.22) * 2.5 +
          Math.sin(x * 0.45 + 1.2) * 1.5;
        const height = Math.floor(2 + islandMask * 4 + hill);

        // Fill columns
        for (let y = 0; y <= height; y++) {
          if (y === 0) {
            this.setBlock(x, y, z, 'stone');
          } else if (y < height - 1) {
            // Mineral ore veins embedded in deep stone layers
            const isCoal = (Math.sin(x * 1.5) * Math.cos(z * 1.5) > 0.6) && y <= 4;
            const isIron = (Math.cos(x * 2.1) * Math.sin(z * 2.1) > 0.75) && y <= 3;
            if (isIron) {
              this.setBlock(x, y, z, 'iron_ore');
            } else if (isCoal) {
              this.setBlock(x, y, z, 'coal_ore');
            } else {
              this.setBlock(x, y, z, y < 2 ? 'stone' : 'dirt');
            }
          } else {
            // Surface block
            if (y <= WorldGenerator3D.WATER_LEVEL + 1 && dist > half * 0.6) {
              this.setBlock(x, y, z, 'sand');
            } else if (height > 6) {
              this.setBlock(x, y, z, 'stone');
            } else {
              this.setBlock(x, y, z, 'grass');
            }
          }
        }

        // Surrounding water basin
        if (height < WorldGenerator3D.WATER_LEVEL) {
          for (let y = height + 1; y <= WorldGenerator3D.WATER_LEVEL; y++) {
            this.setBlock(x, y, z, 'water');
          }
        }
      }
    }

    // Plant trees on grass summits
    const treeLocations = [
      { x: -8, z: -6 },
      { x: -5, z: 8 },
      { x: 7, z: -8 },
      { x: 10, z: 4 },
      { x: -12, z: 2 },
      { x: 4, z: 10 },
      { x: -2, z: -11 },
      { x: 8, z: 9 },
    ];

    for (const loc of treeLocations) {
      this.growTree(loc.x, loc.z);
    }

    // Scatter surface stone boulders
    const stoneBoulders = [
      { x: 12, z: -4 },
      { x: -10, z: -10 },
      { x: 6, z: 12 },
    ];
    for (const b of stoneBoulders) {
      const surfaceY = this.getHighestY(b.x, b.z);
      if (surfaceY > 0) {
        this.setBlock(b.x, surfaceY + 1, b.z, 'stone');
        this.setBlock(b.x + 1, surfaceY + 1, b.z, 'stone');
        this.setBlock(b.x, surfaceY + 2, b.z, 'stone');
      }
    }

    // Plant Soha's Garden (flowering crop & garden bushes)
    const gardenY = this.getHighestY(3, 3);
    if (gardenY > 0) {
      this.setBlock(4, gardenY, 4, 'farmland');
      this.setBlock(4, gardenY + 1, 4, 'wheat_crop_2');
      this.setBlock(5, gardenY + 1, 3, 'leaves');
      this.setBlock(2, gardenY + 1, 4, 'leaves');
      this.setBlock(5, gardenY + 2, 3, 'torch');
    }
  }

  public getHighestY(x: number, z: number): number {
    for (let y = WorldGenerator3D.WORLD_HEIGHT; y >= 0; y--) {
      const b = this.getBlock(x, y, z);
      if (b && b !== 'water') {
        return y;
      }
    }
    return 0;
  }

  private growTree(x: number, z: number): void {
    const baseY = this.getHighestY(x, z);
    if (baseY <= WorldGenerator3D.WATER_LEVEL) return;

    const trunkHeight = 4;
    // Wood log trunk
    for (let y = 1; y <= trunkHeight; y++) {
      this.setBlock(x, baseY + y, z, 'wood_log');
    }

    // Leaf canopy
    const topY = baseY + trunkHeight;
    for (let lx = -2; lx <= 2; lx++) {
      for (let lz = -2; lz <= 2; lz++) {
        for (let ly = -1; ly <= 1; ly++) {
          if (Math.abs(lx) === 2 && Math.abs(lz) === 2 && ly === 1) continue;
          if (lx === 0 && lz === 0 && ly <= 0) continue; // Trunk space
          this.setBlock(x + lx, topY + ly, z + lz, 'leaves');
        }
      }
    }
    this.setBlock(x, topY + 2, z, 'leaves');
  }
}
