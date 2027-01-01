import type { GameState } from '../types/game';
import { getTodayKey } from '../utils/gameLogic';
import { DEFAULT_LIFE_AREAS, DEFAULT_SCORE_WEIGHTS } from '../utils/metrics';

/**
 * Clean, empty personal workspace.
 * Zero predefined tasks, habits, goals, quotes, money plans, journal entries, or demo XP.
 */
export function createEmptyState(): GameState {
  const today = getTodayKey();
  return {
    version: 8,
    profile: {
      name: 'PLAYER ONE',
      avatar: '⚔️',
      title: 'Life Architect',
      joinDate: today,
      totalXP: 0,
      currentStreak: 1,
      longestStreak: 1,
      lastActiveDate: today,
      loginStreakDay: 1,
      isDemoData: false,
    },
    quests: [],
    habits: [],
    goals: [],
    plannerTasks: [],
    moneyPlans: [],
    motivationQuotes: [],
    featuredQuoteId: undefined,
    myLifeMeta: {
      customCategories: [],
      currency: 'INR',
    },
    reflections: [],
    journalEntries: [],
    overthinkingEpisodes: [],
    thoughtCheckIns: [],
    loopBreaker: {
      patterns: [],
      episodes: [],
      reviews: [],
      redirectionGoalPct: 70,
    },
    discipline: {
      startDate: today,
      longestStreak: 0,
      totalSuccessfulDays: 0,
      totalResets: 0,
      checkInDates: [],
      resetDates: [],
      milestonesUnlocked: [],
      pinEnabled: false,
      history: [],
    },
    bosses: [],
    focusSessions: [],
    xpTransactions: [],
    unlockedAchievements: [],
    settings: {
      soundEnabled: true,
      dailyQuestTarget: 5,
      focusDefaults: {
        focus: 25,
        shortBreak: 5,
        longBreak: 15,
        custom: 45,
      },
      sidebarCollapsed: false,
      lifeAreas: DEFAULT_LIFE_AREAS,
      scoreWeights: DEFAULT_SCORE_WEIGHTS,
    },
  };
}
