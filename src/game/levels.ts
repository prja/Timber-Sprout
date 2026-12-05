import { ChopperKind, LevelConfig } from './types';

export const GRID_COLS = 10;
export const GRID_ROWS = 6;
export const TILE_SIZE = 76;
export const TOTAL_TILES = GRID_COLS * GRID_ROWS; // 60 squares
export const MAX_LEVEL = 20;

const HERO_RANKS = [
  'Sprout Guardian',
  'Sapling Protector',
  'Twig Defender',
  'Woodland Ranger',
  'Canopy Knight',
  'Grove Sentinel',
  'Moss Warden',
  'Forest Champion',
  'Timber Paladin',
  'Eco Avenger',
  'Cedar Commander',
  'Verdant Titan',
  'Sunleaf Marshal',
  'Rootwall Sovereign',
  'Primeval Vanguard',
  'Biosphere Legend',
  'Gaia Paragon',
  'Emerald Archon',
  'Planetary Steward',
  'Cosmic Earth Hero',
];

function buildRoster(level: number): ChopperKind[] {
  switch (level) {
    case 1:
      return ['standard'];
    case 2:
      return ['standard', 'standard'];
    case 3:
      return ['standard', 'sprinter'];
    case 4:
      return ['standard', 'standard', 'sprinter'];
    case 5:
      return ['boss', 'standard', 'sprinter'];
    case 6:
      return ['standard', 'sprinter', 'brute'];
    case 7:
      return ['standard', 'standard', 'sprinter', 'brute'];
    case 8:
      return ['sprinter', 'sprinter', 'brute', 'standard'];
    case 9:
      return ['sprinter', 'brute', 'brute', 'standard'];
    case 10:
      return ['boss', 'sprinter', 'brute', 'standard', 'standard'];
    case 11:
      return ['standard', 'sprinter', 'sprinter', 'brute', 'brute'];
    case 12:
      return ['sprinter', 'sprinter', 'sprinter', 'brute', 'brute'];
    case 13:
      return ['standard', 'sprinter', 'sprinter', 'brute', 'brute', 'standard'];
    case 14:
      return ['sprinter', 'sprinter', 'sprinter', 'brute', 'brute', 'brute'];
    case 15:
      return ['boss', 'sprinter', 'sprinter', 'brute', 'brute', 'standard'];
    case 16:
      return ['sprinter', 'sprinter', 'sprinter', 'brute', 'brute', 'brute'];
    case 17:
      return ['sprinter', 'sprinter', 'sprinter', 'sprinter', 'brute', 'brute', 'standard'];
    case 18:
      return ['sprinter', 'sprinter', 'sprinter', 'brute', 'brute', 'brute', 'brute'];
    case 19:
      return ['sprinter', 'sprinter', 'sprinter', 'sprinter', 'brute', 'brute', 'brute'];
    case 20:
    default:
      return ['boss', 'boss', 'sprinter', 'sprinter', 'brute', 'brute', 'sprinter'];
  }
}

function getSubtitle(level: number, roster: ChopperKind[]): string {
  if (level === 5) return 'Boss Foreman leads the logging crew with 2x axe damage!';
  if (level === 10) return 'Halfway Milestone: Boss Foreman returns with fast Sprinters and Brutes.';
  if (level === 15) return 'Heatwaves and Boss Foreman test your active Hero Power-Ups.';
  if (level === 20) return 'Final Showdown: Twin Boss Foremen and 5 elite choppers invade!';
  if (level === 3) return 'Sprinter Choppers dash rapidly between trees.';
  if (level === 4) return 'Dry soil slows saplings unless watered.';
  if (level === 6) return 'Heavy Brutes deal 2 damage per swing. Upgrade Hearty Bark!';
  if (level === 7) return 'Thorny weeds sprout on empty dirt—click to clear and plant.';
  if (level === 8) return 'Periodic heatwaves slow natural growth—use Nutrient Rain!';
  return `${roster.length} active choppers advance across the grove. Outplant them all!`;
}

export const LEVEL_CONFIGS: LevelConfig[] = Array.from({ length: MAX_LEVEL }, (_, idx) => {
  const level = idx + 1;
  const roster = buildRoster(level);
  const isBossLevel = level % 5 === 0;
  return {
    level,
    chopperRoster: roster,
    speed: Math.round(88 + level * 4.2),
    chopInterval: Math.max(0.36, Number((0.86 - level * 0.025).toFixed(2))),
    initialPlantedPct: level <= 6 ? 0.25 : level <= 14 ? 0.23 : 0.21,
    weedCount: level >= 7 ? Math.min(10, Math.floor((level - 5) * 1.1)) : 0,
    drySoilCount: level >= 4 ? Math.min(14, Math.floor((level - 2) * 1.2)) : 0,
    hazardCycle: level >= 8,
    isBossLevel,
    rank: HERO_RANKS[idx],
    subtitle: getSubtitle(level, roster),
  };
});

export const CHOPPER_APPEARANCE: Record<ChopperKind, { shirt: string; hat: string; scale: number }> = {
  standard: { shirt: '#dc2626', hat: '#450a0a', scale: 1.0 },
  sprinter: { shirt: '#ea580c', hat: '#7c2d12', scale: 0.94 },
  brute: { shirt: '#475569', hat: '#eab308', scale: 1.15 },
  boss: { shirt: '#7f1d1d', hat: '#f59e0b', scale: 1.32 },
};
