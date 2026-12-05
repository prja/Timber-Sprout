export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY' | 'GAME_OVER';

export type ToolType = 'plant' | 'twin' | 'bag' | 'water';

export type RewardPowerType = 'compostSurge' | 'nutrientRain' | 'bioShield';

export type TilePlantState = 'empty' | 'stump' | 'weed' | 'sapling' | 'young' | 'mature';

export type ChopperKind = 'standard' | 'sprinter' | 'brute' | 'boss';

export type WeatherEvent = 'none' | 'heatwave' | 'chopperRush';

export interface GridTile {
  state: TilePlantState;
  growth: number;
  hp: number;
  maxHp: number;
  shake: number;
  watered: number;
  drySoil: boolean;
  stumpTimer: number;
  variant: number;
  swayOffset: number;
}

export interface ChopperEntity {
  id: number;
  kind: ChopperKind;
  x: number;
  y: number;
  speed: number;
  chopInterval: number;
  damage: number;
  target: { r: number; c: number } | null;
  chopCooldown: number;
  stunTimer: number;
  swingAnim: number;
  walkPhase: number;
  facing: 1 | -1;
  status: 'hunting' | 'chopping' | 'stunned' | 'idle';
  shirtColor: string;
}

export interface FieldDrop {
  id: number;
  r: number;
  c: number;
  kind: 'coins' | 'seedBag' | 'compostSurge' | 'nutrientRain' | 'bioShield';
  life: number;
  maxLife: number;
  bobPhase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface FlyingSeed {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  r: number;
  c: number;
  t: number;
  duration: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface Butterfly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  phase: number;
}

export interface LevelConfig {
  level: number;
  chopperRoster: ChopperKind[];
  speed: number;
  chopInterval: number;
  initialPlantedPct: number;
  weedCount: number;
  drySoilCount: number;
  hazardCycle: boolean;
  isBossLevel: boolean;
  rank: string;
  subtitle: string;
}

export interface LevelRewardBundle {
  completedLevel: number;
  heroRank: string;
  bagsAdded: number;
  newBagCapacity: number;
  bagCapacityGain: number;
  compostChargesAdded: number;
  rainChargesAdded: number;
  shieldChargesAdded: number;
  compostGain: number;
  newCompostMult: number;
  waterGain: number;
  newWaterMult: number;
  splashUnlocked: boolean;
  waterSplashRadius: number;
  nutrientGain: number;
  newNutrientMult: number;
  coinBonus: number;
}

export interface GameSnapshot {
  phase: GamePhase;
  level: number;
  isBossLevel: boolean;
  coins: number;
  tool: ToolType;
  soundEnabled: boolean;

  // Usable active rewards
  seedBags: number;
  bagSeedCount: number;
  compostCharges: number;
  rainCharges: number;
  shieldCharges: number;

  // Active timers
  rainActiveTimer: number;
  shieldActiveTimer: number;
  activeEvent: WeatherEvent;
  eventTimer: number;

  // Multipliers
  compostMult: number;
  waterMult: number;
  nutrientMult: number;
  waterSplashRadius: number;

  // Shop levels
  soilLevel: number;
  barkLevel: number;
  autoPlanterLevel: number;

  // Live board stats
  plantedCount: number;
  matureCount: number;
  weedCount: number;
  chopperCount: number;
  comboCount: number;
  totalTreesGrown: number;
  totalTreesCut: number;
  heroRank: string;
  lastReward: LevelRewardBundle | null;
}
