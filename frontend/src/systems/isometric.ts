export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface GridPoint {
  x: number;
  y: number;
}

/**
 * Convert diamond isometric grid coordinates (x, y) into world screen pixels.
 * The returned point corresponds to the top vertex of the 64x32 tile diamond.
 */
export function gridToScreen(
  x: number,
  y: number,
  tileWidth = TILE_WIDTH,
  tileHeight = TILE_HEIGHT,
): ScreenPoint {
  return {
    x: (x - y) * (tileWidth / 2),
    y: (x + y) * (tileHeight / 2),
  };
}

/**
 * Convert world screen pixels back into integer isometric grid coordinates.
 * Note: gridToScreen(x, y) returns the top vertex of tile (x, y), whose diamond
 * center sits at (screenX, screenY + tileHeight / 2).
 */
export function screenToGrid(
  screenX: number,
  screenY: number,
  tileWidth = TILE_WIDTH,
  tileHeight = TILE_HEIGHT,
): GridPoint {
  const x = screenX / tileWidth + screenY / tileHeight;
  const y = screenY / tileHeight - screenX / tileWidth;
  return {
    x: Math.floor(x),
    y: Math.floor(y),
  };
}

/**
 * Isometric painter's-algorithm depth key for proper front/back occlusion.
 */
export function isoDepth(x: number, y: number, layerOffset = 0): number {
  return (x + y) * 10 + layerOffset;
}
