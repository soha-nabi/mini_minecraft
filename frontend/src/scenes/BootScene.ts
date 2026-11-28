import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    // Terrain tiles (64x42 base -> 2x SVG rasterization for crisp zoom)
    const terrains = [
      ['tile-grassland', '/assets/terrain/grassland.svg'],
      ['tile-grassland-road', '/assets/terrain/grassland_road.svg'],
      ['tile-forest', '/assets/terrain/forest.svg'],
      ['tile-water', '/assets/terrain/water.svg'],
      ['tile-sand', '/assets/terrain/sand.svg'],
      ['tile-farmland', '/assets/terrain/farmland.svg'],
      ['tile-mountain', '/assets/terrain/mountain.svg'],
    ] as const;

    for (const [key, url] of terrains) {
      this.load.svg(key, url, { scale: 2 });
    }

    // Environment props
    this.load.svg('prop-tree-pine', '/assets/environment/tree_pine.svg', { scale: 2 });
    this.load.svg('prop-tree-oak', '/assets/environment/tree_oak.svg', { scale: 2 });
    this.load.svg('prop-mountain', '/assets/environment/mountain_peak.svg', { scale: 2 });
    this.load.svg('prop-crop-wheat', '/assets/environment/crop_wheat.svg', { scale: 2 });

    // Buildings
    this.load.svg('bld-house', '/assets/buildings/house.svg', { scale: 2 });
    this.load.svg('bld-storehouse', '/assets/buildings/storehouse.svg', { scale: 2 });
    this.load.svg('bld-well', '/assets/buildings/well.svg', { scale: 2 });
    this.load.svg('bld-farm_shed', '/assets/buildings/farm_shed.svg', { scale: 2 });

    // Villager tunic variants
    for (let i = 0; i < 6; i += 1) {
      this.load.svg(`villager-${i}`, `/assets/characters/villager_${i}.svg`, { scale: 2 });
    }
  }

  create(): void {
    this.scene.start('WorldScene');
  }
}
