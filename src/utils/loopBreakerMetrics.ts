import type {
  LoopBreakerState,
  ThoughtLoopCategory,
  ThoughtLoopEpisode,
} from '../types/game';
import { addDaysKey, daysBetweenKeys, getTodayKey } from './gameLogic';
import { getDateRangeKeys, getStartOfMonthKey, getStartOfWeekKey, getStartOfYearKey } from './metrics';

export const THOUGHT_LOOP_CATEGORIES: ThoughtLoopCategory[] = [
  'Future imagination',
  'Past events',
  'Academic worries',
  'Social situations',
  'Conversations',
  'Imaginary scenarios',
  'Fear and uncertainty',
  'Other',
];

export const EMPTY_LOOP_BREAKER: LoopBreakerState = {
  patterns: [],
  episodes: [],
  reviews: [],
  redirectionGoalPct: 70,
};

/**
 * Consecutive calendar days with a completed Awareness Review.
 * Never counts future days; distinct from "days without thoughts".
 */
export function calculateAwarenessStreak(
  state: LoopBreakerState,
  todayKey: string = getTodayKey()
): { current: number; longest: number; totalReviewed: number; totalTrackedDays: number; monthConsistencyPct: number } {
  const validDates = Array.from(
    new Set(state.reviews.map((r) => r.date).filter((d) => d <= todayKey))
  ).sort();
  const reviewSet = new Set(validDates);

  let longest = 0;
  let run = 0;
  for (let i = 0; i < validDates.length; i++) {
    if (i === 0 || daysBetweenKeys(validDates[i - 1], validDates[i]) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
  }

  let current = 0;
  let cursor = reviewSet.has(todayKey) ? todayKey : addDaysKey(todayKey, -1);
  if (reviewSet.has(cursor)) {
    while (reviewSet.has(cursor)) {
      current += 1;
      cursor = addDaysKey(cursor, -1);
    }
  }

  const allTrackedSet = new Set([
    ...validDates,
    ...state.episodes.map((e) => e.date).filter((d) => d <= todayKey),
  ]);

  const monthStart = getStartOfMonthKey(todayKey);
  const monthDays = getDateRangeKeys(monthStart, todayKey);
  const monthReviewed = monthDays.filter((d) => reviewSet.has(d)).length;
  const monthConsistencyPct =
    monthDays.length > 0 ? Math.round((monthReviewed / monthDays.length) * 100) : 0;

  return {
    current,
    longest,
    totalReviewed: validDates.length,
    totalTrackedDays: allTrackedSet.size,
    monthConsistencyPct,
  };
}

/**
 * Consecutive days meeting the user's configured redirectionGoalPct.
 * If 0 episodes occurred, requires explicit selfAssessedSuccess on that day's review.
 */
export function calculateRedirectionStreak(
  state: LoopBreakerState,
  todayKey: string = getTodayKey()
): { current: number; longest: number } {
  const goal = state.redirectionGoalPct || 70;
  const reviewByDate = new Map(state.reviews.map((r) => [r.date, r]));
  const epsByDate = new Map<string, ThoughtLoopEpisode[]>();
  for (const ep of state.episodes) {
    if (ep.date > todayKey) continue;
    const list = epsByDate.get(ep.date) || [];
    list.push(ep);
    epsByDate.set(ep.date, list);
  }

  const candidateDates = Array.from(
    new Set([...reviewByDate.keys(), ...epsByDate.keys()].filter((d) => d <= todayKey))
  ).sort();

  const isSuccessDay = (dateKey: string): boolean => {
    const eps = epsByDate.get(dateKey) || [];
    if (eps.length > 0) {
      const redir = eps.filter((e) => e.redirected).length;
      return (redir / eps.length) * 100 >= goal;
    }
    const rev = reviewByDate.get(dateKey);
    return Boolean(rev?.selfAssessedSuccess);
  };

  let longest = 0;
  let run = 0;
  let prevDate = '';
  for (const d of candidateDates) {
    if (isSuccessDay(d)) {
      if (prevDate && daysBetweenKeys(prevDate, d) === 1) {
        run += 1;
      } else {
        run = 1;
      }
      prevDate = d;
      if (run > longest) longest = run;
    } else {
      run = 0;
      prevDate = '';
    }
  }

  let current = 0;
  let cursor = isSuccessDay(todayKey) ? todayKey : addDaysKey(todayKey, -1);
  if (isSuccessDay(cursor)) {
    while (isSuccessDay(cursor)) {
      current += 1;
      cursor = addDaysKey(cursor, -1);
    }
  }

  return { current, longest };
}

export function getLoopStatsForRange(
  state: LoopBreakerState,
  startKey: string,
  endKey: string
) {
  const eps = state.episodes.filter((e) => e.date >= startKey && e.date <= endKey);
  const totalEpisodes = eps.length;
  const totalMinutes = eps.reduce((s, e) => s + (e.durationMinutes || 0), 0);
  const avgDuration = totalEpisodes > 0 ? Math.round(totalMinutes / totalEpisodes) : 0;
  const avgIntensity =
    totalEpisodes > 0
      ? Number((eps.reduce((s, e) => s + e.intensity, 0) / totalEpisodes).toFixed(1))
      : 0;
  const redirected = eps.filter((e) => e.redirected).length;
  const notRedirected = totalEpisodes - redirected;
  const redirectionPct =
    totalEpisodes > 0 ? Math.round((redirected / totalEpisodes) * 100) : null;

  const patternCounts: Record<string, number> = {};
  for (const e of eps) {
    patternCounts[e.patternId] = (patternCounts[e.patternId] || 0) + 1;
  }
  const uniquePatterns = Object.keys(patternCounts).length;
  const avgRepsPerPattern =
    uniquePatterns > 0
      ? Number((totalEpisodes / uniquePatterns).toFixed(1))
      : 0;

  let mostRepeatedPattern: { title: string; count: number } | null = null;
  for (const [pid, count] of Object.entries(patternCounts)) {
    if (!mostRepeatedPattern || count > mostRepeatedPattern.count) {
      const p = state.patterns.find((x) => x.id === pid);
      mostRepeatedPattern = { title: p?.title || 'Unknown Pattern', count };
    }
  }

  return {
    totalEpisodes,
    totalMinutes,
    avgDuration,
    avgIntensity,
    redirected,
    notRedirected,
    redirectionPct,
    uniquePatterns,
    avgRepsPerPattern,
    mostRepeatedPattern,
  };
}

export function getFrequencyChange(
  current: number,
  previous: number
): { pct: number | null; label: string } {
  if (previous === 0) {
    return {
      pct: null,
      label: current === 0 ? 'No recorded change' : 'New baseline',
    };
  }
  const diffPct = Math.round(((current - previous) / previous) * 100);
  if (diffPct < 0) return { pct: diffPct, label: `${Math.abs(diffPct)}% fewer recorded` };
  if (diffPct > 0) return { pct: diffPct, label: `${diffPct}% more recorded` };
  return { pct: 0, label: 'Unchanged' };
}

export function getPeriodBounds(period: 'daily' | 'weekly' | 'monthly' | 'yearly', todayKey: string = getTodayKey()) {
  if (period === 'daily') return { startKey: todayKey, endKey: todayKey };
  if (period === 'weekly') return { startKey: getStartOfWeekKey(todayKey), endKey: todayKey };
  if (period === 'monthly') return { startKey: getStartOfMonthKey(todayKey), endKey: todayKey };
  return { startKey: getStartOfYearKey(todayKey), endKey: todayKey };
}
