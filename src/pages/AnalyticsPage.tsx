import { TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGame } from '../context/GameContext';
import {
  addDaysKey,
  daysBetweenKeys,
  getLastNDaysKeys,
  getMonthDayLabel,
  getShortDayLabel,
  getTodayKey,
} from '../utils/gameLogic';
import {
  calcImprovementPct,
  computeLifeAreasMetrics,
  computeWeightedScore,
  getDateRangeKeys,
  getHabitStatsForRange,
  getPlannerMetricsForDate,
  getStartOfMonthKey,
  getStartOfWeekKey,
  getStartOfYearKey,
  getTaskStatsForRange,
  getThoughtMetricsForRange,
  getYearlyAnalytics,
} from '../utils/metrics';

type PeriodTab = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';

export function AnalyticsPage() {
  const { state } = useGame();
  const today = getTodayKey();
  const currentYear = Number(today.slice(0, 4));

  const [tab, setTab] = useState<PeriodTab>('weekly');
  const [customStart, setCustomStart] = useState(addDaysKey(today, -14));
  const [customEnd, setCustomEnd] = useState(today);

  const { startKey, endKey } = useMemo(() => {
    switch (tab) {
      case 'daily':
        return { startKey: today, endKey: today };
      case 'weekly':
        return { startKey: getStartOfWeekKey(today), endKey: today };
      case 'monthly':
        return { startKey: getStartOfMonthKey(today), endKey: today };
      case 'yearly':
        return { startKey: getStartOfYearKey(today), endKey: today };
      case 'custom':
        return {
          startKey: customStart <= customEnd ? customStart : customEnd,
          endKey: customEnd >= customStart ? customEnd : customStart,
        };
    }
  }, [tab, today, customStart, customEnd]);

  // Previous equivalent period for honest Improvement % calculation
  const spanDays = Math.max(1, daysBetweenKeys(startKey, endKey) + 1);
  const prevEnd = addDaysKey(startKey, -1);
  const prevStart = addDaysKey(prevEnd, -(spanDays - 1));

  const curScore = useMemo(() => computeWeightedScore(state, startKey, endKey), [state, startKey, endKey]);
  const prevScore = useMemo(() => computeWeightedScore(state, prevStart, prevEnd), [state, prevStart, prevEnd]);
  const improvement = useMemo(
    () => calcImprovementPct(curScore.overallScore, prevScore.overallScore),
    [curScore.overallScore, prevScore.overallScore]
  );

  const taskStats = useMemo(() => getTaskStatsForRange(state, startKey, endKey), [state, startKey, endKey]);
  const habitStats = useMemo(() => getHabitStatsForRange(state.habits, startKey, endKey), [state.habits, startKey, endKey]);
  const plannerToday = useMemo(() => getPlannerMetricsForDate(state, today), [state, today]);
  const thoughtStats = useMemo(() => getThoughtMetricsForRange(state, startKey, endKey), [state, startKey, endKey]);
  const yearly = useMemo(() => getYearlyAnalytics(state, currentYear), [state, currentYear]);
  const lifeAreas = useMemo(() => computeLifeAreasMetrics(state), [state]);

  const totalFocusMins = useMemo(
    () =>
      state.focusSessions
        .filter((s) => (s.mode === 'focus' || s.mode === 'custom') && s.date >= startKey && s.date <= endKey)
        .reduce((s, f) => s + f.durationMinutes, 0),
    [state.focusSessions, startKey, endKey]
  );
  const totalXP = useMemo(
    () =>
      state.xpTransactions
        .filter((tx) => tx.date >= startKey && tx.date <= endKey)
        .reduce((s, tx) => s + tx.amount, 0),
    [state.xpTransactions, startKey, endKey]
  );

  const dateKeys = useMemo(() => getDateRangeKeys(startKey, endKey), [startKey, endKey]);
  const seriesData = useMemo(() => {
    const baseXP = state.xpTransactions
      .filter((tx) => tx.date < startKey)
      .reduce((sum, tx) => sum + tx.amount, 0);
    let runningXP = baseXP;

    return dateKeys.map((key) => {
      const questsDone = state.quests.filter(
        (q) => q.status === 'completed' && q.completedAt?.slice(0, 10) === key
      ).length;
      const habitsDone = state.habits.filter((h) => h.completedDates.includes(key)).length;
      const scheduledHabits = state.habits.filter(
        (h) => !h.createdAt || h.createdAt.slice(0, 10) <= key
      ).length;
      const habitPct = scheduledHabits > 0 ? Math.round((habitsDone / scheduledHabits) * 100) : 0;
      const xpDay = state.xpTransactions
        .filter((tx) => tx.date === key)
        .reduce((sum, tx) => sum + tx.amount, 0);
      runningXP += xpDay;
      return {
        label: dateKeys.length <= 7 ? getShortDayLabel(key) : key.slice(5),
        fullDate: getMonthDayLabel(key),
        questsDone,
        habitPct,
        xpDay,
        cumulativeXP: runningXP,
      };
    });
  }, [dateKeys, startKey, state.quests, state.habits, state.xpTransactions]);

  const heatmapKeys = useMemo(() => getLastNDaysKeys(56, today), [today]);

  const tooltipStyle = {
    backgroundColor: '#0b1020',
    border: '1px solid rgba(168,85,247,0.4)',
    borderRadius: '12px',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-gaming tracking-[0.22em] text-cyan-300 uppercase">
            Measure How You Improve
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            ANALYTICS CENTRE
          </h1>
        </div>
        <div className="text-xs font-gaming text-slate-400">
          {startKey} → {endKey}
        </div>
      </div>

      {/* Period Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(['daily', 'weekly', 'monthly', 'yearly', 'custom'] as PeriodTab[]).map((p) => (
          <button
            key={p}
            onClick={() => setTab(p)}
            className={`px-4 py-2 rounded-xl text-xs font-gaming font-bold uppercase tracking-wider border transition ${
              tab === p
                ? 'bg-gradient-to-r from-purple-600/35 to-blue-600/35 border-purple-400/50 text-white'
                : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {p}
          </button>
        ))}
        {tab === 'custom' && (
          <div className="flex items-center gap-2">
            <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="rpg-input px-2.5 py-1.5 text-xs" />
            <span className="text-slate-500 text-xs">to</span>
            <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="rpg-input px-2.5 py-1.5 text-xs" />
          </div>
        )}
      </div>

      {/* Honest Improvement % Banner */}
      <div className="rpg-card rounded-3xl p-5 border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-gaming uppercase tracking-widest text-slate-400">
            Period-over-Period Improvement ({tab})
          </div>
          <div className="font-display text-xl sm:text-2xl font-black text-white mt-0.5 flex items-center gap-2.5">
            <span>{curScore.overallScore}%</span>
            <span className="text-sm font-gaming text-slate-400">vs {prevScore.overallScore}% prior</span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-gaming font-bold ${
                (improvement.pct ?? 0) > 0
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : (improvement.pct ?? 0) < 0
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {(improvement.pct ?? 0) > 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (improvement.pct ?? 0) < 0 ? (
                <TrendingDown className="w-3.5 h-3.5" />
              ) : null}
              {improvement.label}
            </span>
          </div>
        </div>
        <div className="text-xs font-gaming text-slate-400">
          Equivalent comparison: {prevStart} → {prevEnd}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Tasks Done', val: `${taskStats.completed}/${taskStats.total}`, color: 'text-white' },
          { label: 'Habit Rate', val: `${habitStats.pct ?? 0}%`, color: 'text-emerald-300' },
          { label: 'Focus Hours', val: `${(totalFocusMins / 60).toFixed(1)}h`, color: 'text-purple-300' },
          { label: 'XP Earned', val: `+${totalXP}`, color: 'text-cyan-300' },
          { label: 'Thought Score', val: thoughtStats.scorePct !== null ? `${thoughtStats.scorePct}%` : 'N/A', color: 'text-amber-300' },
          { label: 'Planner Today', val: `${plannerToday.executionRatePct ?? 0}%`, color: 'text-blue-300' },
        ].map((k) => (
          <div key={k.label} className="rpg-card rounded-2xl p-3.5">
            <div className="text-[10px] font-gaming uppercase text-slate-400">{k.label}</div>
            <div className={`font-display text-lg font-bold mt-1 ${k.color}`}>{k.val}</div>
          </div>
        ))}
      </div>

      {tab === 'yearly' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Tasks ({currentYear})</div>
              <div className="font-display text-2xl font-bold text-white">{yearly.totalTasksCompleted}</div>
            </div>
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Productive Days</div>
              <div className="font-display text-2xl font-bold text-emerald-300">{yearly.productiveDays}</div>
            </div>
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Best Month</div>
              <div className="font-display text-xl font-bold text-cyan-300">
                {yearly.bestMonth ? `${yearly.bestMonth.month} (${yearly.bestMonth.score}%)` : '-'}
              </div>
            </div>
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Most Consistent</div>
              <div className="font-display text-xl font-bold text-purple-300">
                {yearly.mostConsistentMonth ? `${yearly.mostConsistentMonth.month} (${yearly.mostConsistentMonth.habitPct}%)` : '-'}
              </div>
            </div>
          </div>

          <div className="rpg-card rounded-3xl p-5 sm:p-6">
            <h2 className="font-display text-sm font-bold text-white mb-4">
              12-MONTH PERFORMANCE CHART ({currentYear})
            </h2>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearly.months}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="score" name="Life Score %" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="habitPct" name="Habit %" fill="#a855f7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rpg-card rounded-3xl p-5">
            <h2 className="font-display text-xs font-bold text-white mb-3">CUMULATIVE XP PROGRESSION</h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={seriesData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="cumulativeXP" name="Total XP" stroke="#22d3ee" fill="rgba(34,211,238,0.2)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rpg-card rounded-3xl p-5">
            <h2 className="font-display text-xs font-bold text-white mb-3">HABIT CONSISTENCY (%)</h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={seriesData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#64748b" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="habitPct" name="Habit %" stroke="#10b981" strokeWidth={2.5} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rpg-card rounded-3xl p-5">
            <h2 className="font-display text-xs font-bold text-white mb-3">TASKS COMPLETED PER DAY</h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={seriesData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="questsDone" name="Tasks" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rpg-card rounded-3xl p-5">
            <h2 className="font-display text-xs font-bold text-white mb-3">LIFE-AREA COMPARISON</h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={lifeAreas}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#64748b" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="currentPct" name="Progress %" fill="#a855f7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* GitHub-Style Activity Heatmap */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-xs font-bold tracking-wider text-white">
            56-DAY ACTIVITY HEATMAP
          </h2>
          <div className="flex items-center gap-1.5 text-[10px] font-gaming text-slate-400">
            <span>Less</span>
            <span className="w-3 h-3 rounded bg-slate-900 border border-slate-800" />
            <span className="w-3 h-3 rounded bg-purple-900/60" />
            <span className="w-3 h-3 rounded bg-blue-600/70" />
            <span className="w-3 h-3 rounded bg-cyan-400/80" />
            <span>More</span>
          </div>
        </div>
        <div className="grid grid-cols-7 sm:grid-cols-14 lg:grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5">
          {heatmapKeys.map((key) => {
            const xp = state.xpTransactions
              .filter((tx) => tx.date === key)
              .reduce((sum, tx) => sum + tx.amount, 0);
            const cls =
              xp === 0
                ? 'bg-slate-900/70 border-slate-800 text-slate-600'
                : xp < 50
                ? 'bg-purple-900/55 border-purple-500/40 text-purple-200'
                : xp < 120
                ? 'bg-blue-600/50 border-blue-400/50 text-blue-100'
                : 'bg-cyan-500/45 border-cyan-300/60 text-white';

            return (
              <div
                key={key}
                title={`${key}: +${xp} XP`}
                className={`aspect-square rounded-lg border flex items-center justify-center text-[9px] font-gaming font-bold ${cls} ${
                  key === today ? 'ring-2 ring-cyan-300' : ''
                }`}
              >
                {Number(key.slice(8))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
