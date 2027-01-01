import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Flame,
  Gift,
  Plus,
  Skull,
  Sparkles,
  Target,
  Timer,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useMemo } from 'react';
import { CircularProgress } from '../components/CircularProgress';
import { GameIcon } from '../components/IconMap';
import { useGame } from '../context/GameContext';
import type { PageId } from '../types/game';
import {
  addDaysKey,
  daysBetweenKeys,
  getTodayKey,
} from '../utils/gameLogic';
import {
  computeLifeAreasMetrics,
  computeWeightedScore,
  getHabitStatsForRange,
  getOverallGoalsStats,
  getStartOfMonthKey,
  getTaskStatsForRange,
} from '../utils/metrics';

const DIFFICULTY_BADGE: Record<string, string> = {
  Easy: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Medium: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  Hard: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  Epic: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export function DashboardPage({ onNavigate }: { onNavigate: (page: PageId) => void }) {
  const {
    state,
    levelInfo,
    completeQuest,
    toggleHabitDate,
    canClaimDailyReward,
    setShowDailyLoginModal,
  } = useGame();

  const today = getTodayKey();
  const weekStart = addDaysKey(today, -6);
  const monthStart = getStartOfMonthKey(today);

  // Real dynamic metrics (zero hardcoded percentages)
  const overallWeek = useMemo(
    () => computeWeightedScore(state, weekStart, today),
    [state, weekStart, today]
  );
  const overallDay = useMemo(
    () => computeWeightedScore(state, today, today),
    [state, today]
  );
  const overallMonth = useMemo(
    () => computeWeightedScore(state, monthStart, today),
    [state, monthStart, today]
  );

  const todayTasks = useMemo(() => getTaskStatsForRange(state, today, today), [state, today]);
  const allTasks = useMemo(
    () => getTaskStatsForRange(state, '2000-01-01', '2999-12-31'),
    [state]
  );
  const weekHabits = useMemo(
    () => getHabitStatsForRange(state.habits, weekStart, today),
    [state.habits, weekStart, today]
  );
  const goalsStats = useMemo(() => getOverallGoalsStats(state.goals), [state.goals]);
  const lifeAreas = useMemo(() => computeLifeAreasMetrics(state), [state]);

  const activeQuests = state.quests.filter((q) => q.status === 'active');
  const habitsDoneToday = state.habits.filter((h) => h.completedDates.includes(today)).length;
  const focusToday = state.focusSessions.filter(
    (s) => s.date === today && (s.mode === 'focus' || s.mode === 'custom')
  );
  const focusMinsToday = focusToday.reduce((s, f) => s + f.durationMinutes, 0);
  const xpToday = state.xpTransactions
    .filter((tx) => tx.date === today)
    .reduce((sum, tx) => sum + tx.amount, 0);
  const daysSinceJoining = Math.max(1, daysBetweenKeys(state.profile.joinDate, today) + 1);
  const dailyGoalPct = todayTasks.pct ?? (
    state.habits.length > 0 ? Math.round((habitsDoneToday / state.habits.length) * 100) : 0
  );

  const activeBoss = state.bosses.find((b) => b.status === 'active');

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'GOOD MORNING';
    if (h < 17) return 'GOOD AFTERNOON';
    return 'GOOD EVENING';
  }, []);

  return (
    <div className="space-y-6">
      {/* A. Player Overview Hero */}
      <section className="relative rpg-card rounded-3xl p-5 sm:p-7 overflow-hidden border border-purple-500/25">
        <div className="pointer-events-none absolute -top-24 -right-16 w-72 h-72 rounded-full bg-purple-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 w-64 h-64 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative flex flex-col xl:flex-row xl:items-center gap-6 justify-between">
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <div className="relative shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-purple-600/40 via-blue-600/30 to-cyan-500/30 border border-purple-400/50 flex items-center justify-center text-3xl sm:text-4xl shadow-lg shadow-purple-500/25">
                {state.profile.avatar}
              </div>
              <div className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-lg bg-[#0b1020] border border-cyan-400/60 font-display text-[11px] font-bold text-cyan-300 shadow">
                LVL {levelInfo.level}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-gaming tracking-[0.2em] text-cyan-300 uppercase">
                <span>{greeting}, {state.profile.name}</span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-400">Day {daysSinceJoining}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-white mt-1 tracking-wide">
                LIFEQUEST <span className="text-gradient-rpg">2.0</span>
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-gaming font-bold bg-slate-900/90 border border-slate-700"
                  style={{ color: levelInfo.rank.color }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {levelInfo.rank.name}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-gaming font-bold bg-amber-500/15 border border-amber-400/35 text-amber-300">
                  <Flame className="w-3.5 h-3.5" />
                  {state.profile.currentStreak}d Streak
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-gaming font-bold bg-cyan-500/15 border border-cyan-400/35 text-cyan-200">
                  <Zap className="w-3.5 h-3.5" />
                  +{xpToday} XP Today
                </span>
              </div>
            </div>
          </div>

          <div className="w-full xl:w-[360px] shrink-0 bg-slate-950/65 border border-slate-800/90 rounded-2xl p-4">
            <div className="flex items-end justify-between mb-2">
              <div>
                <div className="text-[11px] font-gaming uppercase tracking-wider text-slate-400">
                  Total XP
                </div>
                <div className="font-display text-2xl font-bold text-white">
                  {state.profile.totalXP.toLocaleString()}{' '}
                  <span className="text-xs font-gaming text-cyan-300">XP</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-gaming text-purple-300">
                  Next: LVL {levelInfo.level + 1}
                </div>
                <div className="text-xs font-gaming text-slate-400">
                  {levelInfo.currentLevelXP} / {levelInfo.nextLevelXP}
                </div>
              </div>
            </div>
            <div className="h-3 rounded-full xp-bar-track">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.progressPercent}%` }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="h-full rounded-full xp-bar-fill"
              />
            </div>
            <div className="flex items-center justify-between mt-3 gap-2">
              <span className="text-[11px] font-gaming text-slate-400">
                Overall Life Score: <span className="text-white font-bold">{overallWeek.overallScore}%</span>
              </span>
              {canClaimDailyReward && (
                <button
                  onClick={() => setShowDailyLoginModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gradient-to-r from-amber-500/25 to-purple-500/25 border border-amber-400/45 text-amber-200 text-[11px] font-gaming font-bold hover:brightness-110 transition"
                >
                  <Gift className="w-3.5 h-3.5" />
                  Claim Daily
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* B. Overall Life Progress */}
      <section className="rpg-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white tracking-wide">
              OVERALL LIFE PROGRESS
            </h2>
            <p className="text-xs text-slate-400">
              Dynamically calculated from your real quests, habits, goals &amp; focus logs
            </p>
          </div>
          <button
            onClick={() => onNavigate('life-control')}
            className="inline-flex items-center gap-1.5 text-xs font-gaming font-bold text-cyan-300 hover:text-white transition"
          >
            <Compass className="w-4 h-4" />
            Open Life Control
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
          <div className="flex flex-col items-center p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
            <CircularProgress value={overallWeek.overallScore} color="#22d3ee" label="Overall" />
          </div>
          <div className="flex flex-col items-center p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
            <CircularProgress value={overallDay.overallScore} color="#a855f7" label="Daily" />
          </div>
          <div className="flex flex-col items-center p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
            <CircularProgress value={weekHabits.pct ?? 0} color="#10b981" label="Habits" />
          </div>
          <div className="flex flex-col items-center p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
            <CircularProgress value={goalsStats.avgPct ?? 0} color="#3b82f6" label="Goals" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {[
            { label: 'Weekly Completion', pct: overallWeek.overallScore, color: 'from-purple-500 to-cyan-400' },
            { label: 'Monthly Completion', pct: overallMonth.overallScore, color: 'from-blue-500 to-cyan-400' },
            { label: 'Task Completion (All)', pct: allTasks.pct ?? 0, color: 'from-emerald-500 to-cyan-400' },
          ].map((b) => (
            <div key={b.label} className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/70">
              <div className="flex justify-between text-xs font-gaming mb-1.5">
                <span className="text-slate-300">{b.label}</span>
                <span className="text-white font-bold">{b.pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${b.color} transition-all duration-700`}
                  style={{ width: `${b.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* C. Today's Performance */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {[
          { label: 'Tasks Today', value: `${todayTasks.completed}/${todayTasks.total}`, icon: CheckCircle2, color: 'text-blue-300' },
          { label: 'Habits Today', value: `${habitsDoneToday}/${state.habits.length}`, icon: Flame, color: 'text-emerald-300' },
          { label: 'Focus Sessions', value: `${focusToday.length}`, icon: Timer, color: 'text-purple-300' },
          { label: 'Focus Minutes', value: `${focusMinsToday}m`, icon: Target, color: 'text-cyan-300' },
          { label: 'Daily Goal %', value: `${dailyGoalPct}%`, icon: Zap, color: 'text-amber-300' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rpg-card rpg-card-interactive rounded-2xl p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-gaming uppercase tracking-wider text-slate-400">
                  {k.label}
                </span>
                <Icon className={`w-4 h-4 ${k.color}`} />
              </div>
              <div className="font-display text-2xl font-bold text-white">{k.value}</div>
            </div>
          );
        })}
      </section>

      {/* D. Life Areas */}
      <section className="rpg-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-base font-bold text-white tracking-wide">
            LIFE AREAS
          </h2>
          <button
            onClick={() => onNavigate('life-control')}
            className="text-xs font-gaming font-bold text-purple-300 hover:text-cyan-300 transition"
          >
            Full Breakdown &amp; Reports →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {lifeAreas.map((area) => (
            <div
              key={area.id}
              className="p-4 rounded-2xl bg-slate-900/65 border border-slate-800/80 hover:border-purple-500/35 transition flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-display text-xs font-bold text-white truncate">
                    {area.label}
                  </span>
                  <span
                    className="font-display text-sm font-black"
                    style={{ color: area.color }}
                  >
                    {area.currentPct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-950 overflow-hidden mb-2.5">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${area.currentPct}%`, backgroundColor: area.color }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-gaming text-slate-400">
                  <span>{area.completed} done • {area.pending} left</span>
                  {area.deltaVsPrevWeek !== 0 && (
                    <span
                      className={`inline-flex items-center gap-0.5 font-bold ${
                        area.deltaVsPrevWeek > 0 ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {area.deltaVsPrevWeek > 0 ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      )}
                      {area.deltaVsPrevWeek > 0 ? '+' : ''}
                      {area.deltaVsPrevWeek}%
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] font-gaming text-slate-500 pt-2 border-t border-slate-800/60">
                <span>Week: {area.weeklyPct}%</span>
                <span>Month: {area.monthlyPct}%</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Action Columns: Active Quests + Habits & Boss */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rpg-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-white tracking-wide">
              ACTIVE QUESTS
            </h2>
            <button
              onClick={() => onNavigate('quests')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600/25 border border-purple-500/40 text-xs font-gaming font-bold text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Manage
            </button>
          </div>
          {activeQuests.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">
              All clear! Add a new quest to keep leveling up.
            </p>
          ) : (
            <div className="space-y-2.5">
              {activeQuests.slice(0, 4).map((q) => (
                <div
                  key={q.id}
                  className="group flex items-center gap-3 p-3 rounded-2xl bg-slate-900/65 border border-slate-800/80 hover:border-purple-500/40 transition"
                >
                  <button
                    onClick={() => completeQuest(q.id)}
                    className="w-7 h-7 rounded-xl border-2 border-slate-600 group-hover:border-cyan-400 hover:bg-cyan-400/20 flex items-center justify-center shrink-0 transition"
                  >
                    <Check className="w-4 h-4 text-transparent group-hover:text-cyan-300" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{q.title}</div>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <span className={`text-[10px] font-gaming font-bold uppercase px-1.5 py-0.5 rounded border ${DIFFICULTY_BADGE[q.difficulty]}`}>
                        {q.difficulty}
                      </span>
                      <span className="text-[11px] font-gaming text-slate-400">{q.category}</span>
                      <span className="text-[11px] font-gaming text-slate-500">Due {q.deadline}</span>
                    </div>
                  </div>
                  <span className="font-display text-xs font-bold text-cyan-300 shrink-0">
                    +{q.xpReward} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          {/* Quick Habits */}
          <div className="rpg-card rounded-3xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-sm font-bold text-white tracking-wider">
                TODAY&apos;S HABITS
              </h2>
              <button
                onClick={() => onNavigate('habits')}
                className="text-xs font-gaming font-bold text-cyan-300 hover:underline"
              >
                All Habits
              </button>
            </div>
            <div className="space-y-2">
              {state.habits.slice(0, 4).map((h) => {
                const done = h.completedDates.includes(today);
                return (
                  <button
                    key={h.id}
                    onClick={() => toggleHabitDate(h.id, today)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition ${
                      done
                        ? 'bg-emerald-500/12 border-emerald-500/35'
                        : 'bg-slate-900/65 border-slate-800 hover:border-purple-500/35'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        done ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-800 text-purple-300'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : <GameIcon name={h.icon} className="w-3.5 h-3.5" />}
                    </div>
                    <span className={`flex-1 text-xs font-semibold truncate ${done ? 'text-emerald-200 line-through opacity-80' : 'text-white'}`}>
                      {h.name}
                    </span>
                    <span className="text-[10px] font-gaming text-amber-300 shrink-0">
                      {h.currentStreak}d
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeBoss && (
            <div className="rpg-card rounded-3xl p-5 border border-red-500/25">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-red-400 text-[10px] font-gaming font-bold uppercase tracking-widest">
                  <Skull className="w-4 h-4" /> Active Boss
                </div>
                <button
                  onClick={() => onNavigate('bosses')}
                  className="text-xs font-gaming font-bold text-red-300 hover:text-white"
                >
                  Attack →
                </button>
              </div>
              <div className="font-display text-sm font-bold text-white mb-2 truncate">
                {activeBoss.name}
              </div>
              <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden mb-1.5">
                <div
                  className="h-full rounded-full boss-hp-fill"
                  style={{ width: `${Math.round((activeBoss.currentHp / activeBoss.maxHp) * 100)}%` }}
                />
              </div>
              <div className="text-[11px] font-gaming text-slate-400">
                {activeBoss.currentHp} / {activeBoss.maxHp} HP
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Final LIFEQUEST 2.0 Motivational Message */}
      <section className="rpg-card rounded-3xl p-6 text-center border border-purple-500/25 bg-gradient-to-r from-purple-900/20 via-slate-900/70 to-blue-900/20">
        <p className="font-display text-sm sm:text-base font-bold tracking-wider text-gradient-rpg">
          &ldquo;EVERY DAY IS A NEW OPPORTUNITY TO LEVEL UP.&rdquo;
        </p>
        <p className="text-xs sm:text-sm font-gaming tracking-wider text-slate-300 mt-2">
          TRACK YOUR ACTIONS. MEASURE YOUR PROGRESS. MASTER YOURSELF.
        </p>
      </section>
    </div>
  );
}
