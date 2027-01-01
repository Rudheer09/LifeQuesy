import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createEmptyState } from '../data/seed';
import type {
  AwarenessReview,
  BossBattle,
  BossDifficulty,
  DailyReflection,
  FocusModeType,
  FuturePlan,
  GameSettings,
  GameState,
  Habit,
  HabitFrequency,
  JournalEntry,
  LevelInfo,
  LifeGoal,
  MoneyPlan,
  MotivationQuote,
  MyLifeMeta,
  OverthinkingEpisode,
  PlannerTask,
  PlayerProfile,
  Quest,
  QuestCategory,
  QuestDifficulty,
  QuestPriority,
  ScoreWeights,
  ThoughtCheckIn,
  ThoughtLoopEpisode,
  ThoughtPattern,
  ToastItem,
  XPTransaction,
} from '../types/game';
import { EMPTY_LOOP_BREAKER } from '../utils/loopBreakerMetrics';
import { DEFAULT_LIFE_AREAS, DEFAULT_SCORE_WEIGHTS } from '../utils/metrics';
import { supabase } from '../lib/supabase';
import {
  fetchCloudState,
  hasPendingSync,
  mergeGameStates,
  pushCloudState,
  setPendingSyncFlag,
  type SyncStatus,
} from '../utils/cloudSync';
import { useAuth } from './AuthContext';
import {
  ACHIEVEMENT_DEFINITIONS,
  calculateHabitStreaks,
  createId,
  DAILY_LOGIN_REWARDS,
  daysBetweenKeys,
  DIFFICULTY_XP,
  DISCIPLINE_MILESTONES,
  evaluateAchievementProgress,
  getDisciplineStreakDays,
  getLevelInfo,
  getTodayKey,
  simplePinHash,
} from '../utils/gameLogic';
import { soundFX } from '../utils/sound';

const STORAGE_KEY = 'lifequest_state_v1';

interface LevelUpEvent {
  newLevel: number;
  rankName: string;
  totalXP: number;
}

interface BossVictoryEvent {
  bossName: string;
  trophyTitle: string;
  xpReward: number;
}

interface GameContextValue {
  syncStatus: SyncStatus;
  syncError: string | null;
  retryCloudSync: () => void;
  state: GameState;
  levelInfo: LevelInfo;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  levelUpEvent: LevelUpEvent | null;
  dismissLevelUp: () => void;
  bossVictoryEvent: BossVictoryEvent | null;
  dismissBossVictory: () => void;
  showDailyLoginModal: boolean;
  setShowDailyLoginModal: (show: boolean) => void;
  canClaimDailyReward: boolean;
  claimDailyReward: () => void;

  // Quests
  addQuest: (data: {
    title: string;
    description: string;
    difficulty: QuestDifficulty;
    priority?: QuestPriority;
    category: QuestCategory;
    deadline: string;
    estimatedMinutes?: number;
    actualMinutes?: number;
    linkedBossId?: string;
    linkedGoalId?: string;
  }) => void;
  updateQuest: (id: string, patch: Partial<Omit<Quest, 'id' | 'createdAt'>>) => void;
  deleteQuest: (id: string) => void;
  completeQuest: (id: string) => void;
  restoreExpiredQuest: (id: string) => void;
  rescheduleQuest: (id: string, newDeadline: string) => void;

  // Life Goals
  addGoal: (data: {
    title: string;
    description: string;
    category: QuestCategory;
    startDate: string;
    deadline: string;
    targetValue: number;
    currentValue: number;
    unit: string;
    linkedBossId?: string;
    milestones: string[];
  }) => void;
  updateGoal: (id: string, patch: Partial<Omit<LifeGoal, 'id' | 'createdAt'>>) => void;
  deleteGoal: (id: string) => void;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => void;
  updateScoreWeights: (weights: ScoreWeights) => void;

  // Daily Planner (v3)
  addPlannerTask: (task: Omit<PlannerTask, 'id' | 'createdAt' | 'xpReward'>) => void;
  updatePlannerTask: (id: string, patch: Partial<Omit<PlannerTask, 'id' | 'createdAt'>>) => void;
  deletePlannerTask: (id: string) => void;

  // Reflections (v3)
  saveReflection: (reflection: Omit<DailyReflection, 'savedAt'>) => void;

  // Mind Space (v3)
  addJournalEntry: (entry: { title: string; content: string; tags: string[]; isDraft?: boolean }) => void;
  updateJournalEntry: (id: string, patch: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>) => void;
  deleteJournalEntry: (id: string) => void;
  addOverthinkingEpisode: (ep: Omit<OverthinkingEpisode, 'id' | 'timestamp'>) => void;
  deleteOverthinkingEpisode: (id: string) => void;
  saveThoughtCheckIn: (checkIn: Omit<ThoughtCheckIn, 'savedAt'>) => void;

  // Loop Breaker (Private Module)
  addThoughtPattern: (data: Omit<ThoughtPattern, 'id' | 'createdAt'>) => string;
  updateThoughtPattern: (id: string, patch: Partial<Omit<ThoughtPattern, 'id' | 'createdAt'>>) => void;
  deleteThoughtPattern: (id: string) => void;
  addThoughtLoopEpisode: (data: Omit<ThoughtLoopEpisode, 'id' | 'timestamp'>) => void;
  updateThoughtLoopEpisode: (id: string, patch: Partial<Omit<ThoughtLoopEpisode, 'id' | 'timestamp'>>) => void;
  deleteThoughtLoopEpisode: (id: string) => void;
  saveAwarenessReview: (review: Omit<AwarenessReview, 'savedAt'>) => void;
  updateLoopBreakerGoal: (goalPct: number) => void;

  // MY LIFE v5: Future Plans, Money Plans, Categories, Currency
  duplicatePlannerTask: (id: string) => void;
  addFuturePlan: (data: Omit<FuturePlan, 'id' | 'createdAt'>) => void;
  updateFuturePlan: (id: string, patch: Partial<Omit<FuturePlan, 'id' | 'createdAt'>>) => void;
  deleteFuturePlan: (id: string) => void;
  addMoneyPlan: (data: Omit<MoneyPlan, 'id' | 'createdAt'>) => void;
  updateMoneyPlan: (id: string, patch: Partial<Omit<MoneyPlan, 'id' | 'createdAt'>>) => void;
  deleteMoneyPlan: (id: string) => void;
  addCustomCategory: (name: string) => void;
  renameCustomCategory: (oldName: string, newName: string) => void;
  deleteCustomCategory: (name: string) => void;
  setCurrency: (currency: MyLifeMeta['currency']) => void;

  // Motivation Quotes (v7)
  addMotivationQuote: (data: { text: string; author?: string; category?: string; notes?: string }) => void;
  updateMotivationQuote: (id: string, patch: Partial<Omit<MotivationQuote, 'id' | 'createdAt'>>) => void;
  deleteMotivationQuote: (id: string) => void;
  toggleFavoriteQuote: (id: string) => void;
  setFeaturedQuote: (id: string | undefined) => void;

  // Habits
  addHabit: (data: {
    name: string;
    description: string;
    icon: string;
    category: QuestCategory;
    frequency: HabitFrequency;
    xpReward: number;
  }) => void;
  updateHabit: (id: string, patch: Partial<Omit<Habit, 'id' | 'createdAt'>>) => void;
  deleteHabit: (id: string) => void;
  toggleHabitDate: (id: string, dateKey?: string) => void;

  // Discipline
  checkInDiscipline: () => void;
  resetDiscipline: (note?: string) => void;
  setDisciplineStartDate: (dateKey: string) => void;
  setDisciplinePin: (pin: string | null) => void;
  verifyDisciplinePin: (pin: string) => boolean;

  // Boss Battles
  addBoss: (data: {
    name: string;
    description: string;
    difficulty: BossDifficulty;
    deadline: string;
    xpReward: number;
    trophyTitle: string;
    milestones: { title: string; damage: number }[];
  }) => void;
  deleteBoss: (id: string) => void;
  toggleBossMilestone: (bossId: string, milestoneId: string) => void;

  // Focus
  logFocusSession: (mode: FocusModeType, durationMinutes: number, label: string) => void;

  // Profile & Settings
  updateProfile: (patch: Partial<PlayerProfile>) => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  exportData: (includeSensitive?: boolean) => string;
  importData: (json: string) => { ok: boolean; error?: string };
  clearDemoData: () => void;
  resetAllData: () => void;
  removeSeededDemoOnly: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function loadInitialState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GameState;
      if (parsed && parsed.profile && Array.isArray(parsed.quests) && Array.isArray(parsed.habits)) {
        // Refresh expired status & daily login streak safely on load
        const today = getTodayKey();
        const quests = parsed.quests.map((q) => {
          if (q.status === 'active' && q.deadline < today) {
            return { ...q, status: 'expired' as const };
          }
          return q;
        });

        let { currentStreak, longestStreak, loginStreakDay, lastActiveDate } = parsed.profile;
        if (lastActiveDate && lastActiveDate !== today) {
          const gap = daysBetweenKeys(lastActiveDate, today);
          if (gap === 1) {
            currentStreak += 1;
            loginStreakDay = loginStreakDay >= 7 ? 1 : loginStreakDay + 1;
          } else if (gap > 1) {
            currentStreak = 1;
            loginStreakDay = 1;
          }
          longestStreak = Math.max(longestStreak, currentStreak);
          lastActiveDate = today;
        }

        // Recalculate habit streaks relative to today
        const habits = parsed.habits.map((h) => {
          const s = calculateHabitStreaks(h.completedDates || [], today);
          return {
            ...h,
            currentStreak: s.currentStreak,
            longestStreak: Math.max(h.longestStreak || 0, s.longestStreak),
          };
        });

        return {
          ...parsed,
          version: 8,
          quests,
          habits,
          goals: Array.isArray(parsed.goals) ? parsed.goals : [],
          plannerTasks: Array.isArray(parsed.plannerTasks) ? parsed.plannerTasks : [],
          moneyPlans: Array.isArray(parsed.moneyPlans) ? parsed.moneyPlans : [],
          motivationQuotes: Array.isArray(parsed.motivationQuotes) ? parsed.motivationQuotes : [],
          featuredQuoteId: parsed.featuredQuoteId,
          myLifeMeta: parsed.myLifeMeta ?? { customCategories: [], currency: 'INR' },
          reflections: Array.isArray(parsed.reflections) ? parsed.reflections : [],
          journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : [],
          overthinkingEpisodes: Array.isArray(parsed.overthinkingEpisodes) ? parsed.overthinkingEpisodes : [],
          thoughtCheckIns: Array.isArray(parsed.thoughtCheckIns) ? parsed.thoughtCheckIns : [],
          loopBreaker: parsed.loopBreaker
            ? {
                patterns: Array.isArray(parsed.loopBreaker.patterns) ? parsed.loopBreaker.patterns : [],
                episodes: Array.isArray(parsed.loopBreaker.episodes) ? parsed.loopBreaker.episodes : [],
                reviews: Array.isArray(parsed.loopBreaker.reviews) ? parsed.loopBreaker.reviews : [],
                redirectionGoalPct:
                  typeof parsed.loopBreaker.redirectionGoalPct === 'number'
                    ? parsed.loopBreaker.redirectionGoalPct
                    : 70,
              }
            : EMPTY_LOOP_BREAKER,
          discipline: {
            ...parsed.discipline,
            totalResets:
              typeof parsed.discipline?.totalResets === 'number'
                ? parsed.discipline.totalResets
                : (parsed.discipline?.history || []).filter((h) => h.action === 'reset').length,
            checkInDates: Array.isArray(parsed.discipline?.checkInDates)
              ? parsed.discipline.checkInDates
              : parsed.discipline?.lastCheckInDate
              ? [parsed.discipline.lastCheckInDate]
              : [],
            resetDates: Array.isArray(parsed.discipline?.resetDates)
              ? parsed.discipline.resetDates
              : (parsed.discipline?.history || [])
                  .filter((h) => h.action === 'reset')
                  .map((h) => h.date.slice(0, 10)),
          },
          settings: {
            ...parsed.settings,
            lifeAreas: parsed.settings?.lifeAreas ?? DEFAULT_LIFE_AREAS,
            scoreWeights: parsed.settings?.scoreWeights ?? DEFAULT_SCORE_WEIGHTS,
          },
          profile: {
            ...parsed.profile,
            currentStreak,
            longestStreak,
            loginStreakDay,
            lastActiveDate: today,
          },
        };
      }
    }
  } catch {
    // Fallback to clean empty workspace if localStorage is corrupted
  }
  return createEmptyState();
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isConfigured } = useAuth();
  const [state, setState] = useState<GameState>(loadInitialState);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(isConfigured ? 'offline' : 'local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [levelUpEvent, setLevelUpEvent] = useState<LevelUpEvent | null>(null);
  const [bossVictoryEvent, setBossVictoryEvent] = useState<BossVictoryEvent | null>(null);
  const [showDailyLoginModal, setShowDailyLoginModal] = useState(false);

  const initialModalChecked = useRef(false);
  const skipNextCloudPush = useRef(false);
  const cloudHydratedForUser = useRef<string | null>(null);
  const pushTimer = useRef<number | null>(null);
  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  const today = getTodayKey();
  const canClaimDailyReward = state.profile.lastDailyRewardDate !== today;

  // Always cache locally for offline resilience
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota or unavailable
    }
  }, [state]);

  const hasMeaningfulData = (s: GameState) =>
    s.quests.length > 0 ||
    s.habits.length > 0 ||
    s.goals.length > 0 ||
    (s.plannerTasks || []).length > 0 ||
    (s.moneyPlans || []).length > 0 ||
    (s.motivationQuotes || []).length > 0 ||
    (s.journalEntries || []).length > 0 ||
    (s.discipline.checkInDates || []).length > 0 ||
    (s.discipline.resetDates || []).length > 0 ||
    s.xpTransactions.length > 0;

  // Pull & safely merge cloud state when user logs in (never lets empty local overwrite cloud)
  const syncNow = useCallback(async () => {
    if (!user || !supabase) {
      setSyncStatus(isConfigured ? 'offline' : 'local');
      return;
    }
    if (!navigator.onLine) {
      setSyncStatus('offline');
      setPendingSyncFlag(true);
      return;
    }
    setSyncStatus('syncing');
    setSyncError(null);
    const fetched = await fetchCloudState(user.id);
    if (fetched.error) {
      setSyncError(fetched.error);
      setSyncStatus('error');
      return;
    }

    const currentLocal = stateRef.current;

    if (fetched.state) {
      const merged = hasMeaningfulData(currentLocal)
        ? mergeGameStates(currentLocal, fetched.state)
        : fetched.state;
      skipNextCloudPush.current = true;
      setState(merged);
      cloudHydratedForUser.current = user.id;
      if (hasMeaningfulData(currentLocal)) {
        const pushed = await pushCloudState(user.id, merged);
        if (pushed.ok) {
          setPendingSyncFlag(false);
          setSyncError(null);
          setSyncStatus('synced');
        } else {
          setPendingSyncFlag(true);
          setSyncError(pushed.error || 'Sync failed');
          setSyncStatus('error');
        }
      } else {
        setPendingSyncFlag(false);
        setSyncError(null);
        setSyncStatus('synced');
      }
    } else {
      cloudHydratedForUser.current = user.id;
      const pushed = await pushCloudState(user.id, currentLocal);
      if (pushed.ok) {
        setPendingSyncFlag(false);
        setSyncError(null);
        setSyncStatus('synced');
      } else {
        setPendingSyncFlag(true);
        setSyncError(pushed.error || 'Sync failed');
        setSyncStatus('error');
      }
    }
  }, [user, isConfigured]);

  useEffect(() => {
    if (!user || !supabase) {
      cloudHydratedForUser.current = null;
      setSyncStatus(isConfigured ? 'offline' : 'local');
      return;
    }
    if (cloudHydratedForUser.current !== user.id) {
      void syncNow();
    }
  }, [user, isConfigured, syncNow]);

  // Debounced cloud push on local edits
  useEffect(() => {
    if (!user || !supabase || cloudHydratedForUser.current !== user.id) return;
    if (skipNextCloudPush.current) {
      skipNextCloudPush.current = false;
      return;
    }
    if (!navigator.onLine) {
      setPendingSyncFlag(true);
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('syncing');
    if (pushTimer.current) window.clearTimeout(pushTimer.current);
    pushTimer.current = window.setTimeout(async () => {
      const res = await pushCloudState(user.id, state);
      if (res.ok) {
        setPendingSyncFlag(false);
        setSyncError(null);
        setSyncStatus('synced');
      } else {
        setPendingSyncFlag(true);
        setSyncError(res.error || 'Sync failed');
        setSyncStatus('error');
      }
    }, 650);
    return () => {
      if (pushTimer.current) window.clearTimeout(pushTimer.current);
    };
  }, [state, user]);

  // Realtime cross-device subscription
  useEffect(() => {
    if (!user || !supabase) return;
    const channel = supabase
      .channel(`lifequest_sync_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'lifequest_user_state',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const nextRow = payload.new as { state_json?: GameState } | undefined;
          if (!nextRow?.state_json) return;
          skipNextCloudPush.current = true;
          setState((prev) => mergeGameStates(prev, nextRow.state_json!));
          setSyncStatus('synced');
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [user]);

  // Flush offline pending changes when reconnecting
  useEffect(() => {
    const onOnline = () => {
      if (user && hasPendingSync()) void syncNow();
    };
    const onOffline = () => {
      if (user) setSyncStatus('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user, syncNow]);

  // Show daily welcome modal once per day on first visit
  useEffect(() => {
    if (!initialModalChecked.current) {
      initialModalChecked.current = true;
      if (state.profile.lastDailyRewardDate !== today) {
        const timer = setTimeout(() => setShowDailyLoginModal(true), 600);
        return () => clearTimeout(timer);
      }
    }
  }, [state.profile.lastDailyRewardDate, today]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  // Helper to apply XP + check level-up + evaluate achievements
  const applyXPAndEvaluate = useCallback(
    (
      prev: GameState,
      amount: number,
      source: XPTransaction['source'],
      sourceId: string,
      description: string,
      dedupeByDate = false
    ): {
      next: GameState;
      awarded: number;
      leveledUp?: LevelUpEvent;
      newlyUnlocked: string[];
    } => {
      const dateKey = getTodayKey();
      const duplicate = prev.xpTransactions.some(
        (tx) =>
          tx.source === source &&
          tx.sourceId === sourceId &&
          (!dedupeByDate || tx.date === dateKey)
      );

      let working = prev;
      let awarded = 0;

      if (amount > 0 && !duplicate) {
        const tx: XPTransaction = {
          id: createId('tx'),
          amount,
          source,
          sourceId,
          description,
          timestamp: new Date().toISOString(),
          date: dateKey,
        };
        awarded = amount;
        working = {
          ...prev,
          profile: {
            ...prev.profile,
            totalXP: prev.profile.totalXP + amount,
          },
          xpTransactions: [tx, ...prev.xpTransactions],
        };
      }

      // Check achievements
      const alreadyIds = new Set(working.unlockedAchievements.map((u) => u.id));
      const newlyUnlocked: string[] = [];
      let bonusXP = 0;
      const newUnlocks = [...working.unlockedAchievements];
      const bonusTxs: XPTransaction[] = [];

      for (const def of ACHIEVEMENT_DEFINITIONS) {
        if (alreadyIds.has(def.id)) continue;
        const { met } = evaluateAchievementProgress(working, def.id);
        if (met) {
          newlyUnlocked.push(def.title);
          newUnlocks.push({ id: def.id, unlockedAt: new Date().toISOString() });
          bonusXP += def.xpBonus;
          bonusTxs.push({
            id: createId('tx_ach'),
            amount: def.xpBonus,
            source: 'achievement',
            sourceId: def.id,
            description: `Achievement unlocked: ${def.title}`,
            timestamp: new Date().toISOString(),
            date: dateKey,
          });
        }
      }

      if (newlyUnlocked.length > 0) {
        working = {
          ...working,
          unlockedAchievements: newUnlocks,
          profile: {
            ...working.profile,
            totalXP: working.profile.totalXP + bonusXP,
          },
          xpTransactions: [...bonusTxs, ...working.xpTransactions],
        };
      }

      const oldLevel = getLevelInfo(prev.profile.totalXP);
      const newLevel = getLevelInfo(working.profile.totalXP);
      const leveledUp =
        newLevel.level > oldLevel.level
          ? {
              newLevel: newLevel.level,
              rankName: newLevel.rank.name,
              totalXP: working.profile.totalXP,
            }
          : undefined;

      return { next: working, awarded: awarded + bonusXP, leveledUp, newlyUnlocked };
    },
    []
  );

  const notifyAfterMutation = useCallback(
    (
      soundEnabled: boolean,
      leveledUp?: LevelUpEvent,
      newlyUnlocked: string[] = []
    ) => {
      if (newlyUnlocked.length > 0) {
        soundFX.achievement(soundEnabled);
        newlyUnlocked.forEach((title) => {
          pushToast({
            type: 'achievement',
            title: 'ACHIEVEMENT UNLOCKED!',
            subtitle: title,
          });
        });
      }
      if (leveledUp) {
        setTimeout(() => {
          soundFX.levelUp(soundEnabled);
          setLevelUpEvent(leveledUp);
        }, 320);
      }
    },
    [pushToast]
  );

  // -------------------- DAILY REWARD --------------------
  const claimDailyReward = useCallback(() => {
    const dateKey = getTodayKey();
    setState((prev) => {
      if (prev.profile.lastDailyRewardDate === dateKey) return prev;
      const dayIdx = Math.max(0, Math.min(6, (prev.profile.loginStreakDay || 1) - 1));
      const rewardXP = DAILY_LOGIN_REWARDS[dayIdx];
      const updated: GameState = {
        ...prev,
        profile: {
          ...prev.profile,
          lastDailyRewardDate: dateKey,
        },
      };
      const result = applyXPAndEvaluate(
        updated,
        rewardXP,
        'daily',
        `day_${dateKey}`,
        `Daily Login Reward (Day ${dayIdx + 1})`,
        true
      );
      soundFX.rewardClaim(prev.settings.soundEnabled);
      pushToast({
        type: 'xp',
        title: `DAY ${dayIdx + 1} REWARD CLAIMED`,
        subtitle: 'Consistency builds legends.',
        xpAmount: result.awarded,
      });
      notifyAfterMutation(prev.settings.soundEnabled, result.leveledUp, result.newlyUnlocked);
      return result.next;
    });
    setShowDailyLoginModal(false);
  }, [applyXPAndEvaluate, notifyAfterMutation, pushToast]);

  // -------------------- QUESTS --------------------
  const addQuest: GameContextValue['addQuest'] = useCallback(
    (data) => {
      const xpReward = DIFFICULTY_XP[data.difficulty];
      const newQuest: Quest = {
        id: createId('q'),
        title: data.title.trim(),
        description: data.description.trim(),
        difficulty: data.difficulty,
        priority: data.priority || 'Medium',
        xpReward,
        category: data.category,
        deadline: data.deadline || getTodayKey(),
        status: 'active',
        estimatedMinutes: data.estimatedMinutes || undefined,
        actualMinutes: data.actualMinutes || undefined,
        createdAt: new Date().toISOString(),
        linkedBossId: data.linkedBossId || undefined,
        linkedGoalId: data.linkedGoalId || undefined,
      };
      setState((prev) => ({
        ...prev,
        quests: [newQuest, ...prev.quests],
      }));
      pushToast({
        type: 'info',
        title: 'NEW QUEST ACCEPTED',
        subtitle: `${newQuest.title} (+${xpReward} XP)`,
      });
    },
    [pushToast]
  );

  const rescheduleQuest = useCallback(
    (id: string, newDeadline: string) => {
      const todayKey = getTodayKey();
      setState((prev) => ({
        ...prev,
        quests: prev.quests.map((q) =>
          q.id === id
            ? {
                ...q,
                deadline: newDeadline,
                status: q.status === 'expired' && newDeadline >= todayKey ? 'active' : q.status,
              }
            : q
        ),
      }));
      pushToast({
        type: 'info',
        title: 'QUEST RESCHEDULED',
        subtitle: `New deadline: ${newDeadline}`,
      });
    },
    [pushToast]
  );

  // -------------------- LIFE GOALS --------------------
  const addGoal: GameContextValue['addGoal'] = useCallback(
    (data) => {
      const newGoal: LifeGoal = {
        id: createId('goal'),
        title: data.title.trim(),
        description: data.description.trim(),
        category: data.category,
        startDate: data.startDate || getTodayKey(),
        deadline: data.deadline || getTodayKey(),
        targetValue: Math.max(1, data.targetValue || 1),
        currentValue: Math.max(0, data.currentValue || 0),
        unit: data.unit.trim() || 'units',
        linkedBossId: data.linkedBossId || undefined,
        status: data.currentValue >= data.targetValue ? 'completed' : 'active',
        createdAt: new Date().toISOString(),
        milestones: data.milestones
          .filter((m) => m.trim())
          .map((title) => ({ id: createId('gm'), title: title.trim(), completed: false })),
      };
      setState((prev) => ({ ...prev, goals: [newGoal, ...prev.goals] }));
      pushToast({
        type: 'info',
        title: 'LIFE GOAL CREATED',
        subtitle: newGoal.title,
      });
    },
    [pushToast]
  );

  const updateGoal: GameContextValue['updateGoal'] = useCallback(
    (id, patch) => {
      setState((prev) => {
        const goal = prev.goals.find((g) => g.id === id);
        if (!goal) return prev;
        const nextCurrent = patch.currentValue ?? goal.currentValue;
        const nextTarget = patch.targetValue ?? goal.targetValue;
        const nowDone = nextCurrent >= nextTarget && goal.status !== 'completed';
        const working: GameState = {
          ...prev,
          goals: prev.goals.map((g) =>
            g.id === id
              ? {
                  ...g,
                  ...patch,
                  status: nextCurrent >= nextTarget ? 'completed' : patch.status ?? 'active',
                  completedAt:
                    nextCurrent >= nextTarget
                      ? g.completedAt || new Date().toISOString()
                      : undefined,
                }
              : g
          ),
        };
        if (!nowDone) return working;
        const res = applyXPAndEvaluate(
          working,
          120,
          'goal',
          goal.id,
          `Goal achieved: ${goal.title}`
        );
        soundFX.achievement(prev.settings.soundEnabled);
        pushToast({
          type: 'achievement',
          title: 'LIFE GOAL ACHIEVED!',
          subtitle: goal.title,
          xpAmount: 120,
        });
        notifyAfterMutation(prev.settings.soundEnabled, res.leveledUp, res.newlyUnlocked);
        return res.next;
      });
    },
    [applyXPAndEvaluate, notifyAfterMutation, pushToast]
  );

  const deleteGoal = useCallback((id: string) => {
    setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }));
  }, []);

  const toggleGoalMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                milestones: g.milestones.map((m) =>
                  m.id === milestoneId
                    ? {
                        ...m,
                        completed: !m.completed,
                        completedAt: !m.completed ? new Date().toISOString() : undefined,
                      }
                    : m
                ),
              }
            : g
        ),
      }));
    },
    []
  );

  const updateScoreWeights = useCallback((weights: ScoreWeights) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        scoreWeights: weights,
      },
    }));
  }, []);

  const updateQuest: GameContextValue['updateQuest'] = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      quests: prev.quests.map((q) => {
        if (q.id !== id) return q;
        const nextDifficulty = patch.difficulty ?? q.difficulty;
        return {
          ...q,
          ...patch,
          xpReward: DIFFICULTY_XP[nextDifficulty],
        };
      }),
    }));
  }, []);

  const deleteQuest = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      quests: prev.quests.filter((q) => q.id !== id),
    }));
  }, []);

  const completeQuest = useCallback(
    (id: string) => {
      setState((prev) => {
        const quest = prev.quests.find((q) => q.id === id);
        if (!quest || quest.status === 'completed') return prev;
        const working: GameState = {
          ...prev,
          quests: prev.quests.map((q) =>
            q.id === id
              ? { ...q, status: 'completed', completedAt: new Date().toISOString() }
              : q
          ),
        };
        const result = applyXPAndEvaluate(
          working,
          quest.xpReward,
          'quest',
          quest.id,
          `Quest completed: ${quest.title}`
        );
        soundFX.questComplete(prev.settings.soundEnabled);
        pushToast({
          type: 'quest',
          title: 'QUEST COMPLETED!',
          subtitle: quest.title,
          xpAmount: quest.xpReward,
        });
        notifyAfterMutation(prev.settings.soundEnabled, result.leveledUp, result.newlyUnlocked);
        return result.next;
      });
    },
    [applyXPAndEvaluate, notifyAfterMutation, pushToast]
  );

  const restoreExpiredQuest = useCallback(
    (id: string) => {
      const todayKey = getTodayKey();
      setState((prev) => ({
        ...prev,
        quests: prev.quests.map((q) =>
          q.id === id ? { ...q, status: 'active', deadline: todayKey } : q
        ),
      }));
      pushToast({
        type: 'info',
        title: 'QUEST RE-ACTIVATED',
        subtitle: 'Deadline moved to today. You got this!',
      });
    },
    [pushToast]
  );

  // -------------------- HABITS --------------------
  const addHabit: GameContextValue['addHabit'] = useCallback(
    (data) => {
      const newHabit: Habit = {
        id: createId('hab'),
        name: data.name.trim(),
        description: data.description.trim(),
        icon: data.icon,
        category: data.category,
        frequency: data.frequency,
        xpReward: Math.max(5, Math.min(100, data.xpReward)),
        currentStreak: 0,
        longestStreak: 0,
        totalCompletions: 0,
        completedDates: [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        habits: [newHabit, ...prev.habits],
      }));
      pushToast({
        type: 'info',
        title: 'HABIT CREATED',
        subtitle: `${newHabit.name} (+${newHabit.xpReward} XP/day)`,
      });
    },
    [pushToast]
  );

  const updateHabit: GameContextValue['updateHabit'] = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    }));
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
  }, []);

  const toggleHabitDate = useCallback(
    (id: string, dateKey: string = getTodayKey()) => {
      setState((prev) => {
        const habit = prev.habits.find((h) => h.id === id);
        if (!habit) return prev;
        const alreadyDone = habit.completedDates.includes(dateKey);
        const nextDates = alreadyDone
          ? habit.completedDates.filter((d) => d !== dateKey)
          : [...habit.completedDates, dateKey].sort();
        const streaks = calculateHabitStreaks(nextDates, getTodayKey());

        const working: GameState = {
          ...prev,
          habits: prev.habits.map((h) =>
            h.id === id
              ? {
                  ...h,
                  completedDates: nextDates,
                  totalCompletions: nextDates.length,
                  currentStreak: streaks.currentStreak,
                  longestStreak: Math.max(h.longestStreak, streaks.longestStreak),
                }
              : h
          ),
        };

        if (alreadyDone) {
          return working;
        }

        const result = applyXPAndEvaluate(
          working,
          habit.xpReward,
          'habit',
          `${habit.id}_${dateKey}`,
          `Habit completed: ${habit.name}`
        );

        soundFX.habitCheck(prev.settings.soundEnabled);
        if (result.awarded > 0) {
          pushToast({
            type: 'habit',
            title: streaks.currentStreak >= 3 ? `${streaks.currentStreak}-DAY STREAK!` : 'HABIT COMPLETE',
            subtitle: habit.name,
            xpAmount: habit.xpReward,
          });
        }
        notifyAfterMutation(prev.settings.soundEnabled, result.leveledUp, result.newlyUnlocked);
        return result.next;
      });
    },
    [applyXPAndEvaluate, notifyAfterMutation, pushToast]
  );

  // -------------------- DISCIPLINE --------------------
  const checkInDiscipline = useCallback(() => {
    const dateKey = getTodayKey();
    setState((prev) => {
      const existingCheckIns = prev.discipline.checkInDates || [];
      const existingResets = prev.discipline.resetDates || [];
      // Prevent duplicate check-ins on the same local date
      if (existingCheckIns.includes(dateKey)) return prev;

      // If today was previously reset, clear today's reset marker only when explicitly checking in
      const nextResets = existingResets.filter((d) => d !== dateKey);
      const checkInDates = Array.from(new Set([...existingCheckIns, dateKey])).sort();
      const days = getDisciplineStreakDays(prev.discipline.startDate, dateKey, nextResets, checkInDates);
      const nextLongest = Math.max(prev.discipline.longestStreak, days);
      const unlocked = new Set(prev.discipline.milestonesUnlocked);
      const newEvents = [...prev.discipline.history];
      let milestoneBonus = 0;

      for (const m of DISCIPLINE_MILESTONES) {
        if (days >= m && !unlocked.has(m)) {
          unlocked.add(m);
          milestoneBonus += m >= 30 ? 100 : m >= 7 ? 35 : 15;
          newEvents.unshift({
            id: createId('dh'),
            date: new Date().toISOString(),
            action: 'milestone',
            milestoneDays: m,
            note: `${m}-day discipline milestone achieved.`,
          });
        }
      }

      const working: GameState = {
        ...prev,
        discipline: {
          ...prev.discipline,
          longestStreak: nextLongest,
          totalSuccessfulDays: checkInDates.length,
          totalResets: nextResets.length,
          checkInDates,
          resetDates: nextResets,
          lastCheckInDate: dateKey,
          milestonesUnlocked: Array.from(unlocked).sort((a, b) => a - b),
          history: newEvents,
        },
      };

      const xpGain = 20 + milestoneBonus;
      const result = applyXPAndEvaluate(
        working,
        xpGain,
        'discipline',
        `disc_${dateKey}`,
        milestoneBonus > 0
          ? `Discipline check-in + milestone bonus`
          : `Discipline daily check-in`,
        true
      );
      soundFX.habitCheck(prev.settings.soundEnabled);
      pushToast({
        type: 'xp',
        title: 'DISCIPLINE CHECK-IN COMPLETE',
        subtitle: `Day ${days} strong. Keep building self-mastery.`,
        xpAmount: xpGain,
      });
      notifyAfterMutation(prev.settings.soundEnabled, result.leveledUp, result.newlyUnlocked);
      return result.next;
    });
  }, [applyXPAndEvaluate, notifyAfterMutation, pushToast]);

  const resetDiscipline = useCallback(
    (note?: string) => {
      const dateKey = getTodayKey();
      setState((prev) => {
        const existingResets = prev.discipline.resetDates || [];
        const existingCheckIns = prev.discipline.checkInDates || [];
        const alreadyResetToday = existingResets.includes(dateKey);
        const previousStreak = getDisciplineStreakDays(
          prev.discipline.startDate,
          dateKey,
          existingResets
        );
        // Remove today from checkInDates so the calendar immediately shows Reset
        const nextCheckIns = existingCheckIns.filter((d) => d !== dateKey);
        const nextResets = Array.from(new Set([...existingResets, dateKey])).sort();
        const nextHistory = alreadyResetToday
          ? prev.discipline.history
          : [
              {
                id: createId('dh'),
                date: new Date().toISOString(),
                action: 'reset' as const,
                previousStreak,
                note: note?.trim() || 'Fresh restart initiated. Every comeback makes you stronger.',
              },
              ...prev.discipline.history,
            ];

        return {
          ...prev,
          discipline: {
            ...prev.discipline,
            startDate: dateKey,
            lastCheckInDate: nextCheckIns[nextCheckIns.length - 1],
            totalSuccessfulDays: nextCheckIns.length,
            totalResets: nextResets.length,
            checkInDates: nextCheckIns,
            resetDates: nextResets,
            longestStreak: Math.max(prev.discipline.longestStreak, previousStreak),
            history: nextHistory,
          },
        };
      });
      pushToast({
        type: 'info',
        title: 'STREAK RESET RECORDED',
        subtitle: 'Longest streak and history preserved. Today is Day 0.',
      });
    },
    [pushToast]
  );

  const setDisciplineStartDate = useCallback((dateKey: string) => {
    setState((prev) => ({
      ...prev,
      discipline: {
        ...prev.discipline,
        startDate: dateKey,
      },
    }));
  }, []);

  const setDisciplinePin = useCallback(
    (pin: string | null) => {
      setState((prev) => ({
        ...prev,
        discipline: {
          ...prev.discipline,
          pinEnabled: Boolean(pin),
          pinHash: pin ? simplePinHash(pin) : undefined,
        },
      }));
      pushToast({
        type: 'info',
        title: pin ? 'PRIVACY PIN ENABLED' : 'PRIVACY PIN REMOVED',
        subtitle: pin ? 'Discipline Mode is now locked behind your PIN.' : 'PIN protection disabled.',
      });
    },
    [pushToast]
  );

  const verifyDisciplinePin = useCallback(
    (pin: string) => {
      if (!state.discipline.pinEnabled || !state.discipline.pinHash) return true;
      return simplePinHash(pin) === state.discipline.pinHash;
    },
    [state.discipline.pinEnabled, state.discipline.pinHash]
  );

  // -------------------- BOSS BATTLES --------------------
  const addBoss: GameContextValue['addBoss'] = useCallback(
    (data) => {
      const cleanMilestones = data.milestones
        .filter((m) => m.title.trim())
        .map((m) => ({
          id: createId('bm'),
          title: m.title.trim(),
          completed: false,
          damage: Math.max(10, m.damage || 100),
        }));
      const maxHp = cleanMilestones.reduce((s, m) => s + m.damage, 0) || 100;
      const newBoss: BossBattle = {
        id: createId('boss'),
        name: data.name.trim().toUpperCase(),
        description: data.description.trim(),
        difficulty: data.difficulty,
        deadline: data.deadline,
        maxHp,
        currentHp: maxHp,
        xpReward: Math.max(50, data.xpReward),
        trophyTitle: data.trophyTitle.trim() || `${data.name.trim()} Conqueror`,
        milestones: cleanMilestones,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        bosses: [newBoss, ...prev.bosses],
      }));
      pushToast({
        type: 'warning',
        title: 'NEW BOSS APPEARED!',
        subtitle: `${newBoss.name} — ${maxHp} HP`,
      });
    },
    [pushToast]
  );

  const deleteBoss = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      bosses: prev.bosses.filter((b) => b.id !== id),
    }));
  }, []);

  const toggleBossMilestone = useCallback(
    (bossId: string, milestoneId: string) => {
      setState((prev) => {
        const boss = prev.bosses.find((b) => b.id === bossId);
        if (!boss) return prev;
        const ms = boss.milestones.find((m) => m.id === milestoneId);
        if (!ms) return prev;
        const willComplete = !ms.completed;

        const nextMilestones = boss.milestones.map((m) =>
          m.id === milestoneId
            ? {
                ...m,
                completed: willComplete,
                completedAt: willComplete ? new Date().toISOString() : undefined,
              }
            : m
        );
        const damageDone = nextMilestones
          .filter((m) => m.completed)
          .reduce((sum, m) => sum + m.damage, 0);
        const nextHp = Math.max(0, boss.maxHp - damageDone);
        const nowDefeated = nextHp === 0 && boss.status !== 'defeated';

        const working: GameState = {
          ...prev,
          bosses: prev.bosses.map((b) =>
            b.id === bossId
              ? {
                  ...b,
                  milestones: nextMilestones,
                  currentHp: nextHp,
                  status: nextHp === 0 ? 'defeated' : 'active',
                  defeatedAt: nextHp === 0 ? b.defeatedAt || new Date().toISOString() : undefined,
                }
              : b
          ),
        };

        if (!willComplete) return working;

        if (nowDefeated) {
          const result = applyXPAndEvaluate(
            working,
            boss.xpReward,
            'boss',
            boss.id,
            `BOSS DEFEATED: ${boss.name}`
          );
          soundFX.bossVictory(prev.settings.soundEnabled);
          setBossVictoryEvent({
            bossName: boss.name,
            trophyTitle: boss.trophyTitle,
            xpReward: boss.xpReward,
          });
          notifyAfterMutation(prev.settings.soundEnabled, result.leveledUp, result.newlyUnlocked);
          return result.next;
        }

        // Milestone hit XP
        const hitXP = Math.max(15, Math.round(ms.damage * 0.2));
        const result = applyXPAndEvaluate(
          working,
          hitXP,
          'boss',
          `${boss.id}_${milestoneId}`,
          `Boss milestone hit: ${ms.title}`
        );
        soundFX.bossHit(prev.settings.soundEnabled);
        pushToast({
          type: 'quest',
          title: `-${ms.damage} HP CRITICAL HIT!`,
          subtitle: ms.title,
          xpAmount: hitXP,
        });
        notifyAfterMutation(prev.settings.soundEnabled, result.leveledUp, result.newlyUnlocked);
        return result.next;
      });
    },
    [applyXPAndEvaluate, notifyAfterMutation, pushToast]
  );

  // -------------------- FOCUS MODE --------------------
  const logFocusSession = useCallback(
    (mode: FocusModeType, durationMinutes: number, label: string) => {
      const xpEarned =
        mode === 'focus' || mode === 'custom'
          ? Math.max(10, durationMinutes)
          : 5;
      const sessionId = createId('fs');
      const dateKey = getTodayKey();
      setState((prev) => {
        const working: GameState = {
          ...prev,
          focusSessions: [
            {
              id: sessionId,
              mode,
              durationMinutes,
              completedAt: new Date().toISOString(),
              date: dateKey,
              xpEarned,
              label: label.trim() || (mode === 'focus' ? 'Deep Focus Block' : 'Recovery Break'),
            },
            ...prev.focusSessions,
          ],
        };
        const result = applyXPAndEvaluate(
          working,
          xpEarned,
          'focus',
          sessionId,
          `Focus session (${durationMinutes}m): ${label.trim() || mode}`
        );
        soundFX.timerComplete(prev.settings.soundEnabled);
        pushToast({
          type: 'xp',
          title: mode === 'focus' || mode === 'custom' ? 'FOCUS SESSION COMPLETE!' : 'BREAK COMPLETE',
          subtitle: `${durationMinutes} min session logged`,
          xpAmount: xpEarned,
        });
        notifyAfterMutation(prev.settings.soundEnabled, result.leveledUp, result.newlyUnlocked);
        return result.next;
      });
    },
    [applyXPAndEvaluate, notifyAfterMutation, pushToast]
  );

  // -------------------- PROFILE & SETTINGS --------------------
  const updateProfile = useCallback((patch: Partial<PlayerProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  // -------------------- v3: DAILY PLANNER --------------------
  const addPlannerTask: GameContextValue['addPlannerTask'] = useCallback(
    (data) => {
      const task: PlannerTask = {
        ...data,
        id: createId('pt'),
        xpReward: DIFFICULTY_XP[data.difficulty],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        plannerTasks: [task, ...(prev.plannerTasks || [])],
      }));
      pushToast({
        type: 'info',
        title: 'ACTIVITY PLANNED',
        subtitle: `${task.title} (${task.expectedDuration}m)`,
      });
    },
    [pushToast]
  );

  const updatePlannerTask: GameContextValue['updatePlannerTask'] = useCallback(
    (id, patch) => {
      setState((prev) => {
        const list = prev.plannerTasks || [];
        const existing = list.find((t) => t.id === id);
        if (!existing) return prev;
        const nextList = list.map((t) =>
          t.id === id
            ? {
                ...t,
                ...patch,
                xpReward: patch.difficulty ? DIFFICULTY_XP[patch.difficulty] : t.xpReward,
                updatedAt: new Date().toISOString(),
              }
            : t
        );
        const working: GameState = { ...prev, plannerTasks: nextList };
        if (patch.status === 'completed' && existing.status !== 'completed') {
          const res = applyXPAndEvaluate(
            working,
            existing.xpReward,
            'quest',
            `planner_${id}`,
            `Planned task completed: ${existing.title}`
          );
          soundFX.questComplete(prev.settings.soundEnabled);
          pushToast({
            type: 'quest',
            title: 'TASK COMPLETED!',
            subtitle: existing.title,
            xpAmount: existing.xpReward,
          });
          notifyAfterMutation(prev.settings.soundEnabled, res.leveledUp, res.newlyUnlocked);
          return res.next;
        }
        return working;
      });
    },
    [applyXPAndEvaluate, notifyAfterMutation, pushToast]
  );

  const deletePlannerTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      plannerTasks: (prev.plannerTasks || []).filter((t) => t.id !== id),
    }));
  }, []);

  // -------------------- v3: DAILY REFLECTION --------------------
  const saveReflection: GameContextValue['saveReflection'] = useCallback(
    (reflection) => {
      const record: DailyReflection = {
        ...reflection,
        savedAt: new Date().toISOString(),
      };
      setState((prev) => {
        const others = (prev.reflections || []).filter((r) => r.date !== reflection.date);
        const working: GameState = {
          ...prev,
          reflections: [record, ...others].sort((a, b) => (a.date < b.date ? 1 : -1)),
        };
        const res = applyXPAndEvaluate(
          working,
          20,
          'daily',
          `reflect_${reflection.date}`,
          `Daily Reflection saved (${reflection.date})`
        );
        pushToast({
          type: 'xp',
          title: 'REFLECTION SAVED',
          subtitle: `${reflection.date} logged permanently.`,
          xpAmount: res.awarded > 0 ? 20 : undefined,
        });
        notifyAfterMutation(prev.settings.soundEnabled, res.leveledUp, res.newlyUnlocked);
        return res.next;
      });
    },
    [applyXPAndEvaluate, notifyAfterMutation, pushToast]
  );

  // -------------------- v3: MIND SPACE --------------------
  const addJournalEntry: GameContextValue['addJournalEntry'] = useCallback(
    (entry) => {
      const nowIso = new Date().toISOString();
      const record: JournalEntry = {
        id: createId('jr'),
        title: entry.title.trim() || 'Untitled Thought',
        content: entry.content,
        tags: entry.tags,
        isDraft: entry.isDraft,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => ({
        ...prev,
        journalEntries: [record, ...(prev.journalEntries || [])],
      }));
      pushToast({
        type: 'info',
        title: entry.isDraft ? 'DRAFT SAVED' : 'THOUGHT SAVED',
        subtitle: record.title,
      });
    },
    [pushToast]
  );

  const updateJournalEntry: GameContextValue['updateJournalEntry'] = useCallback(
    (id, patch) => {
      setState((prev) => ({
        ...prev,
        journalEntries: (prev.journalEntries || []).map((e) =>
          e.id === id ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e
        ),
      }));
    },
    []
  );

  const deleteJournalEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      journalEntries: (prev.journalEntries || []).filter((e) => e.id !== id),
    }));
  }, []);

  const addOverthinkingEpisode: GameContextValue['addOverthinkingEpisode'] = useCallback(
    (ep) => {
      const record: OverthinkingEpisode = {
        ...ep,
        id: createId('ot'),
        timestamp: new Date().toISOString(),
      };
      setState((prev) => {
        const working: GameState = {
          ...prev,
          overthinkingEpisodes: [record, ...(prev.overthinkingEpisodes || [])],
        };
        if (!record.redirected) {
          pushToast({
            type: 'info',
            title: 'EPISODE LOGGED',
            subtitle: 'Awareness is the first step to clarity.',
          });
          return working;
        }
        const res = applyXPAndEvaluate(
          working,
          15,
          'discipline',
          record.id,
          'Thought awareness & redirection logged'
        );
        pushToast({
          type: 'xp',
          title: 'ATTENTION REDIRECTED',
          subtitle: 'You chose awareness over autopilot.',
          xpAmount: 15,
        });
        notifyAfterMutation(prev.settings.soundEnabled, res.leveledUp, res.newlyUnlocked);
        return res.next;
      });
    },
    [applyXPAndEvaluate, notifyAfterMutation, pushToast]
  );

  const deleteOverthinkingEpisode = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      overthinkingEpisodes: (prev.overthinkingEpisodes || []).filter((e) => e.id !== id),
    }));
  }, []);

  const saveThoughtCheckIn: GameContextValue['saveThoughtCheckIn'] = useCallback(
    (checkIn) => {
      const record: ThoughtCheckIn = { ...checkIn, savedAt: new Date().toISOString() };
      setState((prev) => {
        const others = (prev.thoughtCheckIns || []).filter((c) => c.date !== checkIn.date);
        return {
          ...prev,
          thoughtCheckIns: [record, ...others].sort((a, b) => (a.date < b.date ? 1 : -1)),
        };
      });
      pushToast({
        type: 'info',
        title: 'THOUGHT CHECK-IN SAVED',
        subtitle: `${checkIn.date} self-assessment updated.`,
      });
    },
    [pushToast]
  );

  // -------------------- LOOP BREAKER (Private Module) --------------------
  const addThoughtPattern: GameContextValue['addThoughtPattern'] = useCallback(
    (data) => {
      const id = createId('tp');
      const pattern: ThoughtPattern = {
        ...data,
        id,
        title: data.title.trim(),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => {
        const lb = prev.loopBreaker ?? EMPTY_LOOP_BREAKER;
        return {
          ...prev,
          loopBreaker: { ...lb, patterns: [pattern, ...lb.patterns] },
        };
      });
      pushToast({
        type: 'info',
        title: 'THOUGHT PATTERN CREATED',
        subtitle: pattern.title,
      });
      return id;
    },
    [pushToast]
  );

  const updateThoughtPattern: GameContextValue['updateThoughtPattern'] = useCallback((id, patch) => {
    setState((prev) => {
      const lb = prev.loopBreaker ?? EMPTY_LOOP_BREAKER;
      return {
        ...prev,
        loopBreaker: {
          ...lb,
          patterns: lb.patterns.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        },
      };
    });
  }, []);

  const deleteThoughtPattern = useCallback((id: string) => {
    setState((prev) => {
      const lb = prev.loopBreaker ?? EMPTY_LOOP_BREAKER;
      return {
        ...prev,
        loopBreaker: {
          ...lb,
          patterns: lb.patterns.filter((p) => p.id !== id),
        },
      };
    });
  }, []);

  const addThoughtLoopEpisode: GameContextValue['addThoughtLoopEpisode'] = useCallback(
    (data) => {
      const ep: ThoughtLoopEpisode = {
        ...data,
        id: createId('tle'),
        timestamp: new Date().toISOString(),
      };
      setState((prev) => {
        const lb = prev.loopBreaker ?? EMPTY_LOOP_BREAKER;
        return {
          ...prev,
          loopBreaker: { ...lb, episodes: [ep, ...lb.episodes] },
        };
      });
      pushToast({
        type: 'info',
        title: ep.redirected ? 'LOOP LOGGED & REDIRECTED' : 'THOUGHT LOOP LOGGED',
        subtitle: 'Pattern recorded privately.',
      });
    },
    [pushToast]
  );

  const updateThoughtLoopEpisode: GameContextValue['updateThoughtLoopEpisode'] = useCallback((id, patch) => {
    setState((prev) => {
      const lb = prev.loopBreaker ?? EMPTY_LOOP_BREAKER;
      return {
        ...prev,
        loopBreaker: {
          ...lb,
          episodes: lb.episodes.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        },
      };
    });
  }, []);

  const deleteThoughtLoopEpisode = useCallback((id: string) => {
    setState((prev) => {
      const lb = prev.loopBreaker ?? EMPTY_LOOP_BREAKER;
      return {
        ...prev,
        loopBreaker: {
          ...lb,
          episodes: lb.episodes.filter((e) => e.id !== id),
        },
      };
    });
  }, []);

  const saveAwarenessReview: GameContextValue['saveAwarenessReview'] = useCallback(
    (review) => {
      const rec: AwarenessReview = { ...review, savedAt: new Date().toISOString() };
      setState((prev) => {
        const lb = prev.loopBreaker ?? EMPTY_LOOP_BREAKER;
        const others = lb.reviews.filter((r) => r.date !== review.date);
        return {
          ...prev,
          loopBreaker: {
            ...lb,
            reviews: [rec, ...others].sort((a, b) => (a.date < b.date ? 1 : -1)),
          },
        };
      });
      pushToast({
        type: 'info',
        title: 'AWARENESS REVIEW SAVED',
        subtitle: `${review.date} logged in Loop Breaker.`,
      });
    },
    [pushToast]
  );

  const updateLoopBreakerGoal = useCallback((goalPct: number) => {
    setState((prev) => {
      const lb = prev.loopBreaker ?? EMPTY_LOOP_BREAKER;
      return {
        ...prev,
        loopBreaker: {
          ...lb,
          redirectionGoalPct: Math.max(10, Math.min(100, Math.round(goalPct))),
        },
      };
    });
  }, []);

  // -------------------- MY LIFE v5: FUTURE PLANS, MONEY PLANS, META --------------------
  const duplicatePlannerTask = useCallback((id: string) => {
    setState((prev) => {
      const src = (prev.plannerTasks || []).find((t) => t.id === id);
      if (!src) return prev;
      const copy: PlannerTask = {
        ...src,
        id: createId('pt'),
        title: `${src.title} (Copy)`,
        status: 'pending',
        actualDuration: 0,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, plannerTasks: [copy, ...(prev.plannerTasks || [])] };
    });
    pushToast({ type: 'info', title: 'ACTIVITY DUPLICATED' });
  }, [pushToast]);

  const addFuturePlan: GameContextValue['addFuturePlan'] = useCallback(
    (data) => {
      const plan: FuturePlan = {
        ...data,
        id: createId('fp'),
        title: data.title.trim(),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        futurePlans: [plan, ...(prev.futurePlans || [])],
      }));
      pushToast({ type: 'info', title: 'FUTURE PLAN ADDED', subtitle: plan.title });
    },
    [pushToast]
  );

  const updateFuturePlan: GameContextValue['updateFuturePlan'] = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      futurePlans: (prev.futurePlans || []).map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      ),
    }));
  }, []);

  const deleteFuturePlan = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      futurePlans: (prev.futurePlans || []).filter((p) => p.id !== id),
    }));
  }, []);

  const addMoneyPlan: GameContextValue['addMoneyPlan'] = useCallback(
    (data) => {
      const plan: MoneyPlan = {
        ...data,
        id: createId('mp'),
        title: data.title.trim(),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        moneyPlans: [plan, ...(prev.moneyPlans || [])],
      }));
      pushToast({ type: 'info', title: 'MONEY PLAN ADDED', subtitle: plan.title });
    },
    [pushToast]
  );

  const updateMoneyPlan: GameContextValue['updateMoneyPlan'] = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      moneyPlans: (prev.moneyPlans || []).map((m) =>
        m.id === id ? { ...m, ...patch, updatedAt: new Date().toISOString() } : m
      ),
    }));
  }, []);

  const deleteMoneyPlan = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      moneyPlans: (prev.moneyPlans || []).filter((m) => m.id !== id),
    }));
  }, []);

  const addCustomCategory = useCallback((name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setState((prev) => {
      const meta = prev.myLifeMeta ?? { customCategories: [], currency: 'INR' };
      if (meta.customCategories.some((c) => c.toLowerCase() === clean.toLowerCase())) return prev;
      return {
        ...prev,
        myLifeMeta: { ...meta, customCategories: [...meta.customCategories, clean] },
      };
    });
  }, []);

  const renameCustomCategory = useCallback((oldName: string, newName: string) => {
    const clean = newName.trim();
    if (!clean) return;
    setState((prev) => {
      const meta = prev.myLifeMeta ?? { customCategories: [], currency: 'INR' };
      return {
        ...prev,
        myLifeMeta: {
          ...meta,
          customCategories: meta.customCategories.map((c) => (c === oldName ? clean : c)),
        },
        futurePlans: (prev.futurePlans || []).map((p) =>
          p.category === oldName ? { ...p, category: clean } : p
        ),
      };
    });
  }, []);

  const deleteCustomCategory = useCallback((name: string) => {
    setState((prev) => {
      const meta = prev.myLifeMeta ?? { customCategories: [], currency: 'INR' };
      return {
        ...prev,
        myLifeMeta: {
          ...meta,
          customCategories: meta.customCategories.filter((c) => c !== name),
        },
      };
    });
  }, []);

  const setCurrency = useCallback((currency: MyLifeMeta['currency']) => {
    setState((prev) => {
      const meta = prev.myLifeMeta ?? { customCategories: [], currency: 'INR' };
      return { ...prev, myLifeMeta: { ...meta, currency } };
    });
  }, []);

  // -------------------- v7: MOTIVATION QUOTES --------------------
  const addMotivationQuote: GameContextValue['addMotivationQuote'] = useCallback(
    (data) => {
      const q: MotivationQuote = {
        id: createId('mq'),
        text: data.text.trim(),
        author: data.author?.trim() || undefined,
        category: data.category?.trim() || undefined,
        notes: data.notes?.trim() || undefined,
        isFavorite: false,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        motivationQuotes: [q, ...(prev.motivationQuotes || [])],
        featuredQuoteId: prev.featuredQuoteId || q.id,
      }));
      pushToast({ type: 'info', title: 'QUOTE SAVED' });
    },
    [pushToast]
  );

  const updateMotivationQuote: GameContextValue['updateMotivationQuote'] = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      motivationQuotes: (prev.motivationQuotes || []).map((q) =>
        q.id === id ? { ...q, ...patch, updatedAt: new Date().toISOString() } : q
      ),
    }));
  }, []);

  const deleteMotivationQuote = useCallback((id: string) => {
    setState((prev) => {
      const remaining = (prev.motivationQuotes || []).filter((q) => q.id !== id);
      return {
        ...prev,
        motivationQuotes: remaining,
        featuredQuoteId: prev.featuredQuoteId === id ? remaining[0]?.id : prev.featuredQuoteId,
      };
    });
  }, []);

  const toggleFavoriteQuote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      motivationQuotes: (prev.motivationQuotes || []).map((q) =>
        q.id === id ? { ...q, isFavorite: !q.isFavorite } : q
      ),
    }));
  }, []);

  const setFeaturedQuote = useCallback((id: string | undefined) => {
    setState((prev) => ({ ...prev, featuredQuoteId: id }));
  }, []);

  const exportData = useCallback(
    (includeSensitive = false) => {
      if (includeSensitive) {
        return JSON.stringify(state, null, 2);
      }
      const {
        journalEntries: _j,
        overthinkingEpisodes: _o,
        thoughtCheckIns: _t,
        loopBreaker: _lb,
        discipline: _d,
        ...publicSafe
      } = state;
      return JSON.stringify(
        {
          ...publicSafe,
          exportPrivacyNote:
            'Private journal entries, overthinking logs, Loop Breaker thought records, and discipline records were excluded.',
        },
        null,
        2
      );
    },
    [state]
  );

  const importData = useCallback(
    (json: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(json) as GameState;
        if (!parsed.profile || !Array.isArray(parsed.quests) || !Array.isArray(parsed.habits)) {
          return { ok: false, error: 'Invalid LIFEQUEST backup format.' };
        }
        setState(parsed);
        pushToast({
          type: 'info',
          title: 'BACKUP IMPORTED',
          subtitle: 'Your RPG progress has been restored.',
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON backup file.' };
      }
    },
    [pushToast]
  );

  const clearDemoData = useCallback(() => {
    setState((prev) => {
      const fresh = createEmptyState();
      return {
        ...fresh,
        profile: {
          ...fresh.profile,
          name: prev.profile.name,
          avatar: prev.profile.avatar,
          title: prev.profile.title,
          isDemoData: false,
        },
        settings: prev.settings,
      };
    });
    pushToast({
      type: 'info',
      title: 'FRESH CAMPAIGN STARTED',
      subtitle: 'Demo data cleared. Ready for your real-life adventure!',
    });
  }, [pushToast]);

  const removeSeededDemoOnly = useCallback(() => {
    const SEED_QUEST_IDS = new Set([
      'q_active_1', 'q_active_2', 'q_active_3', 'q_active_4',
      'q_done_1', 'q_done_2', 'q_done_3', 'q_done_4', 'q_done_5', 'q_done_6', 'q_exp_1',
    ]);
    const SEED_HABIT_IDS = new Set([
      'hab_wake', 'hab_study', 'hab_exercise', 'hab_read', 'hab_code', 'hab_water',
    ]);
    const SEED_GOAL_IDS = new Set(['goal_dsa_100', 'goal_cgpa', 'goal_workouts']);
    const SEED_BOSS_IDS = new Set(['boss_dsa', 'boss_saas']);
    const SEED_FOCUS_IDS = new Set(['fs_1', 'fs_2', 'fs_3', 'fs_4']);
    const SEED_TX_IDS = new Set([
      'tx_1', 'tx_2', 'tx_3', 'tx_4', 'tx_5', 'tx_6',
      'tx_7', 'tx_8', 'tx_9', 'tx_10', 'tx_11', 'tx_12',
    ]);
    const SEED_DISC_EVENT_IDS = new Set(['dh_1', 'dh_2', 'dh_3', 'dh_4']);

    setState((prev) => {
      const quests = prev.quests.filter((q) => !SEED_QUEST_IDS.has(q.id));
      const habits = prev.habits.filter((h) => !SEED_HABIT_IDS.has(h.id));
      const goals = prev.goals.filter((g) => !SEED_GOAL_IDS.has(g.id));
      const bosses = prev.bosses.filter((b) => !SEED_BOSS_IDS.has(b.id));
      const focusSessions = prev.focusSessions.filter((f) => !SEED_FOCUS_IDS.has(f.id));
      const xpTransactions = prev.xpTransactions.filter((t) => !SEED_TX_IDS.has(t.id));
      const totalXP = xpTransactions.reduce((s, t) => s + t.amount, 0);
      const discHistory = prev.discipline.history.filter((d) => !SEED_DISC_EVENT_IDS.has(d.id));

      return {
        ...prev,
        profile: {
          ...prev.profile,
          totalXP,
          isDemoData: false,
        },
        quests,
        habits,
        goals,
        bosses,
        focusSessions,
        xpTransactions,
        unlockedAchievements: prev.unlockedAchievements.filter((u) => {
          const d = u.unlockedAt;
          return !xpTransactions.every((t) => t.timestamp !== d);
        }),
        discipline: {
          ...prev.discipline,
          history: discHistory,
        },
      };
    });
    pushToast({
      type: 'info',
      title: 'DEMO RECORDS REMOVED',
      subtitle: 'Only seeded sample data was removed. Your own records remain intact.',
    });
  }, [pushToast]);

  const resetAllData = useCallback(() => {
    const fresh = createEmptyState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    pushToast({
      type: 'warning',
      title: 'ALL DATA RESET',
      subtitle: 'Your save file has been reset to Level 1.',
    });
  }, [pushToast]);

  const levelInfo = useMemo(() => getLevelInfo(state.profile.totalXP), [state.profile.totalXP]);

  const value: GameContextValue = {
    syncStatus,
    syncError,
    retryCloudSync: () => {
      void syncNow();
    },
    state,
    levelInfo,
    toasts,
    dismissToast,
    levelUpEvent,
    dismissLevelUp: () => setLevelUpEvent(null),
    bossVictoryEvent,
    dismissBossVictory: () => setBossVictoryEvent(null),
    showDailyLoginModal,
    setShowDailyLoginModal,
    canClaimDailyReward,
    claimDailyReward,
    addQuest,
    updateQuest,
    deleteQuest,
    completeQuest,
    restoreExpiredQuest,
    rescheduleQuest,
    addGoal,
    updateGoal,
    deleteGoal,
    toggleGoalMilestone,
    updateScoreWeights,
    addPlannerTask,
    updatePlannerTask,
    deletePlannerTask,
    saveReflection,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    addOverthinkingEpisode,
    deleteOverthinkingEpisode,
    saveThoughtCheckIn,
    addThoughtPattern,
    updateThoughtPattern,
    deleteThoughtPattern,
    addThoughtLoopEpisode,
    updateThoughtLoopEpisode,
    deleteThoughtLoopEpisode,
    saveAwarenessReview,
    updateLoopBreakerGoal,
    duplicatePlannerTask,
    addFuturePlan,
    updateFuturePlan,
    deleteFuturePlan,
    addMoneyPlan,
    updateMoneyPlan,
    deleteMoneyPlan,
    addCustomCategory,
    renameCustomCategory,
    deleteCustomCategory,
    setCurrency,
    addMotivationQuote,
    updateMotivationQuote,
    deleteMotivationQuote,
    toggleFavoriteQuote,
    setFeaturedQuote,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitDate,
    checkInDiscipline,
    resetDiscipline,
    setDisciplineStartDate,
    setDisciplinePin,
    verifyDisciplinePin,
    addBoss,
    deleteBoss,
    toggleBossMilestone,
    logFocusSession,
    updateProfile,
    updateSettings,
    exportData,
    importData,
    clearDemoData,
    removeSeededDemoOnly,
    resetAllData,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
