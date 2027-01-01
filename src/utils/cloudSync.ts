import type { GameState } from '../types/game';
import { supabase } from '../lib/supabase';

export type SyncStatus = 'local' | 'synced' | 'syncing' | 'offline' | 'error';

const PENDING_QUEUE_KEY = 'lifequest_pending_sync_v1';

export function hasPendingSync(): boolean {
  try {
    return localStorage.getItem(PENDING_QUEUE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setPendingSyncFlag(pending: boolean) {
  try {
    if (pending) localStorage.setItem(PENDING_QUEUE_KEY, 'true');
    else localStorage.removeItem(PENDING_QUEUE_KEY);
  } catch {
    // Ignore storage quota errors
  }
}

function mergeById<T extends { id: string }>(localArr: T[] = [], cloudArr: T[] = []): T[] {
  const map = new Map<string, T>();
  for (const item of cloudArr) map.set(item.id, item);
  for (const item of localArr) {
    if (!map.has(item.id)) map.set(item.id, item);
  }
  return Array.from(map.values());
}

function mergeByDate<T extends { date: string; savedAt?: string }>(
  localArr: T[] = [],
  cloudArr: T[] = []
): T[] {
  const map = new Map<string, T>();
  for (const item of cloudArr) map.set(item.date, item);
  for (const item of localArr) {
    const existing = map.get(item.date);
    if (!existing) map.set(item.date, item);
    else if ((item.savedAt || '') > (existing.savedAt || '')) map.set(item.date, item);
  }
  return Array.from(map.values()).sort((a, b) => (a.date < b.date ? 1 : -1));
}

/**
 * Safely merges local and cloud states WITHOUT losing data or duplicating XP!
 */
export function mergeGameStates(local: GameState, cloud: GameState): GameState {
  // Deduplicate XP transactions by (source + sourceId) so XP is NEVER awarded twice
  const txMap = new Map<string, GameState['xpTransactions'][number]>();
  for (const tx of [...cloud.xpTransactions, ...local.xpTransactions]) {
    const key = `${tx.source}:${tx.sourceId}`;
    if (!txMap.has(key)) txMap.set(key, tx);
  }
  const mergedXP = Array.from(txMap.values()).sort((a, b) =>
    a.timestamp < b.timestamp ? 1 : -1
  );
  const recomputedTotalXP = mergedXP.reduce((sum, tx) => sum + tx.amount, 0);

  // Merge habits preserving union of completedDates
  const habitMap = new Map<string, GameState['habits'][number]>();
  for (const h of cloud.habits) habitMap.set(h.id, h);
  for (const h of local.habits) {
    const existing = habitMap.get(h.id);
    if (!existing) {
      habitMap.set(h.id, h);
    } else {
      const dates = Array.from(
        new Set([...existing.completedDates, ...h.completedDates])
      ).sort();
      habitMap.set(h.id, {
        ...existing,
        completedDates: dates,
        totalCompletions: dates.length,
        longestStreak: Math.max(existing.longestStreak, h.longestStreak),
      });
    }
  }

  // Merge discipline safely (preserve union of history/resets, respect latest startDate on reset)
  const resetDates = Array.from(
    new Set([
      ...(cloud.discipline.resetDates || []),
      ...(local.discipline.resetDates || []),
    ])
  ).sort();
  const resetSet = new Set(resetDates);
  const checkInDates = Array.from(
    new Set([
      ...(cloud.discipline.checkInDates || []),
      ...(local.discipline.checkInDates || []),
    ])
  )
    .filter((d) => !resetSet.has(d))
    .sort();
  const milestonesUnlocked = Array.from(
    new Set([
      ...cloud.discipline.milestonesUnlocked,
      ...local.discipline.milestonesUnlocked,
    ])
  ).sort((a, b) => a - b);
  const mergedStartDate =
    local.discipline.startDate > cloud.discipline.startDate
      ? local.discipline.startDate
      : cloud.discipline.startDate;
  const mergedHistory = mergeById(local.discipline.history, cloud.discipline.history).sort(
    (a, b) => (a.date < b.date ? 1 : -1)
  );

  const cloudLb = cloud.loopBreaker ?? { patterns: [], episodes: [], reviews: [], redirectionGoalPct: 70 };
  const localLb = local.loopBreaker ?? { patterns: [], episodes: [], reviews: [], redirectionGoalPct: 70 };

  return {
    ...cloud,
    version: Math.max(cloud.version, local.version, 9),
    profile: {
      ...cloud.profile,
      totalXP: Math.max(cloud.profile.totalXP, local.profile.totalXP, recomputedTotalXP),
      longestStreak: Math.max(cloud.profile.longestStreak, local.profile.longestStreak),
    },
    quests: mergeById(local.quests, cloud.quests),
    habits: Array.from(habitMap.values()),
    goals: mergeById(local.goals, cloud.goals),
    plannerTasks: mergeById(local.plannerTasks, cloud.plannerTasks),
    moneyPlans: mergeById(local.moneyPlans, cloud.moneyPlans),
    motivationQuotes: mergeById(local.motivationQuotes, cloud.motivationQuotes),
    featuredQuoteId: cloud.featuredQuoteId || local.featuredQuoteId,
    reflections: mergeByDate(local.reflections, cloud.reflections),
    journalEntries: mergeById(local.journalEntries, cloud.journalEntries),
    overthinkingEpisodes: mergeById(local.overthinkingEpisodes, cloud.overthinkingEpisodes),
    thoughtCheckIns: mergeByDate(local.thoughtCheckIns, cloud.thoughtCheckIns),
    loopBreaker: {
      patterns: mergeById(localLb.patterns, cloudLb.patterns),
      episodes: mergeById(localLb.episodes, cloudLb.episodes),
      reviews: mergeByDate(localLb.reviews, cloudLb.reviews),
      redirectionGoalPct: cloudLb.redirectionGoalPct ?? localLb.redirectionGoalPct ?? 70,
    },
    discipline: {
      ...cloud.discipline,
      startDate: mergedStartDate,
      lastCheckInDate: checkInDates[checkInDates.length - 1],
      longestStreak: Math.max(cloud.discipline.longestStreak, local.discipline.longestStreak),
      totalSuccessfulDays: checkInDates.length,
      totalResets: resetDates.length,
      checkInDates,
      resetDates,
      milestonesUnlocked,
      history: mergedHistory,
    },
    bosses: mergeById(local.bosses, cloud.bosses),
    focusSessions: mergeById(local.focusSessions, cloud.focusSessions),
    xpTransactions: mergedXP,
    unlockedAchievements: Array.from(
      new Map(
        [...cloud.unlockedAchievements, ...local.unlockedAchievements].map((a) => [a.id, a])
      ).values()
    ),
    myLifeMeta: {
      customCategories: Array.from(
        new Set([
          ...(cloud.myLifeMeta?.customCategories || []),
          ...(local.myLifeMeta?.customCategories || []),
        ])
      ),
      currency: cloud.myLifeMeta?.currency || local.myLifeMeta?.currency || 'INR',
    },
  };
}

export async function fetchCloudState(userId: string): Promise<{
  state: GameState | null;
  updatedAt: string | null;
  error?: string;
}> {
  if (!supabase) return { state: null, updatedAt: null };
  const { data, error } = await supabase
    .from('lifequest_user_state')
    .select('state_json, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) return { state: null, updatedAt: null, error: error.message };
  if (!data || !data.state_json) return { state: null, updatedAt: null };
  return { state: data.state_json as GameState, updatedAt: data.updated_at };
}

export async function pushCloudState(
  userId: string,
  state: GameState
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase
    .from('lifequest_user_state')
    .upsert(
      {
        user_id: userId,
        state_json: state,
        schema_version: 9,
      },
      { onConflict: 'user_id' }
    )
    .select('updated_at')
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, updatedAt: data?.updated_at };
}
