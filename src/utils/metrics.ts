import type {
  CustomLifeArea,
  GameState,
  Habit,
  LifeGoal,
  ScoreWeights,
} from '../types/game';
import {
  addDaysKey,
  daysBetweenKeys,
  formatLocalDateKey,
  getTodayKey,
  isHabitScheduledForDate,
  parseLocalDateKey,
} from './gameLogic';

export const DEFAULT_SCORE_WEIGHTS: ScoreWeights = {
  tasks: 30,
  habits: 30,
  goals: 20,
  focus: 10,
  discipline: 10,
};

export const DEFAULT_LIFE_AREAS: CustomLifeArea[] = [
  { id: 'area_academics', label: 'Academics', categories: ['Academics', 'Reading'], color: '#60a5fa' },
  { id: 'area_coding', label: 'Coding & DSA', categories: ['Coding', 'DSA'], color: '#22d3ee' },
  { id: 'area_fitness', label: 'Fitness', categories: ['Fitness'], color: '#10b981' },
  { id: 'area_discipline', label: 'Discipline', categories: ['Personal Development'], includeHabits: true, color: '#a855f7' },
  { id: 'area_personal', label: 'Personal Dev', categories: ['Personal Development', 'Reading', 'Other'], color: '#f59e0b' },
  { id: 'area_focus', label: 'Focus & Output', categories: ['Other'], includeFocus: true, color: '#38bdf8' },
  { id: 'area_projects', label: 'Projects', categories: ['Projects'], includeGoals: true, color: '#ec4899' },
];

export function clampPct(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function getDateRangeKeys(startKey: string, endKey: string): string[] {
  const keys: string[] = [];
  if (startKey > endKey) return keys;
  const total = Math.min(400, daysBetweenKeys(startKey, endKey) + 1);
  for (let i = 0; i < total; i++) {
    keys.push(addDaysKey(startKey, i));
  }
  return keys;
}

export function getStartOfWeekKey(dateKey: string = getTodayKey()): string {
  const d = parseLocalDateKey(dateKey);
  const diff = d.getDay(); // Sun = 0
  return addDaysKey(dateKey, -diff);
}

export function getStartOfMonthKey(dateKey: string = getTodayKey()): string {
  return `${dateKey.slice(0, 7)}-01`;
}

export function getStartOfYearKey(dateKey: string = getTodayKey()): string {
  return `${dateKey.slice(0, 4)}-01-01`;
}

/**
 * Habit scheduled instance stats over [startKey, endKey].
 * NEVER counts days before a habit's createdAt date.
 */
export function getHabitStatsForRange(
  habits: Habit[],
  startKey: string,
  endKey: string
): { completed: number; scheduled: number; pct: number | null } {
  if (habits.length === 0) return { completed: 0, scheduled: 0, pct: null };
  const keys = getDateRangeKeys(startKey, endKey);
  let completed = 0;
  let scheduled = 0;

  for (const h of habits) {
    const createdKey = h.createdAt ? h.createdAt.slice(0, 10) : startKey;
    const completedSet = new Set(h.completedDates);
    for (const k of keys) {
      if (k < createdKey) continue; // Do not count days before habit was created
      if (!isHabitScheduledForDate(h, k)) continue;
      scheduled += 1;
      if (completedSet.has(k)) {
        completed += 1;
      }
    }
  }

  return {
    completed,
    scheduled,
    pct: scheduled > 0 ? clampPct((completed / scheduled) * 100) : null,
  };
}

export function getSingleHabitStats(habit: Habit, todayKey: string = getTodayKey()) {
  const createdKey = habit.createdAt ? habit.createdAt.slice(0, 10) : todayKey;
  const overall = getHabitStatsForRange([habit], createdKey, todayKey);
  const weekly = getHabitStatsForRange([habit], addDaysKey(todayKey, -6), todayKey);
  const monthly = getHabitStatsForRange([habit], getStartOfMonthKey(todayKey), todayKey);

  return {
    overallPct: overall.pct ?? 0,
    weeklyPct: weekly.pct ?? 0,
    monthlyPct: monthly.pct ?? 0,
    scheduledOverall: overall.scheduled,
    completedOverall: overall.completed,
  };
}

/**
 * Task completion percentage for a range of deadlines.
 */
export function getTaskStatsForRange(
  state: GameState,
  startKey: string,
  endKey: string
): { completed: number; total: number; pending: number; overdue: number; pct: number | null } {
  const today = getTodayKey();
  const inRange = state.quests.filter((q) => {
    const key = q.deadline;
    return key >= startKey && key <= endKey;
  });
  const completed = inRange.filter((q) => q.status === 'completed').length;
  const pending = inRange.filter((q) => q.status === 'active').length;
  const overdue = inRange.filter(
    (q) => q.status === 'expired' || (q.status === 'active' && q.deadline < today)
  ).length;
  const total = inRange.length;

  return {
    completed,
    total,
    pending,
    overdue,
    pct: total > 0 ? clampPct((completed / total) * 100) : null,
  };
}

/**
 * Discipline historical consistency for a date range.
 * Only counts elapsed days on/after the earliest tracked date in the range.
 */
export function getDisciplineConsistencyForRange(
  state: GameState,
  startKey: string,
  endKey: string
): { successfulDays: number; elapsedDays: number; pct: number | null } {
  const today = getTodayKey();
  const safeEnd = endKey > today ? today : endKey;
  const earliestHistory =
    state.discipline.history.length > 0
      ? state.discipline.history
          .map((e) => e.date.slice(0, 10))
          .sort()[0]
      : state.discipline.startDate;
  const trackedStart =
    earliestHistory < state.discipline.startDate
      ? earliestHistory
      : state.discipline.startDate;
  const effectiveStart = startKey < trackedStart ? trackedStart : startKey;

  if (effectiveStart > safeEnd) {
    return { successfulDays: 0, elapsedDays: 0, pct: null };
  }

  const keys = getDateRangeKeys(effectiveStart, safeEnd);
  const checkInSet = new Set(state.discipline.checkInDates || []);
  const discStart = state.discipline.startDate;

  let successfulDays = 0;
  for (const k of keys) {
    // Count explicit check-in OR any day within the current active streak up to today
    if (checkInSet.has(k) || (k >= discStart && k < today)) {
      successfulDays += 1;
    } else if (k === today && state.discipline.lastCheckInDate === today) {
      successfulDays += 1;
    }
  }

  const elapsedDays = keys.length;
  return {
    successfulDays,
    elapsedDays,
    pct: elapsedDays > 0 ? clampPct((successfulDays / elapsedDays) * 100) : null,
  };
}

/**
 * Goal progress percentage: capped at 100% visually, preserves raw values.
 */
export function getGoalProgressPct(goal: LifeGoal): number {
  if (goal.targetValue <= 0) return goal.status === 'completed' ? 100 : 0;
  return clampPct((goal.currentValue / goal.targetValue) * 100);
}

export function getOverallGoalsStats(goals: LifeGoal[]): {
  completed: number;
  total: number;
  avgPct: number | null;
} {
  if (goals.length === 0) return { completed: 0, total: 0, avgPct: null };
  const completed = goals.filter((g) => g.status === 'completed' || g.currentValue >= g.targetValue).length;
  const avg = goals.reduce((sum, g) => sum + getGoalProgressPct(g), 0) / goals.length;
  return { completed, total: goals.length, avgPct: clampPct(avg) };
}

/**
 * Weighted overall productivity score — normalizes ONLY across components that have real data!
 */
export function computeWeightedScore(
  state: GameState,
  startKey: string,
  endKey: string
): {
  overallScore: number;
  breakdown: { key: keyof ScoreWeights; label: string; pct: number | null; weight: number; effectiveWeight: number }[];
} {
  const w = state.settings.scoreWeights ?? DEFAULT_SCORE_WEIGHTS;
  const tasks = getTaskStatsForRange(state, startKey, endKey);
  const habits = getHabitStatsForRange(state.habits, startKey, endKey);
  const goals = getOverallGoalsStats(state.goals);
  const disc = getDisciplineConsistencyForRange(state, startKey, endKey);

  const focusDays = Math.max(1, daysBetweenKeys(startKey, endKey) + 1);
  const focusMins = state.focusSessions
    .filter((s) => (s.mode === 'focus' || s.mode === 'custom') && s.date >= startKey && s.date <= endKey)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  // Target: 25 min/day benchmark when user has logged focus sessions at all
  const focusPct =
    state.focusSessions.length > 0
      ? clampPct((focusMins / (focusDays * 25)) * 100)
      : null;

  const rawItems: { key: keyof ScoreWeights; label: string; pct: number | null; weight: number }[] = [
    { key: 'tasks', label: 'Tasks & Quests', pct: tasks.pct, weight: w.tasks },
    { key: 'habits', label: 'Habit Consistency', pct: habits.pct, weight: w.habits },
    { key: 'goals', label: 'Life Goals', pct: goals.avgPct, weight: w.goals },
    { key: 'focus', label: 'Focus Time', pct: focusPct, weight: w.focus },
    { key: 'discipline', label: 'Discipline Consistency', pct: disc.pct, weight: w.discipline },
  ];

  const activeWeightSum = rawItems
    .filter((item) => item.pct !== null)
    .reduce((sum, item) => sum + item.weight, 0);

  let weightedTotal = 0;
  const breakdown = rawItems.map((item) => {
    const effectiveWeight =
      item.pct !== null && activeWeightSum > 0
        ? Math.round((item.weight / activeWeightSum) * 100)
        : 0;
    if (item.pct !== null && activeWeightSum > 0) {
      weightedTotal += item.pct * (item.weight / activeWeightSum);
    }
    return { ...item, effectiveWeight };
  });

  return {
    overallScore: activeWeightSum > 0 ? clampPct(weightedTotal) : 0,
    breakdown,
  };
}

/**
 * Per-life-area metrics for Dashboard & Life Control Centre.
 */
export interface LifeAreaMetric {
  id: string;
  label: string;
  color: string;
  currentPct: number;
  completed: number;
  pending: number;
  weeklyPct: number;
  monthlyPct: number;
  deltaVsPrevWeek: number;
  hasData: boolean;
}

export function computeLifeAreasMetrics(state: GameState): LifeAreaMetric[] {
  const today = getTodayKey();
  const weekStart = addDaysKey(today, -6);
  const prevWeekStart = addDaysKey(today, -13);
  const prevWeekEnd = addDaysKey(today, -7);
  const monthStart = getStartOfMonthKey(today);

  const areas = state.settings.lifeAreas ?? DEFAULT_LIFE_AREAS;

  return areas.map((area) => {
    const catSet = new Set(area.categories);
    const matchingQuests = state.quests.filter((q) => catSet.has(q.category));
    const matchingHabits = area.includeHabits
      ? state.habits
      : state.habits.filter((h) => catSet.has(h.category));
    const matchingGoals = area.includeGoals
      ? state.goals
      : state.goals.filter((g) => catSet.has(g.category));

    const qDone = matchingQuests.filter((q) => q.status === 'completed').length;
    const qPending = matchingQuests.filter((q) => q.status === 'active').length;

    const hOverall =
      matchingHabits.length > 0
        ? getHabitStatsForRange(matchingHabits, addDaysKey(today, -29), today)
        : { completed: 0, scheduled: 0, pct: null };
    const hWeek =
      matchingHabits.length > 0
        ? getHabitStatsForRange(matchingHabits, weekStart, today)
        : { completed: 0, scheduled: 0, pct: null };
    const hPrevWeek =
      matchingHabits.length > 0
        ? getHabitStatsForRange(matchingHabits, prevWeekStart, prevWeekEnd)
        : { completed: 0, scheduled: 0, pct: null };
    const hMonth =
      matchingHabits.length > 0
        ? getHabitStatsForRange(matchingHabits, monthStart, today)
        : { completed: 0, scheduled: 0, pct: null };

    const qWeek = matchingQuests.filter((q) => q.deadline >= weekStart && q.deadline <= today);
    const qWeekPct =
      qWeek.length > 0
        ? clampPct((qWeek.filter((q) => q.status === 'completed').length / qWeek.length) * 100)
        : null;
    const qPrevWeek = matchingQuests.filter(
      (q) => q.deadline >= prevWeekStart && q.deadline <= prevWeekEnd
    );
    const qPrevWeekPct =
      qPrevWeek.length > 0
        ? clampPct((qPrevWeek.filter((q) => q.status === 'completed').length / qPrevWeek.length) * 100)
        : null;
    const qMonth = matchingQuests.filter((q) => q.deadline >= monthStart && q.deadline <= today);
    const qMonthPct =
      qMonth.length > 0
        ? clampPct((qMonth.filter((q) => q.status === 'completed').length / qMonth.length) * 100)
        : null;

    const components: number[] = [];
    if (matchingQuests.length > 0) {
      components.push(clampPct((qDone / matchingQuests.length) * 100));
    }
    if (hOverall.pct !== null) components.push(hOverall.pct);
    if (matchingGoals.length > 0) {
      const gAvg = matchingGoals.reduce((s, g) => s + getGoalProgressPct(g), 0) / matchingGoals.length;
      components.push(clampPct(gAvg));
    }
    if (area.includeFocus) {
      const focusMins = state.focusSessions
        .filter((s) => (s.mode === 'focus' || s.mode === 'custom') && s.date >= weekStart)
        .reduce((s, f) => s + f.durationMinutes, 0);
      if (state.focusSessions.length > 0) {
        components.push(clampPct((focusMins / (7 * 25)) * 100));
      }
    }

    const weekComponents = [qWeekPct, hWeek.pct].filter((v): v is number => v !== null);
    const prevWeekComponents = [qPrevWeekPct, hPrevWeek.pct].filter((v): v is number => v !== null);
    const monthComponents = [qMonthPct, hMonth.pct].filter((v): v is number => v !== null);

    const avg = (arr: number[]) =>
      arr.length > 0 ? clampPct(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

    const currentPct = avg(components);
    const weeklyPct = weekComponents.length > 0 ? avg(weekComponents) : currentPct;
    const prevWeekPct = prevWeekComponents.length > 0 ? avg(prevWeekComponents) : weeklyPct;
    const monthlyPct = monthComponents.length > 0 ? avg(monthComponents) : currentPct;

    return {
      id: area.id,
      label: area.label,
      color: area.color,
      currentPct,
      completed: qDone + hWeek.completed,
      pending: qPending + Math.max(0, hWeek.scheduled - hWeek.completed),
      weeklyPct,
      monthlyPct,
      deltaVsPrevWeek: weeklyPct - prevWeekPct,
      hasData: components.length > 0,
    };
  });
}

/**
 * Automatic Weekly & Monthly Reports
 */
export function buildPeriodReport(
  state: GameState,
  period: 'weekly' | 'monthly'
) {
  const today = getTodayKey();
  const startKey = period === 'weekly' ? addDaysKey(today, -6) : getStartOfMonthKey(today);
  const prevLen = daysBetweenKeys(startKey, today) + 1;
  const prevEnd = addDaysKey(startKey, -1);
  const prevStart = addDaysKey(prevEnd, -(prevLen - 1));

  const tasks = getTaskStatsForRange(state, startKey, today);
  const habits = getHabitStatsForRange(state.habits, startKey, today);
  const disc = getDisciplineConsistencyForRange(state, startKey, today);
  const score = computeWeightedScore(state, startKey, today);
  const prevScore = computeWeightedScore(state, prevStart, prevEnd);

  const focusMinutes = state.focusSessions
    .filter((s) => (s.mode === 'focus' || s.mode === 'custom') && s.date >= startKey && s.date <= today)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const xpEarned = state.xpTransactions
    .filter((tx) => tx.date >= startKey && tx.date <= today)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const areaMetrics = computeLifeAreasMetrics(state).filter((a) => a.hasData);
  const sortedAreas = [...areaMetrics].sort((a, b) =>
    (period === 'weekly' ? b.weeklyPct - a.weeklyPct : b.monthlyPct - a.monthlyPct)
  );
  const bestArea = sortedAreas[0] ?? null;
  const weakestArea = sortedAreas[sortedAreas.length - 1] ?? null;

  const unlockedInPeriod = state.unlockedAchievements.filter(
    (u) => u.unlockedAt.slice(0, 10) >= startKey && u.unlockedAt.slice(0, 10) <= today
  ).length;

  return {
    period,
    startKey,
    endKey: today,
    tasksCompleted: tasks.completed,
    tasksTotal: tasks.total,
    taskPct: tasks.pct ?? 0,
    habitsCompleted: habits.completed,
    habitsScheduled: habits.scheduled,
    habitPct: habits.pct ?? 0,
    disciplinePct: disc.pct ?? 0,
    focusHours: Number((focusMinutes / 60).toFixed(1)),
    focusMinutes,
    xpEarned,
    overallScore: score.overallScore,
    deltaVsPrev: score.overallScore - prevScore.overallScore,
    bestArea,
    weakestArea,
    unlockedInPeriod,
  };
}

export function getMonthLabel(date: Date = new Date()): string {
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function formatShortDate(dateKey: string): string {
  return formatLocalDateKey(parseLocalDateKey(dateKey)).slice(5);
}

/**
 * Safe improvement percentage calculation.
 * Never returns Infinity or NaN when previous baseline is 0 or missing.
 */
export function calcImprovementPct(
  current: number | null,
  previous: number | null
): { pct: number | null; delta: number | null; label: string } {
  if (current === null || previous === null) {
    return { pct: null, delta: null, label: 'Insufficient data' };
  }
  const delta = Number((current - previous).toFixed(1));
  if (previous === 0) {
    return {
      pct: null,
      delta,
      label: current > 0 ? 'New baseline' : 'No change',
    };
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  return {
    pct,
    delta,
    label: `${pct > 0 ? '+' : ''}${pct}%`,
  };
}

/**
 * Daily Planner execution metrics (duration-based when available).
 */
export function getPlannerMetricsForDate(state: GameState, dateKey: string) {
  const tasks = (state.plannerTasks || []).filter((t) => t.plannedDate === dateKey);
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  const partial = tasks.filter((t) => t.status === 'partial').length;
  const missed = tasks.filter((t) => t.status === 'missed').length;
  const rescheduled = tasks.filter((t) => t.status === 'rescheduled').length;
  const pending = tasks.filter((t) => t.status === 'pending').length;

  const expectedMins = tasks.reduce((s, t) => s + (t.expectedDuration || 0), 0);
  const actualMins = tasks.reduce((s, t) => {
    if (t.status === 'completed') return s + (t.actualDuration > 0 ? t.actualDuration : t.expectedDuration || 0);
    if (t.status === 'partial') return s + (t.actualDuration || 0);
    return s;
  }, 0);

  const completionPct = total > 0 ? clampPct((completed / total) * 100) : null;
  const executionRatePct =
    expectedMins > 0
      ? clampPct((actualMins / expectedMins) * 100)
      : completionPct;

  return {
    total,
    completed,
    partial,
    missed,
    rescheduled,
    pending,
    expectedMins,
    actualMins,
    completionPct,
    executionRatePct,
  };
}

/**
 * Mind Space / Thought-Management metrics over [startKey, endKey].
 * Measures awareness & redirection — never treats having thoughts as failure.
 */
export function getThoughtMetricsForRange(
  state: GameState,
  startKey: string,
  endKey: string
) {
  const episodes = (state.overthinkingEpisodes || []).filter(
    (e) => e.date >= startKey && e.date <= endKey
  );
  const totalEpisodes = episodes.length;
  const redirected = episodes.filter((e) => e.redirected).length;
  const notRedirected = totalEpisodes - redirected;
  const totalMinutes = episodes.reduce((s, e) => s + (e.durationMinutes || 0), 0);
  const avgIntensity =
    totalEpisodes > 0
      ? Number((episodes.reduce((s, e) => s + e.intensity, 0) / totalEpisodes).toFixed(1))
      : 0;
  const redirectionPct =
    totalEpisodes > 0 ? clampPct((redirected / totalEpisodes) * 100) : null;

  // Trigger frequency
  const triggerCounts: Record<string, number> = {};
  for (const e of episodes) {
    const key = e.trigger.trim() || 'Unspecified';
    triggerCounts[key] = (triggerCounts[key] || 0) + 1;
  }
  const topTriggers = Object.entries(triggerCounts)
    .map(([trigger, count]) => ({ trigger, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Daily score also factors self-check-in recognition when logged
  const checkIns = (state.thoughtCheckIns || []).filter(
    (c) => c.date >= startKey && c.date <= endKey
  );
  const checkInRate =
    checkIns.length > 0
      ? (() => {
          const totalCaught = checkIns.reduce((s, c) => s + c.caughtCount, 0);
          const totalRedir = checkIns.reduce((s, c) => s + c.redirectedCount, 0);
          return totalCaught > 0 ? clampPct((totalRedir / totalCaught) * 100) : null;
        })()
      : null;

  const scorePct = redirectionPct ?? checkInRate;

  return {
    totalEpisodes,
    redirected,
    notRedirected,
    totalMinutes,
    avgIntensity,
    redirectionPct,
    scorePct,
    topTriggers,
  };
}

/**
 * Yearly 12-month performance overview for a given year.
 */
export function getYearlyAnalytics(state: GameState, year: number) {
  const today = getTodayKey();
  const months = Array.from({ length: 12 }, (_, idx) => {
    const mStr = String(idx + 1).padStart(2, '0');
    const start = `${year}-${mStr}-01`;
    const lastDay = new Date(year, idx + 1, 0).getDate();
    const rawEnd = `${year}-${mStr}-${String(lastDay).padStart(2, '0')}`;
    const isFuture = start > today;
    const end = rawEnd > today ? today : rawEnd;

    const label = new Date(year, idx, 1).toLocaleDateString(undefined, { month: 'short' });
    if (isFuture) {
      return { month: label, score: 0, habitPct: 0, tasksDone: 0, focusHours: 0, xp: 0, hasData: false };
    }

    const sc = computeWeightedScore(state, start, end);
    const hStats = getHabitStatsForRange(state.habits, start, end);
    const tStats = getTaskStatsForRange(state, start, end);
    const focusMins = state.focusSessions
      .filter((s) => (s.mode === 'focus' || s.mode === 'custom') && s.date >= start && s.date <= end)
      .reduce((s, f) => s + f.durationMinutes, 0);
    const xp = state.xpTransactions
      .filter((tx) => tx.date >= start && tx.date <= end)
      .reduce((s, tx) => s + tx.amount, 0);

    return {
      month: label,
      score: sc.overallScore,
      habitPct: hStats.pct ?? 0,
      tasksDone: tStats.completed,
      focusHours: Number((focusMins / 60).toFixed(1)),
      xp,
      hasData: tStats.total > 0 || hStats.scheduled > 0 || focusMins > 0 || xp > 0,
    };
  });

  const activeMonths = months.filter((m) => m.hasData);
  const bestMonth = activeMonths.reduce(
    (best, cur) => (!best || cur.score > best.score ? cur : best),
    null as (typeof months)[number] | null
  );
  const mostConsistentMonth = activeMonths.reduce(
    (best, cur) => (!best || cur.habitPct > best.habitPct ? cur : best),
    null as (typeof months)[number] | null
  );

  const productiveDays = new Set(
    state.xpTransactions
      .filter((tx) => tx.date.startsWith(String(year)) && tx.amount > 0)
      .map((tx) => tx.date)
  ).size;

  const avgDailyProductivity =
    activeMonths.length > 0
      ? clampPct(activeMonths.reduce((s, m) => s + m.score, 0) / activeMonths.length)
      : 0;

  return {
    year,
    months,
    totalTasksCompleted: months.reduce((s, m) => s + m.tasksDone, 0),
    totalFocusHours: Number(months.reduce((s, m) => s + m.focusHours, 0).toFixed(1)),
    totalXP: months.reduce((s, m) => s + m.xp, 0),
    productiveDays,
    avgDailyProductivity,
    bestMonth,
    mostConsistentMonth,
  };
}
