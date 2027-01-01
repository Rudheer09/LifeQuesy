import {
  Brain,
  Crown,
  Dumbbell,
  Flame,
  Repeat,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react';
import { useMemo } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useGame } from '../context/GameContext';
import type { AttributeKey } from '../types/game';
import { calculateAttributes, RANKS } from '../utils/gameLogic';

const ATTR_ICON: Record<AttributeKey, typeof Brain> = {
  intelligence: Brain,
  discipline: Shield,
  strength: Dumbbell,
  focus: Target,
  consistency: Repeat,
};

const ATTR_COLOR: Record<AttributeKey, string> = {
  intelligence: 'from-blue-500 to-cyan-400',
  discipline: 'from-purple-500 to-fuchsia-400',
  strength: 'from-amber-500 to-orange-400',
  focus: 'from-cyan-400 to-emerald-400',
  consistency: 'from-indigo-500 to-purple-400',
};

export function PlayerStatsPage() {
  const { state, levelInfo } = useGame();
  const attributes = useMemo(() => calculateAttributes(state), [state]);

  const radarData = attributes.map((a) => ({
    subject: a.label.slice(0, 5),
    fullLabel: a.label,
    score: a.level * 10 + Math.round(a.progressPercent * 0.1),
  }));

  const completedQuests = state.quests.filter((q) => q.status === 'completed').length;
  const totalHabitChecks = state.habits.reduce((sum, h) => sum + h.totalCompletions, 0);
  const totalFocusMinutes = state.focusSessions
    .filter((s) => s.mode === 'focus' || s.mode === 'custom')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-[11px] font-gaming tracking-[0.22em] text-cyan-300 uppercase">
          Character Sheet
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
          PLAYER STATS
        </h1>
      </div>

      {/* Hero Character Overview + Radar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rpg-card rounded-3xl p-6 flex flex-col justify-between gap-5 border border-purple-500/30">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600/40 to-cyan-500/25 border border-purple-400/50 flex items-center justify-center text-4xl shadow-lg shadow-purple-500/20">
              {state.profile.avatar}
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-white">{state.profile.name}</h2>
              <div className="text-xs font-gaming text-purple-300">{state.profile.title}</div>
              <div
                className="inline-flex items-center gap-1.5 mt-2 px-3 py-0.5 rounded-full text-xs font-gaming font-bold bg-slate-900 border border-slate-700"
                style={{ color: levelInfo.rank.color }}
              >
                <Crown className="w-3.5 h-3.5" />
                {levelInfo.rank.name} • LVL {levelInfo.level}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-gaming">
              <span className="text-slate-400">Next Level Progress</span>
              <span className="text-cyan-300 font-bold">
                {levelInfo.currentLevelXP} / {levelInfo.nextLevelXP} XP
              </span>
            </div>
            <div className="h-3 rounded-full xp-bar-track">
              <div
                className="h-full rounded-full xp-bar-fill transition-all duration-500"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Total XP</div>
              <div className="font-display text-lg font-bold text-cyan-300">
                {state.profile.totalXP.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Quests Done</div>
              <div className="font-display text-lg font-bold text-white">{completedQuests}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Habit Checks</div>
              <div className="font-display text-lg font-bold text-emerald-300">
                {totalHabitChecks}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Focus Mins</div>
              <div className="font-display text-lg font-bold text-purple-300">
                {totalFocusMinutes}m
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rpg-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-sm font-bold tracking-wider text-white">
              ATTRIBUTE RADAR
            </h2>
            <span className="text-xs font-gaming text-slate-400">Derived from real activity</span>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(148,163,184,0.2)" />
                <PolarAngleAxis
                  dataKey="fullLabel"
                  tick={{ fill: '#cbd5e1', fontSize: 11, fontFamily: 'Rajdhani' }}
                />
                <PolarRadiusAxis tick={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0b1020',
                    border: '1px solid rgba(168,85,247,0.4)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Radar
                  name="Power Score"
                  dataKey="score"
                  stroke="#22d3ee"
                  strokeWidth={2}
                  fill="#a855f7"
                  fillOpacity={0.35}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 5 Attribute Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {attributes.map((attr) => {
          const Icon = ATTR_ICON[attr.key];
          return (
            <div key={attr.key} className="rpg-card rpg-card-interactive rounded-2xl p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${ATTR_COLOR[attr.key]} flex items-center justify-center text-white shadow`}>
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <span className="font-display text-lg font-black text-white">
                    LVL {attr.level}
                  </span>
                </div>
                <div className="font-display text-xs font-bold tracking-wider text-white">
                  {attr.label}
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">{attr.description}</p>
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-gaming text-slate-400 mb-1">
                  <span>{attr.xp} Total XP</span>
                  <span>{attr.progressPercent}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${ATTR_COLOR[attr.key]} transition-all duration-500`}
                    style={{ width: `${Math.max(6, attr.progressPercent)}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Rank Ladder */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <h2 className="font-display text-sm font-bold tracking-wider text-white">
            RANK PROGRESSION LADDER
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {RANKS.map((r) => {
            const unlocked = state.profile.totalXP >= r.minXP;
            const current = levelInfo.rank.name === r.name;
            return (
              <div
                key={r.name}
                className={`rounded-2xl p-3 border text-center transition ${
                  current
                    ? 'bg-purple-600/25 border-cyan-400 shadow-lg shadow-cyan-500/15'
                    : unlocked
                    ? 'bg-slate-900/80 border-slate-700'
                    : 'bg-slate-950/50 border-slate-800/60 opacity-50'
                }`}
              >
                <div className="text-[10px] font-gaming text-slate-400">#{r.index}</div>
                <div
                  className="font-display text-xs font-bold mt-1"
                  style={{ color: unlocked ? r.color : '#64748b' }}
                >
                  {r.name}
                </div>
                <div className="text-[10px] font-gaming text-slate-400 mt-1">
                  {r.minXP.toLocaleString()} XP
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent XP Ledger */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Flame className="w-4 h-4 text-cyan-300" />
          <h2 className="font-display text-sm font-bold tracking-wider text-white">
            RECENT XP TRANSACTIONS
          </h2>
        </div>
        <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
          {state.xpTransactions.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No XP transactions yet.</p>
          ) : (
            state.xpTransactions.slice(0, 20).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800/80"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{tx.description}</div>
                  <div className="text-[10px] font-gaming uppercase text-slate-500 mt-0.5">
                    {tx.source} • {tx.date}
                  </div>
                </div>
                <span className="font-display text-xs font-bold text-cyan-300 shrink-0">
                  +{tx.amount} XP
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
