import { Lock, Trophy } from 'lucide-react';
import { useState } from 'react';
import { GameIcon } from '../components/IconMap';
import { useGame } from '../context/GameContext';
import type { AchievementRarity } from '../types/game';
import {
  ACHIEVEMENT_DEFINITIONS,
  evaluateAchievementProgress,
} from '../utils/gameLogic';

const RARITY_STYLES: Record<AchievementRarity, string> = {
  common: 'text-slate-300 bg-slate-500/15 border-slate-500/35',
  rare: 'text-blue-300 bg-blue-500/15 border-blue-500/35',
  epic: 'text-purple-300 bg-purple-500/15 border-purple-500/40',
  legendary: 'text-amber-300 bg-amber-500/15 border-amber-400/45',
};

export function AchievementsPage() {
  const { state } = useGame();
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const unlockedMap = new Map(state.unlockedAchievements.map((u) => [u.id, u.unlockedAt]));
  const unlockedCount = state.unlockedAchievements.length;
  const totalCount = ACHIEVEMENT_DEFINITIONS.length;
  const pct = Math.round((unlockedCount / totalCount) * 100);

  const items = ACHIEVEMENT_DEFINITIONS.filter((def) => {
    const isUnlocked = unlockedMap.has(def.id);
    if (filter === 'unlocked') return isUnlocked;
    if (filter === 'locked') return !isUnlocked;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-gaming tracking-[0.22em] text-amber-300 uppercase">
            Trophy Collection
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            ACHIEVEMENTS
          </h1>
        </div>
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-200 font-display text-xs font-bold">
          <Trophy className="w-4 h-4 text-amber-300" />
          {unlockedCount} / {totalCount} UNLOCKED ({pct}%)
        </div>
      </div>

      {/* Progress Bar */}
      <div className="rpg-card rounded-2xl p-4">
        <div className="h-3 rounded-full xp-bar-track">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-purple-500 to-cyan-400 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex p-1 rounded-2xl bg-slate-900/90 border border-slate-800">
        {(
          [
            { id: 'all', label: `All (${totalCount})` },
            { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
            { id: 'locked', label: `Locked (${totalCount - unlockedCount})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-gaming font-bold uppercase tracking-wider transition ${
              filter === t.id
                ? 'bg-gradient-to-r from-purple-600/40 to-blue-600/40 text-white border border-purple-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Trophy Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {items.map((def) => {
          const unlockedAt = unlockedMap.get(def.id);
          const isUnlocked = Boolean(unlockedAt);
          const prog = evaluateAchievementProgress(state, def.id);
          const progPct = Math.min(100, Math.round((prog.progress / Math.max(1, prog.target)) * 100));

          return (
            <div
              key={def.id}
              className={`rpg-card rounded-2xl p-5 flex flex-col justify-between gap-4 border transition ${
                isUnlocked
                  ? 'border-amber-400/40 bg-gradient-to-b from-amber-500/8 via-slate-900/80 to-purple-950/25'
                  : 'border-slate-800/80 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                      isUnlocked
                        ? 'bg-gradient-to-br from-amber-500/25 to-purple-500/25 border-amber-400/50 text-amber-300 shadow-lg shadow-amber-500/15'
                        : 'bg-slate-900 border-slate-700 text-slate-500'
                    }`}
                  >
                    {isUnlocked ? (
                      <GameIcon name={def.icon} className="w-6 h-6" />
                    ) : (
                      <Lock className="w-5 h-5" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-gaming font-bold uppercase px-2 py-0.5 rounded-md border ${
                      RARITY_STYLES[def.rarity]
                    }`}
                  >
                    {def.rarity}
                  </span>
                </div>

                <h3
                  className={`font-display text-sm font-bold tracking-wide ${
                    isUnlocked ? 'text-white' : 'text-slate-300'
                  }`}
                >
                  {def.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{def.description}</p>
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-gaming text-slate-400 mb-1">
                  <span>{def.conditionText}</span>
                  <span className={isUnlocked ? 'text-amber-300 font-bold' : 'text-cyan-300'}>
                    +{def.xpBonus} XP
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isUnlocked
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                        : 'bg-gradient-to-r from-purple-500 to-cyan-400'
                    }`}
                    style={{ width: `${isUnlocked ? 100 : progPct}%` }}
                  />
                </div>
                <div className="text-[10px] font-gaming text-slate-500 mt-1.5">
                  {isUnlocked
                    ? `Unlocked ${unlockedAt!.slice(0, 10)}`
                    : `Progress: ${prog.progress} / ${prog.target}`}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
