import { useEffect, useRef, useState } from 'react';
import {
  Droplets,
  Leaf,
  Package,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sprout,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ForestCanvas } from './components/ForestCanvas';
import { GreenHeroModal } from './components/GreenHeroModal';
import { ForestGameEngine } from './game/engine';
import { LEVEL_CONFIGS, MAX_LEVEL, TOTAL_TILES } from './game/levels';
import { GameSnapshot, RewardPowerType, ToolType } from './game/types';

export default function App() {
  const engineRef = useRef<ForestGameEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new ForestGameEngine();
  }
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => engineRef.current!.getSnapshot());

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.setOnStateChange((next) => setSnapshot(next));
    setSnapshot(eng.getSnapshot());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1') eng.setTool('plant');
      if (e.key === '2') eng.setTool('twin');
      if (e.key === '3') eng.setTool('bag');
      if (e.key === '4') eng.setTool('water');
      if (e.key === 'q' || e.key === 'Q') eng.activateRewardPower('compostSurge');
      if (e.key === 'e' || e.key === 'E') eng.activateRewardPower('nutrientRain');
      if (e.key === 'r' || e.key === 'R') eng.activateRewardPower('bioShield');
      if (e.key === 'p' || e.key === 'P') eng.togglePause();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      eng.setOnStateChange(undefined);
    };
  }, []);

  const engine = engineRef.current;
  const levelCfg = LEVEL_CONFIGS[snapshot.level - 1];
  const progressPct = Math.round((snapshot.plantedCount / TOTAL_TILES) * 100);

  const soilCost = 30 * snapshot.soilLevel;
  const barkCost = 40 * snapshot.barkLevel;
  const planterCost = 60 * (snapshot.autoPlanterLevel + 1);

  const tools: {
    id: ToolType;
    label: string;
    hotkey: string;
    detail: string;
    icon: typeof Sprout;
  }[] = [
    {
      id: 'plant',
      label: 'Plant 1x',
      hotkey: '1',
      detail: 'Plant or clear weed',
      icon: Sprout,
    },
    {
      id: 'twin',
      label: 'Twin Plant 2x',
      hotkey: '2',
      detail: '2 trees at once',
      icon: Trees,
    },
    {
      id: 'bag',
      label: `Seed Bag (${snapshot.seedBags})`,
      hotkey: '3',
      detail: `${snapshot.bagSeedCount} trees/throw`,
      icon: Package,
    },
    {
      id: 'water',
      label: 'Nutrient Water',
      hotkey: '4',
      detail: `${snapshot.waterMult.toFixed(1)}x · R${snapshot.waterSplashRadius}`,
      icon: Droplets,
    },
  ];

  const usablePowers: {
    id: RewardPowerType;
    label: string;
    hotkey: string;
    count: number;
    activeSec: number;
    effect: string;
    icon: typeof Leaf;
    accentText: string;
    activeBorder: string;
  }[] = [
    {
      id: 'compostSurge',
      label: 'Compost Surge',
      hotkey: 'Q',
      count: snapshot.compostCharges,
      activeSec: 0,
      effect: '+48% all growth & clear weeds',
      icon: Leaf,
      accentText: 'text-lime-300',
      activeBorder: 'hover:border-lime-400/50',
    },
    {
      id: 'nutrientRain',
      label: 'Nutrient Rain',
      hotkey: 'E',
      count: snapshot.rainCharges,
      activeSec: snapshot.rainActiveTimer,
      effect: '8s full-forest rain boost',
      icon: Droplets,
      accentText: 'text-sky-300',
      activeBorder: 'hover:border-sky-400/50',
    },
    {
      id: 'bioShield',
      label: 'Bio-Shield',
      hotkey: 'R',
      count: snapshot.shieldCharges,
      activeSec: snapshot.shieldActiveTimer,
      effect: 'Stun choppers 5s & +2 bark',
      icon: Shield,
      accentText: 'text-purple-300',
      activeBorder: 'hover:border-purple-400/50',
    },
  ];

  return (
    <div className="min-h-screen bg-[#0e1b12] text-[#eef5ef] flex flex-col">
      {/* Compact Header HUD */}
      <header className="border-b border-white/10 bg-[#122217]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-lg font-bold tracking-tight text-[#f1f7f2] whitespace-nowrap shrink-0">
              Timber &amp; Sprout
            </span>
            <span className="hidden sm:inline text-white/20" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline text-xs text-[#9cb3a1] truncate">
              Level {snapshot.level} of {MAX_LEVEL}
              {snapshot.isBossLevel ? ' · Boss Wave' : ''}
              {snapshot.activeEvent === 'heatwave'
                ? ` · Heatwave (${Math.ceil(snapshot.eventTimer)}s)`
                : snapshot.activeEvent === 'chopperRush'
                  ? ` · Chopper Rush (${Math.ceil(snapshot.eventTimer)}s)`
                  : ''}
            </span>
          </div>

          {/* Live HUD Metrics (Unboxed, Tabular) */}
          <div className="flex items-center gap-4 sm:gap-5 text-sm">
            <div className="flex items-center gap-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-[#9cb3a1]">Planted</span>
                <span className="font-mono-num font-bold text-emerald-300">
                  {snapshot.plantedCount}/{TOTAL_TILES}
                </span>
              </div>
              <div
                className="hidden md:block w-24 h-2 rounded-full bg-black/40 overflow-hidden border border-white/10"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-emerald-500 transition-[width] duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <span className="text-white/15 hidden sm:inline" aria-hidden="true">
              ·
            </span>

            <div className="flex items-baseline gap-1.5">
              <span className="text-xs text-[#9cb3a1]">Coins</span>
              <span className="font-mono-num font-bold text-amber-300">{snapshot.coins}</span>
            </div>

            <span className="text-white/15 hidden md:inline" aria-hidden="true">
              ·
            </span>

            <div className="hidden md:flex items-baseline gap-1.5">
              <span className="text-xs text-[#9cb3a1]">Choppers</span>
              <span className="font-mono-num font-bold text-red-300">
                {snapshot.chopperCount}
              </span>
            </div>

            {snapshot.comboCount >= 2 && (
              <>
                <span className="text-white/15 hidden lg:inline" aria-hidden="true">
                  ·
                </span>
                <div className="hidden lg:flex items-baseline gap-1.5">
                  <span className="text-xs text-[#9cb3a1]">Combo</span>
                  <span className="font-mono-num font-bold text-lime-300">
                    {snapshot.comboCount}x
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Header Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => engine.toggleSound()}
              aria-label={snapshot.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 text-[#d4e3d7] transition-colors cursor-pointer"
            >
              {snapshot.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#8ea493]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => engine.togglePause()}
              disabled={snapshot.phase !== 'PLAYING' && snapshot.phase !== 'PAUSED'}
              aria-label={snapshot.phase === 'PAUSED' ? 'Resume game' : 'Pause game'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 text-[#d4e3d7] transition-colors cursor-pointer"
            >
              {snapshot.phase === 'PAUSED' ? (
                <Play className="w-4 h-4" />
              ) : (
                <Pause className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => engine.startNewGame()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/8 hover:bg-white/14 px-3 py-2 text-xs font-semibold text-[#eef5ef] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restart
            </button>
          </div>
        </div>
      </header>

      {/* Main Playfield + Forestry Shop Sidebar */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-[1fr_308px] gap-5 items-start">
        {/* Left Column: Playfield Canvas + Tools + Usable Rewards */}
        <section className="flex flex-col gap-3.5 min-w-0">
          <div className="flex items-center justify-between text-xs text-[#9cb3a1] px-0.5">
            <span className="truncate">{levelCfg.subtitle}</span>
            {snapshot.weedCount > 0 && (
              <span className="font-mono-num text-lime-300 shrink-0 ml-3">
                Weeds: {snapshot.weedCount}
              </span>
            )}
          </div>

          <div className="relative rounded-xl bg-[#1a2e20] border border-white/12 p-1.5 shadow-xl">
            <div className="aspect-[10/6] w-full">
              <ForestCanvas engine={engine} />
            </div>
          </div>

          {/* Primary Planting & Watering Tools */}
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
            role="toolbar"
            aria-label="Planting and watering tools"
          >
            {tools.map((tool) => {
              const Icon = tool.icon;
              const isActive = snapshot.tool === tool.id;
              const isBag = tool.id === 'bag';
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => engine.setTool(tool.id)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-left transition-colors cursor-pointer border ${
                    isActive
                      ? isBag
                        ? 'bg-amber-600/25 border-amber-400 text-[#fef3c7]'
                        : 'bg-emerald-600/25 border-emerald-400 text-[#eef5ef]'
                      : 'bg-[#15251a] border-white/10 text-[#c5d6c8] hover:bg-[#1b2f21]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? isBag
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                          : 'text-[#8ea493]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold whitespace-nowrap truncate">
                        {tool.label}
                      </div>
                      <div className="text-[11px] text-[#8ea493] whitespace-nowrap truncate">
                        {tool.detail}
                      </div>
                    </div>
                  </div>
                  <kbd className="font-mono-num text-[11px] text-[#8ea493] bg-black/30 px-1.5 py-0.5 rounded shrink-0">
                    {tool.hotkey}
                  </kbd>
                </button>
              );
            })}
          </div>

          {/* Usable Mid-Battle Hero Rewards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {usablePowers.map((power) => {
              const Icon = power.icon;
              const isRunning = power.activeSec > 0;
              const disabled = snapshot.phase !== 'PLAYING' || power.count <= 0;
              return (
                <button
                  key={power.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => engine.activateRewardPower(power.id)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-3.5 py-2 text-left transition-colors border ${
                    isRunning
                      ? 'bg-[#1c3428] border-sky-400/60 text-[#eef5ef]'
                      : disabled
                        ? 'bg-[#121f16] border-white/5 text-[#66796b] cursor-not-allowed'
                        : `bg-[#15251a] border-white/12 text-[#d9e7dc] hover:bg-[#1b2f21] ${power.activeBorder} cursor-pointer`
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        disabled ? 'text-[#5b6d60]' : power.accentText
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold whitespace-nowrap truncate">
                        {power.label}{' '}
                        <span className="font-mono-num">
                          ({isRunning ? `${power.activeSec.toFixed(1)}s` : `x${power.count}`})
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8ea493] whitespace-nowrap truncate">
                        {power.effect}
                      </div>
                    </div>
                  </div>
                  <kbd className="font-mono-num text-[11px] text-[#8ea493] bg-black/30 px-1.5 py-0.5 rounded shrink-0">
                    {power.hotkey}
                  </kbd>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[#8ea493]">
            Click glowing drops on the map for bonus coins or reward charges. Plant all{' '}
            {TOTAL_TILES} squares to advance.
          </p>
        </section>

        {/* Right Sidebar: Hero Multipliers & Forestry Shop */}
        <aside className="rounded-xl bg-[#15251a] border border-white/10 p-5 flex flex-col gap-5">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#eef5ef]">
              Green Hero Multipliers
            </h2>
            <p className="text-xs text-[#8ea493] mt-0.5">
              Rank: <span className="text-emerald-300 font-medium">{snapshot.heroRank}</span>
            </p>

            <div className="mt-3 border-t border-white/10 divide-y divide-white/8 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-[#9cb3a1]">Compost Factor</span>
                <span className="font-mono-num font-semibold text-[#eef5ef]">
                  {snapshot.compostMult.toFixed(2)}x
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#9cb3a1]">Nutrient Water</span>
                <span className="font-mono-num font-semibold text-sky-300">
                  {snapshot.waterMult.toFixed(2)}x (R{snapshot.waterSplashRadius})
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#9cb3a1]">Bio-Nutrients</span>
                <span className="font-mono-num font-semibold text-lime-300">
                  {snapshot.nutrientMult.toFixed(2)}x
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#9cb3a1]">Seed Bag Throw</span>
                <span className="font-mono-num font-semibold text-amber-300">
                  {snapshot.bagSeedCount} trees
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-sm font-semibold text-[#eef5ef]">
                Forestry Shop
              </h2>
              <span className="font-mono-num text-xs text-amber-300 font-semibold">
                {snapshot.coins} coins
              </span>
            </div>

            <div className="mt-3 divide-y divide-white/10">
              {/* Quick Reward Refills */}
              <div className="py-3 first:pt-0">
                <div className="flex items-baseline justify-between text-xs mb-2">
                  <span className="font-semibold text-[#eef5ef]">Refill Active Rewards</span>
                  <span className="text-[11px] text-[#8ea493]">Use anytime</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={snapshot.coins < 20}
                    onClick={() => engine.buySeedBag()}
                    className="rounded-lg bg-[#1d3927] hover:bg-[#254932] disabled:bg-white/5 disabled:text-[#687c6d] px-2.5 py-1.5 text-xs font-semibold text-amber-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  >
                    +1 Bag (20c)
                  </button>
                  <button
                    type="button"
                    disabled={snapshot.coins < 25}
                    onClick={() => engine.buyRewardCharge('compostSurge')}
                    className="rounded-lg bg-[#1d3927] hover:bg-[#254932] disabled:bg-white/5 disabled:text-[#687c6d] px-2.5 py-1.5 text-xs font-semibold text-lime-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  >
                    +1 Surge (25c)
                  </button>
                  <button
                    type="button"
                    disabled={snapshot.coins < 30}
                    onClick={() => engine.buyRewardCharge('nutrientRain')}
                    className="rounded-lg bg-[#1d3927] hover:bg-[#254932] disabled:bg-white/5 disabled:text-[#687c6d] px-2.5 py-1.5 text-xs font-semibold text-sky-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  >
                    +1 Rain (30c)
                  </button>
                  <button
                    type="button"
                    disabled={snapshot.coins < 35}
                    onClick={() => engine.buyRewardCharge('bioShield')}
                    className="rounded-lg bg-[#1d3927] hover:bg-[#254932] disabled:bg-white/5 disabled:text-[#687c6d] px-2.5 py-1.5 text-xs font-semibold text-purple-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  >
                    +1 Shield (35c)
                  </button>
                </div>
              </div>

              <div className="py-3">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-[#eef5ef]">Extra Compost</span>
                  <span className="font-mono-num text-[#9cb3a1]">Lv. {snapshot.soilLevel}</span>
                </div>
                <p className="text-[11px] text-[#8ea493] mt-0.5">
                  Increases natural growth factor by +0.5x.
                </p>
                <button
                  type="button"
                  disabled={snapshot.coins < soilCost}
                  onClick={() => engine.buySoilUpgrade()}
                  className="mt-2 w-full rounded-lg bg-[#1d3927] hover:bg-[#254932] disabled:bg-white/5 disabled:text-[#687c6d] px-3 py-1.5 text-xs font-semibold text-emerald-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                >
                  Upgrade ({soilCost} coins)
                </button>
              </div>

              <div className="py-3">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-[#eef5ef]">Hearty Bark</span>
                  <span className="font-mono-num text-[#9cb3a1]">Lv. {snapshot.barkLevel}</span>
                </div>
                <p className="text-[11px] text-[#8ea493] mt-0.5">
                  Mature trees withstand +1 extra chopper hit.
                </p>
                <button
                  type="button"
                  disabled={snapshot.coins < barkCost}
                  onClick={() => engine.buyBarkUpgrade()}
                  className="mt-2 w-full rounded-lg bg-[#1d3927] hover:bg-[#254932] disabled:bg-white/5 disabled:text-[#687c6d] px-3 py-1.5 text-xs font-semibold text-emerald-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                >
                  Upgrade ({barkCost} coins)
                </button>
              </div>

              <div className="py-3 last:pb-0">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-[#eef5ef]">Auto-Planter</span>
                  <span className="font-mono-num text-[#9cb3a1]">Lv. {snapshot.autoPlanterLevel}</span>
                </div>
                <p className="text-[11px] text-[#8ea493] mt-0.5">
                  Automatically plants saplings on empty tiles.
                </p>
                <button
                  type="button"
                  disabled={snapshot.coins < planterCost}
                  onClick={() => engine.buyAutoPlanter()}
                  className="mt-2 w-full rounded-lg bg-[#1d3927] hover:bg-[#254932] disabled:bg-white/5 disabled:text-[#687c6d] px-3 py-1.5 text-xs font-semibold text-emerald-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                >
                  {snapshot.autoPlanterLevel === 0 ? 'Hire' : 'Upgrade'} ({planterCost} coins)
                </button>
              </div>
            </div>
          </div>
        </aside>
      </main>

      <GreenHeroModal
        snapshot={snapshot}
        onStartGame={() => engine.startNewGame()}
        onNextLevel={() => engine.proceedToNextLevel()}
        onResume={() => engine.togglePause()}
      />
    </div>
  );
}
