import React from 'react';
import {
  ArrowRight,
  Award,
  Droplets,
  FlaskConical,
  Leaf,
  Package,
  Play,
  RotateCcw,
  Shield,
} from 'lucide-react';
import { LEVEL_CONFIGS, MAX_LEVEL, TOTAL_TILES } from '../game/levels';
import { GameSnapshot } from '../game/types';

interface GreenHeroModalProps {
  snapshot: GameSnapshot;
  onStartGame: () => void;
  onNextLevel: () => void;
  onResume: () => void;
}

export const GreenHeroModal: React.FC<GreenHeroModalProps> = ({
  snapshot,
  onStartGame,
  onNextLevel,
  onResume,
}) => {
  if (snapshot.phase === 'PLAYING') return null;

  if (snapshot.phase === 'TITLE_MENU') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07100a]/85 backdrop-blur-sm p-4">
        <div className="w-full max-w-lg rounded-xl bg-[#15251a] border border-emerald-400/25 p-7 shadow-2xl">
          <div className="flex items-center gap-3 text-emerald-400 mb-3">
            <Award className="w-7 h-7 shrink-0" />
            <span className="text-sm font-semibold tracking-wide text-emerald-300">
              20-Level Forest Defense
            </span>
          </div>

          <h2 className="font-display text-3xl font-bold text-[#f1f7f2] tracking-tight text-balance">
            Timber &amp; Sprout
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#a6baa9]">
            Automated choppers—including fast Sprinters, heavy Brutes, and Boss Foremen—cut trees
            one by one as soon as each level starts. Plant all {TOTAL_TILES} squares, collect
            glowing field drops, and unleash your Green Superhero rewards mid-battle!
          </p>

          <div className="mt-5 border-t border-white/10 pt-4 space-y-2.5 text-sm text-[#c7d8ca]">
            <div className="flex justify-between gap-4">
              <span className="font-medium text-[#eef5ef]">Campaign</span>
              <span className="font-mono-num text-emerald-300">20 escalating levels · Bosses every 5</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="font-medium text-[#eef5ef]">Planting Tools (1–4)</span>
              <span className="text-right">Plant 1x · Twin 2x · Seed Bag · Water</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="font-medium text-[#eef5ef]">Usable Rewards (Q / E / R)</span>
              <span className="text-right">Compost Surge · Nutrient Rain · Bio-Shield</span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onStartGame}
              className="inline-flex items-center gap-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] px-6 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              <Play className="w-4 h-4" />
              Start Level 1
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (snapshot.phase === 'PAUSED') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07100a]/80 backdrop-blur-sm p-4">
        <div className="w-full max-w-sm rounded-xl bg-[#15251a] border border-white/15 p-6 shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-[#f1f7f2]">Game Paused</h2>
          <p className="mt-1.5 text-sm text-[#9cb3a1]">
            Level {snapshot.level} of {MAX_LEVEL} · {snapshot.plantedCount}/{TOTAL_TILES} squares planted
          </p>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={onResume}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] px-4 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Resume
            </button>
            <button
              type="button"
              onClick={onStartGame}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 hover:bg-white/15 px-4 py-2.5 text-sm font-medium text-[#eef5ef] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Restart
            </button>
          </div>
        </div>
      </div>
    );
  }

  const reward = snapshot.lastReward;
  const nextLevelCfg = snapshot.level < MAX_LEVEL ? LEVEL_CONFIGS[snapshot.level] : null;

  if (snapshot.phase === 'GAME_OVER') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07100a]/85 backdrop-blur-sm p-4">
        <div className="w-full max-w-lg rounded-xl bg-[#15251a] border border-emerald-400/35 p-7 shadow-2xl">
          <div className="flex items-center gap-2.5 text-amber-400">
            <Award className="w-6 h-6 shrink-0" />
            <span className="text-sm font-semibold">All 20 Levels Complete</span>
          </div>

          <h2 className="mt-2 font-display text-3xl font-bold text-[#f1f7f2] text-balance">
            Green Superhero: {reward?.heroRank ?? 'Cosmic Earth Hero'}
          </h2>
          <p className="mt-2 text-sm text-[#a6baa9]">
            You defeated the Boss Foremen and turned every clearing green across all 20 levels.
          </p>

          <div className="mt-5 border-t border-white/10 pt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#9cb3a1]">Mature Trees Grown</span>
              <span className="font-mono-num font-semibold text-emerald-300">
                {snapshot.totalTreesGrown}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9cb3a1]">Trees Felled by Choppers</span>
              <span className="font-mono-num font-semibold text-[#eef5ef]">
                {snapshot.totalTreesCut}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9cb3a1]">Final Growth Multipliers</span>
              <span className="font-mono-num font-semibold text-amber-300">
                {snapshot.compostMult.toFixed(1)}x Compost · {snapshot.waterMult.toFixed(1)}x Water · {snapshot.nutrientMult.toFixed(1)}x Nutrients
              </span>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onStartGame}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] px-5 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again from Level 1
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07100a]/85 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#15251a] border border-emerald-400/35 p-7 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="inline-flex items-center gap-2 font-semibold text-emerald-300">
            <Award className="w-5 h-5 shrink-0 text-amber-400" />
            Green Superhero Reward
          </span>
          <span className="font-mono-num text-[#9cb3a1]">
            Level {reward?.completedLevel ?? snapshot.level} / {MAX_LEVEL}
          </span>
        </div>

        <h2 className="mt-2 font-display text-2xl font-bold text-[#f1f7f2] text-balance">
          Rank Unlocked: {reward?.heroRank}
        </h2>
        <p className="mt-1.5 text-sm text-[#a6baa9]">
          All {TOTAL_TILES} squares planted! Trigger your new usable rewards anytime during battle:
        </p>

        {reward && (
          <div className="mt-4 border-t border-white/10 divide-y divide-white/10">
            <div className="py-3 flex items-start gap-3">
              <Package className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-sm text-[#eef5ef]">Bag of Seeds</span>
                  <span className="font-mono-num text-xs font-semibold text-amber-300">
                    +{reward.bagsAdded} bags · {reward.newBagCapacity} trees/throw
                  </span>
                </div>
                <p className="text-xs text-[#9cb3a1] mt-0.5">
                  {reward.bagCapacityGain > 0
                    ? `Throw capacity increased to ${reward.newBagCapacity} trees per bag.`
                    : `Blast weeds and plant ${reward.newBagCapacity} trees at once with [3].`}
                </p>
              </div>
            </div>

            <div className="py-3 flex items-start gap-3">
              <Leaf className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-sm text-[#eef5ef]">
                    Organic Compost &amp; Surge
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-emerald-300">
                    +{reward.compostChargesAdded} Surge [Q] · {reward.newCompostMult.toFixed(2)}x
                  </span>
                </div>
                <p className="text-xs text-[#9cb3a1] mt-0.5">
                  Press Q anytime to instantly grow every sapling by +48% and clear all weeds.
                </p>
              </div>
            </div>

            <div className="py-3 flex items-start gap-3">
              <Droplets className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-sm text-[#eef5ef]">
                    Specialized Nutrient Water
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-sky-300">
                    +{reward.rainChargesAdded} Rain [E] · {reward.newWaterMult.toFixed(2)}x
                  </span>
                </div>
                <p className="text-xs text-[#9cb3a1] mt-0.5">
                  Press E anytime for an 8s Nutrient Rainstorm across the entire forest
                  {reward.splashUnlocked ? ` + wider water splash (R${reward.waterSplashRadius}).` : '.'}
                </p>
              </div>
            </div>

            <div className="py-3 flex items-start gap-3">
              <Shield className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-sm text-[#eef5ef]">
                    Bio-Nutrients &amp; Bio-Shield
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-purple-300">
                    {reward.shieldChargesAdded > 0 ? `+${reward.shieldChargesAdded} Shield [R] · ` : ''}
                    {reward.newNutrientMult.toFixed(2)}x · +{reward.coinBonus} coins
                  </span>
                </div>
                <p className="text-xs text-[#9cb3a1] mt-0.5">
                  Press R anytime to stun all choppers for 5s and fortify every planted tree.
                </p>
              </div>
            </div>
          </div>
        )}

        {nextLevelCfg && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between text-xs text-[#9cb3a1] mb-2">
              <span className="font-semibold text-[#eef5ef]">
                Next: Level {nextLevelCfg.level} ({nextLevelCfg.chopperRoster.length} Choppers)
              </span>
              {nextLevelCfg.isBossLevel && (
                <span className="font-semibold text-amber-300 inline-flex items-center gap-1">
                  <FlaskConical className="w-3.5 h-3.5" />
                  Boss Milestone
                </span>
              )}
            </div>
            <p className="text-xs text-[#9cb3a1] mb-3">{nextLevelCfg.subtitle}</p>
            <button
              type="button"
              onClick={onNextLevel}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] px-5 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Start Level {nextLevelCfg.level}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
