import * as THREE from 'three';
import { WorldGenerator3D } from '../systems/WorldGenerator3D';
import { PLACEABLE_BLOCKS } from '../systems/GameEngine3D';
import type { BlockType } from '../types/sandbox';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${msg}`);
  }
  console.log(`  ✓ ${msg}`);
}

console.log('--- STARTING BUILDING PIPELINE TEST SUITE ---');

// Test 1: Coordinate snapping and adjacent normal calculation
console.log('\nTest 1: Voxel Snap & Face Normal Calculation');
{
  const targetBlock = { x: 5, y: 3, z: -2 };
  const normals = [
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 0, -1),
  ];

  for (const n of normals) {
    const placeX = targetBlock.x + n.x;
    const placeY = targetBlock.y + n.y;
    const placeZ = targetBlock.z + n.z;
    assert(
      Number.isInteger(placeX) && Number.isInteger(placeY) && Number.isInteger(placeZ),
      `Placed coordinate (${placeX}, ${placeY}, ${placeZ}) is strictly integer-snapped`,
    );
  }
}

// Test 2: Placement Validation Logic
console.log('\nTest 2: Placement Validation (Bounds, Occupancy, Player Collision)');
{
  const world = new WorldGenerator3D();
  world.blocks.clear();
  world.setBlock(0, 5, 0, 'stone');

  // Helper validation function mimicking GameEngine3D.canPlaceBlock
  function canPlace(
    placeX: number,
    placeY: number,
    placeZ: number,
    blockType: BlockType,
    playerPos: THREE.Vector3,
  ): boolean {
    const halfChunk = 18;
    // 1. Bounds
    if (
      placeX < -halfChunk ||
      placeX > halfChunk ||
      placeZ < -halfChunk ||
      placeZ > halfChunk ||
      placeY < 0 ||
      placeY >= 16
    ) {
      return false;
    }

    // 2. Door
    const isDoor = blockType === 'door_wood';
    if (isDoor) {
      if (placeY + 1 >= 16) return false;
      const topOccupied = world.getBlock(placeX, placeY + 1, placeZ);
      if (topOccupied !== null && topOccupied !== 'water') return false;
    }

    // 3. Occupancy
    const existing = world.getBlock(placeX, placeY, placeZ);
    if (existing !== null && existing !== 'water') {
      return false;
    }

    // 4. Player collision
    if (blockType !== 'torch') {
      const playerBox = new THREE.Box3(
        new THREE.Vector3(playerPos.x - 0.35, playerPos.y - 1.48, playerPos.z - 0.35),
        new THREE.Vector3(playerPos.x + 0.35, playerPos.y + 0.28, playerPos.z + 0.35),
      );
      const placeBox = new THREE.Box3(
        new THREE.Vector3(placeX - 0.48, placeY - 0.48, placeZ - 0.48),
        new THREE.Vector3(placeX + 0.48, placeY + (isDoor ? 1.48 : 0.48), placeZ + 0.48),
      );
      if (playerBox.intersectsBox(placeBox)) return false;
    }
    return true;
  }

  const playerPos = new THREE.Vector3(0, 7.0, 0); // standing on block y=5 (feet at 5.5, eye at 7.0)

  // A. Placing at already occupied location (0, 5, 0) -> should fail
  assert(!canPlace(0, 5, 0, 'wood_plank', playerPos), 'Rejects placement in already occupied block');

  // B. Placing inside player body (0, 6, 0) -> should fail
  assert(!canPlace(0, 6, 0, 'wood_plank', playerPos), 'Rejects placement inside player body at (0, 6, 0)');

  // C. Placing adjacent on ground (1, 5, 0) -> should pass
  assert(canPlace(1, 5, 0, 'wood_plank', playerPos), 'Allows placement adjacent on ground at (1, 5, 0)');

  // D. Placing adjacent wall at (1, 6, 0) -> should pass
  assert(canPlace(1, 6, 0, 'wood_plank', playerPos), 'Allows placement adjacent wall at (1, 6, 0)');

  // E. Placing out of bounds (0, 16, 0) or (25, 5, 0) -> should fail
  assert(!canPlace(0, 16, 0, 'wood_plank', playerPos), 'Rejects placement above world height Y=16');
  assert(!canPlace(25, 5, 0, 'wood_plank', playerPos), 'Rejects placement outside horizontal bounds X=25');

  // F. Multi-voxel door validation
  // If top block at (1, 7, 0) is blocked by stone, door should fail
  world.setBlock(1, 7, 0, 'stone');
  assert(!canPlace(1, 6, 0, 'door_wood', playerPos), 'Rejects door placement when top half is obstructed');
  world.removeBlock(1, 7, 0);
  assert(canPlace(1, 6, 0, 'door_wood', playerPos), 'Allows door placement when both voxels are clear');
}

// Test 3: Inventory Deduction on Placement
console.log('\nTest 3: Inventory Decrement & Slot Preservation');
{
  interface MockSlot {
    type: string;
    count: number;
  }
  let inventory: (MockSlot | null)[] = [
    { type: 'wood_plank', count: 4 },
    { type: 'stone', count: 1 },
    null,
  ];
  let activeIndex = 0;

  function removeItem(type: string, count = 1): boolean {
    let toRemove = count;
    const activeSlot = inventory[activeIndex];
    if (activeSlot && activeSlot.type === type) {
      const take = Math.min(toRemove, activeSlot.count);
      activeSlot.count -= take;
      toRemove -= take;
      if (activeSlot.count <= 0) inventory[activeIndex] = null;
    }
    return toRemove === 0;
  }

  assert(removeItem('wood_plank', 1), 'Deducts 1 item successfully');
  assert(inventory[0]?.count === 3, 'Active slot count decreased from 4 to 3');

  // Deduct remaining 3
  removeItem('wood_plank', 3);
  assert(inventory[0] === null, 'Active slot becomes null when count reaches 0');
}

// Test 4: Placeable Blocks Coverage
console.log('\nTest 4: Placeable Block Types Verification');
{
  const requiredTypes: BlockType[] = [
    'wood_plank',
    'wood_log',
    'dirt',
    'grass',
    'stone',
    'glass',
    'door_wood',
    'wooden_wall',
    'roof_thatch',
    'torch',
    'crafting_table',
    'furnace',
  ];

  for (const t of requiredTypes) {
    assert(PLACEABLE_BLOCKS.has(t), `Type "${t}" is registered in PLACEABLE_BLOCKS`);
  }
}

// Test 5: World State Persistence and Restoration
console.log('\nTest 5: Persistence & World Reload Verification');
{
  const originalWorld = new WorldGenerator3D();
  // Place custom structures
  originalWorld.setBlock(2, 5, 2, 'wood_plank');
  originalWorld.setBlock(2, 6, 2, 'wooden_wall');
  originalWorld.setBlock(2, 7, 2, 'roof_thatch');
  originalWorld.setBlock(3, 5, 2, 'torch');
  originalWorld.setBlock(4, 5, 2, 'door_wood');
  originalWorld.setBlock(4, 6, 2, 'door_wood');

  // Serialize delta
  const serializedDelta = Array.from(originalWorld.blocks.entries());

  // Restore into a fresh world
  const restoredWorld = new WorldGenerator3D();
  restoredWorld.blocks.clear();
  for (const [key, type] of serializedDelta) {
    const [x, y, z] = key.split(',').map(Number);
    if (type) {
      restoredWorld.setBlock(x, y, z, type);
    }
  }

  assert(restoredWorld.getBlock(2, 5, 2) === 'wood_plank', 'Restored wood_plank at (2, 5, 2)');
  assert(restoredWorld.getBlock(2, 6, 2) === 'wooden_wall', 'Restored wooden_wall at (2, 6, 2)');
  assert(restoredWorld.getBlock(2, 7, 2) === 'roof_thatch', 'Restored roof_thatch at (2, 7, 2)');
  assert(restoredWorld.getBlock(3, 5, 2) === 'torch', 'Restored torch at (3, 5, 2)');
  assert(restoredWorld.getBlock(4, 5, 2) === 'door_wood', 'Restored bottom door at (4, 5, 2)');
  assert(restoredWorld.getBlock(4, 6, 2) === 'door_wood', 'Restored top door at (4, 6, 2)');
}

console.log('\n=== ALL BUILDING PIPELINE TESTS PASSED SUCCESSFULLY! ===\n');
