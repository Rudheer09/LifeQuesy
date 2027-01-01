import {
  ArrowRight,
  Compass,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CircularProgress } from '../components/CircularProgress';
import { useGame } from '../context/GameContext';
import type { PageId, ScoreWeights } from '../types/game';
import { addDaysKey, getTodayKey } from '../utils/gameLogic';
import {
  buildPeriodReport,
  computeLifeAreasMetrics,
  computeWeightedScore,
  DEFAULT_SCORE_WEIGHTS,
} from '../utils/metrics';

export function LifeControlPage({ onNavigate }: { onNavigate: (page: PageId) => void }) {
  const { state, updateScoreWeights } = useGame();
  const [reportTab, setReportTab] = useState<'weekly' | 'monthly'>('weekly');
  const [showWeights, setShowWeights] = useState(false);

  const today = getTodayKey();
  const weekStart = addDaysKey(today, -6);

  const weights = state.settings.scoreWeights ?? DEFAULT_SCORE_WEIGHTS;
  const weighted = useMemo(
    () => computeWeightedScore(state, weekStart, today),
    [state, weekStart, today]
  );
  const lifeAreas = useMemo(() => computeLifeAreasMetrics(state), [state]);
  const weeklyReport = useMemo(() => buildPeriodReport(state, 'weekly'), [state]);
  const monthlyReport = useMemo(() => buildPeriodReport(state, 'monthly'), [state]);
  const activeReport = reportTab === 'weekly' ? weeklyReport : monthlyReport;

  const setWeight = (key: keyof ScoreWeights, val: number) => {
    updateScoreWeights({
      ...weights,
      [key]: Math.max(0, Math.min(100, val)),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-gaming tracking-[0.22em] text-cyan-300 uppercase">
            <Compass className="w-3.5 h-3.5" />
            Executive Command
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            LIFE CONTROL CENTRE
          </h1>
        </div>
        <button
          onClick={() => setShowWeights((s) => !s)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-purple-400/50 text-xs font-gaming font-bold text-slate-200 self-start"
        >
          <SlidersHorizontal className="w-4 h-4 text-purple-300" />
          {showWeights ? 'Hide Weight Controls' : 'Configure Score Weights'}
        </button>
      </div>

      {/* Overall Score & Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rpg-card rounded-3xl p-6 flex flex-col items-center justify-center text-center border border-cyan-500/30">
          <CircularProgress
            value={weighted.overallScore}
            size={168}
            strokeWidth={13}
            color="#22d3ee"
            label="Life Score"
            sublabel="Last 7 Days"
          />
          <p className="text-xs text-slate-400 mt-4 leading-relaxed max-w-xs">
            Automatically normalizes weights across active categories so missing data never skews
            your score.
          </p>
        </div>

        <div className="lg:col-span-2 rpg-card rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-sm font-bold tracking-wider text-white mb-4">
            SCORE BREAKDOWN
          </h2>
          <div className="space-y-3.5">
            {weighted.breakdown.map((item) => (
              <div key={item.key}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-gaming mb-1">
                  <span className="text-slate-200 font-semibold">{item.label}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500">
                      Weight: {item.weight}
                      {item.pct !== null ? ` (eff. ${item.effectiveWeight}%)` : ' (no data)'}
                    </span>
                    <span className={item.pct !== null ? 'text-cyan-300 font-bold' : 'text-slate-500'}>
                      {item.pct !== null ? `${item.pct}%` : 'N/A'}
                    </span>
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 via-blue-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${item.pct ?? 0}%` }}
                  />
                </div>
                {showWeights && (
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={weights[item.key]}
                    onChange={(e) => setWeight(item.key, Number(e.target.value))}
                    className="w-full mt-1.5 accent-purple-500 cursor-pointer"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Category Comparison Chart */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-sm font-bold tracking-wider text-white mb-4">
          LIFE-AREA PERFORMANCE COMPARISON (WEEKLY %)
        </h2>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={lifeAreas}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0b1020',
                  border: '1px solid rgba(168,85,247,0.4)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="weeklyPct" name="Weekly %" fill="#22d3ee" radius={[6, 6, 0, 0]} />
              <Bar dataKey="monthlyPct" name="Monthly %" fill="#a855f7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {lifeAreas.map((area) => (
          <div key={area.id} className="rpg-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-white">{area.label}</h3>
              <span className="font-display text-lg font-black" style={{ color: area.color }}>
                {area.currentPct}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${area.currentPct}%`, backgroundColor: area.color }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-xl bg-slate-900/70">
                <div className="text-[10px] font-gaming text-slate-400">Weekly</div>
                <div className="text-xs font-display font-bold text-white">{area.weeklyPct}%</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-900/70">
                <div className="text-[10px] font-gaming text-slate-400">Monthly</div>
                <div className="text-xs font-display font-bold text-white">{area.monthlyPct}%</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-900/70">
                <div className="text-[10px] font-gaming text-slate-400">Trend</div>
                <div
                  className={`text-xs font-display font-bold inline-flex items-center gap-0.5 ${
                    area.deltaVsPrevWeek > 0
                      ? 'text-emerald-300'
                      : area.deltaVsPrevWeek < 0
                      ? 'text-amber-300'
                      : 'text-slate-400'
                  }`}
                >
                  {area.deltaVsPrevWeek > 0 ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : area.deltaVsPrevWeek < 0 ? (
                    <TrendingDown className="w-3 h-3" />
                  ) : null}
                  {area.deltaVsPrevWeek > 0 ? '+' : ''}
                  {area.deltaVsPrevWeek}%
                </div>
              </div>
            </div>
            <div className="flex justify-between text-[11px] font-gaming text-slate-400 pt-1">
              <span>{area.completed} completed</span>
              <span>{area.pending} remaining</span>
            </div>
          </div>
        ))}
      </div>

      {/* Automatic Weekly & Monthly Reports */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6 border border-purple-500/30 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              AUTOMATIC PERFORMANCE REPORTS
            </h2>
            <p className="text-xs text-slate-400">
              Range: {activeReport.startKey} → {activeReport.endKey}
            </p>
          </div>
          <div className="inline-flex p-1 rounded-2xl bg-slate-900/90 border border-slate-800">
            {(['weekly', 'monthly'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setReportTab(t)}
                className={`px-4 py-2 rounded-xl text-xs font-gaming font-bold uppercase tracking-wider transition ${
                  reportTab === t
                    ? 'bg-gradient-to-r from-purple-600/40 to-blue-600/40 text-white border border-purple-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t} Report
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800">
            <div className="text-[10px] font-gaming uppercase text-slate-400">Tasks Done</div>
            <div className="font-display text-xl font-bold text-white">
              {activeReport.tasksCompleted}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800">
            <div className="text-[10px] font-gaming uppercase text-slate-400">Habits Done</div>
            <div className="font-display text-xl font-bold text-emerald-300">
              {activeReport.habitsCompleted}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800">
            <div className="text-[10px] font-gaming uppercase text-slate-400">Habit Rate</div>
            <div className="font-display text-xl font-bold text-cyan-300">
              {activeReport.habitPct}%
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800">
            <div className="text-[10px] font-gaming uppercase text-slate-400">Focus Hours</div>
            <div className="font-display text-xl font-bold text-purple-300">
              {activeReport.focusHours}h
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800">
            <div className="text-[10px] font-gaming uppercase text-slate-400">XP Earned</div>
            <div className="font-display text-xl font-bold text-amber-300">
              +{activeReport.xpEarned}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800">
            <div className="text-[10px] font-gaming uppercase text-slate-400">vs Prior</div>
            <div
              className={`font-display text-xl font-bold ${
                activeReport.deltaVsPrev >= 0 ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {activeReport.deltaVsPrev >= 0 ? '+' : ''}
              {activeReport.deltaVsPrev}%
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/30">
            <div className="text-[10px] font-gaming uppercase tracking-wider text-emerald-300 mb-1">
              Strongest Category
            </div>
            <div className="font-display text-base font-bold text-white">
              {activeReport.bestArea ? activeReport.bestArea.label : 'No data yet'}
            </div>
            {activeReport.bestArea && (
              <p className="text-xs text-slate-400 mt-0.5">
                Averaging{' '}
                {reportTab === 'weekly'
                  ? activeReport.bestArea.weeklyPct
                  : activeReport.bestArea.monthlyPct}
                % consistency this period.
              </p>
            )}
          </div>
          <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/30">
            <div className="text-[10px] font-gaming uppercase tracking-wider text-amber-300 mb-1">
              Needs Focus Next
            </div>
            <div className="font-display text-base font-bold text-white">
              {activeReport.weakestArea ? activeReport.weakestArea.label : 'No data yet'}
            </div>
            {activeReport.weakestArea && (
              <p className="text-xs text-slate-400 mt-0.5">
                Currently at{' '}
                {reportTab === 'weekly'
                  ? activeReport.weakestArea.weeklyPct
                  : activeReport.weakestArea.monthlyPct}
                %. Schedule 1 focused quest here to rebound.
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={() => onNavigate('analytics')}
            className="inline-flex items-center gap-1.5 text-xs font-gaming font-bold text-cyan-300 hover:text-white"
          >
            Explore Deep Analytics <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
