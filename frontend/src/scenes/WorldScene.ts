import Phaser from 'phaser';
import { useWorldStore } from '../hooks/useWorldStore';
import {
  TILE_HEIGHT,
  TILE_WIDTH,
  gridToScreen,
  isoDepth,
  screenToGrid,
} from '../systems/isometric';
import type { AgentData, BuildingData, TileData, WorldStateData } from '../types/world';

interface AgentVisual {
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  actionBadge: Phaser.GameObjects.Arc;
  lastX: number;
  lastY: number;
}

const ACTION_BADGE_COLORS: Record<string, number> = {
  eat: 0xf59e0b,
  drink: 0x38bdf8,
  rest: 0x818cf8,
  gather_food: 0x84cc16,
  gather_wood: 0x10b981,
  build_shelter: 0xf97316,
  cooperate: 0xec4899,
  explore: 0xe2e8f0,
};

export class WorldScene extends Phaser.Scene {
  private tileSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private propSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private buildingSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private agentVisuals: Map<number, AgentVisual> = new Map();

  private hoverGraphics!: Phaser.GameObjects.Graphics;
  private selectGraphics!: Phaser.GameObjects.Graphics;
  private atmosphereOverlay!: Phaser.GameObjects.Rectangle;
  private rainDrops: Phaser.GameObjects.Line[] = [];

  private unsubscribeStore: (() => void) | null = null;
  private lastCameraSeq = 0;
  private renderedWorldId: string | null = null;
  private lastBuildingsKey = '';

  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super('WorldScene');
  }

  create(): void {
    this.hoverGraphics = this.add.graphics().setDepth(9000);
    this.selectGraphics = this.add.graphics().setDepth(9001);

    this.atmosphereOverlay = this.add
      .rectangle(0, 0, 4000, 4000, 0x0f172a, 0)
      .setScrollFactor(0)
      .setOrigin(0.5)
      .setDepth(10000);

    for (let i = 0; i < 45; i += 1) {
      const x = Phaser.Math.Between(-900, 900);
      const y = Phaser.Math.Between(-500, 500);
      const drop = this.add
        .line(x, y, 0, 0, -4, 14, 0x93c5fd, 0.42)
        .setScrollFactor(0)
        .setDepth(10001)
        .setVisible(false);
      this.rainDrops.push(drop);
    }

    this.setupCameraControls();
    this.setupPointerInteraction();

    const initial = useWorldStore.getState().world;
    if (initial) {
      this.syncWorld(initial, true);
      this.centerOnSettlement(initial);
    }

    this.unsubscribeStore = useWorldStore.subscribe((state, prevState) => {
      if (state.world && state.world !== prevState.world) {
        const isNewWorld =
          state.world.id !== this.renderedWorldId ||
          (state.world.tick === 0 && Boolean(prevState.world && prevState.world.tick > 0));
        this.syncWorld(state.world, isNewWorld);
        if (isNewWorld && state.world.id !== prevState.world?.id) {
          this.centerOnSettlement(state.world);
        }
      }

      if (
        state.selectedTile !== prevState.selectedTile ||
        state.selectedAgentId !== prevState.selectedAgentId
      ) {
        this.drawSelectionHighlight();
      }

      if (
        state.cameraActionSeq &&
        state.cameraActionSeq.seq !== this.lastCameraSeq
      ) {
        this.lastCameraSeq = state.cameraActionSeq.seq;
        this.handleCameraCommand(state.cameraActionSeq.kind);
      }
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribeStore?.();
      this.unsubscribeStore = null;
    });
  }

  update(_time: number, delta: number): void {
    const cam = this.cameras.main;
    const panSpeed = (420 / cam.zoom) * (delta / 1000);
    if (this.cursors && this.wasd) {
      if (this.cursors.left.isDown || this.wasd.A.isDown) cam.scrollX -= panSpeed;
      if (this.cursors.right.isDown || this.wasd.D.isDown) cam.scrollX += panSpeed;
      if (this.cursors.up.isDown || this.wasd.W.isDown) cam.scrollY -= panSpeed;
      if (this.cursors.down.isDown || this.wasd.S.isDown) cam.scrollY += panSpeed;
    }

    // Animate rain streaks if weather is rain
    const weather = useWorldStore.getState().world?.environment.weather;
    const isRain = weather === 'rain';
    for (const drop of this.rainDrops) {
      drop.setVisible(isRain);
      if (isRain) {
        drop.x -= 180 * (delta / 1000);
        drop.y += 520 * (delta / 1000);
        if (drop.y > this.scale.height + 40) {
          drop.y = -40;
          drop.x = Phaser.Math.Between(0, this.scale.width + 200);
        }
      }
    }
  }

  private setupCameraControls(): void {
    const cam = this.cameras.main;
    cam.setZoom(1.1);
    cam.setBackgroundColor('#0e1621');

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    this.input.on(
      'wheel',
      (
        _pointer: Phaser.Input.Pointer,
        _currentlyOver: unknown,
        _dx: number,
        dy: number,
      ) => {
        const nextZoom = Phaser.Math.Clamp(cam.zoom - dy * 0.001, 0.55, 2.4);
        cam.setZoom(nextZoom);
      },
    );
  }

  private setupPointerInteraction(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown() || pointer.rightButtonDown() || pointer.middleButtonDown()) {
        this.isDragging = true;
        this.dragMoved = false;
        this.dragStartX = pointer.x;
        this.dragStartY = pointer.y;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isDragging && pointer.isDown) {
        const dx = pointer.x - this.dragStartX;
        const dy = pointer.y - this.dragStartY;
        if (Math.hypot(dx, dy) > 5) {
          this.dragMoved = true;
        }
        const cam = this.cameras.main;
        cam.scrollX -= (pointer.x - pointer.prevPosition.x) / cam.zoom;
        cam.scrollY -= (pointer.y - pointer.prevPosition.y) / cam.zoom;
      }
      this.drawHoverDiamond(pointer);
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const wasDrag = this.dragMoved;
      this.isDragging = false;
      this.dragMoved = false;
      if (wasDrag) return;

      const world = useWorldStore.getState().world;
      if (!world) return;

      const gridPos = screenToGrid(pointer.worldX, pointer.worldY);
      if (
        gridPos.x < 0 ||
        gridPos.y < 0 ||
        gridPos.x >= world.width ||
        gridPos.y >= world.height
      ) {
        return;
      }

      const activeTool = useWorldStore.getState().activeTool;
      if (activeTool.mode === 'paint_terrain') {
        void useWorldStore.getState().performWorldAction({
          action_type: 'paint_terrain',
          x: gridPos.x,
          y: gridPos.y,
          terrain: activeTool.terrain,
        });
        return;
      }
      if (activeTool.mode === 'place_building') {
        void useWorldStore.getState().performWorldAction({
          action_type: 'place_building',
          x: gridPos.x,
          y: gridPos.y,
          building_kind: activeTool.buildingKind,
        });
        return;
      }

      // Inspect mode: prioritize clicking a nearby inhabitant on screen, otherwise tile
      const clickedAgent = this.findAgentNearPointer(pointer.worldX, pointer.worldY, world);
      if (clickedAgent) {
        useWorldStore.getState().selectAgent(clickedAgent.id);
      } else {
        useWorldStore.getState().selectTile({ x: gridPos.x, y: gridPos.y });
      }
    });
  }

  private findAgentNearPointer(
    worldX: number,
    worldY: number,
    world: WorldStateData,
  ): AgentData | null {
    let best: AgentData | null = null;
    let bestDist = 22;
    for (const agent of world.agents) {
      if (!agent.alive) continue;
      const visual = this.agentVisuals.get(agent.id);
      const ax = visual ? visual.sprite.x : gridToScreen(agent.x, agent.y).x;
      const ay = visual
        ? visual.sprite.y - 10
        : gridToScreen(agent.x, agent.y).y + TILE_HEIGHT / 2 - 10;
      const dist = Math.hypot(worldX - ax, worldY - ay);
      if (dist < bestDist) {
        bestDist = dist;
        best = agent;
      }
    }
    return best;
  }

  private handleCameraCommand(kind: 'zoomIn' | 'zoomOut' | 'center'): void {
    const cam = this.cameras.main;
    if (kind === 'zoomIn') {
      cam.setZoom(Phaser.Math.Clamp(cam.zoom + 0.2, 0.55, 2.4));
    } else if (kind === 'zoomOut') {
      cam.setZoom(Phaser.Math.Clamp(cam.zoom - 0.2, 0.55, 2.4));
    } else if (kind === 'center') {
      const world = useWorldStore.getState().world;
      if (world) this.centerOnSettlement(world);
    }
  }

  private centerOnSettlement(world: WorldStateData): void {
    const center = gridToScreen(Math.floor(world.width / 2), Math.floor(world.height / 2));
    this.cameras.main.centerOn(center.x, center.y + 40);
  }

  private clearAllObjects(): void {
    for (const s of this.tileSprites.values()) s.destroy();
    for (const s of this.propSprites.values()) s.destroy();
    for (const s of this.buildingSprites.values()) s.destroy();
    for (const v of this.agentVisuals.values()) {
      v.sprite.destroy();
      v.label.destroy();
      v.actionBadge.destroy();
    }
    this.tileSprites.clear();
    this.propSprites.clear();
    this.buildingSprites.clear();
    this.agentVisuals.clear();
    this.lastBuildingsKey = '';
  }

  private syncWorld(world: WorldStateData, rebuildTiles: boolean): void {
    if (rebuildTiles || this.tileSprites.size === 0 || world.id !== this.renderedWorldId) {
      this.clearAllObjects();
      this.renderedWorldId = world.id;
      for (const row of world.tiles) {
        for (const tile of row) {
          this.renderTile(tile);
        }
      }
    } else {
      for (const row of world.tiles) {
        for (const tile of row) {
          this.updateTileIfChanged(tile);
        }
      }
    }

    const buildingsKey = world.buildings.map((b) => `${b.id}:${b.kind}:${b.x},${b.y}`).join('|');
    if (buildingsKey !== this.lastBuildingsKey) {
      this.lastBuildingsKey = buildingsKey;
      this.syncBuildings(world.buildings);
    }

    this.syncAgents(world.agents, world.speed);
    this.syncAtmosphere(world);
    this.drawSelectionHighlight();
  }

  private tileTextureKey(tile: TileData): string {
    if (tile.terrain === 'grassland' && tile.road) {
      return 'tile-grassland-road';
    }
    return `tile-${tile.terrain}`;
  }

  private renderTile(tile: TileData): void {
    const key = `${tile.x},${tile.y}`;
    const pos = gridToScreen(tile.x, tile.y);
    const tex = this.tileTextureKey(tile);
    const sprite = this.add
      .image(pos.x, pos.y, tex)
      .setOrigin(0.5, 0)
      .setScale(0.5)
      .setDepth(isoDepth(tile.x, tile.y, 0));
    sprite.setData('tex', tex);
    this.tileSprites.set(key, sprite);

    this.renderTileProp(tile);
  }

  private updateTileIfChanged(tile: TileData): void {
    const key = `${tile.x},${tile.y}`;
    const existing = this.tileSprites.get(key);
    const tex = this.tileTextureKey(tile);
    if (!existing) {
      this.renderTile(tile);
      return;
    }
    if (existing.getData('tex') !== tex) {
      existing.setTexture(tex);
      existing.setData('tex', tex);
      this.renderTileProp(tile);
    }
  }

  private renderTileProp(tile: TileData): void {
    const key = `${tile.x},${tile.y}`;
    const oldProp = this.propSprites.get(key);
    if (oldProp) {
      oldProp.destroy();
      this.propSprites.delete(key);
    }

    if (tile.building_id) return;

    const center = gridToScreen(tile.x, tile.y);
    const cx = center.x;
    const cy = center.y + TILE_HEIGHT / 2;

    if (tile.terrain === 'forest') {
      const treeKey = (tile.x + tile.y) % 2 === 0 ? 'prop-tree-pine' : 'prop-tree-oak';
      const prop = this.add
        .image(cx, cy, treeKey)
        .setOrigin(0.5, 0.78)
        .setScale(0.5)
        .setDepth(isoDepth(tile.x, tile.y, 4));
      this.propSprites.set(key, prop);
    } else if (tile.terrain === 'mountain') {
      const prop = this.add
        .image(cx, cy, 'prop-mountain')
        .setOrigin(0.5, 0.6)
        .setScale(0.5)
        .setDepth(isoDepth(tile.x, tile.y, 4));
      this.propSprites.set(key, prop);
    } else if (tile.terrain === 'farmland') {
      const prop = this.add
        .image(cx, cy, 'prop-crop-wheat')
        .setOrigin(0.5, 0.65)
        .setScale(0.5)
        .setDepth(isoDepth(tile.x, tile.y, 2));
      this.propSprites.set(key, prop);
    }
  }

  private syncBuildings(buildings: BuildingData[]): void {
    for (const s of this.buildingSprites.values()) s.destroy();
    this.buildingSprites.clear();

    for (const b of buildings) {
      const pos = gridToScreen(b.x, b.y);
      const texKey = `bld-${b.kind}`;
      const sprite = this.add
        .image(pos.x, pos.y + TILE_HEIGHT / 2, texKey)
        .setOrigin(0.5, 0.74)
        .setScale(0.5)
        .setDepth(isoDepth(b.x, b.y, 4));
      this.buildingSprites.set(b.id, sprite);
    }
  }

  private syncAgents(agents: AgentData[], speed: number): void {
    const tweenDuration = Math.max(110, Math.min(480, 360 / Math.max(0.5, speed)));
    const aliveIds = new Set<number>();

    for (const agent of agents) {
      if (!agent.alive) continue;
      aliveIds.add(agent.id);

      const pos = gridToScreen(agent.x, agent.y);
      const targetX = pos.x;
      const targetY = pos.y + TILE_HEIGHT / 2;
      const depth = isoDepth(agent.x, agent.y, 6);

      let visual = this.agentVisuals.get(agent.id);
      if (!visual) {
        const sprite = this.add
          .image(targetX, targetY, `villager-${agent.color_index % 6}`)
          .setOrigin(0.5, 0.88)
          .setScale(0.48)
          .setDepth(depth);

        const label = this.add
          .text(targetX, targetY - 30, agent.name, {
            fontSize: '9px',
            fontFamily: 'Inter, sans-serif',
            color: '#f8fafc',
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            padding: { x: 3, y: 1 },
          })
          .setOrigin(0.5, 1)
          .setDepth(depth + 1);

        const actionBadge = this.add
          .circle(targetX + 8, targetY - 22, 3, ACTION_BADGE_COLORS[agent.current_action] ?? 0xe2e8f0)
          .setStrokeStyle(1, 0x0f172a)
          .setDepth(depth + 1);

        visual = {
          sprite,
          label,
          actionBadge,
          lastX: agent.x,
          lastY: agent.y,
        };
        this.agentVisuals.set(agent.id, visual);
      } else {
        const moved = visual.lastX !== agent.x || visual.lastY !== agent.y;
        visual.sprite.setDepth(depth);
        visual.label.setDepth(depth + 1);
        visual.actionBadge.setDepth(depth + 1);
        visual.actionBadge.setFillStyle(
          ACTION_BADGE_COLORS[agent.current_action] ?? 0xe2e8f0,
        );

        if (moved) {
          this.tweens.killTweensOf(visual.sprite);
          this.tweens.killTweensOf(visual.label);
          this.tweens.killTweensOf(visual.actionBadge);

          this.tweens.add({
            targets: visual.sprite,
            x: targetX,
            y: targetY,
            duration: tweenDuration,
            ease: 'Sine.easeInOut',
          });
          this.tweens.add({
            targets: visual.label,
            x: targetX,
            y: targetY - 30,
            duration: tweenDuration,
            ease: 'Sine.easeInOut',
          });
          this.tweens.add({
            targets: visual.actionBadge,
            x: targetX + 8,
            y: targetY - 22,
            duration: tweenDuration,
            ease: 'Sine.easeInOut',
          });

          visual.lastX = agent.x;
          visual.lastY = agent.y;
        }
      }
    }

    for (const [id, visual] of this.agentVisuals.entries()) {
      if (!aliveIds.has(id)) {
        visual.sprite.destroy();
        visual.label.destroy();
        visual.actionBadge.destroy();
        this.agentVisuals.delete(id);
      }
    }
  }

  private syncAtmosphere(world: WorldStateData): void {
    const { phase, weather } = world.environment;
    let color = 0x0f172a;
    let alpha = 0;

    if (phase === 'dawn') {
      color = 0xfdba74;
      alpha = 0.08;
    } else if (phase === 'dusk') {
      color = 0xf97316;
      alpha = 0.12;
    } else if (phase === 'night') {
      color = 0x0f172a;
      alpha = 0.34;
    }

    if (weather === 'rain' && phase === 'day') {
      color = 0x1e3a5f;
      alpha = 0.14;
    } else if (weather === 'drought' && phase === 'day') {
      color = 0xf59e0b;
      alpha = 0.1;
    }

    this.atmosphereOverlay.setFillStyle(color, alpha);
  }

  private drawDiamond(
    gfx: Phaser.GameObjects.Graphics,
    gx: number,
    gy: number,
    lineColor: number,
    fillColor: number,
    fillAlpha: number,
  ): void {
    const top = gridToScreen(gx, gy);
    const hw = TILE_WIDTH / 2;
    const hh = TILE_HEIGHT / 2;
    gfx.lineStyle(2, lineColor, 0.95);
    gfx.fillStyle(fillColor, fillAlpha);
    gfx.beginPath();
    gfx.moveTo(top.x, top.y);
    gfx.lineTo(top.x + hw, top.y + hh);
    gfx.lineTo(top.x, top.y + TILE_HEIGHT);
    gfx.lineTo(top.x - hw, top.y + hh);
    gfx.closePath();
    gfx.fillPath();
    gfx.strokePath();
  }

  private drawHoverDiamond(pointer: Phaser.Input.Pointer): void {
    this.hoverGraphics.clear();
    const world = useWorldStore.getState().world;
    if (!world) return;
    const gridPos = screenToGrid(pointer.worldX, pointer.worldY);
    if (
      gridPos.x >= 0 &&
      gridPos.y >= 0 &&
      gridPos.x < world.width &&
      gridPos.y < world.height
    ) {
      const tool = useWorldStore.getState().activeTool;
      const color = tool.mode === 'inspect' ? 0xf8fafc : 0xf59e0b;
      this.drawDiamond(this.hoverGraphics, gridPos.x, gridPos.y, color, color, 0.16);
    }
  }

  private drawSelectionHighlight(): void {
    this.selectGraphics.clear();
    const { world, selectedTile, selectedAgentId } = useWorldStore.getState();
    if (!world) return;

    if (selectedTile) {
      this.drawDiamond(
        this.selectGraphics,
        selectedTile.x,
        selectedTile.y,
        0x38bdf8,
        0x38bdf8,
        0.22,
      );
    } else if (selectedAgentId !== null) {
      const agent = world.agents.find((a) => a.id === selectedAgentId && a.alive);
      if (agent) {
        this.drawDiamond(
          this.selectGraphics,
          agent.x,
          agent.y,
          0xfbbf24,
          0xfbbf24,
          0.22,
        );
      }
    }
  }
}
