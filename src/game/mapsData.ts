import { MapId } from './types';

export interface ObstacleDef {
  id: string;
  type:
    | 'building'
    | 'wall'
    | 'container'
    | 'sandbag'
    | 'crate'
    | 'vehicle_humvee'
    | 'vehicle_apc'
    | 'vehicle_sedan'
    | 'watchtower'
    | 'silo'
    | 'radar'
    | 'barrier';
  x: number;
  z: number;
  w: number; // X width
  h: number; // Y height
  d: number; // Z depth
  rotationY?: number;
  color?: number;
}

export interface TreeDef {
  x: number;
  z: number;
  scale: number;
  kind: 'pine' | 'palm' | 'dead';
}

export interface EnemySpawnDef {
  x: number;
  z: number;
  archetype: 'rifleman' | 'heavy' | 'scout';
  patrol: [number, number][];
}

export interface PickupDef {
  x: number;
  z: number;
  kind: 'health' | 'ammo';
}

export interface MapDefinition {
  id: MapId;
  name: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  subtitle: string;
  briefing: string;
  objectiveLabel: string;
  halfSize: number;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  groundKind: 'grass' | 'city' | 'desert';
  playerSpawn: { x: number; z: number; yaw: number };
  roads: { x: number; z: number; w: number; d: number }[];
  helipad?: { x: number; z: number };
  obstacles: ObstacleDef[];
  trees: TreeDef[];
  enemies: EnemySpawnDef[];
  pickups: PickupDef[];
}

export const MAPS: Record<MapId, MapDefinition> = {
  training_ground: {
    id: 'training_ground',
    name: 'Military Training Ground',
    difficulty: 'Beginner',
    subtitle: 'Forward Firing Range · Clear Daylight',
    briefing:
      'Hostile recon squads have infiltrated the northern firing range. Neutralize all 6 enemy operatives using the sandbag bunkers and shipping containers for cover.',
    objectiveLabel: 'Eliminate all hostile forces in the training range',
    halfSize: 55,
    skyColor: 0x8fb4d4,
    fogColor: 0x9bbbd6,
    fogDensity: 0.0065,
    sunColor: 0xfff1d6,
    sunIntensity: 1.9,
    sunPosition: [42, 65, 30],
    hemiSky: 0x9fd0f5,
    hemiGround: 0x4b5839,
    hemiIntensity: 0.75,
    groundKind: 'grass',
    playerSpawn: { x: 0, z: 40, yaw: 0 },
    roads: [
      { x: 0, z: 0, w: 9, d: 108 },
      { x: 0, z: 12, w: 92, d: 7 },
    ],
    obstacles: [
      // Perimeter concrete range walls (low-mid height with open landscape beyond)
      { id: 'tg_wall_n', type: 'wall', x: 0, z: -53, w: 106, h: 4.5, d: 2, color: 0x6f7479 },
      { id: 'tg_wall_s', type: 'wall', x: 0, z: 53, w: 106, h: 3.5, d: 2, color: 0x6f7479 },
      { id: 'tg_wall_w', type: 'wall', x: -53, z: 0, w: 2, h: 4.0, d: 106, color: 0x6f7479 },
      { id: 'tg_wall_e', type: 'wall', x: 53, z: 0, w: 2, h: 4.0, d: 106, color: 0x6f7479 },

      // Command Bunker & Barracks
      { id: 'tg_bldg_1', type: 'building', x: -24, z: -26, w: 14, h: 6.5, d: 10, color: 0x6b7064 },
      { id: 'tg_bldg_2', type: 'building', x: 26, z: -28, w: 12, h: 6.0, d: 12, color: 0x636b5e },
      { id: 'tg_tower', type: 'watchtower', x: 34, z: 4, w: 4.5, h: 10.5, d: 4.5 },

      // Shipping Containers
      { id: 'tg_cont_1', type: 'container', x: -16, z: 8, w: 3.2, h: 3.2, d: 7.4, color: 0x355843 },
      { id: 'tg_cont_2', type: 'container', x: 16, z: -6, w: 7.4, h: 3.2, d: 3.2, color: 0x8b442b },
      { id: 'tg_cont_3', type: 'container', x: -32, z: -4, w: 3.2, h: 3.2, d: 7.4, color: 0x3d4f63 },

      // Military Vehicles
      { id: 'tg_humvee_1', type: 'vehicle_humvee', x: -9, z: 24, w: 3.0, h: 2.2, d: 5.2, rotationY: 0.25 },
      { id: 'tg_humvee_2', type: 'vehicle_humvee', x: 18, z: 20, w: 3.0, h: 2.2, d: 5.2, rotationY: -0.4 },

      // Sandbag Bunkers & Crates
      { id: 'tg_sb_1', type: 'sandbag', x: 0, z: 22, w: 6.5, h: 1.4, d: 1.4 },
      { id: 'tg_sb_2', type: 'sandbag', x: -12, z: -6, w: 5.5, h: 1.4, d: 1.4 },
      { id: 'tg_sb_3', type: 'sandbag', x: 11, z: -18, w: 5.5, h: 1.4, d: 1.4 },
      { id: 'tg_sb_4', type: 'sandbag', x: 0, z: -8, w: 1.4, h: 1.4, d: 5.0 },
      { id: 'tg_crate_1', type: 'crate', x: 8, z: 27, w: 2.2, h: 2.0, d: 2.2 },
      { id: 'tg_crate_2', type: 'crate', x: -21, z: 22, w: 2.6, h: 2.2, d: 2.6 },
      { id: 'tg_crate_3', type: 'crate', x: 28, z: -14, w: 2.2, h: 2.0, d: 2.2 },
      { id: 'tg_barrier_1', type: 'barrier', x: -5, z: 4, w: 4.0, h: 1.3, d: 1.0 },
      { id: 'tg_barrier_2', type: 'barrier', x: 7, z: -28, w: 4.0, h: 1.3, d: 1.0 },
    ],
    trees: [
      { x: -42, z: -38, scale: 1.15, kind: 'pine' },
      { x: -39, z: -20, scale: 0.95, kind: 'pine' },
      { x: -43, z: 18, scale: 1.2, kind: 'pine' },
      { x: -40, z: 36, scale: 1.05, kind: 'pine' },
      { x: 42, z: -38, scale: 1.1, kind: 'pine' },
      { x: 43, z: -16, scale: 1.25, kind: 'pine' },
      { x: 41, z: 26, scale: 0.95, kind: 'pine' },
      { x: 44, z: 39, scale: 1.15, kind: 'pine' },
      { x: -64, z: -48, scale: 1.4, kind: 'pine' },
      { x: -68, z: 12, scale: 1.35, kind: 'pine' },
      { x: 66, z: -28, scale: 1.4, kind: 'pine' },
      { x: 64, z: 24, scale: 1.3, kind: 'pine' },
      { x: -20, z: -65, scale: 1.45, kind: 'pine' },
      { x: 24, z: -68, scale: 1.35, kind: 'pine' },
    ],
    enemies: [
      { x: -10, z: 6, archetype: 'scout', patrol: [[-10, 6], [-18, -2], [-6, -2]] },
      { x: 14, z: 4, archetype: 'rifleman', patrol: [[14, 4], [24, 4], [18, 12]] },
      { x: -22, z: -14, archetype: 'rifleman', patrol: [[-22, -14], [-10, -14], [-16, -22]] },
      { x: 8, z: -15, archetype: 'scout', patrol: [[8, -15], [-4, -18], [4, -26]] },
      { x: 24, z: -18, archetype: 'heavy', patrol: [[24, -18], [16, -28], [30, -20]] },
      { x: -2, z: -36, archetype: 'heavy', patrol: [[-6, -36], [8, -36], [0, -42]] },
    ],
    pickups: [
      { x: -21, z: 26, kind: 'ammo' },
      { x: 22, z: 8, kind: 'health' },
      { x: -4, z: -16, kind: 'ammo' },
      { x: 14, z: -34, kind: 'health' },
    ],
  },

  abandoned_city: {
    id: 'abandoned_city',
    name: 'Abandoned City',
    difficulty: 'Intermediate',
    subtitle: 'Sector 7 Urban Ruins · Overcast Dusk',
    briefing:
      'Insurgent patrols have fortified the downtown intersection. Advance down the main avenue, clear flanking alleyways, and eliminate all 9 hostile units.',
    objectiveLabel: 'Clear the urban sector of all hostile combatants',
    halfSize: 60,
    skyColor: 0x485668,
    fogColor: 0x4b5868,
    fogDensity: 0.0085,
    sunColor: 0xffc78e,
    sunIntensity: 1.65,
    sunPosition: [-48, 45, 25],
    hemiSky: 0x7c93ad,
    hemiGround: 0x35373b,
    hemiIntensity: 0.72,
    groundKind: 'city',
    playerSpawn: { x: 0, z: 46, yaw: 0 },
    roads: [
      { x: 0, z: 0, w: 14, d: 118 },
      { x: 0, z: 0, w: 118, d: 14 },
    ],
    obstacles: [
      // City Perimeter Walls / Blocks
      { id: 'ct_wall_n', type: 'wall', x: 0, z: -58, w: 116, h: 5.5, d: 2, color: 0x4d4e52 },
      { id: 'ct_wall_s', type: 'wall', x: 0, z: 58, w: 116, h: 4.5, d: 2, color: 0x4d4e52 },
      { id: 'ct_wall_w', type: 'wall', x: -58, z: 0, w: 2, h: 5.5, d: 116, color: 0x4d4e52 },
      { id: 'ct_wall_e', type: 'wall', x: 58, z: 0, w: 2, h: 5.5, d: 116, color: 0x4d4e52 },

      // Multi-Story Urban Buildings
      { id: 'ct_bldg_nw', type: 'building', x: -28, z: -28, w: 18, h: 14, d: 16, color: 0x62574f },
      { id: 'ct_bldg_ne', type: 'building', x: 28, z: -26, w: 16, h: 11, d: 18, color: 0x545960 },
      { id: 'ct_bldg_sw', type: 'building', x: -28, z: 24, w: 16, h: 10, d: 14, color: 0x5c534c },
      { id: 'ct_bldg_se', type: 'building', x: 27, z: 26, w: 18, h: 12, d: 15, color: 0x4e545b },
      { id: 'ct_bldg_mid_w', type: 'building', x: -42, z: 2, w: 10, h: 9, d: 12, color: 0x675b53 },
      { id: 'ct_bldg_mid_e', type: 'building', x: 43, z: -2, w: 10, h: 13, d: 14, color: 0x595e66 },

      // Wrecked Cars & APCs in Streets
      { id: 'ct_sedan_1', type: 'vehicle_sedan', x: -4.5, z: 24, w: 2.4, h: 1.7, d: 4.6, rotationY: 0.35, color: 0x7c342b },
      { id: 'ct_sedan_2', type: 'vehicle_sedan', x: 5.0, z: 8, w: 2.4, h: 1.7, d: 4.6, rotationY: -0.5, color: 0x3b4d63 },
      { id: 'ct_sedan_3', type: 'vehicle_sedan', x: -20, z: -3, w: 2.4, h: 1.7, d: 4.6, rotationY: 1.3, color: 0x82734b },
      { id: 'ct_apc_1', type: 'vehicle_apc', x: 3.5, z: -20, w: 3.4, h: 2.6, d: 6.4, rotationY: 0.2 },

      // Street Cover: Jersey Barriers, Containers, Crates
      { id: 'ct_bar_1', type: 'barrier', x: 2.5, z: 32, w: 4.5, h: 1.3, d: 1.0 },
      { id: 'ct_bar_2', type: 'barrier', x: -5.5, z: 14, w: 4.5, h: 1.3, d: 1.0 },
      { id: 'ct_bar_3', type: 'barrier', x: 16, z: 3, w: 1.0, h: 1.3, d: 4.5 },
      { id: 'ct_bar_4', type: 'barrier', x: -15, z: -12, w: 4.5, h: 1.3, d: 1.0 },
      { id: 'ct_cont_1', type: 'container', x: 15, z: -12, w: 3.2, h: 3.2, d: 7.4, color: 0x7a3829 },
      { id: 'ct_cont_2', type: 'container', x: -16, z: 12, w: 7.4, h: 3.2, d: 3.2, color: 0x2f4d5e },
      { id: 'ct_sb_1', type: 'sandbag', x: 0, z: -6, w: 6.0, h: 1.4, d: 1.4 },
      { id: 'ct_crate_1', type: 'crate', x: -12, z: 30, w: 2.4, h: 2.0, d: 2.4 },
      { id: 'ct_crate_2', type: 'crate', x: 14, z: 22, w: 2.4, h: 2.0, d: 2.4 },
      { id: 'ct_crate_3', type: 'crate', x: -14, z: -34, w: 2.4, h: 2.0, d: 2.4 },
    ],
    trees: [
      { x: -11, z: 38, scale: 1.0, kind: 'dead' },
      { x: 11, z: 36, scale: 1.1, kind: 'dead' },
      { x: -12, z: -16, scale: 0.95, kind: 'dead' },
      { x: 12, z: -36, scale: 1.1, kind: 'dead' },
      { x: -44, z: 42, scale: 1.2, kind: 'pine' },
      { x: 46, z: 42, scale: 1.15, kind: 'pine' },
      { x: -46, z: -44, scale: 1.25, kind: 'dead' },
      { x: 46, z: -44, scale: 1.2, kind: 'dead' },
    ],
    enemies: [
      { x: -6, z: 18, archetype: 'scout', patrol: [[-6, 18], [4, 15], [-10, 12]] },
      { x: 12, z: 14, archetype: 'rifleman', patrol: [[12, 14], [18, 6], [6, 8]] },
      { x: -18, z: 4, archetype: 'rifleman', patrol: [[-18, 4], [-28, 4], [-24, -6]] },
      { x: 0, z: -4, archetype: 'heavy', patrol: [[-4, -4], [6, -4], [0, -14]] },
      { x: 24, z: 2, archetype: 'scout', patrol: [[24, 2], [32, 8], [22, -6]] },
      { x: -14, z: -24, archetype: 'rifleman', patrol: [[-14, -24], [-4, -28], [-12, -36]] },
      { x: 16, z: -24, archetype: 'heavy', patrol: [[16, -24], [8, -32], [18, -38]] },
      { x: -34, z: -14, archetype: 'scout', patrol: [[-34, -14], [-22, -14], [-34, -4]] },
      { x: 2, z: -44, archetype: 'heavy', patrol: [[-8, -44], [10, -44], [0, -36]] },
    ],
    pickups: [
      { x: -13, z: 34, kind: 'ammo' },
      { x: 14, z: 18, kind: 'health' },
      { x: -24, z: -6, kind: 'ammo' },
      { x: 22, z: -12, kind: 'health' },
      { x: 0, z: -30, kind: 'ammo' },
    ],
  },

  desert_base: {
    id: 'desert_base',
    name: 'Desert Military Base',
    difficulty: 'Advanced',
    subtitle: 'Arid Stronghold · Golden Hour Strike',
    briefing:
      'Assault the fortified desert airbase. Heavy armor patrols guard the helipad, fuel silos, and radar complex. Eliminate all 12 defenders to secure the base.',
    objectiveLabel: 'Capture the desert stronghold and neutralize all 12 defenders',
    halfSize: 64,
    skyColor: 0xd9a871,
    fogColor: 0xd4a46f,
    fogDensity: 0.0068,
    sunColor: 0xffe0a8,
    sunIntensity: 2.15,
    sunPosition: [55, 42, -35],
    hemiSky: 0xf7cfa0,
    hemiGround: 0x8d6e45,
    hemiIntensity: 0.78,
    groundKind: 'desert',
    playerSpawn: { x: 0, z: 50, yaw: 0 },
    roads: [
      { x: 0, z: 10, w: 12, d: 96 },
      { x: 0, z: -12, w: 96, d: 10 },
    ],
    helipad: { x: 26, z: 12 },
    obstacles: [
      // Base Perimeter Sand Walls
      { id: 'db_wall_n', type: 'wall', x: 0, z: -62, w: 124, h: 5.0, d: 2.2, color: 0xb39468 },
      { id: 'db_wall_s', type: 'wall', x: 0, z: 62, w: 124, h: 4.0, d: 2.2, color: 0xb39468 },
      { id: 'db_wall_w', type: 'wall', x: -62, z: 0, w: 2.2, h: 5.0, d: 124, color: 0xb39468 },
      { id: 'db_wall_e', type: 'wall', x: 62, z: 0, w: 2.2, h: 5.0, d: 124, color: 0xb39468 },

      // Command Hangar, Barracks, Radar, Fuel Silos
      { id: 'db_hangar', type: 'building', x: -30, z: -34, w: 20, h: 8.5, d: 14, color: 0xa48964 },
      { id: 'db_barracks', type: 'building', x: 30, z: -34, w: 16, h: 6.5, d: 12, color: 0x9c825e },
      { id: 'db_radar', type: 'radar', x: 0, z: -42, w: 8, h: 12, d: 8 },
      { id: 'db_silo_1', type: 'silo', x: -42, z: 8, w: 6.5, h: 10, d: 6.5 },
      { id: 'db_silo_2', type: 'silo', x: -42, z: 20, w: 6.5, h: 10, d: 6.5 },
      { id: 'db_tower_1', type: 'watchtower', x: -20, z: 32, w: 4.5, h: 10.5, d: 4.5 },
      { id: 'db_tower_2', type: 'watchtower', x: 42, z: -8, w: 4.5, h: 10.5, d: 4.5 },

      // Armored Vehicles
      { id: 'db_apc_1', type: 'vehicle_apc', x: -12, z: 12, w: 3.4, h: 2.6, d: 6.4, rotationY: 0.45 },
      { id: 'db_apc_2', type: 'vehicle_apc', x: 14, z: -22, w: 3.4, h: 2.6, d: 6.4, rotationY: -0.35 },
      { id: 'db_humvee_1', type: 'vehicle_humvee', x: 12, z: 32, w: 3.0, h: 2.2, d: 5.2, rotationY: -0.3 },

      // Tactical Cover
      { id: 'db_sb_1', type: 'sandbag', x: 0, z: 34, w: 7.0, h: 1.4, d: 1.4 },
      { id: 'db_sb_2', type: 'sandbag', x: 0, z: 4, w: 7.0, h: 1.4, d: 1.4 },
      { id: 'db_sb_3', type: 'sandbag', x: -18, z: -18, w: 6.0, h: 1.4, d: 1.4 },
      { id: 'db_sb_4', type: 'sandbag', x: 18, z: -2, w: 1.4, h: 1.4, d: 6.0 },
      { id: 'db_cont_1', type: 'container', x: -18, z: -2, w: 7.4, h: 3.2, d: 3.2, color: 0x8f744c },
      { id: 'db_cont_2', type: 'container', x: 24, z: 32, w: 3.2, h: 3.2, d: 7.4, color: 0x5c6852 },
      { id: 'db_cont_3', type: 'container', x: 0, z: -22, w: 7.4, h: 3.2, d: 3.2, color: 0x7c5036 },
      { id: 'db_crate_1', type: 'crate', x: -8, z: 36, w: 2.4, h: 2.1, d: 2.4 },
      { id: 'db_crate_2', type: 'crate', x: 16, z: 16, w: 2.4, h: 2.1, d: 2.4 },
      { id: 'db_crate_3', type: 'crate', x: -28, z: 14, w: 2.4, h: 2.1, d: 2.4 },
      { id: 'db_bar_1', type: 'barrier', x: 7, z: 20, w: 4.0, h: 1.3, d: 1.0 },
      { id: 'db_bar_2', type: 'barrier', x: -9, z: -14, w: 4.0, h: 1.3, d: 1.0 },
    ],
    trees: [
      { x: -48, z: 44, scale: 1.15, kind: 'palm' },
      { x: 48, z: 44, scale: 1.2, kind: 'palm' },
      { x: -50, z: -48, scale: 1.1, kind: 'palm' },
      { x: 50, z: -48, scale: 1.25, kind: 'palm' },
      { x: 40, z: 24, scale: 1.05, kind: 'palm' },
      { x: -72, z: -20, scale: 1.4, kind: 'palm' },
      { x: 72, z: 14, scale: 1.35, kind: 'palm' },
    ],
    enemies: [
      { x: -10, z: 24, archetype: 'scout', patrol: [[-10, 24], [-4, 16], [-18, 20]] },
      { x: 14, z: 22, archetype: 'rifleman', patrol: [[14, 22], [24, 18], [16, 10]] },
      { x: -24, z: 10, archetype: 'rifleman', patrol: [[-24, 10], [-30, 22], [-22, 2]] },
      { x: 4, z: 0, archetype: 'heavy', patrol: [[4, 0], [-6, 0], [0, -10]] },
      { x: 28, z: 4, archetype: 'scout', patrol: [[28, 4], [36, 16], [22, 16]] },
      { x: -12, z: -12, archetype: 'rifleman', patrol: [[-12, -12], [-28, -12], [-18, -22]] },
      { x: 16, z: -10, archetype: 'heavy', patrol: [[16, -10], [28, -10], [24, -22]] },
      { x: -34, z: -20, archetype: 'scout', patrol: [[-34, -20], [-44, -20], [-40, -10]] },
      { x: -12, z: -34, archetype: 'heavy', patrol: [[-12, -34], [-4, -28], [-16, -42]] },
      { x: 12, z: -34, archetype: 'rifleman', patrol: [[12, -34], [20, -28], [12, -44]] },
      { x: 36, z: -20, archetype: 'scout', patrol: [[36, -20], [46, -24], [36, -34]] },
      { x: 0, z: -50, archetype: 'heavy', patrol: [[-10, -50], [10, -50], [0, -34]] },
    ],
    pickups: [
      { x: -8, z: 40, kind: 'ammo' },
      { x: 20, z: 26, kind: 'health' },
      { x: -28, z: 18, kind: 'ammo' },
      { x: 26, z: -4, kind: 'health' },
      { x: -10, z: -24, kind: 'ammo' },
      { x: 18, z: -38, kind: 'health' },
    ],
  },
};

export const MAP_ORDER: MapId[] = ['training_ground', 'abandoned_city', 'desert_base'];
