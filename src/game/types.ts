export type WeaponId = 'assault_rifle' | 'sniper_rifle' | 'shotgun' | 'pistol' | 'smg';

export type MapId = 'training_ground' | 'abandoned_city' | 'desert_base';

export type GameScreen = 'menu' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  codeName: string;
  category: 'Primary' | 'Close Quarters' | 'Sidearm';
  description: string;
  damage: number;
  headshotMultiplier: number;
  fireRateMs: number;
  automatic: boolean;
  magazineSize: number;
  maxReserve: number;
  reloadTimeMs: number;
  pellets: number;
  hipSpread: number;
  adsSpread: number;
  adsFov: number;
  recoilPitch: number;
  recoilYaw: number;
  moveSpeedMultiplier: number;
  range: number;
  stats: {
    damage: number;     // 0-100 display bar
    fireRate: number;   // 0-100
    accuracy: number;   // 0-100
    mobility: number;   // 0-100
  };
}

export interface WeaponRuntimeState {
  id: WeaponId;
  mag: number;
  reserve: number;
}

export interface GameSettings {
  sensitivity: number;       // 0.3 to 2.5
  volume: number;            // 0 to 1
  invertY: boolean;
  shadows: boolean;
  mobileControls: 'auto' | 'on' | 'off';
}

export interface PlayerProgress {
  unlockedMaps: MapId[];
  bestScores: Record<MapId, number>;
  totalKills: number;
  missionsCompleted: number;
}

export interface MinimapEnemyDot {
  x: number;
  z: number;
  alerted: boolean;
}

export interface MinimapObstacle {
  x: number;
  z: number;
  w: number;
  d: number;
  kind: 'building' | 'cover' | 'vehicle';
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  stamina: number;
  isCrouching: boolean;
  isSprinting: boolean;
  isAiming: boolean;
  isReloading: boolean;
  reloadProgress: number;
  activeSlot: number;
  loadout: WeaponRuntimeState[];
  kills: number;
  headshots: number;
  totalEnemies: number;
  score: number;
  elapsedSeconds: number;
  shotsFired: number;
  shotsHit: number;
  crosshairSpread: number;
  hitMarkerType: 'none' | 'normal' | 'headshot' | 'kill';
  damageFlash: number;
  damageAngle: number | null;
  pointerLocked: boolean;
  missionObjective: string;
  pickupNotice: string | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  minimapEnemies: MinimapEnemyDot[];
  minimapObstacles: MinimapObstacle[];
  mapHalfSize: number;
}

export interface MissionSummary {
  mapId: MapId;
  mapName: string;
  victory: boolean;
  kills: number;
  headshots: number;
  totalEnemies: number;
  score: number;
  accuracy: number;
  elapsedSeconds: number;
  unlockedNextMap: MapId | null;
}
