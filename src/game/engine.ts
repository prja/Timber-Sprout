import { soundEngine } from './audio';
import {
  CHOPPER_APPEARANCE,
  GRID_COLS,
  GRID_ROWS,
  LEVEL_CONFIGS,
  MAX_LEVEL,
  TILE_SIZE,
  TOTAL_TILES,
} from './levels';
import {
  Butterfly,
  ChopperEntity,
  ChopperKind,
  FieldDrop,
  FloatingText,
  FlyingSeed,
  GamePhase,
  GameSnapshot,
  GridTile,
  LevelRewardBundle,
  Particle,
  RewardPowerType,
  ToolType,
  WeatherEvent,
} from './types';

export const CANVAS_WIDTH = GRID_COLS * TILE_SIZE;
export const CANVAS_HEIGHT = GRID_ROWS * TILE_SIZE;

export class ForestGameEngine {
  public grid: GridTile[][] = [];
  public choppers: ChopperEntity[] = [];
  public drops: FieldDrop[] = [];
  public particles: Particle[] = [];
  public flyingSeeds: FlyingSeed[] = [];
  public floatingTexts: FloatingText[] = [];
  public butterflies: Butterfly[] = [];

  public phase: GamePhase = 'TITLE_MENU';
  public level = 1;
  public coins = 25;
  public tool: ToolType = 'plant';

  // Usable active rewards
  public seedBags = 2;
  public bagSeedCount = 5;
  public compostCharges = 1;
  public rainCharges = 1;
  public shieldCharges = 1;

  // Active powerup & hazard timers
  public rainActiveTimer = 0;
  public shieldActiveTimer = 0;
  public activeEvent: WeatherEvent = 'none';
  public eventTimer = 14;
  private dropSpawnTimer = 6;
  private weedSpawnTimer = 9;
  private nextDropId = 1;

  // Passive multipliers
  public compostMult = 1.0;
  public waterMult = 2.5;
  public nutrientMult = 1.0;
  public waterSplashRadius = 1;

  // Shop levels
  public soilLevel = 1;
  public barkLevel = 1;
  public autoPlanterLevel = 0;
  private autoPlanterTimer = 0;

  // Live stats
  public plantedCount = 0;
  public matureCount = 0;
  public weedCount = 0;
  public comboCount = 0;
  private comboTimer = 0;
  public totalTreesGrown = 0;
  public totalTreesCut = 0;
  private maturedSinceBonus = 0;

  public hoverTile: { r: number; c: number } | null = null;
  public pointerDown = false;
  public lastReward: LevelRewardBundle | null = null;

  private onStateChange?: (snapshot: GameSnapshot) => void;

  constructor(onStateChange?: (snapshot: GameSnapshot) => void) {
    this.onStateChange = onStateChange;
    this.initEmptyGrid();
    this.setupLevel(1, 'TITLE_MENU');
  }

  public setOnStateChange(listener?: (snapshot: GameSnapshot) => void): void {
    this.onStateChange = listener;
  }

  private initEmptyGrid(): void {
    this.grid = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      const row: GridTile[] = [];
      for (let c = 0; c < GRID_COLS; c++) {
        row.push({
          state: 'empty',
          growth: 0,
          hp: 0,
          maxHp: 3,
          shake: 0,
          watered: 0,
          drySoil: false,
          stumpTimer: 0,
          variant: Math.floor(Math.random() * 3),
          swayOffset: Math.random() * Math.PI * 2,
        });
      }
      this.grid.push(row);
    }
  }

  public getTreeMaxHp(): number {
    return 2 + this.barkLevel;
  }

  public isPlanted(tile: GridTile): boolean {
    return tile.state === 'sapling' || tile.state === 'young' || tile.state === 'mature';
  }

  public getSnapshot(): GameSnapshot {
    const cfg = LEVEL_CONFIGS[this.level - 1];
    const completedRank =
      this.level > 1 ? LEVEL_CONFIGS[this.level - 2].rank : 'Seedling Scout';
    return {
      phase: this.phase,
      level: this.level,
      isBossLevel: cfg.isBossLevel,
      coins: this.coins,
      tool: this.tool,
      soundEnabled: soundEngine.enabled,
      seedBags: this.seedBags,
      bagSeedCount: this.bagSeedCount,
      compostCharges: this.compostCharges,
      rainCharges: this.rainCharges,
      shieldCharges: this.shieldCharges,
      rainActiveTimer: this.rainActiveTimer,
      shieldActiveTimer: this.shieldActiveTimer,
      activeEvent: this.activeEvent,
      eventTimer: this.eventTimer,
      compostMult: this.compostMult,
      waterMult: this.waterMult,
      nutrientMult: this.nutrientMult,
      waterSplashRadius: this.waterSplashRadius,
      soilLevel: this.soilLevel,
      barkLevel: this.barkLevel,
      autoPlanterLevel: this.autoPlanterLevel,
      plantedCount: this.plantedCount,
      matureCount: this.matureCount,
      weedCount: this.weedCount,
      chopperCount: this.choppers.length,
      comboCount: this.comboCount,
      totalTreesGrown: this.totalTreesGrown,
      totalTreesCut: this.totalTreesCut,
      heroRank:
        this.phase === 'GAME_OVER' ? LEVEL_CONFIGS[MAX_LEVEL - 1].rank : completedRank,
      lastReward: this.lastReward,
    };
  }

  private notify(): void {
    this.onStateChange?.(this.getSnapshot());
  }

  public startNewGame(): void {
    this.coins = 25;
    this.tool = 'plant';
    this.seedBags = 2;
    this.bagSeedCount = 5;
    this.compostCharges = 1;
    this.rainCharges = 1;
    this.shieldCharges = 1;
    this.compostMult = 1.0;
    this.waterMult = 2.5;
    this.nutrientMult = 1.0;
    this.waterSplashRadius = 1;
    this.soilLevel = 1;
    this.barkLevel = 1;
    this.autoPlanterLevel = 0;
    this.autoPlanterTimer = 0;
    this.totalTreesGrown = 0;
    this.totalTreesCut = 0;
    this.maturedSinceBonus = 0;
    this.lastReward = null;
    this.setupLevel(1, 'PLAYING');
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.pointerDown = false;
      this.notify();
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.notify();
    }
  }

  public toggleSound(): void {
    soundEngine.enabled = !soundEngine.enabled;
    this.notify();
  }

  public setTool(tool: ToolType): void {
    this.tool = tool;
    this.notify();
  }

  public proceedToNextLevel(): void {
    if (this.phase === 'GAME_OVER') {
      this.startNewGame();
      return;
    }
    if (this.level < MAX_LEVEL) {
      this.setupLevel(this.level + 1, 'PLAYING');
    }
  }

  public setupLevel(lvl: number, nextPhase: GamePhase = 'PLAYING'): void {
    this.level = lvl;
    this.phase = nextPhase;
    this.pointerDown = false;
    this.rainActiveTimer = 0;
    this.shieldActiveTimer = 0;
    this.activeEvent = 'none';
    this.eventTimer = 14;
    this.dropSpawnTimer = 5.5;
    this.weedSpawnTimer = 8.5;
    this.comboCount = 0;
    this.comboTimer = 0;

    const cfg = LEVEL_CONFIGS[lvl - 1];

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const t = this.grid[r][c];
        t.state = 'empty';
        t.growth = 0;
        t.hp = 0;
        t.maxHp = this.getTreeMaxHp();
        t.shake = 0;
        t.watered = 0;
        t.drySoil = false;
        t.stumpTimer = 0;
      }
    }

    const positions: [number, number][] = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        positions.push([r, c]);
      }
    }
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }

    const initialCount = Math.round(TOTAL_TILES * cfg.initialPlantedPct);
    let matures = 0;
    for (let i = 0; i < initialCount; i++) {
      const [r, c] = positions[i];
      const t = this.grid[r][c];
      if (i < Math.floor(initialCount * 0.4)) {
        t.state = 'mature';
        t.growth = 100;
        t.hp = this.getTreeMaxHp();
        t.maxHp = t.hp;
        matures++;
      } else if (i < Math.floor(initialCount * 0.75)) {
        t.state = 'young';
        t.growth = 52 + Math.random() * 25;
        t.hp = 2;
        t.maxHp = 2;
      } else {
        t.state = 'sapling';
        t.growth = 10 + Math.random() * 20;
        t.hp = 1;
        t.maxHp = 1;
      }
    }

    // Place Dry Soil & Weeds on unplanted tiles for tactical challenge
    let cursor = initialCount;
    let weedsPlaced = 0;
    for (let i = 0; i < cfg.weedCount && cursor < positions.length; i++, cursor++) {
      const [r, c] = positions[cursor];
      this.grid[r][c].state = 'weed';
      weedsPlaced++;
    }

    for (let i = 0; i < cfg.drySoilCount && cursor < positions.length; i++, cursor++) {
      const [r, c] = positions[cursor];
      this.grid[r][c].drySoil = true;
    }

    this.plantedCount = initialCount;
    this.matureCount = matures;
    this.weedCount = weedsPlaced;

    // Spawn Chopper Roster for this level
    this.choppers = cfg.chopperRoster.map((kind, i) => {
      const onLeft = i % 2 === 0;
      const app = CHOPPER_APPEARANCE[kind];
      const speedMult =
        kind === 'sprinter' ? 1.42 : kind === 'brute' ? 0.85 : kind === 'boss' ? 1.12 : 1.0;
      const intervalMult =
        kind === 'boss' ? 0.85 : kind === 'brute' ? 1.15 : kind === 'sprinter' ? 0.92 : 1.0;
      const damage = kind === 'brute' || kind === 'boss' ? 2 : 1;

      return {
        id: i + 1,
        kind,
        x: onLeft ? 22 : CANVAS_WIDTH - 22,
        y: ((i + 1) / (cfg.chopperRoster.length + 1)) * CANVAS_HEIGHT,
        speed: Math.round(cfg.speed * speedMult + (i % 2) * 5),
        chopInterval: Number((cfg.chopInterval * intervalMult).toFixed(2)),
        damage,
        target: null,
        chopCooldown: Math.random() * 0.35,
        stunTimer: 0,
        swingAnim: 0,
        walkPhase: Math.random() * Math.PI * 2,
        facing: onLeft ? 1 : -1,
        status: 'hunting',
        shirtColor: app.shirt,
      };
    });

    this.drops = [];
    this.particles = [];
    this.flyingSeeds = [];
    this.floatingTexts = [];
    this.notify();
  }

  // Active Usable Rewards (Use while playing!)
  public activateRewardPower(power: RewardPowerType): void {
    if (this.phase !== 'PLAYING') return;

    if (power === 'compostSurge') {
      if (this.compostCharges <= 0) return;
      this.compostCharges -= 1;
      soundEngine.play('powerup');

      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          const cx = c * TILE_SIZE + TILE_SIZE / 2;
          const cy = r * TILE_SIZE + TILE_SIZE / 2;
          tile.drySoil = false;

          if (tile.state === 'weed') {
            tile.state = 'empty';
            this.spawnParticles(cx, cy, '#84cc16', 5);
          } else if (tile.state === 'sapling' || tile.state === 'young') {
            tile.growth += 48;
            tile.shake = 0.25;
            this.promoteTileIfReady(tile, r, c);
            this.spawnParticles(cx, cy, '#4ade80', 4);
          }
        }
      }
      this.spawnText(CANVAS_WIDTH / 2, 56, 'Compost Surge! +48% Growth', '#a3e635');
      this.recountAndCheckWin();
      this.notify();
      return;
    }

    if (power === 'nutrientRain') {
      if (this.rainCharges <= 0) return;
      this.rainCharges -= 1;
      this.rainActiveTimer = 8.0;
      soundEngine.play('powerup');

      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          tile.drySoil = false;
          if (tile.state === 'sapling' || tile.state === 'young') {
            tile.watered = Math.max(tile.watered, 8.0);
          }
        }
      }
      this.spawnText(CANVAS_WIDTH / 2, 56, 'Nutrient Rainstorm! 8s Boost', '#38bdf8');
      this.notify();
      return;
    }

    if (power === 'bioShield') {
      if (this.shieldCharges <= 0) return;
      this.shieldCharges -= 1;
      this.shieldActiveTimer = 5.0;
      soundEngine.play('powerup');

      for (const ch of this.choppers) {
        ch.stunTimer = 5.0;
        ch.status = 'stunned';
        // Push choppers back slightly toward edges
        const pushDx = ch.x < CANVAS_WIDTH / 2 ? -28 : 28;
        ch.x = Math.max(18, Math.min(CANVAS_WIDTH - 18, ch.x + pushDx));
        this.spawnParticles(ch.x, ch.y, '#a855f7', 8);
      }

      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          if (this.isPlanted(tile)) {
            tile.hp += 2;
            tile.maxHp = Math.max(tile.maxHp, tile.hp);
          }
        }
      }
      this.spawnText(CANVAS_WIDTH / 2, 56, 'Bio-Shield! Choppers Stunned 5s', '#c084fc');
      this.notify();
    }
  }

  // Shop Purchases (Upgrades & Usable Reward Refills)
  public getSoilCost(): number {
    return 30 * this.soilLevel;
  }

  public getBarkCost(): number {
    return 40 * this.barkLevel;
  }

  public getPlanterCost(): number {
    return 60 * (this.autoPlanterLevel + 1);
  }

  public buySeedBag(): void {
    if (this.coins < 20) return;
    this.coins -= 20;
    this.seedBags += 1;
    soundEngine.play('bag');
    this.notify();
  }

  public buyRewardCharge(power: RewardPowerType): void {
    const cost = power === 'compostSurge' ? 25 : power === 'nutrientRain' ? 30 : 35;
    if (this.coins < cost) return;
    this.coins -= cost;
    if (power === 'compostSurge') this.compostCharges += 1;
    if (power === 'nutrientRain') this.rainCharges += 1;
    if (power === 'bioShield') this.shieldCharges += 1;
    soundEngine.play('coin');
    this.notify();
  }

  public buySoilUpgrade(): void {
    const cost = this.getSoilCost();
    if (this.coins < cost) return;
    this.coins -= cost;
    this.soilLevel += 1;
    this.compostMult += 0.5;
    soundEngine.play('coin');
    this.notify();
  }

  public buyBarkUpgrade(): void {
    const cost = this.getBarkCost();
    if (this.coins < cost) return;
    this.coins -= cost;
    this.barkLevel += 1;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (this.grid[r][c].state === 'mature') {
          this.grid[r][c].hp += 1;
          this.grid[r][c].maxHp = this.getTreeMaxHp();
        }
      }
    }
    soundEngine.play('coin');
    this.notify();
  }

  public buyAutoPlanter(): void {
    const cost = this.getPlanterCost();
    if (this.coins < cost) return;
    this.coins -= cost;
    this.autoPlanterLevel += 1;
    soundEngine.play('coin');
    this.notify();
  }

  private spawnParticles(x: number, y: number, color: string, count = 7): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 85;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        size: 3 + Math.random() * 3.5,
        color,
      });
    }
  }

  private spawnText(x: number, y: number, text: string, color = '#fff'): void {
    this.floatingTexts.push({ x, y, text, color, life: 1.0 });
  }

  private registerCombo(cx: number, cy: number): void {
    this.comboCount += 1;
    this.comboTimer = 1.4;
    if (this.comboCount > 0 && this.comboCount % 10 === 0) {
      const bonus = 4;
      this.coins += bonus;
      this.spawnText(cx, cy - 16, `${this.comboCount}x Combo! +${bonus} coins`, '#fde047');
    }
  }

  private collectDropAt(r: number, c: number): boolean {
    const idx = this.drops.findIndex((d) => d.r === r && d.c === c);
    if (idx === -1) return false;

    const drop = this.drops[idx];
    this.drops.splice(idx, 1);
    const cx = c * TILE_SIZE + TILE_SIZE / 2;
    const cy = r * TILE_SIZE + TILE_SIZE / 2;
    soundEngine.play('collect');

    if (drop.kind === 'coins') {
      const amt = 12 + this.level * 2;
      this.coins += amt;
      this.spawnText(cx, cy - 10, `+${amt} coins`, '#fde047');
      this.spawnParticles(cx, cy, '#fde047', 8);
    } else if (drop.kind === 'seedBag') {
      this.seedBags += 1;
      this.spawnText(cx, cy - 10, '+1 Seed Bag', '#fbbf24');
      this.spawnParticles(cx, cy, '#fbbf24', 8);
    } else if (drop.kind === 'compostSurge') {
      this.compostCharges += 1;
      this.spawnText(cx, cy - 10, '+1 Compost Surge', '#a3e635');
      this.spawnParticles(cx, cy, '#a3e635', 8);
    } else if (drop.kind === 'nutrientRain') {
      this.rainCharges += 1;
      this.spawnText(cx, cy - 10, '+1 Nutrient Rain', '#38bdf8');
      this.spawnParticles(cx, cy, '#38bdf8', 8);
    } else if (drop.kind === 'bioShield') {
      this.shieldCharges += 1;
      this.spawnText(cx, cy - 10, '+1 Bio-Shield', '#c084fc');
      this.spawnParticles(cx, cy, '#c084fc', 8);
    }
    return true;
  }

  private plantSaplingOnTile(r: number, c: number, clearWeeds = false): boolean {
    if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return false;
    const tile = this.grid[r][c];
    if (tile.state === 'weed') {
      if (!clearWeeds) return false;
    }
    if (tile.state === 'empty' || tile.state === 'stump' || (clearWeeds && tile.state === 'weed')) {
      tile.state = 'sapling';
      tile.growth = 0;
      tile.hp = 1;
      tile.maxHp = 1;
      tile.watered = this.rainActiveTimer > 0 ? this.rainActiveTimer : 0;
      tile.stumpTimer = 0;
      tile.shake = 0.25;
      const cx = c * TILE_SIZE + TILE_SIZE / 2;
      const cy = r * TILE_SIZE + TILE_SIZE / 2;
      this.spawnParticles(cx, cy + 8, '#4ade80', 6);
      this.registerCombo(cx, cy);
      return true;
    }
    return false;
  }

  private clearWeedOnTile(r: number, c: number): boolean {
    if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return false;
    const tile = this.grid[r][c];
    if (tile.state === 'weed') {
      tile.state = 'empty';
      tile.shake = 0.2;
      this.spawnParticles(c * TILE_SIZE + TILE_SIZE / 2, r * TILE_SIZE + TILE_SIZE / 2, '#a3e635', 7);
      soundEngine.play('weed');
      return true;
    }
    return false;
  }

  private waterTile(r: number, c: number, isSplash = false): boolean {
    if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return false;
    const tile = this.grid[r][c];
    let didSomething = false;
    if (tile.drySoil) {
      tile.drySoil = false;
      didSomething = true;
    }
    if (tile.state === 'sapling' || tile.state === 'young') {
      if (tile.watered < 3.0 || !isSplash) {
        tile.watered = 5.5;
        tile.growth = Math.min(99, tile.growth + 10);
        this.spawnParticles(c * TILE_SIZE + TILE_SIZE / 2, r * TILE_SIZE + TILE_SIZE / 2, '#38bdf8', 5);
        didSomething = true;
      }
    }
    return didSomething;
  }

  public getTwinPreviewTiles(r: number, c: number): { r: number; c: number }[] {
    const result: { r: number; c: number }[] = [];
    if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return result;
    const center = this.grid[r][c];
    if (center.state === 'empty' || center.state === 'stump' || center.state === 'weed') {
      result.push({ r, c });
    }
    const neighbors = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ];
    for (const [dr, dc] of neighbors) {
      if (result.length >= 2) break;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) {
        const nt = this.grid[nr][nc];
        if (nt.state === 'empty' || nt.state === 'stump') {
          result.push({ r: nr, c: nc });
        }
      }
    }
    return result;
  }

  public getBagPreviewTiles(centerR: number, centerC: number): { r: number; c: number }[] {
    const candidates: { r: number; c: number; dist: number }[] = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const st = this.grid[r][c].state;
        if (st === 'empty' || st === 'stump' || st === 'weed') {
          candidates.push({ r, c, dist: Math.hypot(r - centerR, c - centerC) });
        }
      }
    }
    candidates.sort((a, b) => a.dist - b.dist);
    return candidates.slice(0, this.bagSeedCount).map(({ r, c }) => ({ r, c }));
  }

  public getWaterPreviewTiles(r: number, c: number): { r: number; c: number }[] {
    const res: { r: number; c: number }[] = [];
    if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) res.push({ r, c });
    if (this.waterSplashRadius >= 2) {
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) res.push({ r: nr, c: nc });
      }
    }
    if (this.waterSplashRadius >= 3) {
      for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) res.push({ r: nr, c: nc });
      }
    }
    return res;
  }

  private throwSeedBag(centerR: number, centerC: number): void {
    if (this.seedBags <= 0) {
      this.spawnText(
        centerC * TILE_SIZE + TILE_SIZE / 2,
        centerR * TILE_SIZE + 24,
        'No Seed Bags',
        '#f87171'
      );
      return;
    }

    const candidates: { r: number; c: number; dist: number }[] = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const st = this.grid[r][c].state;
        if (st === 'empty' || st === 'stump' || st === 'weed') {
          const dist = Math.hypot(r - centerR, c - centerC) + Math.random() * 0.35;
          candidates.push({ r, c, dist });
        }
      }
    }
    if (candidates.length === 0) return;

    candidates.sort((a, b) => a.dist - b.dist);
    const toPlant = Math.min(this.bagSeedCount, candidates.length);

    this.seedBags -= 1;
    soundEngine.play('bag');

    const startX = centerC * TILE_SIZE + TILE_SIZE / 2;
    const startY = centerR * TILE_SIZE + TILE_SIZE / 2;

    for (let i = 0; i < toPlant; i++) {
      const target = candidates[i];
      this.flyingSeeds.push({
        startX,
        startY,
        endX: target.c * TILE_SIZE + TILE_SIZE / 2,
        endY: target.r * TILE_SIZE + TILE_SIZE / 2,
        r: target.r,
        c: target.c,
        t: 0,
        duration: 0.2 + i * 0.025,
      });
    }

    this.spawnText(startX, startY - 12, `x${toPlant} Seeds`, '#fbbf24');
  }

  private promoteTileIfReady(tile: GridTile, r: number, c: number): void {
    if (tile.state === 'sapling' && tile.growth >= 38) {
      tile.state = 'young';
      tile.hp = 2;
      tile.maxHp = 2;
      tile.shake = 0.2;
    }
    if (tile.state === 'young' && tile.growth >= 100) {
      tile.state = 'mature';
      tile.growth = 100;
      tile.hp = this.getTreeMaxHp();
      tile.maxHp = tile.hp;
      tile.shake = 0.25;

      this.coins += 3;
      this.totalTreesGrown += 1;
      this.maturedSinceBonus += 1;
      if (this.maturedSinceBonus >= 20) {
        this.maturedSinceBonus = 0;
        this.seedBags += 1;
        this.spawnText(
          c * TILE_SIZE + TILE_SIZE / 2,
          r * TILE_SIZE + 12,
          '+1 Seed Bag',
          '#fbbf24'
        );
      }
    }
  }

  private recountAndCheckWin(): boolean {
    let planted = 0;
    let mature = 0;
    let weeds = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.grid[r][c];
        if (this.isPlanted(tile)) planted++;
        if (tile.state === 'mature') mature++;
        if (tile.state === 'weed') weeds++;
      }
    }
    this.plantedCount = planted;
    this.matureCount = mature;
    this.weedCount = weeds;

    if (planted === TOTAL_TILES && this.phase === 'PLAYING') {
      this.triggerLevelWin();
      return true;
    }
    return false;
  }

  public interactTile(r: number, c: number, isDrag = false): void {
    if (this.phase !== 'PLAYING') return;
    if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return;

    const collected = this.collectDropAt(r, c);

    if (this.tool === 'plant') {
      if (this.grid[r][c].state === 'weed') {
        if (!isDrag && this.clearWeedOnTile(r, c)) {
          this.recountAndCheckWin();
          this.notify();
        }
        return;
      }
      if (this.plantSaplingOnTile(r, c)) {
        soundEngine.play('plant');
        if (!this.recountAndCheckWin()) this.notify();
      } else if (collected) {
        this.notify();
      }
    } else if (this.tool === 'twin') {
      let acted = false;
      if (this.grid[r][c].state === 'weed' && !isDrag) {
        acted = this.clearWeedOnTile(r, c);
      }
      let planted = 0;
      if (this.plantSaplingOnTile(r, c)) planted++;

      const neighbors = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ];
      for (const [dr, dc] of neighbors) {
        if (planted >= 2) break;
        if (this.plantSaplingOnTile(r + dr, c + dc)) planted++;
      }
      if (planted > 0) {
        soundEngine.play('plant');
        if (!this.recountAndCheckWin()) this.notify();
      } else if (acted || collected) {
        this.recountAndCheckWin();
        this.notify();
      }
    } else if (this.tool === 'bag') {
      if (!isDrag) {
        this.throwSeedBag(r, c);
        this.notify();
      } else if (collected) {
        this.notify();
      }
    } else if (this.tool === 'water') {
      let hit = false;
      const tile = this.grid[r][c];
      if (!isDrag || tile.watered < 2.5 || tile.drySoil) {
        if (this.waterTile(r, c, false)) hit = true;
        if (this.waterSplashRadius >= 2) {
          for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            if (this.waterTile(r + dr, c + dc, true)) hit = true;
          }
        }
        if (this.waterSplashRadius >= 3) {
          for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
            if (this.waterTile(r + dr, c + dc, true)) hit = true;
          }
        }
      }
      if (hit) soundEngine.play('water');
      if (collected) this.notify();
    }
  }

  private findTargetForChopper(ch: ChopperEntity): { r: number; c: number } | null {
    let bestMature: { r: number; c: number } | null = null;
    let bestMatureScore = Infinity;
    let bestYoung: { r: number; c: number } | null = null;
    let bestYoungScore = Infinity;
    let bestSapling: { r: number; c: number } | null = null;
    let bestSaplingScore = Infinity;

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.grid[r][c];
        if (!this.isPlanted(tile)) continue;
        const tx = c * TILE_SIZE + TILE_SIZE / 2;
        const ty = r * TILE_SIZE + TILE_SIZE / 2;
        let dist = Math.hypot(tx - ch.x, ty - ch.y);

        for (const other of this.choppers) {
          if (other !== ch && other.target && other.target.r === r && other.target.c === c) {
            dist += 190;
          }
        }

        if (tile.state === 'mature' && dist < bestMatureScore) {
          bestMatureScore = dist;
          bestMature = { r, c };
        } else if (tile.state === 'young' && dist < bestYoungScore) {
          bestYoungScore = dist;
          bestYoung = { r, c };
        } else if (tile.state === 'sapling' && dist < bestSaplingScore) {
          bestSaplingScore = dist;
          bestSapling = { r, c };
        }
      }
    }
    return bestMature || bestYoung || bestSapling;
  }

  private updateChoppers(dt: number): void {
    const rushMultiplier = this.activeEvent === 'chopperRush' ? 1.28 : 1.0;

    for (const ch of this.choppers) {
      if (ch.stunTimer > 0) {
        ch.stunTimer = Math.max(0, ch.stunTimer - dt);
        ch.status = 'stunned';
        continue;
      }

      if (ch.swingAnim > 0) ch.swingAnim = Math.max(0, ch.swingAnim - dt * 4.5);
      if (ch.chopCooldown > 0) ch.chopCooldown = Math.max(0, ch.chopCooldown - dt);

      if (ch.target) {
        const t = this.grid[ch.target.r][ch.target.c];
        if (!this.isPlanted(t)) ch.target = null;
      }

      if (!ch.target) {
        ch.target = this.findTargetForChopper(ch);
      }

      if (!ch.target) {
        ch.status = 'idle';
        continue;
      }

      const targetTile = this.grid[ch.target.r][ch.target.c];
      const tx = ch.target.c * TILE_SIZE + TILE_SIZE / 2 - 15;
      const ty = ch.target.r * TILE_SIZE + TILE_SIZE / 2 + 12;
      const dx = tx - ch.x;
      const dy = ty - ch.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 6) {
        ch.status = 'hunting';
        ch.facing = dx >= 0 ? 1 : -1;
        ch.walkPhase += dt * 10 * rushMultiplier;
        const step = Math.min(dist, ch.speed * rushMultiplier * dt);
        ch.x += (dx / dist) * step;
        ch.y += (dy / dist) * step;
      } else {
        ch.status = 'chopping';
        ch.facing = 1;
        if (ch.chopCooldown <= 0) {
          ch.chopCooldown = ch.chopInterval / rushMultiplier;
          ch.swingAnim = 1.0;

          if (targetTile.hp <= 0) {
            targetTile.hp =
              targetTile.state === 'mature'
                ? this.getTreeMaxHp()
                : targetTile.state === 'young'
                  ? 2
                  : 1;
            targetTile.maxHp = targetTile.hp;
          }
          targetTile.hp -= ch.damage;
          targetTile.shake = 0.25;

          const cx = ch.target.c * TILE_SIZE + TILE_SIZE / 2;
          const cy = ch.target.r * TILE_SIZE + TILE_SIZE / 2;
          this.spawnParticles(cx, cy, '#a47148', 4);

          if (targetTile.hp <= 0) {
            const wasSapling = targetTile.state === 'sapling';
            targetTile.state = wasSapling ? 'empty' : 'stump';
            targetTile.stumpTimer = wasSapling ? 0 : 1.8;
            targetTile.growth = 0;
            this.totalTreesCut += 1;
            ch.target = null;
            soundEngine.play('fall');
            this.spawnParticles(cx, cy - 10, '#3e8e41', 10);
            this.spawnParticles(cx, cy + 4, '#8d5b32', 7);
          } else {
            soundEngine.play('chop');
          }
        }
      }
    }
  }

  private spawnRandomDrop(): void {
    if (this.drops.length >= 2) return;
    const r = Math.floor(Math.random() * GRID_ROWS);
    const c = Math.floor(Math.random() * GRID_COLS);
    if (this.drops.some((d) => d.r === r && d.c === c)) return;

    const roll = Math.random();
    const kind: FieldDrop['kind'] =
      roll < 0.35
        ? 'coins'
        : roll < 0.56
          ? 'seedBag'
          : roll < 0.72
            ? 'compostSurge'
            : roll < 0.86
              ? 'nutrientRain'
              : 'bioShield';

    this.drops.push({
      id: this.nextDropId++,
      r,
      c,
      kind,
      life: 11,
      maxLife: 11,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  private triggerLevelWin(): void {
    this.pointerDown = false;
    soundEngine.play('win');

    const cfg = LEVEL_CONFIGS[this.level - 1];

    if (this.level >= MAX_LEVEL) {
      this.phase = 'GAME_OVER';
      this.lastReward = {
        completedLevel: this.level,
        heroRank: cfg.rank,
        bagsAdded: 0,
        newBagCapacity: this.bagSeedCount,
        bagCapacityGain: 0,
        compostChargesAdded: 0,
        rainChargesAdded: 0,
        shieldChargesAdded: 0,
        compostGain: 0,
        newCompostMult: this.compostMult,
        waterGain: 0,
        newWaterMult: this.waterMult,
        splashUnlocked: false,
        waterSplashRadius: this.waterSplashRadius,
        nutrientGain: 0,
        newNutrientMult: this.nutrientMult,
        coinBonus: 0,
      };
      this.notify();
      return;
    }

    this.phase = 'ROUND_SUMMARY';

    const bagsAdded = this.level % 4 === 0 ? 3 : 2;
    const newBagCapacity = Math.min(10, 5 + Math.floor(this.level / 3));
    const bagCapacityGain = newBagCapacity - this.bagSeedCount;

    const compostChargesAdded = 1;
    const rainChargesAdded = 1;
    const shieldChargesAdded = this.level >= 2 ? 1 : 0;

    this.seedBags += bagsAdded;
    this.bagSeedCount = newBagCapacity;
    this.compostCharges += compostChargesAdded;
    this.rainCharges += rainChargesAdded;
    this.shieldCharges += shieldChargesAdded;

    const compostGain = 0.35;
    const waterGain = 0.5;
    const nutrientGain = 0.2;
    const coinBonus = 25 + this.level * 4;

    this.compostMult = Number((this.compostMult + compostGain).toFixed(2));
    this.waterMult = Number((this.waterMult + waterGain).toFixed(2));
    this.nutrientMult = Number((this.nutrientMult + nutrientGain).toFixed(2));

    let splashUnlocked = false;
    if ((this.level === 2 || this.level === 6) && this.waterSplashRadius < 3) {
      this.waterSplashRadius += 1;
      splashUnlocked = true;
    }
    this.coins += coinBonus;

    this.lastReward = {
      completedLevel: this.level,
      heroRank: cfg.rank,
      bagsAdded,
      newBagCapacity,
      bagCapacityGain,
      compostChargesAdded,
      rainChargesAdded,
      shieldChargesAdded,
      compostGain,
      newCompostMult: this.compostMult,
      waterGain,
      newWaterMult: this.waterMult,
      splashUnlocked,
      waterSplashRadius: this.waterSplashRadius,
      nutrientGain,
      newNutrientMult: this.nutrientMult,
      coinBonus,
    };

    this.notify();
  }

  public update(dt: number): void {
    if (this.phase !== 'PLAYING') return;

    const cfg = LEVEL_CONFIGS[this.level - 1];

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // Active Powerup Timers
    if (this.rainActiveTimer > 0) {
      this.rainActiveTimer = Math.max(0, this.rainActiveTimer - dt);
    }
    if (this.shieldActiveTimer > 0) {
      this.shieldActiveTimer = Math.max(0, this.shieldActiveTimer - dt);
    }

    // Weather / Rush Events (Level 8+)
    if (cfg.hazardCycle) {
      this.eventTimer -= dt;
      if (this.eventTimer <= 0) {
        if (this.activeEvent === 'none') {
          this.activeEvent = Math.random() < 0.55 ? 'heatwave' : 'chopperRush';
          this.eventTimer = this.activeEvent === 'heatwave' ? 7.5 : 6.0;
          this.spawnText(
            CANVAS_WIDTH / 2,
            44,
            this.activeEvent === 'heatwave' ? 'Heatwave! Water saplings' : 'Chopper Rush! Choppers faster',
            '#fb923c'
          );
        } else {
          this.activeEvent = 'none';
          this.eventTimer = 14;
        }
      }
    }

    // Field Drops spawn & expiry
    this.dropSpawnTimer -= dt;
    if (this.dropSpawnTimer <= 0) {
      this.dropSpawnTimer = 8.5 + Math.random() * 4;
      this.spawnRandomDrop();
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      this.drops[i].life -= dt;
      this.drops[i].bobPhase += dt * 4;
      if (this.drops[i].life <= 0) this.drops.splice(i, 1);
    }

    // Occasional weed regrowth in Level 10+ on empty tiles
    if (this.level >= 10) {
      this.weedSpawnTimer -= dt;
      if (this.weedSpawnTimer <= 0) {
        this.weedSpawnTimer = Math.max(4.5, 11 - (this.level - 10) * 0.6);
        const empties: [number, number][] = [];
        for (let r = 0; r < GRID_ROWS; r++) {
          for (let c = 0; c < GRID_COLS; c++) {
            if (this.grid[r][c].state === 'empty') empties.push([r, c]);
          }
        }
        if (empties.length > 4) {
          const [wr, wc] = empties[Math.floor(Math.random() * empties.length)];
          this.grid[wr][wc].state = 'weed';
        }
      }
    }

    // 1. Land flying seed-bag projectiles (blasts weeds & plants directly!)
    for (let i = this.flyingSeeds.length - 1; i >= 0; i--) {
      const fs = this.flyingSeeds[i];
      fs.t += dt;
      if (fs.t >= fs.duration) {
        this.plantSaplingOnTile(fs.r, fs.c, true);
        this.flyingSeeds.splice(i, 1);
      }
    }

    // 2. Auto-Planter helper
    if (this.autoPlanterLevel > 0) {
      this.autoPlanterTimer += dt;
      const interval = Math.max(0.42, 2.7 - this.autoPlanterLevel * 0.42);
      if (this.autoPlanterTimer >= interval) {
        this.autoPlanterTimer = 0;
        const empties: [number, number][] = [];
        for (let r = 0; r < GRID_ROWS; r++) {
          for (let c = 0; c < GRID_COLS; c++) {
            const st = this.grid[r][c].state;
            if (st === 'empty' || st === 'stump') empties.push([r, c]);
          }
        }
        if (empties.length > 0) {
          const [r, c] = empties[Math.floor(Math.random() * empties.length)];
          this.plantSaplingOnTile(r, c);
        }
      }
    }

    // 3. Grow plants & recount
    const heatFactor = this.activeEvent === 'heatwave' ? 0.65 : 1.0;
    const baseRate = 8.5 * this.compostMult * this.nutrientMult;
    let planted = 0;
    let mature = 0;
    let weeds = 0;

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.grid[r][c];
        if (tile.shake > 0) tile.shake = Math.max(0, tile.shake - dt);
        if (tile.watered > 0) tile.watered = Math.max(0, tile.watered - dt);

        if (tile.state === 'stump') {
          tile.stumpTimer -= dt;
          if (tile.stumpTimer <= 0) tile.state = 'empty';
        } else if (tile.state === 'sapling' || tile.state === 'young') {
          const isWatered = tile.watered > 0 || this.rainActiveTimer > 0;
          const wFactor = isWatered ? this.waterMult : heatFactor;
          const soilFactor = tile.drySoil && !isWatered ? 0.55 : 1.0;
          tile.growth += baseRate * wFactor * soilFactor * dt;
          this.promoteTileIfReady(tile, r, c);
        }

        if (this.isPlanted(tile)) planted++;
        if (tile.state === 'mature') mature++;
        if (tile.state === 'weed') weeds++;
      }
    }

    this.plantedCount = planted;
    this.matureCount = mature;
    this.weedCount = weeds;

    // 4. Win Check BEFORE Choppers swing
    if (planted === TOTAL_TILES) {
      this.triggerLevelWin();
      return;
    }

    // 5. Update System Choppers
    this.updateChoppers(dt);

    // 6. Butterflies scale with planted ratio
    const targetButterflies = Math.floor((planted / TOTAL_TILES) * 6);
    while (this.butterflies.length < targetButterflies) {
      this.butterflies.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40,
        color: ['#fde047', '#fdba74', '#7dd3fc', '#f9a8d4'][Math.floor(Math.random() * 4)],
        phase: Math.random() * 10,
      });
    }
    if (this.butterflies.length > targetButterflies) this.butterflies.pop();

    for (const b of this.butterflies) {
      b.phase += dt * 10;
      b.vx += (Math.random() - 0.5) * 60 * dt;
      b.vy += (Math.random() - 0.5) * 60 * dt;
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 45) {
        b.vx = (b.vx / spd) * 45;
        b.vy = (b.vy / spd) * 45;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < 10 || b.x > CANVAS_WIDTH - 10) b.vx *= -1;
      if (b.y < 10 || b.y > CANVAS_HEIGHT - 10) b.vy *= -1;
    }

    // 7. Particles & Floating Texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 170 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 26 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  public syncUI(): void {
    this.notify();
  }
}
