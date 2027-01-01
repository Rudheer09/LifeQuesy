import { AnimatePresence, motion } from 'framer-motion';
import {
  Brain,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Edit3,
  Flame,
  FolderCog,
  Heart,
  Lock,
  Minus,
  Pause,
  Play,
  Plus,
  Quote,
  RefreshCcw,
  RefreshCw,
  RotateCcw,
  Shield,
  Shuffle,
  Sparkles,
  Timer,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CircularProgress } from '../components/CircularProgress';
import { GameIcon, HABIT_ICON_KEYS } from '../components/IconMap';
import { useGame } from '../context/GameContext';
import type {
  GoalDurationPreset,
  HabitFrequency,
  MoneyPlan,
  MoneyPlanIdeaStatus,
  PlannerTask,
  PlannerTaskStatus,
  QuestCategory,
  QuestPriority,
  ThoughtLoopCategory,
} from '../types/game';
import {
  addDaysKey,
  daysBetweenKeys,
  DISCIPLINE_MILESTONES,
  getDisciplineStreakDays,
  getMonthCalendarCells,
  getNextDisciplineMilestone,
  getTodayKey,
  QUEST_CATEGORIES,
} from '../utils/gameLogic';
import {
  calculateAwarenessStreak,
  calculateRedirectionStreak,
  EMPTY_LOOP_BREAKER,
  getLoopStatsForRange,
  THOUGHT_LOOP_CATEGORIES,
} from '../utils/loopBreakerMetrics';
import {
  computeWeightedScore,
  getDisciplineConsistencyForRange,
  getGoalProgressPct,
  getHabitStatsForRange,
  getPlannerMetricsForDate,
  getStartOfMonthKey,
  getStartOfWeekKey,
  getStartOfYearKey,
} from '../utils/metrics';

const IDEA_STATUSES: MoneyPlanIdeaStatus[] = [
  'New idea',
  'Researching',
  'Planning',
  'In progress',
  'Completed',
  'On hold',
];

type ModalType =
  | null
  | 'activity'
  | 'goal'
  | 'money'
  | 'habit'
  | 'loop'
  | 'thought'
  | 'quote'
  | 'discipline-reset'
  | 'discipline-checkin'
  | 'focus'
  | 'categories';

export function MyLifePage() {
  const {
    state,
    levelInfo,
    addPlannerTask,
    updatePlannerTask,
    deletePlannerTask,
    duplicatePlannerTask,
    addGoal,
    updateGoal,
    deleteGoal,
    toggleGoalMilestone,
    addMoneyPlan,
    updateMoneyPlan,
    deleteMoneyPlan,
    addMotivationQuote,
    toggleFavoriteQuote,
    setFeaturedQuote,
    addHabit,
    deleteHabit,
    toggleHabitDate,
    checkInDiscipline,
    resetDiscipline,
    verifyDisciplinePin,
    addThoughtPattern,
    addThoughtLoopEpisode,
    addJournalEntry,
    logFocusSession,
    addCustomCategory,
    renameCustomCategory,
    deleteCustomCategory,
    removeSeededDemoOnly,
  } = useGame();

  const today = getTodayKey();
  const [modal, setModal] = useState<ModalType>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const toggleExpand = (k: string) => setExpanded((p) => ({ ...p, [k]: !p[k] }));

  // Discipline PIN view unlock
  const [discUnlocked, setDiscUnlocked] = useState(!state.discipline.pinEnabled);
  const [pinInput, setPinInput] = useState('');
  const [pinErr, setPinErr] = useState('');

  // Discipline Interactive Calendar
  const [calOffset, setCalOffset] = useState(0);
  const [selectedCalDate, setSelectedCalDate] = useState(today);
  const calDate = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + calOffset, 1);
  }, [calOffset]);
  const calCells = useMemo(
    () => getMonthCalendarCells(calDate.getFullYear(), calDate.getMonth()),
    [calDate]
  );

  // Activity form
  const [editingAct, setEditingAct] = useState<PlannerTask | null>(null);
  const [actTitle, setActTitle] = useState('');
  const [actDesc, setActDesc] = useState('');
  const [actCat, setActCat] = useState<string>('Personal Development');
  const [actPriority, setActPriority] = useState<QuestPriority>('Medium');
  const [actDate, setActDate] = useState(today);
  const [actDur, setActDur] = useState(60);

  // Goal form
  const [gTitle, setGTitle] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gCat, setGCat] = useState<QuestCategory>('Personal Development');
  const [gDurPreset, setGDurPreset] = useState<GoalDurationPreset>('1 year');
  const [gTargetDate, setGTargetDate] = useState(addDaysKey(today, 365));
  const [gTargetVal, setGTargetVal] = useState(100);
  const [gCurrentVal, setGCurrentVal] = useState(0);
  const [gUnit, setGUnit] = useState('%');

  // Money Plans notebook form (pure text ideas — NO financial calculations)
  const [editingMoney, setEditingMoney] = useState<MoneyPlan | null>(null);
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mCat, setMCat] = useState('');
  const [mPriority, setMPriority] = useState<QuestPriority>('Medium');
  const [mDate, setMDate] = useState('');
  const [mStatus, setMStatus] = useState<MoneyPlanIdeaStatus>('New idea');
  const [mNotes, setMNotes] = useState('');

  // Motivation quote form
  const [qText, setQText] = useState('');
  const [qAuthor, setQAuthor] = useState('');
  const [qCat, setQCat] = useState('');
  const [qNotes, setQNotes] = useState('');

  // Habit form
  const [hName, setHName] = useState('');
  const [hDesc, setHDesc] = useState('');
  const [hIcon, setHIcon] = useState('Sunrise');
  const [hFreq, setHFreq] = useState<HabitFrequency>('daily');
  const [hXp, setHXp] = useState(20);

  // Loop Breaker form
  const [lpTitle, setLpTitle] = useState('');
  const [lpDesc, setLpDesc] = useState('');
  const [lpCat, setLpCat] = useState<ThoughtLoopCategory>('Future imagination');
  const [lpTrigger, setLpTrigger] = useState('');
  const [lpInt, setLpInt] = useState(5);
  const [lpDur, setLpDur] = useState(10);
  const [lpRedir, setLpRedir] = useState(true);
  const [lpAction, setLpAction] = useState('');

  // Mind Space journal form
  const [jTitle, setJTitle] = useState('');
  const [jContent, setJContent] = useState('');
  const [jTags, setJTags] = useState('');

  // Reset note & category manager
  const [resetNote, setResetNote] = useState('');
  const [newCat, setNewCat] = useState('');
  const [renCat, setRenCat] = useState<string | null>(null);
  const [renVal, setRenVal] = useState('');

  // Inline Focus Timer Modal
  const [focusMins, setFocusMins] = useState(state.settings.focusDefaults.focus || 25);
  const [focusSecsLeft, setFocusSecsLeft] = useState((state.settings.focusDefaults.focus || 25) * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusLabel, setFocusLabel] = useState('');

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusSecsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setFocusRunning(false);
          logFocusSession('focus', focusMins, focusLabel || 'Focus Session');
          return focusMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, focusMins, focusLabel, logFocusSession]);

  // Derived Real Metrics (Show N/A when no data)
  const meta = state.myLifeMeta ?? { customCategories: [], currency: 'INR' };
  const allCategories = useMemo(
    () => Array.from(new Set([...meta.customCategories, ...QUEST_CATEGORIES])),
    [meta.customCategories]
  );

  const dayScore = useMemo(() => computeWeightedScore(state, today, today), [state, today]);
  const weekScore = useMemo(() => computeWeightedScore(state, getStartOfWeekKey(today), today), [state, today]);
  const monthScore = useMemo(() => computeWeightedScore(state, getStartOfMonthKey(today), today), [state, today]);
  const yearScore = useMemo(() => computeWeightedScore(state, getStartOfYearKey(today), today), [state, today]);

  const hasAnyProdData =
    (state.plannerTasks || []).length > 0 ||
    state.quests.length > 0 ||
    state.habits.length > 0 ||
    state.goals.length > 0 ||
    state.focusSessions.length > 0;

  const pctOrNA = (v: number | null | undefined) => (v === null || v === undefined ? 'N/A' : `${v}%`);

  // Activities
  const plannerToday = useMemo(() => getPlannerMetricsForDate(state, today), [state, today]);
  const allPlannerTasks = state.plannerTasks || [];
  const todayTasksList = allPlannerTasks.filter((t) => t.plannedDate === today);

  // Goals
  const goals = state.goals;
  const completedGoals = goals.filter((g) => g.status === 'completed' || g.currentValue >= g.targetValue);
  const activeGoals = goals.filter((g) => g.status !== 'completed' && g.currentValue < g.targetValue);
  const goalsAtRisk = activeGoals.filter((g) => g.deadline && daysBetweenKeys(today, g.deadline) <= 14);
  const goalsAvgPct = goals.length > 0 ? Math.round(goals.reduce((s, g) => s + getGoalProgressPct(g), 0) / goals.length) : null;

  // Money Plans (pure ideas notebook)
  const moneyPlans = state.moneyPlans || [];

  // Motivation Quotes (NO predefined quotes!)
  const quotes = state.motivationQuotes || [];
  const featuredIdx = Math.max(0, quotes.findIndex((q) => q.id === state.featuredQuoteId));
  const currentQuote = quotes[featuredIdx] || null;
  const cycleQuote = (step: number) => {
    if (quotes.length === 0) return;
    const nextIdx = (featuredIdx + step + quotes.length) % quotes.length;
    setFeaturedQuote(quotes[nextIdx].id);
  };
  const randomQuote = () => {
    if (quotes.length <= 1) return;
    const others = quotes.filter((q) => q.id !== currentQuote?.id);
    setFeaturedQuote(others[Math.floor(Math.random() * others.length)].id);
  };

  // No-Fap Discipline Counter
  const discDays = getDisciplineStreakDays(
    state.discipline.startDate,
    today,
    state.discipline.resetDates || [],
    state.discipline.checkInDates || []
  );
  const discLongest = Math.max(state.discipline.longestStreak, discDays);
  const discResets = state.discipline.totalResets ?? state.discipline.history.filter((h) => h.action === 'reset').length;
  const discCheckedToday = (state.discipline.checkInDates || []).includes(today);
  const discNextMs = getNextDisciplineMilestone(discDays);
  const discCheckInSet = useMemo(() => new Set(state.discipline.checkInDates || []), [state.discipline.checkInDates]);
  const discResetSet = useMemo(
    () =>
      new Set(
        state.discipline.resetDates ||
          state.discipline.history.filter((h) => h.action === 'reset').map((h) => h.date.slice(0, 10))
      ),
    [state.discipline.resetDates, state.discipline.history]
  );
  const discMonthPct = useMemo(
    () => getDisciplineConsistencyForRange(state, getStartOfMonthKey(today), today).pct,
    [state, today]
  );
  const discYearPct = useMemo(
    () => getDisciplineConsistencyForRange(state, getStartOfYearKey(today), today).pct,
    [state, today]
  );

  // Habits
  const habitsDoneToday = state.habits.filter((h) => h.completedDates.includes(today)).length;
  const habitWeekStats = useMemo(() => getHabitStatsForRange(state.habits, addDaysKey(today, -6), today), [state.habits, today]);
  const habitMonthStats = useMemo(() => getHabitStatsForRange(state.habits, getStartOfMonthKey(today), today), [state.habits, today]);

  // Loop Breaker
  const lb = state.loopBreaker ?? EMPTY_LOOP_BREAKER;
  const lbToday = useMemo(() => getLoopStatsForRange(lb, today, today), [lb, today]);
  const lbAll = useMemo(() => getLoopStatsForRange(lb, '2000-01-01', '2999-12-31'), [lb]);
  const awareStreak = useMemo(() => calculateAwarenessStreak(lb, today), [lb, today]);
  const redirStreak = useMemo(() => calculateRedirectionStreak(lb, today), [lb, today]);

  // Mind Space (NEVER display sensitive journal text on dashboard)
  const journalEntries = state.journalEntries || [];
  const latestJournalDate = journalEntries[0]?.createdAt?.slice(0, 10) || null;
  const reflectionTodayDone = (state.reflections || []).some((r) => r.date === today);

  // Focus Performance
  const focusToday = state.focusSessions.filter((s) => s.date === today && (s.mode === 'focus' || s.mode === 'custom'));
  const focusMinsToday = focusToday.reduce((s, f) => s + f.durationMinutes, 0);
  const focusTargetMins = 60;
  const focusPct = focusToday.length > 0 ? Math.min(100, Math.round((focusMinsToday / focusTargetMins) * 100)) : null;

  const openActivityModal = (task?: PlannerTask) => {
    if (task) {
      setEditingAct(task);
      setActTitle(task.title); setActDesc(task.description); setActCat(task.category);
      setActPriority(task.priority); setActDate(task.plannedDate); setActDur(task.expectedDuration);
    } else {
      setEditingAct(null);
      setActTitle(''); setActDesc(''); setActCat(meta.customCategories[0] || 'Personal Development');
      setActPriority('Medium'); setActDate(today); setActDur(60);
    }
    setModal('activity');
  };

  const openMoneyModal = (plan?: MoneyPlan) => {
    if (plan) {
      setEditingMoney(plan);
      setMTitle(plan.title); setMDesc(plan.description); setMCat(plan.category || '');
      setMPriority(plan.priority); setMDate(plan.targetDate);
      setMStatus((IDEA_STATUSES.includes(plan.status as MoneyPlanIdeaStatus) ? plan.status : 'Idea') as MoneyPlanIdeaStatus);
      setMNotes(plan.notes);
    } else {
      setEditingMoney(null);
      setMTitle(''); setMDesc(''); setMCat(''); setMPriority('Medium');
      setMDate(''); setMStatus('New idea'); setMNotes('');
    }
    setModal('money');
  };

  return (
    <div className="space-y-5">
      {/* Safe Demo-Only Cleanup Banner */}
      {state.profile.isDemoData && (
        <div className="rpg-card rounded-2xl p-4 border border-amber-400/50 bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-amber-200">
            Seeded demo records detected. Remove only demo records while keeping anything you created.
          </p>
          <button
            onClick={() => {
              if (window.confirm('Remove only predefined demo records? Your own records remain intact.')) {
                removeSeededDemoOnly();
              }
            }}
            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-display text-[11px] font-bold shrink-0"
          >
            REMOVE DEMO RECORDS
          </button>
        </div>
      )}

      {/* 1. PLAYER OVERVIEW */}
      <section className="relative rpg-card rounded-3xl p-5 sm:p-6 overflow-hidden border border-purple-500/25">
        <div className="pointer-events-none absolute -top-24 -right-20 w-72 h-72 rounded-full bg-purple-600/18 blur-3xl" />
        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600/40 to-cyan-500/30 border border-purple-400/50 flex items-center justify-center text-3xl">
                {state.profile.avatar}
              </div>
              <div className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-lg bg-[#0b1020] border border-cyan-400/60 font-display text-[10px] font-bold text-cyan-300">
                LVL {levelInfo.level}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-gaming tracking-[0.25em] text-cyan-300 uppercase">
                MY LIFE &bull; LIFEQUEST 8.0
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
                {state.profile.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs font-gaming">
                <span style={{ color: levelInfo.rank.color }} className="font-bold">
                  <Sparkles className="w-3.5 h-3.5 inline mr-1" />{levelInfo.rank.name}
                </span>
                <span className="text-slate-600">&bull;</span>
                <span className="text-slate-300">{state.profile.totalXP.toLocaleString()} XP</span>
                <span className="text-slate-600">&bull;</span>
                <span className="text-amber-300">{state.profile.currentStreak}d login streak</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="grid grid-cols-4 gap-2">
              {[
                { l: 'Daily', v: hasAnyProdData ? `${dayScore.overallScore}%` : 'N/A' },
                { l: 'Weekly', v: hasAnyProdData ? `${weekScore.overallScore}%` : 'N/A' },
                { l: 'Monthly', v: hasAnyProdData ? `${monthScore.overallScore}%` : 'N/A' },
                { l: 'Yearly', v: hasAnyProdData ? `${yearScore.overallScore}%` : 'N/A' },
              ].map((s) => (
                <div key={s.l} className="px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-center min-w-[66px]">
                  <div className="text-[9px] font-gaming uppercase text-slate-400">{s.l}</div>
                  <div className="font-display text-xs sm:text-sm font-bold text-cyan-300">{s.v}</div>
                </div>
              ))}
            </div>
            <button onClick={() => setModal('categories')} className="p-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-purple-400/50 text-slate-300" title="Custom categories">
              <FolderCog className="w-4 h-4 text-purple-300" />
            </button>
          </div>
        </div>
        <div className="mt-4">
          <div className="flex justify-between text-[10px] font-gaming text-slate-400 mb-1">
            <span>XP to Level {levelInfo.level + 1}</span>
            <span>{levelInfo.currentLevelXP} / {levelInfo.nextLevelXP} XP ({levelInfo.progressPercent}%)</span>
          </div>
          <div className="h-2 rounded-full xp-bar-track">
            <div className="h-full rounded-full xp-bar-fill transition-all duration-500" style={{ width: `${levelInfo.progressPercent}%` }} />
          </div>
        </div>
      </section>

      {/* 5. MY MOTIVATION (Zero predefined quotes!) */}
      <section className="rpg-card rounded-3xl p-5 sm:p-6 border border-purple-500/30 bg-gradient-to-r from-purple-950/25 via-[#0c1326] to-cyan-950/15">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-gaming font-bold uppercase tracking-[0.2em] text-purple-300">
            <Quote className="w-4 h-4" /> MY MOTIVATION
          </div>
          <div className="flex items-center gap-1.5">
            {quotes.length > 1 && (
              <>
                <button onClick={() => cycleQuote(-1)} className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white" title="Previous"><ChevronLeft className="w-3.5 h-3.5" /></button>
                <button onClick={randomQuote} className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-cyan-300" title="Random"><Shuffle className="w-3.5 h-3.5" /></button>
                <button onClick={() => cycleQuote(1)} className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white" title="Next"><ChevronRight className="w-3.5 h-3.5" /></button>
              </>
            )}
            {currentQuote && (
              <button onClick={() => toggleFavoriteQuote(currentQuote.id)} className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-pink-400" title="Favourite">
                <Heart className={`w-3.5 h-3.5 ${currentQuote.isFavorite ? 'fill-pink-400 text-pink-400' : ''}`} />
              </button>
            )}
            <button onClick={() => setModal('quote')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600/30 border border-purple-400/40 text-[11px] font-gaming font-bold text-white">
              <Plus className="w-3.5 h-3.5" /> ADD QUOTE
            </button>
          </div>
        </div>

        {!currentQuote ? (
          <p className="text-sm text-slate-400 py-2">Add your first motivational quote.</p>
        ) : (
          <div>
            <p className="text-base sm:text-lg font-medium text-white italic leading-relaxed">
              &ldquo;{currentQuote.text}&rdquo;
            </p>
            {(currentQuote.author || currentQuote.category) && (
              <div className="flex flex-wrap items-center gap-2 mt-2 text-xs font-gaming text-slate-400">
                {currentQuote.author && <span>— {currentQuote.author}</span>}
                {currentQuote.category && <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 text-[10px]">{currentQuote.category}</span>}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 6. NO-FAP COUNTER + 7. DISCIPLINE CALENDAR (Equal 50/50 side-by-side layout) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        <section className="rpg-card rounded-3xl p-5 border border-amber-400/40 bg-gradient-to-br from-amber-500/10 via-[#0d1427] to-purple-950/20 flex flex-col justify-between h-full">
          {state.discipline.pinEnabled && !discUnlocked ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (verifyDisciplinePin(pinInput)) { setDiscUnlocked(true); setPinErr(''); setPinInput(''); }
                else setPinErr('Incorrect PIN');
              }}
              className="flex flex-col justify-center gap-4 h-full py-2"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0"><Lock className="w-5 h-5" /></div>
                <div>
                  <div className="font-display text-sm font-bold text-white">NO-FAP COUNTER (LOCKED)</div>
                  <div className="text-xs text-slate-400">Enter your private 4-digit PIN.</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="password" maxLength={4} value={pinInput} onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="PIN" className="rpg-input w-28 text-center py-2 text-xs" />
                <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-display text-xs font-bold">UNLOCK</button>
                {pinErr && <span className="text-xs text-red-400">{pinErr}</span>}
              </div>
            </form>
          ) : (
            <div className="flex flex-col justify-between gap-4 h-full">
              {/* Header & Day Counter */}
              <div className="flex items-center gap-3.5">
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
                  className="w-13 h-13 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 flex items-center justify-center shadow-lg shadow-orange-500/30 shrink-0"
                >
                  <Flame className="w-7 h-7 text-white fill-white/25" />
                </motion.div>
                <div className="min-w-0">
                  <div className="text-[10px] font-gaming uppercase tracking-[0.2em] text-amber-300">
                    <Shield className="w-3 h-3 inline mr-1" /> NO-FAP COUNTER &bull; PRIVATE
                  </div>
                  <div className="font-display text-3xl font-black text-white leading-tight">
                    {discDays} <span className="text-amber-300 text-lg">{discDays === 1 ? 'DAY' : 'DAYS'}</span>
                  </div>
                </div>
              </div>

              {/* Compact Horizontal Stats Row */}
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 text-center">
                <div className="px-2 py-2 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <div className="text-[9px] font-gaming uppercase text-slate-400">Longest</div>
                  <div className="font-display text-xs font-bold text-purple-300 mt-0.5">{discLongest}d</div>
                </div>
                <div className="px-2 py-2 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <div className="text-[9px] font-gaming uppercase text-slate-400">Success</div>
                  <div className="font-display text-xs font-bold text-emerald-300 mt-0.5">{state.discipline.totalSuccessfulDays}d</div>
                </div>
                <div className="px-2 py-2 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <div className="text-[9px] font-gaming uppercase text-slate-400">Resets</div>
                  <div className="font-display text-xs font-bold text-slate-200 mt-0.5">{discResets}</div>
                </div>
                <div className="px-2 py-2 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <div className="text-[9px] font-gaming uppercase text-slate-400">Month</div>
                  <div className="font-display text-xs font-bold text-cyan-300 mt-0.5">{pctOrNA(discMonthPct)}</div>
                </div>
                <div className="px-2 py-2 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <div className="text-[9px] font-gaming uppercase text-slate-400">Year</div>
                  <div className="font-display text-xs font-bold text-blue-300 mt-0.5">{pctOrNA(discYearPct)}</div>
                </div>
              </div>

              {/* Milestone Progress Bar */}
              <div>
                <div className="flex justify-between text-[10px] font-gaming text-slate-400 mb-1">
                  <span>Next Milestone: {discNextMs.current}d ({Math.max(0, discNextMs.current - discDays)}d left)</span>
                  <span className="text-amber-300 font-bold">{discNextMs.progressPercent}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-950 border border-amber-500/25 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-cyan-400 transition-all duration-700" style={{ width: `${discNextMs.progressPercent}%` }} />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setModal('discipline-checkin')}
                  disabled={discCheckedToday}
                  className={`flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl font-display text-[11px] font-bold tracking-wider ${
                    discCheckedToday ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default' : 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {discCheckedToday ? 'CHECKED IN' : '+ CHECK-IN'}
                </button>
                <button onClick={() => setModal('discipline-reset')} className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400/50 text-[11px] font-gaming font-bold text-slate-300">
                  <RefreshCcw className="w-3.5 h-3.5" /> RESET
                </button>
                <button onClick={() => toggleExpand('disc')} className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-gaming text-slate-300">
                  {expanded.disc ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  History
                </button>
              </div>

              {expanded.disc && (
                <div className="pt-2.5 border-t border-slate-800/70 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {DISCIPLINE_MILESTONES.map((d) => (
                      <span key={d} className={`px-2 py-0.5 rounded text-[10px] font-gaming border ${discDays >= d || discLongest >= d ? 'bg-amber-500/25 border-amber-400/50 text-amber-200' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
                        {d}d
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Interactive Discipline Calendar Card (50% width, matched compact height) */}
        <section className="rpg-card rounded-3xl p-5 border border-slate-800/90 flex flex-col justify-between gap-2.5 h-full">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-white">
              <CalendarDays className="w-4 h-4 text-amber-300" />
              {calDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setCalOffset((v) => v - 1)} className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-400/40" aria-label="Previous month"><ChevronLeft className="w-3.5 h-3.5" /></button>
              <button onClick={() => { setCalOffset(0); setSelectedCalDate(today); }} className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-gaming font-bold">Today</button>
              <button onClick={() => setCalOffset((v) => v + 1)} className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-400/40" aria-label="Next month"><ChevronRight className="w-3.5 h-3.5" /></button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[9px] font-gaming uppercase text-slate-500">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
          </div>

          <div className="grid grid-cols-7 gap-1 flex-1 content-start">
            {calCells.map((key, idx) => {
              if (!key) return <div key={`c_${idx}`} className="h-8" />;
              const isFuture = key > today;
              const isSuccess = discCheckInSet.has(key);
              const isReset = discResetSet.has(key);
              let cls = 'bg-slate-900/75 border-slate-800/80 text-slate-400 hover:border-slate-600';
              if (isFuture) cls = 'bg-slate-950/40 border-slate-900/60 text-slate-700';
              else if (isReset) cls = 'bg-red-500/40 border-red-400/50 text-white';
              else if (isSuccess) cls = 'bg-emerald-500/40 border-emerald-400/50 text-emerald-100';
              return (
                <button
                  key={key}
                  onClick={() => setSelectedCalDate(key)}
                  className={`h-8 rounded-lg border text-[11px] font-gaming font-bold transition ${cls} ${key === today ? 'ring-1 ring-amber-400' : ''} ${key === selectedCalDate ? 'border-cyan-400' : ''}`}
                >
                  {Number(key.slice(8))}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/70 text-[11px] font-gaming">
            <div className="text-slate-400 truncate">
              <span className="text-cyan-300 font-bold">{selectedCalDate}</span>:{' '}
              {selectedCalDate > today ? 'Future day' : discResetSet.has(selectedCalDate) ? 'Reset recorded' : discCheckInSet.has(selectedCalDate) ? 'Successful check-in' : 'Unrecorded'}
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[9px] text-slate-500 shrink-0">
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-emerald-500/70" />Done</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-red-500/70" />Reset</span>
            </div>
          </div>
        </section>
      </div>

      {/* MAIN GRID: Activities, Habits, Goals, Money Ideas, Loop Breaker, Mind Space & Focus */}
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-5">
        {/* 2. DAILY ACTIVITIES */}
        <section className="rpg-card rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-white">DAILY ACTIVITIES</h2>
              <p className="text-[11px] font-gaming text-slate-400">
                {plannerToday.completed} done &bull; {plannerToday.pending} pending &bull; {plannerToday.partial} partial
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => openActivityModal()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600/30 border border-purple-400/40 text-[11px] font-gaming font-bold text-white">
                <Plus className="w-3.5 h-3.5" /> ADD ACTIVITY
              </button>
              <button onClick={() => toggleExpand('activities')} className="p-1.5 rounded-lg bg-slate-900 text-slate-400">
                {expanded.activities ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <CircularProgress value={plannerToday.completionPct ?? 0} size={80} strokeWidth={8} color="#10b981" label={plannerToday.total > 0 ? 'Today' : 'N/A'} />
            <div className="text-xs text-slate-300 space-y-1">
              <div>Completion: <strong className="text-emerald-300">{pctOrNA(plannerToday.completionPct)}</strong></div>
              <div>Execution: <strong className="text-cyan-300">{pctOrNA(plannerToday.executionRatePct)}</strong></div>
              <div>Planned today: <strong>{plannerToday.total}</strong></div>
            </div>
          </div>

          {todayTasksList.length === 0 ? (
            <p className="text-xs text-slate-500 py-3 border-t border-slate-800/70">No activities yet. Click + ADD ACTIVITY to create your first activity.</p>
          ) : (
            <div className="space-y-2 border-t border-slate-800/70 pt-3">
              {(expanded.activities ? allPlannerTasks : todayTasksList.slice(0, 4)).map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                  <div className="min-w-0">
                    <div className={`text-xs font-semibold truncate ${t.status === 'completed' ? 'line-through text-slate-400' : 'text-white'}`}>{t.title}</div>
                    <div className="text-[10px] font-gaming text-slate-500">{t.plannedDate} &bull; {t.category}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {(['completed', 'partial', 'missed'] as PlannerTaskStatus[]).map((st) => (
                      <button key={st} onClick={() => updatePlannerTask(t.id, { status: st, actualDuration: st === 'completed' ? t.expectedDuration : st === 'missed' ? 0 : Math.round(t.expectedDuration * 0.5) })} className={`px-1.5 py-0.5 rounded text-[9px] font-gaming border ${t.status === st ? 'bg-cyan-500/25 border-cyan-400 text-white' : 'border-slate-700 text-slate-400'}`}>
                        {st === 'completed' ? '✓' : st === 'partial' ? '~' : '×'}
                      </button>
                    ))}
                    <button onClick={() => openActivityModal(t)} className="p-1 text-slate-400 hover:text-cyan-300"><Edit3 className="w-3 h-3" /></button>
                    <button onClick={() => duplicatePlannerTask(t.id)} className="p-1 text-slate-400 hover:text-purple-300"><Copy className="w-3 h-3" /></button>
                    <button onClick={() => { if (window.confirm('Delete this activity?')) deletePlannerTask(t.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 8. HABITS */}
        <section className="rpg-card rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-white">HABITS</h2>
              <p className="text-[11px] font-gaming text-slate-400">
                {habitsDoneToday}/{state.habits.length} today &bull; W: {pctOrNA(habitWeekStats.pct)} &bull; M: {pctOrNA(habitMonthStats.pct)}
              </p>
            </div>
            <button onClick={() => setModal('habit')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-gaming font-bold text-emerald-200">
              <Plus className="w-3.5 h-3.5" /> ADD HABIT
            </button>
          </div>
          {state.habits.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center border-t border-slate-800/70">No habits yet. Click + ADD HABIT to start building routines.</p>
          ) : (
            <div className="space-y-2 border-t border-slate-800/70 pt-3">
              {state.habits.map((h) => {
                const done = h.completedDates.includes(today);
                return (
                  <div key={h.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                    <button onClick={() => toggleHabitDate(h.id, today)} className="flex items-center gap-2.5 min-w-0 flex-1 text-left">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${done ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-800 text-purple-300'}`}>
                        {done ? <Check className="w-4 h-4" /> : <GameIcon name={h.icon} className="w-3.5 h-3.5" />}
                      </div>
                      <div className="min-w-0">
                        <div className={`text-xs font-semibold truncate ${done ? 'line-through text-emerald-200' : 'text-white'}`}>{h.name}</div>
                        <div className="text-[10px] font-gaming text-amber-300">{h.currentStreak}d streak</div>
                      </div>
                    </button>
                    <button onClick={() => { if (window.confirm('Delete this habit?')) deleteHabit(h.id); }} className="p-1 text-slate-500 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. LONG-TERM GOALS */}
        <section className="rpg-card rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-white">LONG-TERM GOALS</h2>
              <p className="text-[11px] font-gaming text-slate-400">
                {activeGoals.length} active &bull; {completedGoals.length} done &bull; {goalsAtRisk.length} at risk &bull; Avg: {pctOrNA(goalsAvgPct)}
              </p>
            </div>
            <button onClick={() => setModal('goal')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-500/20 border border-purple-400/40 text-[11px] font-gaming font-bold text-purple-200">
              <Plus className="w-3.5 h-3.5" /> ADD GOAL
            </button>
          </div>
          {goals.length === 0 ? (
            <p className="text-xs text-slate-500 py-5 text-center border-t border-slate-800/70">No long-term goals yet. Click + ADD GOAL to define your targets.</p>
          ) : (
            <div className="space-y-2.5 border-t border-slate-800/70 pt-3">
              {goals.map((g) => {
                const pct = getGoalProgressPct(g);
                return (
                  <div key={g.id} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">{g.title}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button onClick={() => updateGoal(g.id, { currentValue: Math.max(0, g.currentValue - 1) })} className="w-6 h-6 rounded bg-slate-800 flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                        <button onClick={() => updateGoal(g.id, { currentValue: g.currentValue + 1 })} className="w-6 h-6 rounded bg-cyan-500/20 text-cyan-200 flex items-center justify-center"><Plus className="w-3 h-3" /></button>
                        <span className="font-display text-xs font-bold text-cyan-300 w-9 text-right">{pct}%</span>
                        <button onClick={() => { if (window.confirm('Delete this goal?')) deleteGoal(g.id); }} className="p-1 text-slate-500 hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400" style={{ width: `${pct}%` }} /></div>
                    {g.milestones.length > 0 && (
                      <div className="space-y-1 pt-1">
                        {g.milestones.map((ms) => (
                          <button key={ms.id} onClick={() => toggleGoalMilestone(g.id, ms.id)} className="flex items-center gap-1.5 text-[11px] text-slate-300">
                            <Check className={`w-3 h-3 ${ms.completed ? 'text-emerald-300' : 'text-slate-600'}`} />
                            <span className={ms.completed ? 'line-through text-slate-500' : ''}>{ms.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. MY MONEY IDEAS (Text-Based Ideas Notebook) */}
        <section className="rpg-card rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-amber-300" /> MY MONEY IDEAS
              </h2>
              <p className="text-[11px] font-gaming text-slate-400">
                {moneyPlans.length} total &bull; {moneyPlans.filter((m) => !['Completed', 'On hold'].includes(m.status)).length} active &bull; {moneyPlans.filter((m) => m.status === 'In progress').length} in progress
              </p>
            </div>
            <button onClick={() => openMoneyModal()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-[11px] font-gaming font-bold text-amber-200">
              <Plus className="w-3.5 h-3.5" /> ADD IDEA
            </button>
          </div>
          {moneyPlans.length === 0 ? (
            <p className="text-xs text-slate-500 py-5 text-center border-t border-slate-800/70">
              No money ideas yet. Capture business opportunities, income sources, and financial ambitions.
            </p>
          ) : (
            <div className="space-y-2 border-t border-slate-800/70 pt-3">
              {moneyPlans.slice(0, 4).map((m) => (
                <div key={m.id} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-gaming mb-0.5">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 uppercase font-bold">{m.status}</span>
                        {m.category && <span className="text-purple-300">{m.category}</span>}
                        {m.targetDate && <span className="text-slate-500">{m.targetDate}</span>}
                      </div>
                      <div className="text-xs font-bold text-white">{m.title}</div>
                      {m.description && <p className="text-[11px] text-slate-400 mt-0.5">{m.description}</p>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => updateMoneyPlan(m.id, { isFavorite: !m.isFavorite })} className="p-1 text-slate-400 hover:text-pink-400">
                        <Heart className={`w-3.5 h-3.5 ${m.isFavorite ? 'fill-pink-400 text-pink-400' : ''}`} />
                      </button>
                      <button onClick={() => openMoneyModal(m)} className="p-1 text-slate-400 hover:text-cyan-300"><Edit3 className="w-3 h-3" /></button>
                      <button onClick={() => { if (window.confirm('Delete this money plan?')) deleteMoneyPlan(m.id); }} className="p-1 text-slate-400 hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 9. LOOP BREAKER */}
        <section className="rpg-card rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4 text-purple-300" /> LOOP BREAKER
              </h2>
              <p className="text-[11px] font-gaming text-slate-400">Private repetitive thought tracking</p>
            </div>
            <button onClick={() => setModal('loop')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600/30 border border-purple-400/40 text-[11px] font-gaming font-bold text-white">
              <Plus className="w-3.5 h-3.5" /> LOG THOUGHT LOOP
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-slate-900/70"><div className="text-[9px] font-gaming uppercase text-slate-400">Today</div><div className="font-display text-lg font-bold text-white">{lbToday.totalEpisodes}</div></div>
            <div className="p-3 rounded-xl bg-slate-900/70"><div className="text-[9px] font-gaming uppercase text-slate-400">Patterns</div><div className="font-display text-lg font-bold text-purple-300">{lb.patterns.length}</div></div>
            <div className="p-3 rounded-xl bg-slate-900/70"><div className="text-[9px] font-gaming uppercase text-slate-400">Redirect</div><div className="font-display text-lg font-bold text-emerald-300">{pctOrNA(lbAll.redirectionPct)}</div></div>
          </div>
          <div className="flex flex-wrap justify-between text-[11px] font-gaming text-slate-400">
            <span>Awareness: <strong className="text-cyan-300">{awareStreak.current}d</strong></span>
            <span>Redirection: <strong className="text-purple-300">{redirStreak.current}d</strong></span>
            <span>Time: <strong className="text-amber-300">{lbAll.totalMinutes}m</strong></span>
          </div>
        </section>

        {/* 10. MIND SPACE + 11. FOCUS PERFORMANCE */}
        <section className="rpg-card rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                <Brain className="w-4 h-4 text-cyan-300" /> MIND SPACE &amp; FOCUS
              </h2>
              <p className="text-[11px] font-gaming text-slate-400">Private journal status &amp; Pomodoro</p>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => setModal('thought')} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-gaming font-bold text-cyan-200"><Plus className="w-3 h-3" /> THOUGHT</button>
              <button onClick={() => { setFocusRunning(false); setFocusSecsLeft(focusMins * 60); setModal('focus'); }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-500/20 border border-blue-400/40 text-[10px] font-gaming font-bold text-blue-200"><Play className="w-3 h-3" /> FOCUS</button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-slate-900/70"><div className="text-[9px] font-gaming uppercase text-slate-400">Entries</div><div className="font-display text-base font-bold text-white">{journalEntries.length}</div></div>
            <div className="p-2.5 rounded-xl bg-slate-900/70"><div className="text-[9px] font-gaming uppercase text-slate-400">Latest</div><div className="font-display text-[11px] font-bold text-cyan-300 mt-1">{latestJournalDate || 'N/A'}</div></div>
            <div className="p-2.5 rounded-xl bg-slate-900/70"><div className="text-[9px] font-gaming uppercase text-slate-400">Focus Today</div><div className="font-display text-base font-bold text-blue-300">{focusMinsToday}m</div></div>
            <div className="p-2.5 rounded-xl bg-slate-900/70"><div className="text-[9px] font-gaming uppercase text-slate-400">Reflection</div><div className={`font-display text-[11px] font-bold mt-1 ${reflectionTodayDone ? 'text-emerald-300' : 'text-slate-400'}`}>{reflectionTodayDone ? 'Done' : 'Pending'}</div></div>
          </div>
          <div className="text-[11px] font-gaming text-slate-500 flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5 text-cyan-400" /> Focus target progress: <strong className="text-cyan-300">{pctOrNA(focusPct)}</strong>
          </div>
        </section>
      </div>

      {/* FINAL PHILOSOPHY BANNER */}
      <section className="rpg-card rounded-3xl p-5 text-center border border-purple-500/25">
        <p className="font-display text-sm sm:text-base font-bold tracking-wider text-gradient-rpg">
          &ldquo;MY DASHBOARD SHOULD HAVE THE ENTIRE SCREEN. NAVIGATION SHOULD APPEAR ONLY WHEN I NEED IT.&rdquo;
        </p>
      </section>

      {/* ===================== POPUP MODALS ===================== */}
      <AnimatePresence>
        {modal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setModal(null)}>
            <motion.div initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.94, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rpg-card rounded-3xl p-6 border border-purple-500/40 max-h-[90vh] overflow-y-auto">
              {modal === 'quote' && (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!qText.trim()) return;
                    addMotivationQuote({ text: qText, author: qAuthor, category: qCat, notes: qNotes });
                    setQText(''); setQAuthor(''); setQCat(''); setQNotes(''); setModal(null);
                  }}
                >
                  <div className="flex justify-between items-center"><h3 className="font-display text-base font-bold text-white">ADD MOTIVATIONAL QUOTE</h3><button type="button" onClick={() => setModal(null)}><X className="w-4 h-4 text-slate-400" /></button></div>
                  <textarea required rows={3} value={qText} onChange={(e) => setQText(e.target.value)} placeholder="Your quote..." className="rpg-input w-full px-3 py-2 text-sm resize-none" />
                  <div className="grid grid-cols-2 gap-2">
                    <input value={qAuthor} onChange={(e) => setQAuthor(e.target.value)} placeholder="Author (optional)" className="rpg-input px-3 py-2 text-xs" />
                    <input value={qCat} onChange={(e) => setQCat(e.target.value)} placeholder="Category (optional)" className="rpg-input px-3 py-2 text-xs" />
                  </div>
                  <input value={qNotes} onChange={(e) => setQNotes(e.target.value)} placeholder="Personal notes (optional)" className="rpg-input w-full px-3 py-2 text-xs" />
                  <div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button><button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 font-display text-xs font-bold text-white">Save Quote</button></div>
                </form>
              )}

              {modal === 'money' && (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!mTitle.trim()) return;
                    const payload = { title: mTitle.trim(), description: mDesc.trim(), category: mCat.trim(), priority: mPriority, targetDate: mDate, status: mStatus, notes: mNotes.trim() };
                    if (editingMoney) updateMoneyPlan(editingMoney.id, payload); else addMoneyPlan(payload);
                    setModal(null);
                  }}
                >
                  <div className="flex justify-between items-center"><h3 className="font-display text-base font-bold text-white">{editingMoney ? 'EDIT MONEY PLAN' : 'ADD MONEY PLAN IDEA'}</h3><button type="button" onClick={() => setModal(null)}><X className="w-4 h-4 text-slate-400" /></button></div>
                  <input required value={mTitle} onChange={(e) => setMTitle(e.target.value)} placeholder="Idea or plan title *" className="rpg-input w-full px-3 py-2 text-xs" />
                  <textarea rows={2} value={mDesc} onChange={(e) => setMDesc(e.target.value)} placeholder="Description" className="rpg-input w-full px-3 py-2 text-xs resize-none" />
                  <div className="grid grid-cols-2 gap-2">
                    <input value={mCat} onChange={(e) => setMCat(e.target.value)} placeholder="Category (e.g., Freelance)" className="rpg-input px-3 py-2 text-xs" />
                    <input type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} className="rpg-input px-3 py-2 text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={mStatus} onChange={(e) => setMStatus(e.target.value as MoneyPlanIdeaStatus)} className="rpg-input px-2 py-2 text-xs">{IDEA_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
                    <select value={mPriority} onChange={(e) => setMPriority(e.target.value as QuestPriority)} className="rpg-input px-2 py-2 text-xs">{(['Low', 'Medium', 'High', 'Critical'] as QuestPriority[]).map((p) => <option key={p} value={p}>{p}</option>)}</select>
                  </div>
                  <textarea rows={2} value={mNotes} onChange={(e) => setMNotes(e.target.value)} placeholder="Personal notes..." className="rpg-input w-full px-3 py-2 text-xs resize-none" />
                  <div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button><button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 font-display text-xs font-bold text-white">Save</button></div>
                </form>
              )}

              {modal === 'activity' && (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!actTitle.trim()) return;
                    const catSafe = (QUEST_CATEGORIES.includes(actCat as QuestCategory) ? actCat : 'Other') as QuestCategory;
                    if (editingAct) updatePlannerTask(editingAct.id, { title: actTitle.trim(), description: actDesc.trim(), category: catSafe, priority: actPriority, plannedDate: actDate, expectedDuration: Math.max(5, actDur) });
                    else addPlannerTask({ title: actTitle.trim(), description: actDesc.trim(), category: catSafe, priority: actPriority, plannedDate: actDate, expectedDuration: Math.max(5, actDur), actualDuration: 0, difficulty: 'Medium', recurring: 'none', status: 'pending' });
                    setModal(null);
                  }}
                >
                  <div className="flex justify-between items-center"><h3 className="font-display text-base font-bold text-white">{editingAct ? 'EDIT ACTIVITY' : 'ADD ACTIVITY'}</h3><button type="button" onClick={() => setModal(null)}><X className="w-4 h-4 text-slate-400" /></button></div>
                  <input required value={actTitle} onChange={(e) => setActTitle(e.target.value)} placeholder="Activity name *" className="rpg-input w-full px-3 py-2 text-xs" />
                  <textarea rows={2} value={actDesc} onChange={(e) => setActDesc(e.target.value)} placeholder="Description / notes" className="rpg-input w-full px-3 py-2 text-xs resize-none" />
                  <div className="grid grid-cols-3 gap-2">
                    <select value={actCat} onChange={(e) => setActCat(e.target.value)} className="rpg-input px-2 py-2 text-xs">{allCategories.map((c) => <option key={c} value={c}>{c}</option>)}</select>
                    <input type="date" value={actDate} onChange={(e) => setActDate(e.target.value)} className="rpg-input px-2 py-2 text-xs" />
                    <input type="number" min={5} value={actDur} onChange={(e) => setActDur(Number(e.target.value))} placeholder="Mins" className="rpg-input px-2 py-2 text-xs" />
                  </div>
                  <div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button><button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-xs font-display font-bold text-white">Save</button></div>
                </form>
              )}

              {modal === 'goal' && (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!gTitle.trim()) return;
                    addGoal({ title: gTitle, description: gDesc, category: gCat, startDate: today, deadline: gTargetDate, targetValue: gTargetVal, currentValue: gCurrentVal, unit: gUnit, milestones: [] });
                    setGTitle(''); setGDesc(''); setModal(null);
                  }}
                >
                  <div className="flex justify-between items-center"><h3 className="font-display text-base font-bold text-white">ADD LONG-TERM GOAL</h3><button type="button" onClick={() => setModal(null)}><X className="w-4 h-4 text-slate-400" /></button></div>
                  <input required value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="Goal title *" className="rpg-input w-full px-3 py-2 text-xs" />
                  <textarea rows={2} value={gDesc} onChange={(e) => setGDesc(e.target.value)} placeholder="Description / motivation" className="rpg-input w-full px-3 py-2 text-xs resize-none" />
                  <div className="flex flex-wrap gap-1">
                    {(['Lifetime', '10 years', '5 years', '3 years', '1 year', 'Custom'] as GoalDurationPreset[]).map((p) => (
                      <button type="button" key={p} onClick={() => { setGDurPreset(p); if (p === '1 year') setGTargetDate(addDaysKey(today, 365)); if (p === '3 years') setGTargetDate(addDaysKey(today, 365 * 3)); if (p === '5 years') setGTargetDate(addDaysKey(today, 365 * 5)); if (p === '10 years') setGTargetDate(addDaysKey(today, 365 * 10)); if (p === 'Lifetime') setGTargetDate(''); }} className={`px-2 py-1 rounded text-[10px] font-gaming border ${gDurPreset === p ? 'bg-purple-600/35 border-purple-400 text-white' : 'border-slate-700 text-slate-400'}`}>{p}</button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input type="number" value={gCurrentVal} onChange={(e) => setGCurrentVal(Number(e.target.value))} placeholder="Current" className="rpg-input px-2 py-2 text-xs" />
                    <input type="number" min={1} value={gTargetVal} onChange={(e) => setGTargetVal(Number(e.target.value))} placeholder="Target" className="rpg-input px-2 py-2 text-xs" />
                    <input value={gUnit} onChange={(e) => setGUnit(e.target.value)} placeholder="Unit" className="rpg-input px-2 py-2 text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={gCat} onChange={(e) => setGCat(e.target.value as QuestCategory)} className="rpg-input px-2 py-2 text-xs">{QUEST_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
                    <input type="date" value={gTargetDate} onChange={(e) => setGTargetDate(e.target.value)} className="rpg-input px-2 py-2 text-xs" />
                  </div>
                  <div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button><button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-xs font-display font-bold text-white">Save Goal</button></div>
                </form>
              )}

              {modal === 'habit' && (
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!hName.trim()) return; addHabit({ name: hName, description: hDesc, icon: hIcon, category: 'Personal Development', frequency: hFreq, xpReward: hXp }); setHName(''); setHDesc(''); setModal(null); }}>
                  <div className="flex justify-between items-center"><h3 className="font-display text-base font-bold text-white">ADD HABIT</h3><button type="button" onClick={() => setModal(null)}><X className="w-4 h-4 text-slate-400" /></button></div>
                  <input required value={hName} onChange={(e) => setHName(e.target.value)} placeholder="Habit name *" className="rpg-input w-full px-3 py-2 text-xs" />
                  <input value={hDesc} onChange={(e) => setHDesc(e.target.value)} placeholder="Description" className="rpg-input w-full px-3 py-2 text-xs" />
                  <div className="grid grid-cols-7 gap-1.5">
                    {HABIT_ICON_KEYS.slice(0, 7).map((ik) => (
                      <button type="button" key={ik} onClick={() => setHIcon(ik)} className={`h-9 rounded-lg border flex items-center justify-center ${hIcon === ik ? 'bg-purple-600/35 border-cyan-400 text-cyan-300' : 'border-slate-800 text-slate-400'}`}><GameIcon name={ik} className="w-4 h-4" /></button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={hFreq} onChange={(e) => setHFreq(e.target.value as HabitFrequency)} className="rpg-input px-2 py-2 text-xs"><option value="daily">Daily</option><option value="weekdays">Weekdays</option><option value="weekends">Weekends</option></select>
                    <input type="number" min={5} max={100} value={hXp} onChange={(e) => setHXp(Number(e.target.value))} className="rpg-input px-2 py-2 text-xs" />
                  </div>
                  <div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button><button type="submit" className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-display font-bold">Save Habit</button></div>
                </form>
              )}

              {modal === 'loop' && (
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!lpTitle.trim()) return; const pid = addThoughtPattern({ title: lpTitle.trim(), description: lpDesc.trim(), category: lpCat, responseNotes: '' }); addThoughtLoopEpisode({ patternId: pid, title: lpTitle.trim(), description: lpDesc.trim(), category: lpCat, trigger: lpTrigger.trim() || 'Unspecified', intensity: lpInt, durationMinutes: Math.max(1, lpDur), repetitions: 1, recognized: true, redirected: lpRedir, redirectionAction: lpAction.trim(), notes: '', date: today }); setLpTitle(''); setLpDesc(''); setLpTrigger(''); setLpAction(''); setModal(null); }}>
                  <div className="flex justify-between items-center"><h3 className="font-display text-base font-bold text-white">LOG THOUGHT LOOP</h3><button type="button" onClick={() => setModal(null)}><X className="w-4 h-4 text-slate-400" /></button></div>
                  <input required value={lpTitle} onChange={(e) => setLpTitle(e.target.value)} placeholder="Thought title *" className="rpg-input w-full px-3 py-2 text-xs" />
                  <textarea rows={2} value={lpDesc} onChange={(e) => setLpDesc(e.target.value)} placeholder="What was I repeatedly thinking about?" className="rpg-input w-full px-3 py-2 text-xs resize-none" />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={lpCat} onChange={(e) => setLpCat(e.target.value as ThoughtLoopCategory)} className="rpg-input px-2 py-2 text-xs">{THOUGHT_LOOP_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
                    <input value={lpTrigger} onChange={(e) => setLpTrigger(e.target.value)} placeholder="Trigger" className="rpg-input px-2 py-2 text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-2 items-center">
                    <label className="text-[11px] font-gaming text-slate-300">Intensity: {lpInt}/10 <input type="range" min={1} max={10} value={lpInt} onChange={(e) => setLpInt(Number(e.target.value))} className="w-full accent-purple-500" /></label>
                    <input type="number" min={1} value={lpDur} onChange={(e) => setLpDur(Number(e.target.value))} placeholder="Mins" className="rpg-input px-2 py-2 text-xs" />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={lpRedir} onChange={(e) => setLpRedir(e.target.checked)} className="accent-emerald-400" /> Successfully redirected attention</label>
                  <input value={lpAction} onChange={(e) => setLpAction(e.target.value)} placeholder="Action taken to redirect" className="rpg-input w-full px-3 py-2 text-xs" />
                  <div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button><button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-xs font-display font-bold text-white">Save</button></div>
                </form>
              )}

              {modal === 'thought' && (
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!jContent.trim() && !jTitle.trim()) return; addJournalEntry({ title: jTitle, content: jContent, tags: jTags.split(',').map((t) => t.trim()).filter(Boolean) }); setJTitle(''); setJContent(''); setJTags(''); setModal(null); }}>
                  <div className="flex justify-between items-center"><h3 className="font-display text-base font-bold text-white">WRITE THOUGHT</h3><button type="button" onClick={() => setModal(null)}><X className="w-4 h-4 text-slate-400" /></button></div>
                  <input value={jTitle} onChange={(e) => setJTitle(e.target.value)} placeholder="Title" className="rpg-input w-full px-3 py-2 text-xs" />
                  <textarea required rows={6} value={jContent} onChange={(e) => setJContent(e.target.value)} placeholder="Write freely... (private)" className="rpg-input w-full px-3 py-2 text-xs resize-y" />
                  <input value={jTags} onChange={(e) => setJTags(e.target.value)} placeholder="Tags (comma separated)" className="rpg-input w-full px-3 py-2 text-xs" />
                  <div className="flex justify-end gap-2"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button><button type="submit" className="px-5 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-display font-bold">Save Thought</button></div>
                </form>
              )}

              {modal === 'discipline-checkin' && (
                <div className="space-y-4 text-center">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center"><Flame className="w-8 h-8 text-white" /></div>
                  <h3 className="font-display text-lg font-bold text-white">CONFIRM DAILY CHECK-IN</h3>
                  <p className="text-xs text-slate-300">Record today ({today}) as a successful day in your No-Fap Counter.</p>
                  <div className="flex justify-center gap-2">
                    <button onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button>
                    <button onClick={() => { checkInDiscipline(); setModal(null); }} className="px-6 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-display text-xs font-bold">CONFIRM (+20 XP)</button>
                  </div>
                </div>
              )}

              {modal === 'discipline-reset' && (
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-bold text-white">CONFIRM STREAK RESET</h3>
                  <p className="text-xs text-slate-300">Your longest streak ({discLongest}d) and complete history are preserved.</p>
                  <input value={resetNote} onChange={(e) => setResetNote(e.target.value)} placeholder="Optional note" className="rpg-input w-full px-3 py-2 text-xs" />
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button>
                    <button onClick={() => { resetDiscipline(resetNote); setResetNote(''); setModal(null); }} className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-display text-xs font-bold">RESET &amp; RESTART</button>
                  </div>
                </div>
              )}

              {modal === 'focus' && (
                <div className="space-y-4 text-center">
                  <div className="flex justify-between items-center"><h3 className="font-display text-base font-bold text-white">FOCUS SESSION</h3><button type="button" onClick={() => { setFocusRunning(false); setModal(null); }}><X className="w-4 h-4 text-slate-400" /></button></div>
                  <div className="font-display text-5xl font-black text-cyan-300 tabular-nums">{String(Math.floor(focusSecsLeft / 60)).padStart(2, '0')}:{String(focusSecsLeft % 60).padStart(2, '0')}</div>
                  <input value={focusLabel} onChange={(e) => setFocusLabel(e.target.value)} placeholder="What are you focusing on?" className="rpg-input w-full px-3 py-2 text-xs" />
                  <div className="flex justify-center gap-2">
                    {[15, 25, 45, 60].map((m) => (
                      <button key={m} onClick={() => { setFocusRunning(false); setFocusMins(m); setFocusSecsLeft(m * 60); }} className={`px-3 py-1 rounded-lg text-xs font-gaming border ${focusMins === m ? 'border-cyan-400 text-cyan-300' : 'border-slate-700 text-slate-400'}`}>{m}m</button>
                    ))}
                  </div>
                  <div className="flex justify-center gap-2">
                    <button onClick={() => setFocusRunning((r) => !r)} className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-display text-xs font-bold">{focusRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {focusRunning ? 'PAUSE' : 'START'}</button>
                    <button onClick={() => { setFocusRunning(false); setFocusSecsLeft(focusMins * 60); }} className="p-2.5 rounded-xl bg-slate-800 text-slate-300"><RotateCcw className="w-4 h-4" /></button>
                  </div>
                </div>
              )}

              {modal === 'categories' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center"><h3 className="font-display text-base font-bold text-white">CUSTOM CATEGORIES</h3><button onClick={() => setModal(null)}><X className="w-4 h-4 text-slate-400" /></button></div>
                  <div className="flex gap-2">
                    <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category" className="rpg-input flex-1 px-3 py-2 text-xs" />
                    <button onClick={() => { if (newCat.trim()) { addCustomCategory(newCat); setNewCat(''); } }} className="px-4 py-2 rounded-xl bg-purple-600 text-xs font-bold text-white">Add</button>
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {meta.customCategories.length === 0 ? <p className="text-xs text-slate-500 text-center py-4">No custom categories yet.</p> : meta.customCategories.map((c) => (
                      <div key={c} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800">
                        {renCat === c ? (
                          <div className="flex gap-1.5 flex-1">
                            <input value={renVal} onChange={(e) => setRenVal(e.target.value)} className="rpg-input flex-1 px-2 py-1 text-xs" />
                            <button onClick={() => { renameCustomCategory(c, renVal); setRenCat(null); }} className="px-2 py-1 rounded bg-cyan-500 text-slate-950 text-xs font-bold">OK</button>
                          </div>
                        ) : (
                          <>
                            <span className="text-xs text-white">{c}</span>
                            <div className="flex gap-1">
                              <button onClick={() => { setRenCat(c); setRenVal(c); }} className="p-1 text-slate-400 hover:text-cyan-300"><Edit3 className="w-3.5 h-3.5" /></button>
                              <button onClick={() => deleteCustomCategory(c)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
