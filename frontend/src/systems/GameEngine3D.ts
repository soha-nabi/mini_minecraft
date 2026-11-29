import * as THREE from 'three';
import { useSandboxStore } from '../hooks/useSandboxStore';
import { WorldGenerator3D } from './WorldGenerator3D';
import type { BlockType, FullWorldSaveData, ItemType } from '../types/sandbox';

export const BLOCK_COLORS: Record<BlockType, number> = {
  grass: 0x55aa44,
  dirt: 0x865f3d,
  stone: 0x888c94,
  coal_ore: 0x27272a,
  iron_ore: 0xca8a04,
  wood_log: 0x6e472b,
  wood_plank: 0xc89b5a,
  leaves: 0x2e8b57,
  sand: 0xe6cf8b,
  water: 0x3b82f6,
  glass: 0xdcfce7,
  crafting_table: 0xb45309,
  furnace: 0x475569,
  door_wood: 0x78350f,
  torch: 0xfbbf24,
  farmland: 0x3f1d0b,
  wheat_crop_0: 0x84cc16,
  wheat_crop_1: 0xa3e635,
  wheat_crop_2: 0xeab308,
  wooden_wall: 0x92400e,
  roof_thatch: 0xd97706,
};

export const PLACEABLE_BLOCKS = new Set<BlockType>([
  'grass',
  'dirt',
  'stone',
  'coal_ore',
  'iron_ore',
  'wood_log',
  'wood_plank',
  'leaves',
  'sand',
  'glass',
  'crafting_table',
  'furnace',
  'door_wood',
  'torch',
  'wooden_wall',
  'roof_thatch',
]);

interface DropEntity {
  id: string;
  type: ItemType;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  baseY: number;
  createdAt: number;
}

interface MobEntity {
  id: string;
  type: 'crawler' | 'night_stalker';
  mesh: THREE.Group;
  health: number;
  maxHealth: number;
  pos: THREE.Vector3;
  speed: number;
  damage: number;
  lastAttackTime: number;
  isHit: boolean;
  hitTimer: number;
}

export class GameEngine3D {
  public static instance: GameEngine3D | null = null;

  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public world: WorldGenerator3D;

  // Player physics state
  public playerPos: THREE.Vector3;
  public playerVel: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  public isGrounded = false;
  public pitch = 0;
  public yaw = 0;

  // Placement rotation & ghost preview
  public placementRotation = 0; // 0, 1, 2, 3 (90-deg steps)
  private ghostMesh: THREE.Mesh;
  private ghostMaterial: THREE.MeshBasicMaterial;
  private boxGhostGeo: THREE.BoxGeometry = new THREE.BoxGeometry(1.01, 1.01, 1.01);
  private doorGhostGeo: THREE.BoxGeometry = new THREE.BoxGeometry(0.9, 1.95, 0.2);
  private torchGhostGeo: THREE.BoxGeometry = new THREE.BoxGeometry(0.25, 0.7, 0.25);

  // Voxel meshes
  private voxelMeshGroup: THREE.Group = new THREE.Group();
  private blockInstancedMeshes: Map<BlockType, THREE.InstancedMesh> = new Map();

  // Target block highlight
  private highlightBox: THREE.LineSegments;
  public targetBlock: { x: number; y: number; z: number; normal: THREE.Vector3 } | null = null;

  // Entities
  private inhabitantMeshes: Map<number, THREE.Group> = new Map();
  private drops: DropEntity[] = [];
  private hostileMobs: MobEntity[] = [];
  private torchLights: THREE.PointLight[] = [];

  // Keys & pointer lock
  private keys: Record<string, boolean> = {};
  public isLocked = false;

  // Touch & Virtual controls state
  public virtualMove = new THREE.Vector3(0, 0, 0); // (strafe, 0, forward)
  private touchLookId: number | null = null;
  private prevTouchPos = { x: 0, y: 0 };
  public isTouchDevice = false;

  // Atmosphere
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;

  // Simulation timers
  private lastCropTick = 0;
  private lastShelterCheck = 0;
  private lastMobSpawnCheck = 0;
  private wasNight = false;

  constructor(container: HTMLElement) {
    GameEngine3D.instance = this;
    (window as unknown as { __gameEngine3D?: unknown }).__gameEngine3D = this;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.FogExp2(0x87ceeb, 0.025);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 100);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);

    // Initial terrain
    this.world = new WorldGenerator3D();
    const spawnY = this.world.getHighestY(0, 0) + 2.0;
    this.playerPos = new THREE.Vector3(0, spawnY, 0);
    this.camera.position.copy(this.playerPos);

    // Sunlight
    this.sunLight = new THREE.DirectionalLight(0xfffaed, 1.4);
    this.sunLight.position.set(20, 40, 20);
    this.sunLight.castShadow = true;
    this.scene.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    this.scene.add(this.hemiLight);

    this.scene.add(this.voxelMeshGroup);

    // Target block selection wireframe
    const boxGeo = new THREE.BoxGeometry(1.005, 1.005, 1.005);
    const boxEdges = new THREE.EdgesGeometry(boxGeo);
    this.highlightBox = new THREE.LineSegments(
      boxEdges,
      new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 }),
    );
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    // Ghost preview mesh for building placement
    this.ghostMaterial = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.45,
      wireframe: false,
    });
    this.ghostMesh = new THREE.Mesh(new THREE.BoxGeometry(1.01, 1.01, 1.01), this.ghostMaterial);
    this.ghostMesh.visible = false;
    this.scene.add(this.ghostMesh);

    this.rebuildVoxelMeshes();
    this.setupInhabitants();
    this.setupEventListeners(container);
  }

  public rebuildVoxelMeshes(): void {
    // Clear old instances
    while (this.voxelMeshGroup.children.length > 0) {
      this.voxelMeshGroup.remove(this.voxelMeshGroup.children[0]);
    }
    this.blockInstancedMeshes.clear();

    // Clear torch lights
    for (const light of this.torchLights) {
      this.scene.remove(light);
    }
    this.torchLights = [];

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const blockBuckets: Map<BlockType, THREE.Matrix4[]> = new Map();

    for (const [key, type] of this.world.blocks.entries()) {
      const [x, y, z] = key.split(',').map(Number);

      // Torch dynamic illumination
      if (type === 'torch') {
        const torchLight = new THREE.PointLight(0xfbbf24, 1.8, 12, 1.5);
        torchLight.position.set(x, y + 0.5, z);
        this.scene.add(torchLight);
        this.torchLights.push(torchLight);
      }

      // Occlusion culling for non-transparent solid cubes
      if (type !== 'water' && type !== 'glass' && type !== 'leaves' && type !== 'torch' && !type.startsWith('wheat_crop')) {
        const top = this.world.getBlock(x, y + 1, z);
        const btm = this.world.getBlock(x, y - 1, z);
        const l = this.world.getBlock(x - 1, y, z);
        const r = this.world.getBlock(x + 1, y, z);
        const f = this.world.getBlock(x, y, z + 1);
        const bk = this.world.getBlock(x, y, z - 1);
        if (top && btm && l && r && f && bk) {
          continue;
        }
      }

      if (!blockBuckets.has(type)) {
        blockBuckets.set(type, []);
      }
      const mat = new THREE.Matrix4().setPosition(x, y, z);
      blockBuckets.get(type)!.push(mat);
    }

    // InstancedMesh per block type
    for (const [type, matrices] of blockBuckets.entries()) {
      const isTransparent = type === 'water' || type === 'glass';
      const isCrop = type.startsWith('wheat_crop');
      const isTorch = type === 'torch';

      const color = BLOCK_COLORS[type] ?? 0xffffff;
      const material = new THREE.MeshLambertMaterial({
        color,
        transparent: isTransparent || isCrop,
        opacity: type === 'water' ? 0.72 : type === 'glass' ? 0.45 : isCrop ? 0.9 : 1.0,
      });

      // Crops & torches can use scaled geometry
      const geom = isTorch
        ? new THREE.BoxGeometry(0.2, 0.7, 0.2)
        : isCrop
        ? new THREE.BoxGeometry(0.8, type === 'wheat_crop_0' ? 0.3 : type === 'wheat_crop_1' ? 0.6 : 0.9, 0.8)
        : boxGeo;

      const instancedMesh = new THREE.InstancedMesh(geom, material, matrices.length);
      instancedMesh.castShadow = !isTransparent && !isCrop;
      instancedMesh.receiveShadow = true;

      for (let i = 0; i < matrices.length; i++) {
        instancedMesh.setMatrixAt(i, matrices[i]);
      }
      instancedMesh.instanceMatrix.needsUpdate = true;
      this.voxelMeshGroup.add(instancedMesh);
      this.blockInstancedMeshes.set(type, instancedMesh);
    }
  }

  private setupInhabitants(): void {
    const inhabitants = useSandboxStore.getState().inhabitants;
    for (const inh of inhabitants) {
      const group = new THREE.Group();

      if (inh.name === 'Soha') {
        // -------------------------------------------------------------
        // SOHA: CUSTOM 3D MINECRAFT CHARACTER MODEL
        // -------------------------------------------------------------
        const skinColor = 0xf8cfb2;
        const hairColor = 0x241a14;
        const tunicColor = 0xea771d;
        const jeansColor = 0x47789e;
        const whiteGlassesColor = 0xf8fafc;
        const lensColor = 0xe0f2fe;

        // 1. Head
        const headMat = new THREE.MeshLambertMaterial({ color: skinColor });
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), headMat);
        head.position.y = 1.45;
        group.add(head);

        // Facial Features: Eyes & Smile
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
        const eyeShineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const blushMat = new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.7 });

        // Left Eye
        const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.01), eyeMat);
        leftEye.position.set(-0.11, 1.47, 0.255);
        const leftShine = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.015), eyeShineMat);
        leftShine.position.set(-0.12, 1.49, 0.257);
        group.add(leftEye, leftShine);

        // Right Eye
        const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.01), eyeMat);
        rightEye.position.set(0.11, 1.47, 0.255);
        const rightShine = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.015), eyeShineMat);
        rightShine.position.set(0.1, 1.49, 0.257);
        group.add(rightEye, rightShine);

        // Cheeks Blush
        const leftBlush = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.01), blushMat);
        leftBlush.position.set(-0.15, 1.38, 0.255);
        const rightBlush = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.01), blushMat);
        rightBlush.position.set(0.15, 1.38, 0.255);
        group.add(leftBlush, rightBlush);

        // Smile
        const mouthMat = new THREE.MeshBasicMaterial({ color: 0xb45309 });
        const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.01), mouthMat);
        mouth.position.set(0, 1.33, 0.255);
        group.add(mouth);

        // 2. Signature Square White-Rimmed Glasses
        const frameMat = new THREE.MeshBasicMaterial({ color: whiteGlassesColor });
        const lensMat = new THREE.MeshBasicMaterial({ color: lensColor, transparent: true, opacity: 0.45 });

        // Left Glass Frame + Lens
        const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.02), frameMat);
        leftFrame.position.set(-0.11, 1.47, 0.265);
        const leftLens = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.025), lensMat);
        leftLens.position.set(-0.11, 1.47, 0.266);
        group.add(leftFrame, leftLens);

        // Right Glass Frame + Lens
        const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.02), frameMat);
        rightFrame.position.set(0.11, 1.47, 0.265);
        const rightLens = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.025), lensMat);
        rightLens.position.set(0.11, 1.47, 0.266);
        group.add(rightFrame, rightLens);

        // Glasses Nose Bridge & Temples
        const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.02), frameMat);
        noseBridge.position.set(0, 1.48, 0.265);
        const leftTemple = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.25), frameMat);
        leftTemple.position.set(-0.21, 1.48, 0.14);
        const rightTemple = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.25), frameMat);
        rightTemple.position.set(0.21, 1.48, 0.14);
        group.add(noseBridge, leftTemple, rightTemple);

        // 3. Voluminous Dark Hair & Flowing Side Locks
        const hairMat = new THREE.MeshLambertMaterial({ color: hairColor });

        // Top hair crown
        const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.56), hairMat);
        hairTop.position.set(0, 1.68, 0.01);
        group.add(hairTop);

        // Left hair lock draped over shoulder
        const leftHairLock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.44), hairMat);
        leftHairLock.position.set(-0.24, 1.34, 0.06);
        group.add(leftHairLock);

        // Right hair lock draped over shoulder
        const rightHairLock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.44), hairMat);
        rightHairLock.position.set(0.24, 1.34, 0.06);
        group.add(rightHairLock);

        // Back cascading hair
        const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.14), hairMat);
        backHair.position.set(0, 1.32, -0.22);
        group.add(backHair);

        // 4. Marigold Orange Embroidered Tunic / Blouse
        const tunicMat = new THREE.MeshLambertMaterial({ color: tunicColor });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.74, 0.34), tunicMat);
        body.position.y = 0.86;
        group.add(body);

        // V-neckline & Necklace
        const chestSkinMat = new THREE.MeshLambertMaterial({ color: skinColor });
        const chestSkin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.01), chestSkinMat);
        chestSkin.position.set(0, 1.15, 0.175);
        const necklaceMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
        const necklace = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.015), necklaceMat);
        necklace.position.set(0, 1.11, 0.18);
        group.add(chestSkin, necklace);

        // Floral Embroidery details on orange blouse
        const daisyWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const daisyGoldMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
        const daisyLeafMat = new THREE.MeshBasicMaterial({ color: 0x65a30d });

        // Left daisy flower motif
        const leftDaisy = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.01), daisyWhiteMat);
        leftDaisy.position.set(-0.13, 1.02, 0.175);
        const leftDaisyCenter = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.012), daisyGoldMat);
        leftDaisyCenter.position.set(-0.13, 1.02, 0.176);
        group.add(leftDaisy, leftDaisyCenter);

        // Right daisy flower motif
        const rightDaisy = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.01), daisyWhiteMat);
        rightDaisy.position.set(0.13, 1.02, 0.175);
        const rightDaisyCenter = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.012), daisyGoldMat);
        rightDaisyCenter.position.set(0.13, 1.02, 0.176);
        group.add(rightDaisy, rightDaisyCenter);

        // Embroidery green leaves
        const embLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.01), daisyLeafMat);
        embLeaf.position.set(0, 0.94, 0.175);
        group.add(embLeaf);

        // Bell Sleeves & Folded Arms with Bracelets
        const armMat = new THREE.MeshLambertMaterial({ color: tunicColor });
        const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.2), armMat);
        leftArm.position.set(-0.35, 0.88, 0.02);
        leftArm.rotation.z = -0.08;
        const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.2), armMat);
        rightArm.position.set(0.35, 0.88, 0.02);
        rightArm.rotation.z = 0.08;
        group.add(leftArm, rightArm);

        // Forearms & Hands folded in front
        const handGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
        const leftHand = new THREE.Mesh(handGeo, headMat);
        leftHand.position.set(-0.06, 0.62, 0.18);
        const rightHand = new THREE.Mesh(handGeo, headMat);
        rightHand.position.set(0.06, 0.62, 0.18);
        group.add(leftHand, rightHand);

        // Bracelets (black on right, silver on left)
        const blackBracelet = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.18), eyeMat);
        blackBracelet.position.set(-0.1, 0.66, 0.18);
        const silverBracelet = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.18), necklaceMat);
        silverBracelet.position.set(0.1, 0.66, 0.18);
        group.add(blackBracelet, silverBracelet);

        // 5. Light Blue Denim Jeans & Casual Shoes
        const jeansMat = new THREE.MeshLambertMaterial({ color: jeansColor });
        const shoeMat = new THREE.MeshLambertMaterial({ color: 0x292524 });

        // Left leg
        const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.24), jeansMat);
        leftLeg.position.set(-0.14, 0.28, 0);
        const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.28), shoeMat);
        leftShoe.position.set(-0.14, 0.05, 0.02);
        group.add(leftLeg, leftShoe);

        // Right leg
        const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.24), jeansMat);
        rightLeg.position.set(0.14, 0.28, 0);
        const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.28), shoeMat);
        rightShoe.position.set(0.14, 0.05, 0.02);
        group.add(rightLeg, rightShoe);

        // Face towards island spawn
        group.rotation.y = -Math.PI * 0.7;
      } else {
        // Standard Inhabitant
        // Head
        const headGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
        const headMat = new THREE.MeshLambertMaterial({ color: 0xffd1b3 });
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 1.45;
        group.add(head);

        // Body / Tunic
        const bodyGeo = new THREE.BoxGeometry(0.6, 0.75, 0.35);
        const bodyMat = new THREE.MeshLambertMaterial({ color: inh.color });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.85;
        group.add(body);

        // Legs
        const legGeo = new THREE.BoxGeometry(0.24, 0.55, 0.24);
        const legMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
        const leftLeg = new THREE.Mesh(legGeo, legMat);
        leftLeg.position.set(-0.15, 0.28, 0);
        const rightLeg = new THREE.Mesh(legGeo, legMat);
        rightLeg.position.set(0.15, 0.28, 0);
        group.add(leftLeg, rightLeg);
      }

      const groundY = this.world.getHighestY(inh.x, inh.z) + 0.5;
      group.position.set(inh.x, groundY, inh.z);
      this.scene.add(group);
      this.inhabitantMeshes.set(inh.id, group);
    }
  }

  private setupEventListeners(container: HTMLElement): void {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;

      if (e.code === 'KeyE') {
        this.handleInteractOrHarvest();
      } else if (e.code === 'KeyF') {
        // Quick eat selected food
        const store = useSandboxStore.getState();
        store.consumeFood(store.selectedHotbarIndex);
      } else if (e.code === 'KeyR') {
        // Rotate placement preview
        this.placementRotation = (this.placementRotation + 1) % 4;
        this.ghostMesh.rotation.y = this.placementRotation * (Math.PI / 2);
        useSandboxStore.getState().notify(`Rotation: ${this.placementRotation * 90}°`);
        this.raycastTargetBlock();
      } else if (e.code === 'KeyI') {
        useSandboxStore.getState().toggleInventory();
      } else if (e.code === 'KeyC') {
        useSandboxStore.getState().toggleCrafting();
      } else if (e.code === 'KeyM') {
        useSandboxStore.getState().toggleMissions();
      } else if (e.code.startsWith('Digit')) {
        const num = parseInt(e.code.replace('Digit', ''), 10);
        if (num >= 1 && num <= 9) {
          useSandboxStore.getState().setSelectedHotbarIndex(num - 1);
          this.raycastTargetBlock();
        }
      }
    });

    window.addEventListener('wheel', (e) => {
      if (!this.isLocked) return;
      const store = useSandboxStore.getState();
      const delta = Math.sign(e.deltaY);
      const nextIdx = (store.selectedHotbarIndex + delta + 9) % 9;
      store.setSelectedHotbarIndex(nextIdx);
      this.raycastTargetBlock();
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    container.addEventListener('click', () => {
      if (!this.isLocked && !useSandboxStore.getState().stats.isDead) {
        container.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === container;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isLocked) return;

      const sensitivity = 0.0022;
      this.yaw -= e.movementX * sensitivity;
      this.pitch -= e.movementY * sensitivity;
      this.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, this.pitch));
    });

    window.addEventListener('mousedown', (e) => {
      if (!this.isLocked) return;
      if (e.button === 0) {
        // Left click: Check combat hit on hostiles first, else Mine block
        if (!this.attackNearbyHostile()) {
          this.mineTargetBlock();
        }
      } else if (e.button === 2) {
        // Right click: Place block / till farmland / plant seed / eat
        this.handleRightClickAction();
      }
    });

    window.addEventListener('contextmenu', (e) => e.preventDefault());

    // Mobile Touch Look
    this.isTouchDevice = Boolean(
      typeof window !== 'undefined' &&
        ('ontouchstart' in window || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)),
    );

    container.addEventListener(
      'touchstart',
      (e) => {
        if (this.touchLookId !== null) return;
        const touch = e.changedTouches[0];
        if (touch) {
          this.touchLookId = touch.identifier;
          this.prevTouchPos = { x: touch.clientX, y: touch.clientY };
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'touchmove',
      (e) => {
        if (this.touchLookId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const touch = e.changedTouches[i];
          if (touch.identifier === this.touchLookId) {
            const dx = touch.clientX - this.prevTouchPos.x;
            const dy = touch.clientY - this.prevTouchPos.y;
            this.prevTouchPos = { x: touch.clientX, y: touch.clientY };

            const sensitivity = 0.0035;
            this.yaw -= dx * sensitivity;
            this.pitch -= dy * sensitivity;
            this.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, this.pitch));
            this.raycastTargetBlock();
            break;
          }
        }
      },
      { passive: true }
    );

    const endTouchLook = (e: TouchEvent) => {
      if (this.touchLookId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.touchLookId) {
          this.touchLookId = null;
          break;
        }
      }
    };
    window.addEventListener('touchend', endTouchLook);
    window.addEventListener('touchcancel', endTouchLook);

    window.addEventListener('resize', () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });
  }

  private raycastTargetBlock(): void {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    raycaster.far = 6.0;

    const intersections = raycaster.intersectObjects(this.voxelMeshGroup.children);
    if (intersections.length > 0) {
      const hit = intersections[0];
      const instancedMesh = hit.object as THREE.InstancedMesh;
      let bx: number;
      let by: number;
      let bz: number;

      if (instancedMesh && typeof hit.instanceId === 'number' && hit.instanceId >= 0) {
        const mat = new THREE.Matrix4();
        instancedMesh.getMatrixAt(hit.instanceId, mat);
        const blockPos = new THREE.Vector3().setFromMatrixPosition(mat);
        bx = Math.round(blockPos.x);
        by = Math.round(blockPos.y);
        bz = Math.round(blockPos.z);
      } else if (hit.point && hit.face) {
        const center = hit.point.clone().addScaledVector(hit.face.normal, -0.4);
        bx = Math.round(center.x);
        by = Math.round(center.y);
        bz = Math.round(center.z);
      } else {
        this.targetBlock = null;
        this.highlightBox.visible = false;
        this.ghostMesh.visible = false;
        return;
      }

      // Compute dominant normal
      let normal = new THREE.Vector3(0, 1, 0);
      if (hit.face) {
        const n = hit.face.normal;
        const absX = Math.abs(n.x);
        const absY = Math.abs(n.y);
        const absZ = Math.abs(n.z);
        if (absX >= absY && absX >= absZ) {
          normal.set(Math.sign(n.x), 0, 0);
        } else if (absY >= absX && absY >= absZ) {
          normal.set(0, Math.sign(n.y), 0);
        } else {
          normal.set(0, 0, Math.sign(n.z));
        }
      }

      this.targetBlock = { x: bx, y: by, z: bz, normal };
      this.highlightBox.position.set(bx, by, bz);
      this.highlightBox.visible = true;

      // Update ghost preview
      const placeX = bx + normal.x;
      const placeY = by + normal.y;
      const placeZ = bz + normal.z;
      this.updateGhostPreview(placeX, placeY, placeZ);
      return;
    }

    this.targetBlock = null;
    this.highlightBox.visible = false;
    this.ghostMesh.visible = false;
  }

  public canPlaceBlock(placeX: number, placeY: number, placeZ: number, blockType: BlockType): boolean {
    const halfChunk = Math.floor(WorldGenerator3D.CHUNK_SIZE / 2);
    // 1. World bounds check
    if (
      placeX < -halfChunk ||
      placeX > halfChunk ||
      placeZ < -halfChunk ||
      placeZ > halfChunk ||
      placeY < 0 ||
      placeY >= WorldGenerator3D.WORLD_HEIGHT
    ) {
      return false;
    }

    // 2. Multi-voxel check for door
    const isDoor = blockType === 'door_wood';
    if (isDoor) {
      if (placeY + 1 >= WorldGenerator3D.WORLD_HEIGHT) return false;
      const topOccupied = this.world.getBlock(placeX, placeY + 1, placeZ);
      if (topOccupied !== null && topOccupied !== 'water') return false;
    }

    // 3. Occupancy check
    const existing = this.world.getBlock(placeX, placeY, placeZ);
    if (existing !== null && existing !== 'water') {
      return false;
    }

    // 4. Player intersection check (solid blocks cannot intersect the player)
    if (blockType !== 'torch') {
      const playerBox = new THREE.Box3(
        new THREE.Vector3(this.playerPos.x - 0.35, this.playerPos.y - 1.48, this.playerPos.z - 0.35),
        new THREE.Vector3(this.playerPos.x + 0.35, this.playerPos.y + 0.28, this.playerPos.z + 0.35),
      );

      const placeBox = new THREE.Box3(
        new THREE.Vector3(placeX - 0.48, placeY - 0.48, placeZ - 0.48),
        new THREE.Vector3(placeX + 0.48, placeY + (isDoor ? 1.48 : 0.48), placeZ + 0.48),
      );

      if (playerBox.intersectsBox(placeBox)) {
        return false;
      }
    }

    return true;
  }

  private updateGhostPreview(placeX: number, placeY: number, placeZ: number): void {
    const store = useSandboxStore.getState();
    const activeSlot = store.inventory[store.selectedHotbarIndex];

    if (!activeSlot || (!activeSlot.isBlock && !PLACEABLE_BLOCKS.has(activeSlot.type as BlockType))) {
      this.ghostMesh.visible = false;
      return;
    }

    const blockType = activeSlot.type as BlockType;
    const isDoor = blockType === 'door_wood';
    const isTorch = blockType === 'torch';

    if (isDoor) {
      this.ghostMesh.geometry = this.doorGhostGeo;
      this.ghostMesh.position.set(placeX, placeY + 0.5, placeZ);
    } else if (isTorch) {
      this.ghostMesh.geometry = this.torchGhostGeo;
      this.ghostMesh.position.set(placeX, placeY, placeZ);
    } else {
      this.ghostMesh.geometry = this.boxGhostGeo;
      this.ghostMesh.position.set(placeX, placeY, placeZ);
    }

    this.ghostMesh.rotation.y = this.placementRotation * (Math.PI / 2);

    const isValid = this.canPlaceBlock(placeX, placeY, placeZ, blockType);
    if (isValid) {
      this.ghostMaterial.color.setHex(0x22c55e); // Green: valid
    } else {
      this.ghostMaterial.color.setHex(0xef4444); // Red: invalid
    }
    this.ghostMesh.visible = true;
  }

  public attackNearbyHostile(): boolean {
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    forward.y = this.pitch;
    forward.normalize();

    let hitMob: MobEntity | null = null;
    let minDistance = 3.5;

    for (const mob of this.hostileMobs) {
      const toMob = mob.pos.clone().sub(this.playerPos);
      const dist = toMob.length();
      if (dist < minDistance) {
        const dot = toMob.normalize().dot(forward);
        if (dot > 0.65) {
          hitMob = mob;
          minDistance = dist;
        }
      }
    }

    if (!hitMob) return false;

    // Determine damage based on equipped tool
    const store = useSandboxStore.getState();
    const activeSlot = store.inventory[store.selectedHotbarIndex];
    let damage = 5;

    if (activeSlot) {
      if (activeSlot.type === 'iron_sword') damage = 26;
      else if (activeSlot.type === 'stone_sword') damage = 18;
      else if (activeSlot.type === 'wooden_sword') damage = 12;
      else if (activeSlot.type.includes('axe')) damage = 9;
      else if (activeSlot.type.includes('pickaxe')) damage = 7;
      store.consumeDurability(store.selectedHotbarIndex);
    }

    hitMob.health -= damage;
    hitMob.isHit = true;
    hitMob.hitTimer = 0.2;

    // Knockback
    const knockbackDir = hitMob.pos.clone().sub(this.playerPos).setY(0).normalize();
    hitMob.pos.addScaledVector(knockbackDir, 1.2);

    store.notify(`Hit ${hitMob.type}! (-${damage} HP)`);

    if (hitMob.health <= 0) {
      // Mob died
      this.scene.remove(hitMob.mesh);
      this.hostileMobs = this.hostileMobs.filter((m) => m.id !== hitMob!.id);
      this.spawnFloatingDrop('raw_meat', hitMob.pos.x, hitMob.pos.y + 0.5, hitMob.pos.z);
      store.notify(`Slew nocturnal predator! Collected raw meat.`);
    }

    return true;
  }

  public mineTargetBlock(): void {
    if (!this.targetBlock) return;
    const { x, y, z } = this.targetBlock;
    const blockType = this.world.getBlock(x, y, z);
    if (!blockType || blockType === 'water') return;

    const store = useSandboxStore.getState();
    const activeSlot = store.inventory[store.selectedHotbarIndex];

    // Tool Tier & Requirement Validation
    const isPickaxe = activeSlot?.type.includes('pickaxe');
    const isStonePickOrBetter = activeSlot?.type === 'stone_pickaxe' || activeSlot?.type === 'iron_pickaxe';

    if (blockType === 'iron_ore') {
      if (!isStonePickOrBetter) {
        store.notify('Requires Stone Pickaxe or better to mine Iron Ore!');
        return;
      }
    } else if (blockType === 'stone' || blockType === 'coal_ore') {
      if (!isPickaxe) {
        store.notify('Requires a Pickaxe to mine stone and ores!');
        return;
      }
    }

    const removedType = this.world.removeBlock(x, y, z);
    if (!removedType) return;

    // If door was removed, also remove partner door block if present
    if (removedType === 'door_wood') {
      if (this.world.getBlock(x, y + 1, z) === 'door_wood') {
        this.world.removeBlock(x, y + 1, z);
      } else if (this.world.getBlock(x, y - 1, z) === 'door_wood') {
        this.world.removeBlock(x, y - 1, z);
      }
    }

    this.rebuildVoxelMeshes();
    void store.saveCurrentWorld();

    // Consume tool durability
    if (activeSlot && activeSlot.durability !== undefined) {
      store.consumeDurability(store.selectedHotbarIndex);
    }

    // Determine drop
    if (removedType === 'coal_ore') {
      this.spawnFloatingDrop('coal', x, y, z);
      store.trackMissionProgress('collect', 1, 'coal');
    } else if (removedType === 'iron_ore') {
      this.spawnFloatingDrop('iron_ore', x, y, z);
      store.trackMissionProgress('collect', 1, 'iron_ore');
    } else if (removedType === 'wood_log') {
      this.spawnFloatingDrop('wood_log', x, y, z);
      store.trackMissionProgress('collect', 1, 'wood_log');
    } else if (removedType === 'leaves') {
      if (Math.random() < 0.4) {
        this.spawnFloatingDrop('apple', x, y, z);
      } else {
        this.spawnFloatingDrop('stick', x, y, z);
      }
    } else if (removedType === 'wheat_crop_2') {
      // Harvesting fully grown wheat
      this.spawnFloatingDrop('wheat', x, y, z);
      this.spawnFloatingDrop('wheat_seeds', x, y + 0.2, z);
      this.world.setBlock(x, y, z, 'farmland');
      this.rebuildVoxelMeshes();
      store.trackMissionProgress('food', 1);
    } else if (removedType === 'wheat_crop_0' || removedType === 'wheat_crop_1') {
      // Premature harvest
      this.spawnFloatingDrop('wheat_seeds', x, y, z);
      this.world.setBlock(x, y, z, 'farmland');
      this.rebuildVoxelMeshes();
    } else if (removedType === 'grass') {
      this.spawnFloatingDrop('dirt', x, y, z);
    } else if (removedType === 'farmland') {
      this.spawnFloatingDrop('dirt', x, y, z);
    } else if (removedType === 'stone') {
      this.spawnFloatingDrop('stone', x, y, z);
      store.trackMissionProgress('collect', 1, 'stone');
    } else {
      // Exact item drop (doors, walls, roofs, torches, planks)
      this.spawnFloatingDrop(removedType, x, y, z);
    }

    store.updateStats({ stamina: -1.5 });
  }

  public handleRightClickAction(): void {
    const store = useSandboxStore.getState();
    const activeSlot = store.inventory[store.selectedHotbarIndex];

    // 1. Food consumption
    if (
      activeSlot &&
      (activeSlot.type === 'apple' ||
        activeSlot.type === 'bread' ||
        activeSlot.type === 'cooked_meat' ||
        activeSlot.type === 'raw_meat')
    ) {
      store.consumeFood(store.selectedHotbarIndex);
      return;
    }

    if (!this.targetBlock) return;
    const { x, y, z, normal } = this.targetBlock;
    const targetType = this.world.getBlock(x, y, z);

    // 2. Hoe tilling: turns grass or dirt into farmland
    if (activeSlot && activeSlot.type.includes('hoe')) {
      if (targetType === 'grass' || targetType === 'dirt') {
        this.world.setBlock(x, y, z, 'farmland');
        store.consumeDurability(store.selectedHotbarIndex);
        this.rebuildVoxelMeshes();
        store.notify('Tilled soil into Farmland! Ready for seeds.');
        return;
      }
    }

    // 3. Planting wheat seeds on farmland
    if (activeSlot && activeSlot.type === 'wheat_seeds') {
      if (targetType === 'farmland' && normal.y > 0) {
        const cropY = y + 1;
        if (!this.world.getBlock(x, cropY, z)) {
          this.world.setBlock(x, cropY, z, 'wheat_crop_0');
          store.removeItem('wheat_seeds', 1);
          this.rebuildVoxelMeshes();
          store.notify('Planted wheat crop! Water & sunlight will grow it.');
          return;
        }
      }
    }

    // 4. Block Placement
    if (!activeSlot) return;

    const blockType = activeSlot.type as BlockType;
    const isPlaceable = activeSlot.isBlock || PLACEABLE_BLOCKS.has(blockType);
    if (!isPlaceable) return;

    const placeX = x + normal.x;
    const placeY = y + normal.y;
    const placeZ = z + normal.z;

    if (!this.canPlaceBlock(placeX, placeY, placeZ, blockType)) {
      return;
    }

    if (blockType === 'door_wood') {
      this.world.setBlock(placeX, placeY, placeZ, 'door_wood');
      this.world.setBlock(placeX, placeY + 1, placeZ, 'door_wood');
    } else {
      this.world.setBlock(placeX, placeY, placeZ, blockType);
    }

    store.removeItem(activeSlot.type, 1);
    store.trackMissionProgress('build', 1);
    this.rebuildVoxelMeshes();
    void store.saveCurrentWorld();

    this.raycastTargetBlock();
  }

  public spawnFloatingDrop(type: ItemType, x: number, y: number, z: number): void {
    const geo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const mat = new THREE.MeshLambertMaterial({
      color: BLOCK_COLORS[type as BlockType] ?? 0xf59e0b,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + 0.35, z);
    this.scene.add(mesh);

    this.drops.push({
      id: `drop_${Date.now()}_${Math.random()}`,
      type,
      mesh,
      pos: new THREE.Vector3(x, y + 0.35, z),
      baseY: y + 0.35,
      createdAt: performance.now(),
    });
  }

  private handleInteractOrHarvest(): void {
    // Check if player is near any AI inhabitant
    const inhabitants = useSandboxStore.getState().inhabitants;
    for (const inh of inhabitants) {
      const dist = Math.hypot(this.playerPos.x - inh.x, this.playerPos.z - inh.z);
      if (dist < 3.2) {
        useSandboxStore.getState().setDialogue({
          inhabitant: inh,
          text: inh.dialogue,
        });
        return;
      }
    }

    // Check if near water to drink
    const floorBlock = this.world.getBlock(
      Math.round(this.playerPos.x),
      Math.round(this.playerPos.y - 1.2),
      Math.round(this.playerPos.z),
    );
    if (floorBlock === 'water') {
      useSandboxStore.getState().updateStats({ thirst: 25 });
      useSandboxStore.getState().notify('Drank fresh water from the stream! (+25 Thirst)');
    }
  }

  private updateCropGrowth(): void {
    let changed = false;
    for (const [key, type] of this.world.blocks.entries()) {
      if (type === 'wheat_crop_0') {
        this.world.blocks.set(key, 'wheat_crop_1');
        changed = true;
      } else if (type === 'wheat_crop_1') {
        this.world.blocks.set(key, 'wheat_crop_2');
        changed = true;
      }
    }
    if (changed) {
      this.rebuildVoxelMeshes();
      useSandboxStore.getState().notify('Your farmland crops have grown!');
    }
  }

  private checkShelter(): void {
    const px = Math.round(this.playerPos.x);
    const py = Math.floor(this.playerPos.y);
    const pz = Math.round(this.playerPos.z);

    // Overhead roof check: within 6 blocks up
    let hasRoof = false;
    for (let dy = 1; dy <= 6; dy++) {
      const block = this.world.getBlock(px, py + dy, pz);
      if (block && block !== 'water' && block !== 'leaves') {
        hasRoof = true;
        break;
      }
    }

    // Surrounding walls check: check all 4 cardinal directions within 5 blocks
    let wallsFound = 0;
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dz] of dirs) {
      for (let dist = 1; dist <= 5; dist++) {
        const block = this.world.getBlock(px + dx * dist, py, pz + dz * dist);
        if (block && block !== 'water') {
          wallsFound++;
          break;
        }
      }
    }

    const isSheltered = hasRoof && wallsFound >= 3;
    useSandboxStore.getState().setIsInShelter(isSheltered);
  }

  private spawnHostileMob(): void {
    if (this.hostileMobs.length >= 3) return;

    // Pick a spawn location around player at 16-24 blocks distance
    const angle = Math.random() * Math.PI * 2;
    const dist = 16 + Math.random() * 8;
    const sx = Math.round(this.playerPos.x + Math.cos(angle) * dist);
    const sz = Math.round(this.playerPos.z + Math.sin(angle) * dist);
    const sy = this.world.getHighestY(sx, sz) + 1;

    // Check light deterrence: don't spawn within 7 blocks of torches
    for (const torch of this.torchLights) {
      if (torch.position.distanceTo(new THREE.Vector3(sx, sy, sz)) < 7) {
        return;
      }
    }

    const group = new THREE.Group();

    // Body
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
    const bodyGeo = new THREE.BoxGeometry(0.7, 0.9, 0.7);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.55;
    group.add(body);

    // Glowing Red Eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const eyeGeo = new THREE.BoxGeometry(0.12, 0.08, 0.08);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.16, 0.75, 0.36);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.16, 0.75, 0.36);
    group.add(leftEye, rightEye);

    group.position.set(sx, sy, sz);
    this.scene.add(group);

    this.hostileMobs.push({
      id: `mob_${Date.now()}_${Math.random()}`,
      type: 'crawler',
      mesh: group,
      health: 30,
      maxHealth: 30,
      pos: new THREE.Vector3(sx, sy, sz),
      speed: 3.2,
      damage: 12,
      lastAttackTime: 0,
      isHit: false,
      hitTimer: 0,
    });
  }

  public respawn(): void {
    const spawnY = this.world.getHighestY(0, 0) + 2.0;
    this.playerPos.set(0, spawnY, 0);
    this.playerVel.set(0, 0, 0);
    this.camera.position.copy(this.playerPos);
    this.isGrounded = false;
  }

  public loadWorld(data: FullWorldSaveData): void {
    // Restore blocks
    if (data.blocksDelta && data.blocksDelta.length > 0) {
      this.world.blocks.clear();
      for (const [key, type] of data.blocksDelta) {
        const [x, y, z] = key.split(',').map(Number);
        if (type) {
          this.world.setBlock(x, y, z, type);
        } else {
          this.world.removeBlock(x, y, z);
        }
      }
      this.rebuildVoxelMeshes();
    }
    // Restore player
    this.playerPos.set(data.player.position[0], data.player.position[1], data.player.position[2]);
    this.yaw = data.player.yaw;
    this.pitch = data.player.pitch;
    this.camera.position.copy(this.playerPos);
  }

  public setVirtualMove(forward: number, strafe: number): void {
    this.virtualMove.set(strafe, 0, forward);
  }

  public triggerJump(): void {
    if (this.isGrounded) {
      this.playerVel.y = 8.5;
      this.isGrounded = false;
    }
  }

  public triggerMineOrAttack(): void {
    if (!this.attackNearbyHostile()) {
      this.mineTargetBlock();
    }
  }

  public triggerPlaceOrInteract(): void {
    this.handleRightClickAction();
  }

  public triggerRotate(): void {
    this.placementRotation = (this.placementRotation + 1) % 4;
    this.ghostMesh.rotation.y = this.placementRotation * (Math.PI / 2);
    useSandboxStore.getState().notify(`Rotation: ${this.placementRotation * 90}°`);
    this.raycastTargetBlock();
  }

  public triggerInteract(): void {
    this.handleInteractOrHarvest();
  }

  public update(delta: number): void {
    const store = useSandboxStore.getState();

    // Advance simulation day/night cycle
    store.advanceDayTime(delta * 0.005);
    const dayTime = store.dayTime;

    // Atmospheric lighting by time
    const sunAngle = dayTime * Math.PI * 2;
    this.sunLight.position.set(Math.cos(sunAngle) * 40, Math.sin(sunAngle) * 40, 20);
    const isDay = Math.sin(sunAngle) > 0;
    this.sunLight.intensity = isDay ? Math.sin(sunAngle) * 1.5 : 0.05;

    const skyColor = new THREE.Color().setHSL(0.58, 0.65, Math.max(0.06, Math.sin(sunAngle) * 0.5 + 0.3));
    this.scene.background = skyColor;
    if (this.scene.fog) this.scene.fog.color = skyColor;

    // Check Night Survival Mission
    const isNight = dayTime > 0.72 || dayTime < 0.22;
    if (this.wasNight && !isNight && !store.stats.isDead) {
      store.trackMissionProgress('survive', 1);
    }
    this.wasNight = isNight;

    // Hunger, Thirst & Starvation drain
    let hpDrain = 0;
    if (store.stats.hunger <= 0) hpDrain -= delta * 1.8;
    if (store.stats.thirst <= 0) hpDrain -= delta * 2.5;

    store.updateStats({
      hunger: -delta * 0.25,
      thirst: -delta * 0.38,
      health: hpDrain,
    });

    // Shelter check every 1.5s
    const now = performance.now();
    if (now - this.lastShelterCheck > 1500) {
      this.lastShelterCheck = now;
      this.checkShelter();
    }

    // Crop growth check every 45s
    if (now - this.lastCropTick > 45000) {
      this.lastCropTick = now;
      this.updateCropGrowth();
    }

    // Night hostile mob spawning
    if (isNight && now - this.lastMobSpawnCheck > 7000) {
      this.lastMobSpawnCheck = now;
      this.spawnHostileMob();
    } else if (!isNight && this.hostileMobs.length > 0) {
      // Burn mobs in daytime
      for (const mob of this.hostileMobs) {
        this.scene.remove(mob.mesh);
      }
      this.hostileMobs = [];
    }

    // Camera orientation
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    // Movement vectors
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    const moveDir = new THREE.Vector3(0, 0, 0);

    if (this.keys['KeyW']) moveDir.add(forward);
    if (this.keys['KeyS']) moveDir.sub(forward);
    if (this.keys['KeyD']) moveDir.add(right);
    if (this.keys['KeyA']) moveDir.sub(right);

    // Virtual Move input from touch controls
    if (this.virtualMove.z !== 0) {
      moveDir.addScaledVector(forward, this.virtualMove.z);
    }
    if (this.virtualMove.x !== 0) {
      moveDir.addScaledVector(right, this.virtualMove.x);
    }

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize();
      const speed = this.keys['ShiftLeft'] ? 8.5 : 5.0;
      this.playerVel.x = moveDir.x * speed;
      this.playerVel.z = moveDir.z * speed;
    } else {
      this.playerVel.x *= 0.78;
      this.playerVel.z *= 0.78;
    }

    // -------------------------------------------------------------
    // JUMP & GRAVITY PHYSICS FIX
    // -------------------------------------------------------------
    if (this.keys['Space'] && this.isGrounded) {
      this.playerVel.y = 8.5; // Jump impulse
      this.isGrounded = false;
    }

    // Apply continuous gravity
    this.playerVel.y -= 22.0 * delta;

    // Horizontal movement step with collision sliding
    const nextX = this.playerPos.x + this.playerVel.x * delta;
    const nextZ = this.playerPos.z + this.playerVel.z * delta;

    const bodyY = Math.floor(this.playerPos.y - 0.5);
    const feetCheckBlockX = this.world.getBlock(Math.round(nextX), bodyY, Math.round(this.playerPos.z));
    if (!feetCheckBlockX || feetCheckBlockX === 'water' || feetCheckBlockX.startsWith('wheat_crop')) {
      this.playerPos.x = nextX;
    }

    const feetCheckBlockZ = this.world.getBlock(Math.round(this.playerPos.x), bodyY, Math.round(nextZ));
    if (!feetCheckBlockZ || feetCheckBlockZ === 'water' || feetCheckBlockZ.startsWith('wheat_crop')) {
      this.playerPos.z = nextZ;
    }

    // Vertical movement step
    const nextY = this.playerPos.y + this.playerVel.y * delta;

    if (this.playerVel.y <= 0) {
      // Falling down: check floor landing
      const feetY = nextY - 1.5;
      const floorBlock = this.world.getBlock(
        Math.round(this.playerPos.x),
        Math.floor(feetY),
        Math.round(this.playerPos.z),
      );

      if (floorBlock && floorBlock !== 'water' && !floorBlock.startsWith('wheat_crop')) {
        this.playerPos.y = Math.floor(feetY) + 2.0;
        this.playerVel.y = 0;
        this.isGrounded = true;
      } else {
        this.playerPos.y = nextY;
        this.isGrounded = false;
      }
    } else {
      // Moving up: check ceiling collision
      const headY = nextY + 0.3;
      const ceilBlock = this.world.getBlock(
        Math.round(this.playerPos.x),
        Math.floor(headY),
        Math.round(this.playerPos.z),
      );

      if (ceilBlock && ceilBlock !== 'water' && !ceilBlock.startsWith('wheat_crop')) {
        this.playerVel.y = 0;
      } else {
        this.playerPos.y = nextY;
        this.isGrounded = false;
      }
    }

    this.camera.position.copy(this.playerPos);

    // Raycast target block
    this.raycastTargetBlock();

    // -------------------------------------------------------------
    // FLOATING DROPS UPDATE & MAGNETIC PICKUP
    // -------------------------------------------------------------
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const drop = this.drops[i];
      const elapsed = (now - drop.createdAt) / 1000;
      drop.mesh.position.y = drop.baseY + Math.sin(elapsed * 4) * 0.12;
      drop.mesh.rotation.y += 2.2 * delta;

      const dist = drop.mesh.position.distanceTo(this.playerPos);
      if (dist < 2.0) {
        // Magnetic pull
        drop.mesh.position.lerp(this.playerPos, 8.0 * delta);
        if (dist < 0.6) {
          store.addItem(drop.type, 1);
          this.scene.remove(drop.mesh);
          this.drops.splice(i, 1);
        }
      }
    }

    // -------------------------------------------------------------
    // HOSTILE MOBS AI & COMBAT
    // -------------------------------------------------------------
    for (const mob of this.hostileMobs) {
      if (mob.isHit) {
        mob.hitTimer -= delta;
        if (mob.hitTimer <= 0) {
          mob.isHit = false;
        }
      }

      // Check if player is protected by shelter
      if (!store.isInShelter) {
        const toPlayer = this.playerPos.clone().sub(mob.pos);
        const distToPlayer = toPlayer.length();

        // Check if mob deterred by torches
        let isNearTorch = false;
        for (const torch of this.torchLights) {
          if (torch.position.distanceTo(mob.pos) < 6) {
            isNearTorch = true;
            break;
          }
        }

        if (!isNearTorch && distToPlayer > 1.2 && distToPlayer < 22) {
          toPlayer.setY(0).normalize();
          mob.pos.addScaledVector(toPlayer, mob.speed * delta);
          const terrainY = this.world.getHighestY(Math.round(mob.pos.x), Math.round(mob.pos.z));
          mob.pos.y = terrainY + 0.1;
          mob.mesh.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
        } else if (distToPlayer <= 1.2 && now - mob.lastAttackTime > 1500) {
          // Mob strikes player!
          mob.lastAttackTime = now;
          store.updateStats({ health: -mob.damage });
          store.notify(`Attacked by ${mob.type}! (-${mob.damage} HP)`);
        }
      }

      mob.mesh.position.copy(mob.pos);
    }

    // -------------------------------------------------------------
    // AI INHABITANTS UPDATE
    // -------------------------------------------------------------
    for (const inh of store.inhabitants) {
      const mesh = this.inhabitantMeshes.get(inh.id);
      if (mesh) {
        const wanderSpeed = 0.5 * delta;
        const dx = inh.targetX - inh.x;
        const dz = inh.targetZ - inh.z;
        if (Math.hypot(dx, dz) > 0.2) {
          inh.x += (dx / Math.hypot(dx, dz)) * wanderSpeed;
          inh.z += (dz / Math.hypot(dx, dz)) * wanderSpeed;
          mesh.rotation.y = Math.atan2(dx, dz);
        } else if (Math.random() < 0.02) {
          inh.targetX = inh.x + (Math.random() - 0.5) * 8;
          inh.targetZ = inh.z + (Math.random() - 0.5) * 8;
        }

        const surfaceY = this.world.getHighestY(Math.round(inh.x), Math.round(inh.z));
        mesh.position.set(inh.x, surfaceY + 1, inh.z);
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
