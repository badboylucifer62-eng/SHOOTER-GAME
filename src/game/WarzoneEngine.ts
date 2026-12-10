import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import { EnemySpawnDef, MapDefinition, MAPS, ObstacleDef } from './mapsData';
import {
  buildEnemySoldier,
  buildObstacleMesh,
  buildPickupMesh,
  buildTreeMesh,
  buildWeaponViewModel,
  EnemyVisualRig,
  WeaponViewModel,
} from './models';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  GameSettings,
  HudSnapshot,
  MapId,
  MinimapEnemyDot,
  MinimapObstacle,
  MissionSummary,
  WeaponId,
  WeaponRuntimeState,
} from './types';
import { WEAPONS } from './weaponsData';

interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
  cx: number;
  cz: number;
  kind: 'building' | 'cover' | 'vehicle';
}

interface EnemyEntity {
  id: string;
  archetype: 'rifleman' | 'heavy' | 'scout';
  rig: EnemyVisualRig;
  pos: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  state: 'patrol' | 'chase' | 'attack' | 'cover' | 'dead';
  patrolPoints: THREE.Vector2[];
  patrolIndex: number;
  alertTimer: number;
  fireCooldown: number;
  burstRemaining: number;
  strafeDir: number;
  strafeTimer: number;
  walkPhase: number;
  muzzleTimer: number;
  deathTimer: number;
  coverTarget: THREE.Vector2 | null;
}

interface PickupEntity {
  kind: 'health' | 'ammo';
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
  respawnTimer: number;
}

interface TracerEffect {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface ParticleSpark {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMissionEnd: (summary: MissionSummary) => void;
  onPauseRequested: () => void;
  onContextLost: () => void;
}

export class WarzoneEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: ProceduralTextureSet;

  private mapGroup = new THREE.Group();
  private dynamicGroup = new THREE.Group();
  private weaponRig = new THREE.Group();
  private muzzleLight = new THREE.PointLight(0xffb703, 0, 8, 2);

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();

  private mode: 'menu' | 'playing' | 'paused' | 'ended' = 'menu';
  private currentMapId: MapId = 'training_ground';
  private settings: GameSettings;

  // Player state
  private playerPos = new THREE.Vector3(0, 0, 40);
  private playerVelY = 0;
  private isGrounded = true;
  private yaw = 0;
  private pitch = 0;
  private recoilPitch = 0;
  private recoilYaw = 0;
  private health = 100;
  private maxHealth = 100;
  private stamina = 100;
  private isCrouching = false;
  private crouchBlend = 0;
  private bobTime = 0;
  private footstepTimer = 0;

  // Loadout & weapons
  private loadoutIds: [WeaponId, WeaponId, WeaponId] = ['assault_rifle', 'shotgun', 'pistol'];
  private loadoutStates: WeaponRuntimeState[] = [];
  private activeSlot = 0;
  private viewModels = new Map<WeaponId, WeaponViewModel>();
  private lastShotTime = 0;
  private isReloading = false;
  private reloadStartTime = 0;
  private weaponKickZ = 0;
  private weaponKickRotX = 0;
  private muzzleFlashTimer = 0;
  private switchAnim = 0;

  // Input states
  private keys: Record<string, boolean> = {};
  private isMouseDown = false;
  private isAiming = false;
  private adsBlend = 0;
  private pointerLocked = false;
  private isDraggingFallback = false;
  private prevMouseX = 0;
  private prevMouseY = 0;

  // Mobile / Touch virtual input
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchShoot = false;

  // Map data & entities
  private colliders: BoxCollider[] = [];
  private minimapObstacles: MinimapObstacle[] = [];
  private worldRaycastMeshes: THREE.Object3D[] = [];
  private enemyHitMeshes: THREE.Object3D[] = [];
  private enemies: EnemyEntity[] = [];
  private pickups: PickupEntity[] = [];
  private tracers: TracerEffect[] = [];
  private sparks: ParticleSpark[] = [];

  // Shared tracer/spark resources
  private sparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
  private sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  private bloodSparkMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  private playerTracerMat = new THREE.LineBasicMaterial({
    color: 0xffe082,
    transparent: true,
    opacity: 0.9,
  });
  private enemyTracerMat = new THREE.LineBasicMaterial({
    color: 0xff5a36,
    transparent: true,
    opacity: 0.95,
  });

  // Match telemetry
  private kills = 0;
  private headshots = 0;
  private score = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private elapsedSeconds = 0;
  private hitMarkerType: 'none' | 'normal' | 'headshot' | 'kill' = 'none';
  private hitMarkerTimer = 0;
  private damageFlash = 0;
  private damageAngle: number | null = null;
  private pickupNotice: string | null = null;
  private pickupNoticeTimer = 0;
  private hudEmitAccum = 0;

  private raycaster = new THREE.Raycaster();
  private menuOrbitAngle = 0;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(74, aspect, 0.08, 420);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Studio PMREM Environment for crisp metal reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x9fd0f5, 0x4b5839, 0.75);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.9);
    this.sunLight.position.set(42, 65, 30);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadows;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 190;
    const d = 68;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Weapon rig attached to camera
    this.weaponRig.visible = false;
    this.camera.add(this.weaponRig);
    this.muzzleLight.position.set(0.15, -0.1, -0.7);
    this.camera.add(this.muzzleLight);

    // Prebuild all 5 weapon viewmodels once
    (['assault_rifle', 'sniper_rifle', 'shotgun', 'smg', 'pistol'] as WeaponId[]).forEach((id) => {
      const vm = buildWeaponViewModel(id);
      vm.group.visible = false;
      this.weaponRig.add(vm.group);
      this.viewModels.set(id, vm);
    });

    this.scene.add(this.mapGroup);
    this.scene.add(this.dynamicGroup);

    this.loadMapGeometry(this.currentMapId);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onWebglLost);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onWebglLost);
  }

  private onWebglLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.mode === 'playing') {
      e.preventDefault();
    }
  };

  private onPointerLockChange = () => {
    const wasLocked = this.pointerLocked;
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (!this.pointerLocked && this.mode === 'playing') {
      this.isMouseDown = false;
      this.isAiming = false;
      if (wasLocked) {
        this.callbacks.onPauseRequested();
      }
    }
    this.emitHudSnapshot();
  };

  public requestPointerLock() {
    if (this.mode !== 'playing') return;
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Fallback drag look remains active
    }
  }

  public exitPointerLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;

    if (e.code === 'Escape') {
      if (this.mode === 'playing') {
        this.callbacks.onPauseRequested();
      }
      return;
    }

    if (this.mode !== 'playing') return;

    if (e.code === 'KeyC') {
      this.isCrouching = !this.isCrouching;
    } else if (e.code === 'KeyR') {
      this.startReload();
    } else if (e.code === 'Digit1') {
      this.switchWeaponSlot(0);
    } else if (e.code === 'Digit2') {
      this.switchWeaponSlot(1);
    } else if (e.code === 'Digit3') {
      this.switchWeaponSlot(2);
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (this.isGrounded) {
        this.playerVelY = 8.6;
        this.isGrounded = false;
        this.isCrouching = false;
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'playing') return;
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = (this.activeSlot + dir + 3) % 3;
    this.switchWeaponSlot(next);
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.mode !== 'playing') return;
    // Ignore clicks on UI buttons
    if ((e.target as HTMLElement)?.closest('button')) return;

    soundEngine.unlock();

    if (!this.pointerLocked && e.target === this.renderer.domElement) {
      this.requestPointerLock();
    }

    if (e.button === 0) {
      this.isMouseDown = true;
      this.isDraggingFallback = !this.pointerLocked;
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;
      this.tryShoot(true);
    } else if (e.button === 2) {
      this.isAiming = true;
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.isMouseDown = false;
      this.isDraggingFallback = false;
    } else if (e.button === 2) {
      this.isAiming = false;
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.mode !== 'playing') return;

    let dx = 0;
    let dy = 0;
    if (this.pointerLocked) {
      dx = e.movementX || 0;
      dy = e.movementY || 0;
    } else if (this.isDraggingFallback) {
      dx = e.clientX - this.prevMouseX;
      dy = e.clientY - this.prevMouseY;
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;
    } else {
      return;
    }

    this.applyLookDelta(dx, dy);
  };

  public applyLookDelta(dx: number, dy: number) {
    const sensScale = 0.0021 * this.settings.sensitivity * (this.isAiming ? 0.58 : 1.0);
    const ySign = this.settings.invertY ? -1 : 1;
    this.yaw -= dx * sensScale;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sensScale * ySign, -1.42, 1.42);
  }

  public setTouchMove(x: number, y: number) {
    this.touchMoveX = x;
    this.touchMoveY = y;
  }

  public setTouchShoot(firing: boolean) {
    if (firing && !this.touchShoot) {
      soundEngine.unlock();
      this.tryShoot(true);
    }
    this.touchShoot = firing;
  }

  public toggleAim() {
    this.isAiming = !this.isAiming;
  }

  public triggerJump() {
    if (this.mode === 'playing' && this.isGrounded) {
      this.playerVelY = 8.6;
      this.isGrounded = false;
      this.isCrouching = false;
    }
  }

  public toggleCrouch() {
    if (this.mode === 'playing') {
      this.isCrouching = !this.isCrouching;
    }
  }

  public triggerReload() {
    if (this.mode === 'playing') {
      this.startReload();
    }
  }

  public updateSettings(newSettings: GameSettings) {
    this.settings = { ...newSettings };
    soundEngine.setVolume(this.settings.volume);
    const enableShadows = !this.isSoftwareGl && this.settings.shadows;
    this.renderer.shadowMap.enabled = enableShadows;
    this.sunLight.castShadow = enableShadows;
  }

  public setMenuPreviewMap(mapId: MapId) {
    if (this.currentMapId !== mapId && this.mode === 'menu') {
      this.loadMapGeometry(mapId);
    }
  }

  public startMission(mapId: MapId, loadout: [WeaponId, WeaponId, WeaponId]) {
    soundEngine.unlock();
    soundEngine.setVolume(this.settings.volume);
    this.loadoutIds = [...loadout] as [WeaponId, WeaponId, WeaponId];
    this.loadoutStates = this.loadoutIds.map((id) => ({
      id,
      mag: WEAPONS[id].magazineSize,
      reserve: WEAPONS[id].maxReserve,
    }));

    this.loadMapGeometry(mapId);

    const map = MAPS[mapId];
    this.playerPos.set(map.playerSpawn.x, 0, map.playerSpawn.z);
    this.playerVelY = 0;
    this.isGrounded = true;
    this.yaw = map.playerSpawn.yaw;
    this.pitch = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.health = 100;
    this.maxHealth = 100;
    this.stamina = 100;
    this.isCrouching = false;
    this.crouchBlend = 0;
    this.isAiming = false;
    this.adsBlend = 0;
    this.isReloading = false;
    this.isMouseDown = false;
    this.touchShoot = false;
    this.keys = {};

    this.kills = 0;
    this.headshots = 0;
    this.score = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.elapsedSeconds = 0;
    this.hitMarkerType = 'none';
    this.hitMarkerTimer = 0;
    this.damageFlash = 0;
    this.damageAngle = null;
    this.pickupNotice = null;
    this.pickupNoticeTimer = 0;

    this.activeSlot = 0;
    this.activateWeaponVisual(this.loadoutIds[0]);
    this.weaponRig.visible = true;
    this.mode = 'playing';

    this.requestPointerLock();
    this.emitHudSnapshot();
  }

  public setPaused(paused: boolean) {
    if (paused && this.mode === 'playing') {
      this.mode = 'paused';
      this.isMouseDown = false;
      this.isAiming = false;
      this.keys = {};
      this.exitPointerLock();
    } else if (!paused && this.mode === 'paused') {
      this.mode = 'playing';
      this.lastTime = performance.now();
      this.requestPointerLock();
    }
  }

  public returnToMenu() {
    this.mode = 'menu';
    this.weaponRig.visible = false;
    this.isMouseDown = false;
    this.isAiming = false;
    this.keys = {};
    this.exitPointerLock();
  }

  public switchWeaponSlot(slot: number) {
    if (slot < 0 || slot >= this.loadoutStates.length) return;
    if (slot === this.activeSlot) return;
    this.activeSlot = slot;
    this.isReloading = false;
    this.isAiming = false;
    this.switchAnim = 1.0;
    this.activateWeaponVisual(this.loadoutStates[slot].id);
    this.emitHudSnapshot();
  }

  private activateWeaponVisual(id: WeaponId) {
    this.viewModels.forEach((vm, key) => {
      vm.group.visible = key === id;
    });
  }

  private clearGroup(group: THREE.Group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
  }

  private loadMapGeometry(mapId: MapId) {
    this.currentMapId = mapId;
    const map: MapDefinition = MAPS[mapId];

    this.clearGroup(this.mapGroup);
    this.clearGroup(this.dynamicGroup);
    this.colliders = [];
    this.minimapObstacles = [];
    this.worldRaycastMeshes = [];
    this.enemyHitMeshes = [];
    this.enemies = [];
    this.pickups = [];
    this.tracers = [];
    this.sparks = [];

    // Sky & fog
    this.scene.background = new THREE.Color(map.skyColor);
    this.scene.fog = new THREE.FogExp2(map.fogColor, map.fogDensity);

    // Sun & hemisphere lighting
    this.hemiLight.color.setHex(map.hemiSky);
    this.hemiLight.groundColor.setHex(map.hemiGround);
    this.hemiLight.intensity = map.hemiIntensity;

    this.sunLight.color.setHex(map.sunColor);
    this.sunLight.intensity = map.sunIntensity;
    this.sunLight.position.set(...map.sunPosition);

    // Extended Horizon Terrain (500x500 so nothing floats in a void)
    const groundTexture =
      map.groundKind === 'grass'
        ? this.textures.grassGround
        : map.groundKind === 'city'
        ? this.textures.concrete
        : this.textures.desertSand;

    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTexture,
      roughness: 0.92,
      metalness: 0.02,
      color: map.groundKind === 'city' ? 0x676b70 : 0xffffff,
    });
    const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    this.mapGroup.add(groundMesh);
    this.worldRaycastMeshes.push(groundMesh);

    // Distant perimeter ridges / hills outside playable walls
    const ridgeMat = new THREE.MeshStandardMaterial({
      color:
        map.groundKind === 'desert'
          ? 0xb08b57
          : map.groundKind === 'city'
          ? 0x3b4048
          : 0x374c2c,
      roughness: 0.95,
      metalness: 0.02,
    });
    const outerDist = map.halfSize + 48;
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const dist = outerDist + (i % 3) * 18;
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist;
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(28 + (i % 4) * 8, 16 + (i % 5) * 6, 7),
        ridgeMat
      );
      hill.position.set(rx, 6, rz);
      this.mapGroup.add(hill);
    }

    // Roads (offset Y = 0.02 to avoid Z-fighting)
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphaltRoad,
      roughness: 0.85,
      metalness: 0.05,
    });
    map.roads.forEach((r) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(r.x, 0.02, r.z);
      road.receiveShadow = true;
      this.mapGroup.add(road);
    });

    // Optional Helipad
    if (map.helipad) {
      const padBase = new THREE.Mesh(
        new THREE.CylinderGeometry(7.2, 7.6, 0.16, 24),
        new THREE.MeshStandardMaterial({
          map: this.textures.concrete,
          color: 0x5c6066,
          roughness: 0.78,
        })
      );
      padBase.position.set(map.helipad.x, 0.08, map.helipad.z);
      padBase.receiveShadow = true;
      this.mapGroup.add(padBase);

      const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const ring = new THREE.Mesh(new THREE.RingGeometry(5.2, 5.7, 32), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(map.helipad.x, 0.18, map.helipad.z);
      this.mapGroup.add(ring);

      const hBar1 = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 4.2), ringMat);
      hBar1.rotation.x = -Math.PI / 2;
      hBar1.position.set(map.helipad.x - 1.3, 0.18, map.helipad.z);
      const hBar2 = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 4.2), ringMat);
      hBar2.rotation.x = -Math.PI / 2;
      hBar2.position.set(map.helipad.x + 1.3, 0.18, map.helipad.z);
      const hBar3 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), ringMat);
      hBar3.rotation.x = -Math.PI / 2;
      hBar3.position.set(map.helipad.x, 0.18, map.helipad.z);
      this.mapGroup.add(hBar1, hBar2, hBar3);
    }

    // Obstacles & Colliders
    map.obstacles.forEach((def: ObstacleDef) => {
      const mesh = buildObstacleMesh(def, this.textures);
      this.mapGroup.add(mesh);
      this.worldRaycastMeshes.push(mesh);

      // Compute effective AABB footprint accounting for Y rotation
      const rot = def.rotationY ?? 0;
      const cos = Math.abs(Math.cos(rot));
      const sin = Math.abs(Math.sin(rot));
      const effW = def.w * cos + def.d * sin;
      const effD = def.w * sin + def.d * cos;

      const kind: 'building' | 'cover' | 'vehicle' =
        def.type === 'building' || def.type === 'silo' || def.type === 'radar' || def.type === 'watchtower'
          ? 'building'
          : def.type.startsWith('vehicle_')
          ? 'vehicle'
          : 'cover';

      this.colliders.push({
        minX: def.x - effW / 2,
        maxX: def.x + effW / 2,
        minZ: def.z - effD / 2,
        maxZ: def.z + effD / 2,
        maxY: def.h,
        cx: def.x,
        cz: def.z,
        kind,
      });

      if (def.type !== 'wall') {
        this.minimapObstacles.push({
          x: def.x,
          z: def.z,
          w: effW,
          d: effD,
          kind,
        });
      }
    });

    // Trees
    map.trees.forEach((t) => {
      const tree = buildTreeMesh(t.kind, t.scale);
      tree.position.set(t.x, 0, t.z);
      this.mapGroup.add(tree);
      this.worldRaycastMeshes.push(tree);
      // Trunk collider inside playable zone
      if (Math.abs(t.x) < map.halfSize && Math.abs(t.z) < map.halfSize) {
        this.colliders.push({
          minX: t.x - 0.65,
          maxX: t.x + 0.65,
          minZ: t.z - 0.65,
          maxZ: t.z + 0.65,
          maxY: 6.0,
          cx: t.x,
          cz: t.z,
          kind: 'cover',
        });
      }
    });

    // Pickups
    map.pickups.forEach((p) => {
      const mesh = buildPickupMesh(p.kind);
      mesh.position.set(p.x, 0, p.z);
      this.dynamicGroup.add(mesh);
      this.pickups.push({
        kind: p.kind,
        mesh,
        x: p.x,
        z: p.z,
        collected: false,
        respawnTimer: 0,
      });
    });

    // Enemy Soldiers
    map.enemies.forEach((eDef: EnemySpawnDef, idx: number) => {
      const id = `enemy_${idx}`;
      const rig = buildEnemySoldier(id, eDef.archetype);
      rig.root.position.set(eDef.x, 0, eDef.z);
      this.dynamicGroup.add(rig.root);

      const maxHp =
        eDef.archetype === 'heavy' ? 145 : eDef.archetype === 'scout' ? 80 : 100;

      // Collect hitbox meshes
      rig.root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh && child.userData.enemyId === id) {
          this.enemyHitMeshes.push(child);
        }
      });

      this.enemies.push({
        id,
        archetype: eDef.archetype,
        rig,
        pos: new THREE.Vector3(eDef.x, 0, eDef.z),
        yaw: 0,
        hp: maxHp,
        maxHp,
        state: 'patrol',
        patrolPoints: eDef.patrol.map(([px, pz]) => new THREE.Vector2(px, pz)),
        patrolIndex: 0,
        alertTimer: 0,
        fireCooldown: 0.9 + Math.random() * 0.9,
        burstRemaining: 0,
        strafeDir: Math.random() > 0.5 ? 1 : -1,
        strafeTimer: 1.5,
        walkPhase: Math.random() * Math.PI * 2,
        muzzleTimer: 0,
        deathTimer: 0,
        coverTarget: null,
      });
    });
  }

  private startReload() {
    if (this.isReloading) return;
    const state = this.loadoutStates[this.activeSlot];
    const spec = WEAPONS[state.id];
    if (state.mag >= spec.magazineSize || state.reserve <= 0) return;

    this.isReloading = true;
    this.isAiming = false;
    this.reloadStartTime = performance.now();
    soundEngine.playReload();
  }

  private finishReload() {
    const state = this.loadoutStates[this.activeSlot];
    const spec = WEAPONS[state.id];
    const needed = spec.magazineSize - state.mag;
    const transfer = Math.min(needed, state.reserve);
    state.mag += transfer;
    state.reserve -= transfer;
    this.isReloading = false;
  }

  private tryShoot(isInitialPress: boolean) {
    if (this.mode !== 'playing' || this.isReloading) return;

    const state = this.loadoutStates[this.activeSlot];
    const spec = WEAPONS[state.id];
    if (!spec.automatic && !isInitialPress) return;

    const now = performance.now();
    if (now - this.lastShotTime < spec.fireRateMs) return;

    if (state.mag <= 0) {
      if (isInitialPress) {
        soundEngine.playEmptyClick();
        if (state.reserve > 0) this.startReload();
      }
      this.lastShotTime = now;
      return;
    }

    this.lastShotTime = now;
    state.mag -= 1;
    this.shotsFired += 1;

    soundEngine.playGunshot(spec.id);

    // Muzzle flash & kickback
    const vm = this.viewModels.get(spec.id);
    if (vm) {
      vm.muzzleFlash.visible = true;
      vm.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
      this.muzzleFlashTimer = 0.05;
      this.muzzleLight.intensity = 4.2;

      vm.muzzleAnchor.getWorldPosition(_rayOrigin);
    } else {
      _rayOrigin.copy(this.camera.position);
    }

    this.weaponKickZ = spec.id === 'sniper_rifle' ? 0.14 : spec.id === 'shotgun' ? 0.12 : 0.055;
    this.weaponKickRotX = spec.id === 'sniper_rifle' ? 0.18 : 0.09;
    this.recoilPitch += spec.recoilPitch * (this.isAiming ? 0.62 : 1.0);
    this.recoilYaw += (Math.random() - 0.5) * 2 * spec.recoilYaw;

    // Alert nearby enemies to gunfire
    for (const enemy of this.enemies) {
      if (enemy.state === 'dead') continue;
      if (enemy.pos.distanceTo(this.playerPos) < 38) {
        enemy.state = 'chase';
        enemy.alertTimer = 8.0;
      }
    }

    // Fire pellets
    const spreadBase = this.isAiming ? spec.adsSpread : spec.hipSpread;
    const crouchBonus = this.isCrouching ? 0.72 : 1.0;
    const spread = spreadBase * crouchBonus;

    let anyHit = false;
    let bestHitType: 'none' | 'normal' | 'headshot' | 'kill' = 'none';

    for (let p = 0; p < spec.pellets; p++) {
      this.camera.getWorldDirection(_rayDir);
      _rayDir.x += (Math.random() - 0.5) * 2 * spread;
      _rayDir.y += (Math.random() - 0.5) * 2 * spread;
      _rayDir.z += (Math.random() - 0.5) * 2 * spread;
      _rayDir.normalize();

      this.raycaster.set(this.camera.position, _rayDir);
      this.raycaster.far = spec.range;

      const worldHits = this.raycaster.intersectObjects(this.worldRaycastMeshes, true);
      const enemyHits = this.raycaster.intersectObjects(this.enemyHitMeshes, false);

      const worldDist = worldHits.length > 0 ? worldHits[0].distance : Infinity;
      const validEnemyHit = enemyHits.find((h) => {
        const eid = h.object.userData.enemyId;
        const enemy = this.enemies.find((e) => e.id === eid);
        return enemy && enemy.state !== 'dead';
      });

      if (validEnemyHit && validEnemyHit.distance < worldDist) {
        anyHit = true;
        const eid = validEnemyHit.object.userData.enemyId as string;
        const isHead = Boolean(validEnemyHit.object.userData.isHead);
        const enemy = this.enemies.find((e) => e.id === eid);
        if (enemy) {
          const dmg = Math.round(spec.damage * (isHead ? spec.headshotMultiplier : 1));
          enemy.hp = Math.max(0, enemy.hp - dmg);
          enemy.state = 'chase';
          enemy.alertTimer = 10;
          this.updateEnemyHealthBar(enemy);
          this.spawnSparks(validEnemyHit.point, true);
          this.spawnTracer(_rayOrigin, validEnemyHit.point, false);

          if (enemy.hp <= 0) {
            this.handleEnemyEliminated(enemy, isHead);
            bestHitType = 'kill';
          } else if (isHead && bestHitType !== 'kill') {
            bestHitType = 'headshot';
          } else if (bestHitType === 'none') {
            bestHitType = 'normal';
          }
        }
      } else if (worldHits.length > 0) {
        this.spawnSparks(worldHits[0].point, false);
        this.spawnTracer(_rayOrigin, worldHits[0].point, false);
      } else {
        _v1.copy(this.camera.position).addScaledVector(_rayDir, 90);
        this.spawnTracer(_rayOrigin, _v1, false);
      }
    }

    if (anyHit) {
      this.shotsHit += 1;
      this.hitMarkerType = bestHitType;
      this.hitMarkerTimer = 0.18;
      soundEngine.playHitMarker(bestHitType === 'headshot' || bestHitType === 'kill');
    }

    if (state.mag === 0 && state.reserve > 0) {
      setTimeout(() => {
        if (this.mode === 'playing' && !this.isReloading) {
          this.startReload();
        }
      }, 180);
    }
  }

  private handleEnemyEliminated(enemy: EnemyEntity, isHeadshot: boolean) {
    enemy.state = 'dead';
    enemy.deathTimer = 0;
    enemy.rig.hpSpriteGroup.visible = false;
    enemy.rig.muzzleFlash.visible = false;
    this.kills += 1;
    if (isHeadshot) this.headshots += 1;
    const basePoints = enemy.archetype === 'heavy' ? 200 : enemy.archetype === 'scout' ? 125 : 150;
    this.score += basePoints + (isHeadshot ? 75 : 0);

    // Check mission victory
    if (this.kills >= this.enemies.length) {
      this.completeMission(true);
    }
  }

  private completeMission(victory: boolean) {
    this.mode = 'ended';
    this.weaponRig.visible = false;
    this.isMouseDown = false;
    this.isAiming = false;
    this.exitPointerLock();
    soundEngine.playOutcome(victory);

    const map = MAPS[this.currentMapId];
    const accuracy =
      this.shotsFired > 0 ? Math.min(100, Math.round((this.shotsHit / this.shotsFired) * 100)) : 0;
    const timeBonus = victory ? Math.max(0, Math.round((240 - this.elapsedSeconds) * 4)) : 0;
    const finalScore = this.score + timeBonus + (victory ? 500 : 0);

    this.callbacks.onMissionEnd({
      mapId: this.currentMapId,
      mapName: map.name,
      victory,
      kills: this.kills,
      headshots: this.headshots,
      totalEnemies: this.enemies.length,
      score: finalScore,
      accuracy,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      unlockedNextMap: null,
    });
  }

  private updateEnemyHealthBar(enemy: EnemyEntity) {
    const ratio = Math.max(0.01, enemy.hp / enemy.maxHp);
    enemy.rig.hpBarFill.scale.x = ratio;
    enemy.rig.hpBarFill.position.x = -(1 - ratio) * 0.41;
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, isEnemy: boolean) {
    const geo = new THREE.BufferGeometry().setFromPoints([from.clone(), to.clone()]);
    const mat = isEnemy ? this.enemyTracerMat : this.playerTracerMat;
    const line = new THREE.Line(geo, mat);
    this.dynamicGroup.add(line);
    this.tracers.push({ line, life: 0.08, maxLife: 0.08 });
  }

  private spawnSparks(pos: THREE.Vector3, isBlood: boolean) {
    const count = isBlood ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, isBlood ? this.bloodSparkMat : this.sparkMat);
      mesh.position.copy(pos);
      this.dynamicGroup.add(mesh);
      this.sparks.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 5.5,
          1.5 + Math.random() * 3.5,
          (Math.random() - 0.5) * 5.5
        ),
        life: 0.25 + Math.random() * 0.15,
        maxLife: 0.4,
      });
    }
  }

  private resolveHorizontalCollision(pos: THREE.Vector3, radius: number, mapHalfSize: number) {
    const bound = mapHalfSize - 2.2;
    pos.x = THREE.MathUtils.clamp(pos.x, -bound, bound);
    pos.z = THREE.MathUtils.clamp(pos.z, -bound, bound);

    for (let pass = 0; pass < 2; pass++) {
      for (const box of this.colliders) {
        if (pos.y > box.maxY - 0.1) continue;
        const closestX = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
        const closestZ = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const overlap = radius - dist;
            pos.x += (dx / dist) * overlap;
            pos.z += (dz / dist) * overlap;
          } else {
            // Inside box center fallback: push out along nearest edge
            const left = Math.abs(pos.x - box.minX);
            const right = Math.abs(box.maxX - pos.x);
            const front = Math.abs(pos.z - box.minZ);
            const back = Math.abs(box.maxZ - pos.z);
            const minEdge = Math.min(left, right, front, back);
            if (minEdge === left) pos.x = box.minX - radius;
            else if (minEdge === right) pos.x = box.maxX + radius;
            else if (minEdge === front) pos.z = box.minZ - radius;
            else pos.z = box.maxZ + radius;
          }
        }
      }
    }
  }

  private hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3): boolean {
    _v1.subVectors(to, from);
    const dist = _v1.length();
    if (dist < 0.5) return true;
    _v1.divideScalar(dist);
    this.raycaster.set(from, _v1);
    this.raycaster.far = dist - 0.4;
    const hits = this.raycaster.intersectObjects(this.worldRaycastMeshes, true);
    return hits.length === 0;
  }

  private findNearestCoverSpot(enemyPos: THREE.Vector3): THREE.Vector2 | null {
    let bestSpot: THREE.Vector2 | null = null;
    let bestScore = Infinity;

    for (const box of this.colliders) {
      if (box.kind === 'building' && (box.maxX - box.minX > 40 || box.maxZ - box.minZ > 40)) {
        continue; // skip outer perimeter walls
      }
      const dx = box.cx - this.playerPos.x;
      const dz = box.cz - this.playerPos.z;
      const len = Math.hypot(dx, dz) || 1;
      // Spot on far side of obstacle relative to player
      const pad = Math.max((box.maxX - box.minX) * 0.5, (box.maxZ - box.minZ) * 0.5) + 1.2;
      const sx = box.cx + (dx / len) * pad;
      const sz = box.cz + (dz / len) * pad;
      const distToEnemy = Math.hypot(sx - enemyPos.x, sz - enemyPos.z);
      if (distToEnemy < 22 && distToEnemy < bestScore) {
        bestScore = distToEnemy;
        bestSpot = new THREE.Vector2(sx, sz);
      }
    }
    return bestSpot;
  }

  private updatePlayer(dt: number) {
    const map = MAPS[this.currentMapId];
    const activeSpec = WEAPONS[this.loadoutStates[this.activeSlot].id];

    // Automatic firing when holding trigger
    if (this.isMouseDown || this.touchShoot) {
      this.tryShoot(false);
    }

    // Reload timer
    if (this.isReloading) {
      if (performance.now() - this.reloadStartTime >= activeSpec.reloadTimeMs) {
        this.finishReload();
      }
    }

    // Movement input
    let moveForward = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0);
    let moveRight = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0);

    moveForward += -this.touchMoveY;
    moveRight += this.touchMoveX;

    const inputLen = Math.hypot(moveForward, moveRight);
    if (inputLen > 1) {
      moveForward /= inputLen;
      moveRight /= inputLen;
    }

    const wantsSprint =
      Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']) &&
      moveForward > 0.2 &&
      !this.isCrouching &&
      !this.isAiming &&
      this.stamina > 4;

    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - dt * 24);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 16);
    }

    const baseSpeed = this.isCrouching ? 3.8 : wantsSprint ? 9.4 : 6.4;
    const speed = baseSpeed * activeSpec.moveSpeedMultiplier * (this.isAiming ? 0.72 : 1.0);

    // Forward/Right vectors in XZ plane
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const dirX = -sinY * moveForward + cosY * moveRight;
    const dirZ = -cosY * moveForward - sinY * moveRight;

    this.playerPos.x += dirX * speed * dt;
    this.playerPos.z += dirZ * speed * dt;

    // Gravity & Jump
    this.playerVelY -= 24.0 * dt;
    this.playerPos.y += this.playerVelY * dt;
    if (this.playerPos.y <= 0) {
      this.playerPos.y = 0;
      this.playerVelY = 0;
      this.isGrounded = true;
    }

    this.resolveHorizontalCollision(this.playerPos, 0.55, map.halfSize);

    // Smooth Crouch & Camera Eye Height
    this.crouchBlend = THREE.MathUtils.damp(this.crouchBlend, this.isCrouching ? 1 : 0, 14, dt);
    const eyeHeight = THREE.MathUtils.lerp(1.68, 1.05, this.crouchBlend);

    // Footstep bob & cadence
    const isMoving = inputLen > 0.1 && this.isGrounded;
    if (isMoving) {
      this.bobTime += dt * (wantsSprint ? 13 : this.isCrouching ? 6.5 : 9.5);
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        soundEngine.playFootstep();
        this.footstepTimer = wantsSprint ? 0.32 : this.isCrouching ? 0.58 : 0.44;
      }
    } else {
      this.bobTime = 0;
    }
    const bobOffsetY = isMoving ? Math.sin(this.bobTime) * 0.032 : 0;

    // Recoil recovery
    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, 12, dt);
    this.recoilYaw = THREE.MathUtils.damp(this.recoilYaw, 0, 12, dt);

    this.camera.position.set(this.playerPos.x, this.playerPos.y + eyeHeight + bobOffsetY, this.playerPos.z);
    this.camera.rotation.y = this.yaw + this.recoilYaw;
    this.camera.rotation.x = THREE.MathUtils.clamp(this.pitch + this.recoilPitch, -1.45, 1.45);
    this.camera.rotation.z = 0;

    // Smooth FOV for ADS & Sprint
    this.adsBlend = THREE.MathUtils.damp(this.adsBlend, this.isAiming && !this.isReloading ? 1 : 0, 14, dt);
    const hipFov = wantsSprint ? 80 : 74;
    const targetFov = THREE.MathUtils.lerp(hipFov, activeSpec.adsFov, this.adsBlend);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    // Viewmodel animation (ADS alignment, recoil kick, reload dip, sniper scope hide)
    const activeVm = this.viewModels.get(activeSpec.id);
    if (activeVm) {
      const isSniperScoped = activeSpec.id === 'sniper_rifle' && this.adsBlend > 0.72;
      activeVm.group.visible = !isSniperScoped;

      this.weaponKickZ = THREE.MathUtils.damp(this.weaponKickZ, 0, 18, dt);
      this.weaponKickRotX = THREE.MathUtils.damp(this.weaponKickRotX, 0, 18, dt);
      this.switchAnim = THREE.MathUtils.damp(this.switchAnim, 0, 14, dt);

      const reloadDip = this.isReloading
        ? Math.sin(
            Math.min(1, (performance.now() - this.reloadStartTime) / activeSpec.reloadTimeMs) *
              Math.PI
          ) * -0.18
        : 0;

      const hipX = activeSpec.id === 'pistol' ? 0.2 : 0.24;
      const hipY = activeSpec.id === 'pistol' ? -0.2 : -0.22;
      const hipZ = activeSpec.id === 'pistol' ? -0.4 : -0.46;

      const adsX = 0;
      const adsY = activeSpec.id === 'pistol' ? -0.075 : -0.085;
      const adsZ = hipZ + 0.06;

      const swayX = isMoving ? Math.cos(this.bobTime * 0.5) * 0.012 * (1 - this.adsBlend * 0.7) : 0;
      const swayY = isMoving ? Math.abs(Math.sin(this.bobTime * 0.5)) * -0.012 * (1 - this.adsBlend * 0.7) : 0;

      this.weaponRig.position.set(
        THREE.MathUtils.lerp(hipX, adsX, this.adsBlend) + swayX,
        THREE.MathUtils.lerp(hipY, adsY, this.adsBlend) + swayY + reloadDip - this.switchAnim * 0.16,
        THREE.MathUtils.lerp(hipZ, adsZ, this.adsBlend) + this.weaponKickZ
      );
      this.weaponRig.rotation.set(
        this.weaponKickRotX + (this.isReloading ? -0.35 : 0) - (wantsSprint ? 0.18 : 0),
        wantsSprint ? 0.35 : 0,
        0
      );

      if (this.muzzleFlashTimer > 0) {
        this.muzzleFlashTimer -= dt;
        if (this.muzzleFlashTimer <= 0) {
          activeVm.muzzleFlash.visible = false;
          this.muzzleLight.intensity = 0;
        }
      }
    }

    // Supply Pickups check
    for (const p of this.pickups) {
      if (p.collected) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.collected = false;
          p.mesh.visible = true;
        }
        continue;
      }
      p.mesh.rotation.y += dt * 1.8;
      p.mesh.position.y = Math.sin(this.elapsedSeconds * 3) * 0.08;

      const dist = Math.hypot(this.playerPos.x - p.x, this.playerPos.z - p.z);
      if (dist < 1.9) {
        if (p.kind === 'health' && this.health < this.maxHealth) {
          this.health = Math.min(this.maxHealth, this.health + 40);
          p.collected = true;
          p.mesh.visible = false;
          p.respawnTimer = 25;
          this.pickupNotice = '+40 HEALTH RESTORED';
          this.pickupNoticeTimer = 2.4;
          soundEngine.playPickup();
        } else if (p.kind === 'ammo') {
          let added = false;
          this.loadoutStates.forEach((st) => {
            const sp = WEAPONS[st.id];
            if (st.reserve < sp.maxReserve) {
              st.reserve = Math.min(sp.maxReserve, st.reserve + sp.magazineSize * 2);
              added = true;
            }
          });
          if (added) {
            p.collected = true;
            p.mesh.visible = false;
            p.respawnTimer = 25;
            this.pickupNotice = '+AMMUNITION RESUPPLIED';
            this.pickupNoticeTimer = 2.4;
            soundEngine.playPickup();
          }
        }
      }
    }
  }

  private updateEnemies(dt: number) {
    const map = MAPS[this.currentMapId];
    const playerEye = _v2.set(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z);

    for (const enemy of this.enemies) {
      if (enemy.state === 'dead') {
        enemy.deathTimer += dt;
        const t = Math.min(1, enemy.deathTimer / 0.55);
        enemy.rig.root.rotation.x = -t * (Math.PI / 2);
        enemy.rig.root.position.y = -t * 0.28;
        if (enemy.deathTimer > 3.5) {
          enemy.rig.root.visible = false;
        }
        continue;
      }

      if (enemy.muzzleTimer > 0) {
        enemy.muzzleTimer -= dt;
        if (enemy.muzzleTimer <= 0) {
          enemy.rig.muzzleFlash.visible = false;
        }
      }

      // Billboard HP bar to camera
      enemy.rig.hpSpriteGroup.lookAt(this.camera.position);

      const dx = this.playerPos.x - enemy.pos.x;
      const dz = this.playerPos.z - enemy.pos.z;
      const distToPlayer = Math.hypot(dx, dz);

      const enemyEye = _v3.set(enemy.pos.x, 1.55, enemy.pos.z);
      const detectRange = this.isCrouching ? 34 : 46;
      const canSeePlayer =
        distToPlayer <= detectRange && this.hasLineOfSight(enemyEye, playerEye);

      if (canSeePlayer) {
        enemy.alertTimer = 8.0;
        if (distToPlayer < 24) {
          enemy.state = 'attack';
        } else {
          enemy.state = 'chase';
        }
      } else if (enemy.alertTimer > 0) {
        enemy.alertTimer -= dt;
        if (enemy.hp < enemy.maxHp * 0.45 && !enemy.coverTarget) {
          enemy.coverTarget = this.findNearestCoverSpot(enemy.pos);
          if (enemy.coverTarget) enemy.state = 'cover';
        }
        if (enemy.alertTimer <= 0) {
          enemy.state = 'patrol';
          enemy.coverTarget = null;
        }
      }

      let moveX = 0;
      let moveZ = 0;
      let moveSpeed = 0;
      let targetYaw = enemy.yaw;

      if (enemy.state === 'patrol') {
        const wp = enemy.patrolPoints[enemy.patrolIndex];
        const wx = wp.x - enemy.pos.x;
        const wz = wp.y - enemy.pos.z;
        const wDist = Math.hypot(wx, wz);
        if (wDist < 1.2) {
          enemy.patrolIndex = (enemy.patrolIndex + 1) % enemy.patrolPoints.length;
        } else {
          moveX = wx / wDist;
          moveZ = wz / wDist;
          moveSpeed = enemy.archetype === 'scout' ? 3.2 : 2.3;
          targetYaw = Math.atan2(moveX, moveZ);
        }
      } else if (enemy.state === 'cover' && enemy.coverTarget) {
        const cx = enemy.coverTarget.x - enemy.pos.x;
        const cz = enemy.coverTarget.y - enemy.pos.z;
        const cDist = Math.hypot(cx, cz);
        if (cDist > 1.0) {
          moveX = cx / cDist;
          moveZ = cz / cDist;
          moveSpeed = 4.6;
          targetYaw = Math.atan2(dx, dz);
        } else {
          enemy.state = 'attack';
          enemy.coverTarget = null;
        }
      } else if (enemy.state === 'chase') {
        const inv = 1 / Math.max(0.01, distToPlayer);
        moveX = dx * inv;
        moveZ = dz * inv;
        moveSpeed = enemy.archetype === 'scout' ? 4.8 : enemy.archetype === 'heavy' ? 3.1 : 3.9;
        targetYaw = Math.atan2(dx, dz);
      } else if (enemy.state === 'attack') {
        targetYaw = Math.atan2(dx, dz);
        enemy.strafeTimer -= dt;
        if (enemy.strafeTimer <= 0) {
          enemy.strafeDir *= -1;
          enemy.strafeTimer = 1.4 + Math.random() * 1.4;
        }
        const inv = 1 / Math.max(0.01, distToPlayer);
        const perpX = -dz * inv * enemy.strafeDir;
        const perpZ = dx * inv * enemy.strafeDir;
        const approach = distToPlayer > 16 ? 0.35 : distToPlayer < 8 ? -0.4 : 0;
        moveX = perpX + dx * inv * approach;
        moveZ = perpZ + dz * inv * approach;
        const mLen = Math.hypot(moveX, moveZ) || 1;
        moveX /= mLen;
        moveZ /= mLen;
        moveSpeed = enemy.archetype === 'scout' ? 3.5 : 2.3;

        // Fire at player if LOS clear
        enemy.fireCooldown -= dt;
        if (enemy.fireCooldown <= 0 && canSeePlayer) {
          this.enemyFireShot(enemy, distToPlayer);
          if (enemy.burstRemaining > 0) {
            enemy.burstRemaining -= 1;
            enemy.fireCooldown = 0.16;
          } else {
            enemy.burstRemaining = enemy.archetype === 'heavy' ? 3 : 2;
            enemy.fireCooldown =
              enemy.archetype === 'scout' ? 1.15 : enemy.archetype === 'heavy' ? 1.45 : 1.3;
          }
        }
      }

      if (moveSpeed > 0) {
        enemy.pos.x += moveX * moveSpeed * dt;
        enemy.pos.z += moveZ * moveSpeed * dt;
        this.resolveHorizontalCollision(enemy.pos, 0.55, map.halfSize);
        enemy.walkPhase += dt * moveSpeed * 2.5;
        const swing = Math.sin(enemy.walkPhase) * 0.45;
        enemy.rig.leftLeg.rotation.x = swing;
        enemy.rig.rightLeg.rotation.x = -swing;
      } else {
        enemy.rig.leftLeg.rotation.x = THREE.MathUtils.damp(enemy.rig.leftLeg.rotation.x, 0, 10, dt);
        enemy.rig.rightLeg.rotation.x = THREE.MathUtils.damp(enemy.rig.rightLeg.rotation.x, 0, 10, dt);
      }

      // Smooth yaw rotation
      let diff = targetYaw - enemy.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      enemy.yaw += diff * Math.min(1, dt * 9);

      enemy.rig.root.position.set(enemy.pos.x, 0, enemy.pos.z);
      enemy.rig.root.rotation.y = enemy.yaw;
    }
  }

  private enemyFireShot(enemy: EnemyEntity, distToPlayer: number) {
    soundEngine.playEnemyGunshot(distToPlayer);
    enemy.rig.muzzleFlash.visible = true;
    enemy.muzzleTimer = 0.06;

    enemy.rig.muzzleAnchor.getWorldPosition(_rayOrigin);
    const targetPos = _v1.set(
      this.playerPos.x + (Math.random() - 0.5) * 0.9,
      this.playerPos.y + 1.35 + (Math.random() - 0.5) * 0.6,
      this.playerPos.z + (Math.random() - 0.5) * 0.9
    );

    // Hit probability scales with distance & player crouch
    const hitChance =
      Math.max(0.18, 0.72 - distToPlayer * 0.012) * (this.isCrouching ? 0.75 : 1.0);
    const hitsPlayer = Math.random() < hitChance;

    if (hitsPlayer) {
      this.spawnTracer(_rayOrigin, targetPos, true);
      const dmg = enemy.archetype === 'heavy' ? 11 : enemy.archetype === 'scout' ? 7 : 9;
      this.health = Math.max(0, this.health - dmg);
      this.damageFlash = 1.0;

      // Relative angle for damage direction indicator (0 = ahead, +PI/2 = right)
      const dx = enemy.pos.x - this.playerPos.x;
      const dz = enemy.pos.z - this.playerPos.z;
      const cosY = Math.cos(this.yaw);
      const sinY = Math.sin(this.yaw);
      const localRight = dx * cosY - dz * sinY;
      const localForward = -dx * sinY - dz * cosY;
      this.damageAngle = Math.atan2(localRight, localForward);

      soundEngine.playPlayerHit();

      if (this.health <= 0) {
        this.completeMission(false);
      }
    } else {
      targetPos.x += (Math.random() - 0.5) * 2.2;
      targetPos.z += (Math.random() - 0.5) * 2.2;
      this.spawnTracer(_rayOrigin, targetPos, true);
    }
  }

  private updateEffects(dt: number) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.dynamicGroup.remove(tr.line);
        tr.line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        this.dynamicGroup.remove(sp.mesh);
        this.sparks.splice(i, 1);
      } else {
        sp.vel.y -= 14 * dt;
        sp.mesh.position.addScaledVector(sp.vel, dt);
        const s = Math.max(0.1, sp.life / sp.maxLife);
        sp.mesh.scale.setScalar(s);
      }
    }

    if (this.hitMarkerTimer > 0) {
      this.hitMarkerTimer -= dt;
      if (this.hitMarkerTimer <= 0) {
        this.hitMarkerType = 'none';
      }
    }
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    }
    if (this.pickupNoticeTimer > 0) {
      this.pickupNoticeTimer -= dt;
      if (this.pickupNoticeTimer <= 0) {
        this.pickupNotice = null;
      }
    }
  }

  private emitHudSnapshot() {
    if (this.mode !== 'playing' && this.mode !== 'paused') return;

    const map = MAPS[this.currentMapId];
    const activeState = this.loadoutStates[this.activeSlot];
    const activeSpec = WEAPONS[activeState.id];
    const reloadProgress = this.isReloading
      ? Math.min(1, (performance.now() - this.reloadStartTime) / activeSpec.reloadTimeMs)
      : 0;

    const minimapEnemies: MinimapEnemyDot[] = this.enemies
      .filter((e) => e.state !== 'dead')
      .map((e) => ({
        x: e.pos.x,
        z: e.pos.z,
        alerted: e.state !== 'patrol',
      }));

    const spreadVal =
      (this.isAiming ? activeSpec.adsSpread : activeSpec.hipSpread) *
      (this.isCrouching ? 0.72 : 1.0) *
      900;

    this.callbacks.onHudUpdate({
      health: this.health,
      maxHealth: this.maxHealth,
      stamina: this.stamina,
      isCrouching: this.isCrouching,
      isSprinting:
        Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']) && !this.isCrouching,
      isAiming: this.isAiming,
      isReloading: this.isReloading,
      reloadProgress,
      activeSlot: this.activeSlot,
      loadout: this.loadoutStates.map((s) => ({ ...s })),
      kills: this.kills,
      headshots: this.headshots,
      totalEnemies: this.enemies.length,
      score: this.score,
      elapsedSeconds: this.elapsedSeconds,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      crosshairSpread: Math.max(6, Math.min(44, spreadVal + this.weaponKickZ * 180)),
      hitMarkerType: this.hitMarkerType,
      damageFlash: this.damageFlash,
      damageAngle: this.damageAngle,
      pointerLocked: this.pointerLocked,
      missionObjective: map.objectiveLabel,
      pickupNotice: this.pickupNotice,
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.yaw,
      minimapEnemies,
      minimapObstacles: this.minimapObstacles,
      mapHalfSize: map.halfSize,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (sync && state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.mode === 'menu') {
        this.menuOrbitAngle += dt * 0.14;
        const r = 34;
        this.camera.position.set(
          Math.cos(this.menuOrbitAngle) * r,
          16,
          Math.sin(this.menuOrbitAngle) * r
        );
        this.camera.lookAt(0, 2, 0);
      } else if (this.mode === 'playing') {
        this.elapsedSeconds += dt;
        this.updatePlayer(dt);
        this.updateEnemies(dt);
        this.updateEffects(dt);

        this.hudEmitAccum += dt;
        if (this.hudEmitAccum >= 0.05) {
          this.hudEmitAccum = 0;
          this.emitHudSnapshot();
        }
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.exitPointerLock();
    this.textures.dispose();
    this.sparkGeo.dispose();
    this.sparkMat.dispose();
    this.bloodSparkMat.dispose();
    this.playerTracerMat.dispose();
    this.enemyTracerMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
