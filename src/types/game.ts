export type PageId =
  | 'my-life'
  | 'dashboard'
  | 'planner'
  | 'life-control'
  | 'quests'
  | 'habits'
  | 'discipline'
  | 'motivation'
  | 'mind-space'
  | 'loop-breaker'
  | 'reflection'
  | 'goals'
  | 'money-ideas'
  | 'stats'
  | 'achievements'
  | 'bosses'
  | 'focus'
  | 'analytics'
  | 'settings';

export type QuestDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Epic';
export type QuestPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type QuestCategory =
  | 'Academics'
  | 'Coding'
  | 'DSA'
  | 'Projects'
  | 'Fitness'
  | 'Personal Development'
  | 'Reading'
  | 'Other';

export type QuestStatus = 'active' | 'completed' | 'expired';

export interface Quest {
  id: string;
  title: string;
  description: string;
  difficulty: QuestDifficulty;
  priority?: QuestPriority;
  xpReward: number;
  category: QuestCategory;
  deadline: string; // YYYY-MM-DD
  status: QuestStatus;
  estimatedMinutes?: number;
  actualMinutes?: number;
  createdAt: string; // ISO
  completedAt?: string; // ISO
  linkedBossId?: string;
  linkedGoalId?: string;
}

export type HabitFrequency = 'daily' | 'weekdays' | 'weekends';

export interface Habit {
  id: string;
  name: string;
  description: string;
  icon: string; // Lucide icon key
  category: QuestCategory;
  frequency: HabitFrequency;
  dailyTarget?: string;
  weeklyTarget?: number;
  monthlyTarget?: number;
  xpReward: number;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  completedDates: string[]; // YYYY-MM-DD
  partialDates?: string[]; // YYYY-MM-DD
  missedDates?: string[]; // YYYY-MM-DD
  createdAt: string;
}

export type PlannerTaskStatus = 'pending' | 'completed' | 'partial' | 'missed' | 'rescheduled';
export type PlannerRecurrence = 'none' | 'daily' | 'weekdays' | 'weekends';

export interface PlannerTask {
  id: string;
  title: string;
  description: string;
  category: QuestCategory;
  priority: QuestPriority;
  plannedDate: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  deadline?: string; // HH:mm or YYYY-MM-DD
  expectedDuration: number; // minutes
  actualDuration: number; // minutes
  difficulty: QuestDifficulty;
  xpReward: number;
  recurring: PlannerRecurrence;
  status: PlannerTaskStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface DailyReflection {
  date: string; // YYYY-MM-DD (primary key)
  accomplished: string;
  failed: string;
  whyFailed: string;
  distractedBy: string;
  improveTomorrow: string;
  wentWell: string;
  wentWrong: string;
  learned: string;
  controlledReactions: string;
  managedOverthinking: string;
  proudOf: string;
  tomorrowPriorities: [string, string, string];
  savedAt: string; // ISO
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string; // ISO
  updatedAt: string; // ISO
  isDraft?: boolean;
}

export interface OverthinkingEpisode {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO
  thought: string;
  trigger: string;
  durationMinutes: number;
  thoughtType: 'productive' | 'repetitive';
  affectedWork: boolean;
  intensity: number; // 1-10
  redirected: boolean;
  actionTaken: string;
}

export interface ThoughtCheckIn {
  date: string; // YYYY-MM-DD
  caughtCount: number;
  recognizedCount: number;
  redirectedCount: number;
  overthinkingMinutes: number;
  interferenceLevel: number; // 1-10
  savedAt: string; // ISO
}

export interface DisciplineEvent {
  id: string;
  date: string; // ISO
  action: 'start' | 'reset' | 'milestone';
  note?: string;
  previousStreak?: number;
  milestoneDays?: number;
}

export interface DisciplineState {
  startDate: string; // YYYY-MM-DD
  longestStreak: number;
  totalSuccessfulDays: number;
  totalResets?: number;
  checkInDates?: string[]; // YYYY-MM-DD of explicit successful check-ins
  resetDates?: string[]; // YYYY-MM-DD of reset days
  lastCheckInDate?: string; // YYYY-MM-DD
  milestonesUnlocked: number[];
  pinEnabled: boolean;
  pinHash?: string;
  history: DisciplineEvent[];
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
}

export interface LifeGoal {
  id: string;
  title: string;
  description: string;
  category: QuestCategory;
  startDate: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  targetValue: number;
  currentValue: number;
  unit: string;
  milestones: GoalMilestone[];
  status: 'active' | 'completed';
  linkedBossId?: string;
  createdAt: string;
  completedAt?: string;
}

export interface CustomLifeArea {
  id: string;
  label: string;
  categories: QuestCategory[];
  includeHabits?: boolean;
  includeFocus?: boolean;
  includeGoals?: boolean;
  color: string;
}

export interface ScoreWeights {
  tasks: number;
  habits: number;
  goals: number;
  focus: number;
  discipline: number;
}

export type AttributeKey =
  | 'intelligence'
  | 'discipline'
  | 'strength'
  | 'focus'
  | 'consistency';

export interface AttributeInfo {
  key: AttributeKey;
  label: string;
  description: string;
  xp: number;
  level: number;
  progressPercent: number;
  xpInLevel: number;
  xpForNext: number;
}

export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  rarity: AchievementRarity;
  conditionText: string;
  xpBonus: number;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: string; // ISO
}

export type BossDifficulty = 'Rare' | 'Epic' | 'Legendary';

export interface BossMilestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
  damage: number;
}

export interface BossBattle {
  id: string;
  name: string;
  description: string;
  difficulty: BossDifficulty;
  deadline: string; // YYYY-MM-DD
  maxHp: number;
  currentHp: number;
  xpReward: number;
  trophyTitle: string;
  milestones: BossMilestone[];
  status: 'active' | 'defeated';
  defeatedAt?: string;
  createdAt: string;
}

export type FocusModeType = 'focus' | 'shortBreak' | 'longBreak' | 'custom';

export interface FocusSession {
  id: string;
  mode: FocusModeType;
  durationMinutes: number;
  completedAt: string; // ISO
  date: string; // YYYY-MM-DD
  xpEarned: number;
  label: string;
}

export type XPSource =
  | 'quest'
  | 'habit'
  | 'focus'
  | 'daily'
  | 'boss'
  | 'discipline'
  | 'achievement'
  | 'goal';

export interface XPTransaction {
  id: string;
  amount: number;
  source: XPSource;
  sourceId: string;
  description: string;
  timestamp: string; // ISO
  date: string; // YYYY-MM-DD
}

export interface PlayerProfile {
  name: string;
  avatar: string;
  title: string;
  joinDate: string; // YYYY-MM-DD
  totalXP: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate?: string; // YYYY-MM-DD
  lastDailyRewardDate?: string; // YYYY-MM-DD
  loginStreakDay: number; // 1..7
  isDemoData: boolean;
}

export interface GameSettings {
  soundEnabled: boolean;
  dailyQuestTarget: number;
  focusDefaults: {
    focus: number;
    shortBreak: number;
    longBreak: number;
    custom: number;
  };
  sidebarCollapsed: boolean;
  lifeAreas?: CustomLifeArea[];
  scoreWeights?: ScoreWeights;
}

export type ThoughtLoopCategory =
  | 'Future imagination'
  | 'Past events'
  | 'Academic worries'
  | 'Social situations'
  | 'Conversations'
  | 'Imaginary scenarios'
  | 'Fear and uncertainty'
  | 'Other';

export interface ThoughtPattern {
  id: string;
  title: string;
  description: string;
  category: ThoughtLoopCategory;
  responseNotes: string;
  createdAt: string; // ISO
}

export interface ThoughtLoopEpisode {
  id: string;
  patternId: string;
  title: string;
  description: string;
  category: ThoughtLoopCategory;
  trigger: string;
  intensity: number; // 1-10
  durationMinutes: number;
  repetitions: number;
  recognized: boolean;
  redirected: boolean;
  redirectionAction: string;
  notes: string;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO
}

export interface AwarenessReview {
  date: string; // YYYY-MM-DD
  noticedCount: number;
  mostFrequentThought: string;
  mainTrigger: string;
  recognizedLoop: boolean;
  redirectedAttention: boolean;
  whatHelped: string;
  tryTomorrow: string;
  selfAssessedSuccess?: boolean; // Used when 0 episodes logged
  savedAt: string; // ISO
}

export interface LoopBreakerState {
  patterns: ThoughtPattern[];
  episodes: ThoughtLoopEpisode[];
  reviews: AwarenessReview[];
  redirectionGoalPct: number;
}

export type FuturePlanStatus =
  | 'Idea'
  | 'Planned'
  | 'In progress'
  | 'Completed'
  | 'Postponed'
  | 'Cancelled';

export interface FuturePlan {
  id: string;
  title: string;
  description: string;
  category: string;
  targetDate: string; // YYYY-MM-DD (or empty if open-ended)
  priority: QuestPriority;
  estimatedBudget?: number;
  status: FuturePlanStatus;
  notes: string;
  createdAt: string; // ISO
  updatedAt?: string;
}

export type MoneyPlanType =
  | 'Savings Goal'
  | 'Planned Purchase'
  | 'Monthly Savings'
  | 'Expected Expense'
  | 'Purchase Wishlist';

export type MoneyPlanStatus = 'Planned' | 'Saving' | 'Ready' | 'Completed' | 'Paused';

export interface MotivationQuote {
  id: string;
  text: string;
  author?: string;
  category?: string;
  notes?: string;
  isFavorite: boolean;
  createdAt: string; // ISO
  updatedAt?: string;
}

export type MoneyPlanIdeaStatus =
  | 'New idea'
  | 'Researching'
  | 'Planning'
  | 'In progress'
  | 'Completed'
  | 'On hold'
  | 'Idea';

export interface MoneyPlan {
  id: string;
  title: string;
  description: string;
  category?: string;
  targetDate: string; // YYYY-MM-DD (optional)
  priority: QuestPriority;
  status: MoneyPlanIdeaStatus | MoneyPlanStatus;
  notes: string;
  isFavorite?: boolean;
  // Optional legacy fields preserved only if an older backup contained them
  type?: MoneyPlanType;
  targetAmount?: number;
  currentSaved?: number;
  createdAt: string; // ISO
  updatedAt?: string;
}

export type GoalDurationPreset = 'Lifetime' | '10 years' | '5 years' | '3 years' | '1 year' | 'Custom';

export interface MyLifeMeta {
  customCategories: string[];
  currency: 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY';
}

export interface GameState {
  version: number;
  profile: PlayerProfile;
  quests: Quest[];
  habits: Habit[];
  discipline: DisciplineState;
  goals: LifeGoal[];
  plannerTasks?: PlannerTask[];
  futurePlans?: FuturePlan[];
  moneyPlans?: MoneyPlan[];
  motivationQuotes?: MotivationQuote[];
  featuredQuoteId?: string;
  myLifeMeta?: MyLifeMeta;
  reflections?: DailyReflection[];
  journalEntries?: JournalEntry[];
  overthinkingEpisodes?: OverthinkingEpisode[];
  thoughtCheckIns?: ThoughtCheckIn[];
  loopBreaker?: LoopBreakerState;
  bosses: BossBattle[];
  focusSessions: FocusSession[];
  xpTransactions: XPTransaction[];
  unlockedAchievements: UnlockedAchievement[];
  settings: GameSettings;
}

export interface ToastItem {
  id: string;
  type: 'xp' | 'quest' | 'habit' | 'achievement' | 'info' | 'warning';
  title: string;
  subtitle?: string;
  xpAmount?: number;
}

export interface RankInfo {
  name: string;
  minXP: number;
  color: string;
  badgeGradient: string;
  index: number;
}

export interface LevelInfo {
  level: number;
  totalXP: number;
  currentLevelXP: number;
  nextLevelXP: number;
  progressPercent: number;
  rank: RankInfo;
  nextRank: RankInfo | null;
}
