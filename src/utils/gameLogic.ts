import type {
  AchievementDefinition,
  AttributeInfo,
  AttributeKey,
  GameState,
  Habit,
  LevelInfo,
  QuestCategory,
  QuestDifficulty,
  RankInfo,
} from '../types/game';

// -------------------- DATE HELPERS (Local Timezone Safe) --------------------

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoToLocalDateKey(iso: string): string {
  if (!iso) return getTodayKey();
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso.slice(0, 10);
  return formatLocalDateKey(parsed);
}

export function getTodayKey(): string {
  return formatLocalDateKey(new Date());
}

export function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysKey(dateKey: string, delta: number): string {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return formatLocalDateKey(d);
}

export function daysBetweenKeys(startKey: string, endKey: string): number {
  const s = parseLocalDateKey(startKey);
  const e = parseLocalDateKey(endKey);
  const utc1 = Date.UTC(s.getFullYear(), s.getMonth(), s.getDate());
  const utc2 = Date.UTC(e.getFullYear(), e.getMonth(), e.getDate());
  return Math.floor((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

export function getLastNDaysKeys(n: number, endKey: string = getTodayKey()): string[] {
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    keys.push(addDaysKey(endKey, -i));
  }
  return keys;
}

export function getShortDayLabel(dateKey: string): string {
  return parseLocalDateKey(dateKey).toLocaleDateString(undefined, { weekday: 'short' });
}

export function getMonthDayLabel(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getMonthCalendarCells(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(formatLocalDateKey(new Date(year, monthIndex, day)));
  }
  return cells;
}

// -------------------- CONSTANTS --------------------

export const DIFFICULTY_XP: Record<QuestDifficulty, number> = {
  Easy: 10,
  Medium: 25,
  Hard: 50,
  Epic: 100,
};

export const QUEST_CATEGORIES: QuestCategory[] = [
  'Academics',
  'Coding',
  'DSA',
  'Projects',
  'Fitness',
  'Personal Development',
  'Reading',
  'Other',
];

export const DAILY_LOGIN_REWARDS = [10, 15, 20, 25, 30, 40, 100];

export const DISCIPLINE_MILESTONES = [1, 3, 7, 14, 21, 30, 45, 60, 90, 120, 180, 365];

export const AVATAR_OPTIONS = [
  '⚔️',
  '🛡️',
  '🧙',
  '🚀',
  '⚡',
  '🔥',
  '🐉',
  '🧠',
  '🎯',
  '👑',
  '🐺',
  '🦾',
];

export const RANKS: RankInfo[] = [
  { name: 'Beginner', minXP: 0, color: '#94a3b8', badgeGradient: 'from-slate-600 to-slate-500', index: 1 },
  { name: 'Novice', minXP: 250, color: '#38bdf8', badgeGradient: 'from-sky-500 to-cyan-500', index: 2 },
  { name: 'Explorer', minXP: 700, color: '#22d3ee', badgeGradient: 'from-cyan-500 to-teal-400', index: 3 },
  { name: 'Warrior', minXP: 1400, color: '#3b82f6', badgeGradient: 'from-blue-600 to-indigo-500', index: 4 },
  { name: 'Elite', minXP: 2600, color: '#a855f7', badgeGradient: 'from-purple-600 to-violet-500', index: 5 },
  { name: 'Master', minXP: 4500, color: '#ec4899', badgeGradient: 'from-fuchsia-500 to-pink-500', index: 6 },
  { name: 'Grandmaster', minXP: 7500, color: '#f59e0b', badgeGradient: 'from-amber-500 to-orange-500', index: 7 },
  { name: 'Legend', minXP: 12000, color: '#fde047', badgeGradient: 'from-yellow-400 via-amber-500 to-purple-500', index: 8 },
];

// -------------------- LEVELING ENGINE --------------------

export function xpRequiredForNextLevel(level: number): number {
  return Math.round(100 * Math.pow(level, 1.32));
}

export function getRankForXP(totalXP: number): { rank: RankInfo; nextRank: RankInfo | null } {
  let rank = RANKS[0];
  let nextRank: RankInfo | null = RANKS[1];
  for (let i = 0; i < RANKS.length; i++) {
    if (totalXP >= RANKS[i].minXP) {
      rank = RANKS[i];
      nextRank = RANKS[i + 1] ?? null;
    }
  }
  return { rank, nextRank };
}

export function getLevelInfo(totalXP: number): LevelInfo {
  const safeXP = Math.max(0, Math.floor(totalXP));
  let level = 1;
  let remaining = safeXP;
  let needed = xpRequiredForNextLevel(level);

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = xpRequiredForNextLevel(level);
  }

  const { rank, nextRank } = getRankForXP(safeXP);
  return {
    level,
    totalXP: safeXP,
    currentLevelXP: remaining,
    nextLevelXP: needed,
    progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
    rank,
    nextRank,
  };
}

// -------------------- HABIT STREAK ENGINE --------------------

export function calculateHabitStreaks(completedDates: string[], todayKey: string = getTodayKey()): {
  currentStreak: number;
  longestStreak: number;
} {
  if (completedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }
  const uniqueSorted = Array.from(new Set(completedDates)).sort();
  const dateSet = new Set(uniqueSorted);

  // Longest streak
  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueSorted.length; i++) {
    if (daysBetweenKeys(uniqueSorted[i - 1], uniqueSorted[i]) === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  // Current streak (forgiving: active if completed today or yesterday)
  let current = 0;
  let cursor = dateSet.has(todayKey) ? todayKey : addDaysKey(todayKey, -1);
  if (dateSet.has(cursor)) {
    while (dateSet.has(cursor)) {
      current += 1;
      cursor = addDaysKey(cursor, -1);
    }
  }

  return { currentStreak: current, longestStreak: Math.max(longest, current) };
}

export function isHabitScheduledForDate(habit: Habit, dateKey: string): boolean {
  const day = parseLocalDateKey(dateKey).getDay();
  if (habit.frequency === 'weekdays') return day >= 1 && day <= 5;
  if (habit.frequency === 'weekends') return day === 0 || day === 6;
  return true;
}

// -------------------- DISCIPLINE ENGINE --------------------

export function getDisciplineStreakDays(
  startDate: string,
  todayKey: string = getTodayKey(),
  resetDates: string[] = [],
  checkInDates: string[] = []
): number {
  if (resetDates.includes(todayKey)) return 0;
  // Count consecutive checked-in calendar days ending today (or yesterday if not checked in yet today)
  if (checkInDates.length > 0) {
    const validSet = new Set(checkInDates.filter((d) => !resetDates.includes(d) && d <= todayKey));
    const cursorStart = validSet.has(todayKey) ? todayKey : addDaysKey(todayKey, -1);
    if (validSet.has(cursorStart)) {
      let streak = 0;
      let cursor = cursorStart;
      while (validSet.has(cursor)) {
        streak += 1;
        cursor = addDaysKey(cursor, -1);
      }
      return streak;
    }
  }
  const diff = daysBetweenKeys(startDate, todayKey);
  return Math.max(0, diff);
}

export function getNextDisciplineMilestone(days: number): {
  current: number;
  previous: number;
  progressPercent: number;
} {
  let previous = 0;
  for (const m of DISCIPLINE_MILESTONES) {
    if (days < m) {
      const span = Math.max(1, m - previous);
      return {
        current: m,
        previous,
        progressPercent: Math.min(100, Math.round(((days - previous) / span) * 100)),
      };
    }
    previous = m;
  }
  return { current: 365, previous: 365, progressPercent: 100 };
}

export function simplePinHash(pin: string): string {
  // Lightweight local privacy hash (not cryptographic server auth)
  let hash = 5381;
  const salted = `lq_priv_${pin}_v1`;
  for (let i = 0; i < salted.length; i++) {
    hash = ((hash << 5) + hash + salted.charCodeAt(i)) | 0;
  }
  return String(hash >>> 0);
}

// -------------------- ATTRIBUTES ENGINE --------------------

const CATEGORY_TO_ATTR: Record<QuestCategory, AttributeKey> = {
  Academics: 'intelligence',
  Coding: 'intelligence',
  DSA: 'intelligence',
  Projects: 'intelligence',
  Fitness: 'strength',
  'Personal Development': 'discipline',
  Reading: 'focus',
  Other: 'consistency',
};

const ATTR_META: Record<AttributeKey, { label: string; description: string }> = {
  intelligence: {
    label: 'INTELLIGENCE',
    description: 'Academic work, studying, DSA, coding & projects.',
  },
  discipline: {
    label: 'DISCIPLINE',
    description: 'Habit consistency, self-mastery & personal goals.',
  },
  strength: {
    label: 'STRENGTH',
    description: 'Exercise, physical vitality & movement quests.',
  },
  focus: {
    label: 'FOCUS',
    description: 'Deep work Pomodoro sessions, reading & concentration.',
  },
  consistency: {
    label: 'CONSISTENCY',
    description: 'Showing up daily, streaks & daily login rewards.',
  },
};

export function calculateAttributes(state: GameState): AttributeInfo[] {
  const xpMap: Record<AttributeKey, number> = {
    intelligence: 0,
    discipline: 0,
    strength: 0,
    focus: 0,
    consistency: 0,
  };

  // Quests
  state.quests.forEach((q) => {
    if (q.status === 'completed') {
      const attr = CATEGORY_TO_ATTR[q.category] ?? 'consistency';
      xpMap[attr] += q.xpReward;
      xpMap.consistency += Math.round(q.xpReward * 0.25);
    }
  });

  // Habits
  state.habits.forEach((h) => {
    const earned = h.totalCompletions * h.xpReward;
    const attr = CATEGORY_TO_ATTR[h.category] ?? 'discipline';
    xpMap.discipline += Math.round(earned * 0.65);
    xpMap.consistency += Math.round(earned * 0.45);
    if (attr !== 'discipline' && attr !== 'consistency') {
      xpMap[attr] += Math.round(earned * 0.5);
    }
  });

  // Focus sessions
  state.focusSessions.forEach((s) => {
    if (s.mode === 'focus' || s.mode === 'custom') {
      xpMap.focus += s.xpEarned + Math.round(s.durationMinutes * 0.8);
      xpMap.discipline += Math.round(s.xpEarned * 0.35);
    }
  });

  // Daily login rewards
  state.xpTransactions.forEach((tx) => {
    if (tx.source === 'daily') {
      xpMap.consistency += tx.amount;
    } else if (tx.source === 'boss') {
      xpMap.discipline += Math.round(tx.amount * 0.4);
      xpMap.intelligence += Math.round(tx.amount * 0.4);
      xpMap.consistency += Math.round(tx.amount * 0.2);
    }
  });

  // Discipline streak bonus
  const discDays = getDisciplineStreakDays(state.discipline.startDate);
  xpMap.discipline += discDays * 6;

  return (Object.keys(ATTR_META) as AttributeKey[]).map((key) => {
    const xp = xpMap[key];
    let level = 1;
    let rem = xp;
    let need = 100;
    while (rem >= need) {
      rem -= need;
      level += 1;
      need = Math.round(100 * Math.pow(level, 1.25));
    }
    return {
      key,
      label: ATTR_META[key].label,
      description: ATTR_META[key].description,
      xp,
      level,
      xpInLevel: rem,
      xpForNext: need,
      progressPercent: Math.min(100, Math.round((rem / need) * 100)),
    };
  });
}

// -------------------- ACHIEVEMENTS ENGINE --------------------

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'first_blood',
    title: 'FIRST BLOOD',
    description: 'Complete your very first quest.',
    icon: 'Sword',
    rarity: 'common',
    conditionText: 'Complete 1 quest',
    xpBonus: 25,
  },
  {
    id: 'quest_hunter',
    title: 'QUEST HUNTER',
    description: 'Complete 10 real-life quests.',
    icon: 'Target',
    rarity: 'rare',
    conditionText: 'Complete 10 quests',
    xpBonus: 50,
  },
  {
    id: 'quest_master',
    title: 'QUEST MASTER',
    description: 'Complete 50 quests and prove relentless execution.',
    icon: 'Crown',
    rarity: 'legendary',
    conditionText: 'Complete 50 quests',
    xpBonus: 200,
  },
  {
    id: 'early_riser',
    title: 'EARLY RISER',
    description: 'Complete a morning or wake-up habit 7 times.',
    icon: 'Sunrise',
    rarity: 'rare',
    conditionText: '7 completions on morning habit',
    xpBonus: 40,
  },
  {
    id: 'consistency_king',
    title: 'CONSISTENCY KING',
    description: 'Maintain a 7-day habit streak.',
    icon: 'Flame',
    rarity: 'rare',
    conditionText: 'Reach a 7-day habit streak',
    xpBonus: 60,
  },
  {
    id: 'iron_habit',
    title: 'IRON ROUTINE',
    description: 'Maintain a 21-day habit streak.',
    icon: 'Shield',
    rarity: 'epic',
    conditionText: 'Reach a 21-day habit streak',
    xpBonus: 120,
  },
  {
    id: 'century_club',
    title: 'CENTURY CLUB',
    description: 'Earn 1,000 total XP across your journey.',
    icon: 'Sparkles',
    rarity: 'rare',
    conditionText: 'Earn 1,000 total XP',
    xpBonus: 75,
  },
  {
    id: 'xp_titan',
    title: 'XP TITAN',
    description: 'Reach 5,000 total XP.',
    icon: 'Zap',
    rarity: 'legendary',
    conditionText: 'Earn 5,000 total XP',
    xpBonus: 250,
  },
  {
    id: 'discipline_unlocked',
    title: 'DISCIPLINE UNLOCKED',
    description: 'Reach a 30-day milestone in Discipline Mode.',
    icon: 'Lock',
    rarity: 'epic',
    conditionText: 'Reach 30-day discipline milestone',
    xpBonus: 150,
  },
  {
    id: 'discipline_week',
    title: 'FIRST FORTITUDE',
    description: 'Reach a 7-day milestone in Discipline Mode.',
    icon: 'ShieldCheck',
    rarity: 'common',
    conditionText: 'Reach 7-day discipline milestone',
    xpBonus: 40,
  },
  {
    id: 'coding_warrior',
    title: 'CODING WARRIOR',
    description: 'Complete 30 coding, DSA, or project quests.',
    icon: 'Code2',
    rarity: 'epic',
    conditionText: 'Complete 30 coding/DSA quests',
    xpBonus: 150,
  },
  {
    id: 'focus_initiate',
    title: 'DEEP FOCUS',
    description: 'Complete 5 Focus Mode Pomodoro sessions.',
    icon: 'Timer',
    rarity: 'common',
    conditionText: 'Complete 5 focus sessions',
    xpBonus: 35,
  },
  {
    id: 'boss_slayer',
    title: 'BOSS SLAYER',
    description: 'Defeat your first major life goal Boss Battle.',
    icon: 'Skull',
    rarity: 'epic',
    conditionText: 'Defeat 1 Boss Battle',
    xpBonus: 150,
  },
  {
    id: 'level_5',
    title: 'RISING HERO',
    description: 'Reach Player Level 5.',
    icon: 'Award',
    rarity: 'rare',
    conditionText: 'Reach Level 5',
    xpBonus: 60,
  },
  {
    id: 'level_10',
    title: 'ASCENDANT',
    description: 'Reach Player Level 10.',
    icon: 'Trophy',
    rarity: 'legendary',
    conditionText: 'Reach Level 10',
    xpBonus: 200,
  },
  {
    id: 'unstoppable',
    title: 'UNSTOPPABLE',
    description: 'Maintain a 7-day overall daily login streak.',
    icon: 'Rocket',
    rarity: 'epic',
    conditionText: '7-day login streak',
    xpBonus: 100,
  },
];

export function evaluateAchievementProgress(
  state: GameState,
  defId: string
): { progress: number; target: number; met: boolean } {
  const completedQuests = state.quests.filter((q) => q.status === 'completed');
  const codingCount = completedQuests.filter((q) =>
    ['Coding', 'DSA', 'Projects'].includes(q.category)
  ).length;
  const maxHabitStreak = state.habits.reduce(
    (max, h) => Math.max(max, h.longestStreak, h.currentStreak),
    0
  );
  const earlyHabitMax = state.habits
    .filter((h) => /wake|morning|early/i.test(h.name) || h.icon === 'Sunrise')
    .reduce((max, h) => Math.max(max, h.totalCompletions), 0);
  const focusCount = state.focusSessions.filter(
    (s) => s.mode === 'focus' || s.mode === 'custom'
  ).length;
  const defeatedBosses = state.bosses.filter((b) => b.status === 'defeated').length;
  const discDays = Math.max(
    state.discipline.longestStreak,
    getDisciplineStreakDays(state.discipline.startDate)
  );
  const level = getLevelInfo(state.profile.totalXP).level;

  switch (defId) {
    case 'first_blood':
      return { progress: Math.min(completedQuests.length, 1), target: 1, met: completedQuests.length >= 1 };
    case 'quest_hunter':
      return { progress: Math.min(completedQuests.length, 10), target: 10, met: completedQuests.length >= 10 };
    case 'quest_master':
      return { progress: Math.min(completedQuests.length, 50), target: 50, met: completedQuests.length >= 50 };
    case 'early_riser':
      return { progress: Math.min(earlyHabitMax, 7), target: 7, met: earlyHabitMax >= 7 };
    case 'consistency_king':
      return { progress: Math.min(maxHabitStreak, 7), target: 7, met: maxHabitStreak >= 7 };
    case 'iron_habit':
      return { progress: Math.min(maxHabitStreak, 21), target: 21, met: maxHabitStreak >= 21 };
    case 'century_club':
      return { progress: Math.min(state.profile.totalXP, 1000), target: 1000, met: state.profile.totalXP >= 1000 };
    case 'xp_titan':
      return { progress: Math.min(state.profile.totalXP, 5000), target: 5000, met: state.profile.totalXP >= 5000 };
    case 'discipline_week':
      return { progress: Math.min(discDays, 7), target: 7, met: discDays >= 7 };
    case 'discipline_unlocked':
      return { progress: Math.min(discDays, 30), target: 30, met: discDays >= 30 };
    case 'coding_warrior':
      return { progress: Math.min(codingCount, 30), target: 30, met: codingCount >= 30 };
    case 'focus_initiate':
      return { progress: Math.min(focusCount, 5), target: 5, met: focusCount >= 5 };
    case 'boss_slayer':
      return { progress: Math.min(defeatedBosses, 1), target: 1, met: defeatedBosses >= 1 };
    case 'level_5':
      return { progress: Math.min(level, 5), target: 5, met: level >= 5 };
    case 'level_10':
      return { progress: Math.min(level, 10), target: 10, met: level >= 10 };
    case 'unstoppable':
      return {
        progress: Math.min(Math.max(state.profile.longestStreak, state.profile.currentStreak), 7),
        target: 7,
        met: Math.max(state.profile.longestStreak, state.profile.currentStreak) >= 7,
      };
    default:
      return { progress: 0, target: 1, met: false };
  }
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
