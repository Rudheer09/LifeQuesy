import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  Clock,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useGame } from '../context/GameContext';
import type {
  Quest,
  QuestCategory,
  QuestDifficulty,
  QuestPriority,
} from '../types/game';
import {
  addDaysKey,
  DIFFICULTY_XP,
  getTodayKey,
  QUEST_CATEGORIES,
} from '../utils/gameLogic';
import { getStartOfMonthKey, getTaskStatsForRange } from '../utils/metrics';

const DIFFICULTY_STYLES: Record<QuestDifficulty, string> = {
  Easy: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  Medium: 'bg-blue-500/15 text-blue-300 border-blue-500/35',
  Hard: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  Epic: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
};

export function QuestsPage() {
  const {
    state,
    addQuest,
    updateQuest,
    deleteQuest,
    completeQuest,
    restoreExpiredQuest,
    rescheduleQuest,
  } = useGame();

  const [tab, setTab] = useState<'pending' | 'today' | 'tomorrow' | 'week' | 'overdue' | 'completed'>('pending');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);

  const today = getTodayKey();
  const tomorrow = addDaysKey(today, 1);
  const weekEnd = addDaysKey(today, 6);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>('Medium');
  const [priority, setPriority] = useState<QuestPriority>('Medium');
  const [category, setCategory] = useState<QuestCategory>('Coding');
  const [deadline, setDeadline] = useState(today);
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [linkedBossId, setLinkedBossId] = useState('');
  const [linkedGoalId, setLinkedGoalId] = useState('');

  const openCreateModal = () => {
    setEditingQuest(null);
    setTitle('');
    setDescription('');
    setDifficulty('Medium');
    setPriority('Medium');
    setCategory('Coding');
    setDeadline(today);
    setEstimatedMinutes('');
    setLinkedBossId('');
    setLinkedGoalId('');
    setModalOpen(true);
  };

  const openEditModal = (q: Quest) => {
    setEditingQuest(q);
    setTitle(q.title);
    setDescription(q.description);
    setDifficulty(q.difficulty);
    setPriority(q.priority || 'Medium');
    setCategory(q.category);
    setDeadline(q.deadline);
    setEstimatedMinutes(q.estimatedMinutes ? String(q.estimatedMinutes) : '');
    setLinkedBossId(q.linkedBossId || '');
    setLinkedGoalId(q.linkedGoalId || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const est = estimatedMinutes ? Math.max(5, Number(estimatedMinutes)) : undefined;
    if (editingQuest) {
      updateQuest(editingQuest.id, {
        title: title.trim(),
        description: description.trim(),
        difficulty,
        priority,
        category,
        deadline,
        estimatedMinutes: est,
        linkedBossId: linkedBossId || undefined,
        linkedGoalId: linkedGoalId || undefined,
      });
    } else {
      addQuest({
        title,
        description,
        difficulty,
        priority,
        category,
        deadline,
        estimatedMinutes: est,
        linkedBossId: linkedBossId || undefined,
        linkedGoalId: linkedGoalId || undefined,
      });
    }
    setModalOpen(false);
  };

  // Stats
  const activeCount = state.quests.filter((q) => q.status === 'active').length;
  const completedCount = state.quests.filter((q) => q.status === 'completed').length;
  const overdueCount = state.quests.filter(
    (q) => q.status === 'expired' || (q.status === 'active' && q.deadline < today)
  ).length;
  const weekStats = useMemo(
    () => getTaskStatsForRange(state, addDaysKey(today, -6), today),
    [state, today]
  );
  const monthStats = useMemo(
    () => getTaskStatsForRange(state, getStartOfMonthKey(today), today),
    [state, today]
  );
  const xpToday = state.xpTransactions
    .filter((tx) => tx.date === today)
    .reduce((sum, tx) => sum + tx.amount, 0);
  const completionPct =
    state.quests.length > 0 ? Math.round((completedCount / state.quests.length) * 100) : 0;

  const filteredQuests = useMemo(() => {
    return state.quests
      .filter((q) => {
        if (tab === 'pending') return q.status === 'active';
        if (tab === 'completed') return q.status === 'completed';
        if (tab === 'overdue') return q.status === 'expired' || (q.status === 'active' && q.deadline < today);
        if (tab === 'today') return q.deadline === today;
        if (tab === 'tomorrow') return q.deadline === tomorrow;
        if (tab === 'week') return q.deadline >= today && q.deadline <= weekEnd;
        return true;
      })
      .filter((q) => (categoryFilter === 'ALL' ? true : q.category === categoryFilter))
      .filter((q) => (difficultyFilter === 'ALL' ? true : q.difficulty === difficultyFilter))
      .filter((q) => {
        if (!search.trim()) return true;
        const s = search.toLowerCase();
        return (
          q.title.toLowerCase().includes(s) ||
          q.description.toLowerCase().includes(s) ||
          q.category.toLowerCase().includes(s)
        );
      });
  }, [state.quests, tab, today, tomorrow, weekEnd, categoryFilter, difficultyFilter, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-gaming tracking-[0.22em] text-cyan-300 uppercase">
            Mission Control
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            DAILY QUESTS
          </h1>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display text-xs font-bold tracking-widest text-white shadow-lg shadow-purple-500/25 hover:brightness-110 transition"
        >
          <Plus className="w-4 h-4" />
          NEW QUEST
        </button>
      </div>

      {/* Today's Stats Strip */}
      <div className="rpg-card rounded-3xl p-5">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-4">
          <div>
            <div className="text-[11px] font-gaming uppercase text-slate-400">Total Board</div>
            <div className="font-display text-xl font-bold text-white">{state.quests.length}</div>
          </div>
          <div>
            <div className="text-[11px] font-gaming uppercase text-slate-400">Completed</div>
            <div className="font-display text-xl font-bold text-emerald-300">{completedCount}</div>
          </div>
          <div>
            <div className="text-[11px] font-gaming uppercase text-slate-400">Pending</div>
            <div className="font-display text-xl font-bold text-blue-300">{activeCount}</div>
          </div>
          <div>
            <div className="text-[11px] font-gaming uppercase text-slate-400">Completion %</div>
            <div className="font-display text-xl font-bold text-purple-300">{completionPct}%</div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="text-[11px] font-gaming uppercase text-slate-400">XP / W / M</div>
            <div className="font-display text-sm font-bold text-cyan-300 mt-1">
              +{xpToday} • {weekStats.pct ?? 0}% • {monthStats.pct ?? 0}%
            </div>
          </div>
        </div>
        <div className="h-2.5 rounded-full xp-bar-track">
          <div
            className="h-full rounded-full xp-bar-fill transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap p-1 rounded-2xl bg-slate-900/90 border border-slate-800 self-start gap-1">
          {(
            [
              { id: 'pending', label: `Pending (${activeCount})` },
              { id: 'today', label: 'Today' },
              { id: 'tomorrow', label: 'Tomorrow' },
              { id: 'week', label: 'This Week' },
              { id: 'overdue', label: `Overdue (${overdueCount})` },
              { id: 'completed', label: `Done (${completedCount})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-gaming font-bold tracking-wider uppercase transition ${
                tab === t.id
                  ? 'bg-gradient-to-r from-purple-600/40 to-blue-600/40 text-white border border-purple-400/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px] sm:flex-none sm:w-52">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search quests..."
              className="rpg-input w-full pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rpg-input px-3 py-2 text-xs"
          >
            <option value="ALL">All Categories</option>
            {QUEST_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="rpg-input px-3 py-2 text-xs"
          >
            <option value="ALL">All Tiers</option>
            {(['Easy', 'Medium', 'Hard', 'Epic'] as QuestDifficulty[]).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quest List */}
      {filteredQuests.length === 0 ? (
        <div className="rpg-card rounded-3xl p-12 text-center">
          <p className="font-display text-sm text-slate-300 mb-1">
            No {tab} quests match your filters.
          </p>
          <p className="text-xs text-slate-500">
            {tab === 'pending'
              ? 'Add a new quest and earn XP toward your next level.'
              : 'Keep conquering your daily missions.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredQuests.map((q) => {
            const isOverdue = q.status === 'active' && q.deadline < today;
            const linkedBoss = q.linkedBossId
              ? state.bosses.find((b) => b.id === q.linkedBossId)
              : undefined;

            return (
              <motion.div
                layout
                key={q.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rpg-card rpg-card-interactive rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 ${
                  q.status === 'completed' ? 'opacity-80' : ''
                }`}
              >
                <div className="flex items-start gap-3.5">
                  {q.status === 'active' ? (
                    <button
                      onClick={() => completeQuest(q.id)}
                      className="mt-0.5 w-7 h-7 rounded-xl border-2 border-slate-600 hover:border-cyan-400 hover:bg-cyan-400/20 flex items-center justify-center shrink-0 transition group"
                      title="Mark Completed"
                    >
                      <Check className="w-4 h-4 text-transparent group-hover:text-cyan-300" />
                    </button>
                  ) : q.status === 'completed' ? (
                    <div className="mt-0.5 w-7 h-7 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0 text-emerald-300">
                      <Check className="w-4 h-4" />
                    </div>
                  ) : (
                    <button
                      onClick={() => restoreExpiredQuest(q.id)}
                      className="mt-0.5 w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 flex items-center justify-center shrink-0 text-amber-300 transition"
                      title="Re-activate quest for today"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        className={`text-sm font-bold leading-snug ${
                          q.status === 'completed' ? 'line-through text-slate-400' : 'text-white'
                        }`}
                      >
                        {q.title}
                      </h3>
                      <span className="font-display text-xs font-bold text-cyan-300 shrink-0">
                        +{q.xpReward} XP
                      </span>
                    </div>
                    {q.description && (
                      <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                        {q.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <span
                        className={`text-[10px] font-gaming font-bold uppercase px-2 py-0.5 rounded-md border ${
                          DIFFICULTY_STYLES[q.difficulty]
                        }`}
                      >
                        {q.difficulty}
                      </span>
                      <span className="text-[11px] font-gaming px-2 py-0.5 rounded-md bg-slate-800/90 text-slate-300">
                        {q.category}
                      </span>
                      {q.priority && (
                        <span className="text-[10px] font-gaming font-bold px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-slate-200">
                          {q.priority}
                        </span>
                      )}
                      {q.estimatedMinutes && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-gaming text-slate-400">
                          <Clock className="w-3 h-3" /> {q.estimatedMinutes}m
                        </span>
                      )}
                      {linkedBoss && (
                        <span className="text-[10px] font-gaming font-bold px-2 py-0.5 rounded-md bg-red-500/15 border border-red-500/30 text-red-300">
                          ⚔ {linkedBoss.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800/70">
                  <div
                    className={`flex items-center gap-1.5 text-[11px] font-gaming ${
                      isOverdue ? 'text-red-400 font-bold' : 'text-slate-400'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    {q.status === 'completed' && q.completedAt
                      ? `Completed ${q.completedAt.slice(0, 10)}`
                      : isOverdue
                      ? `Overdue (${q.deadline})`
                      : `Due ${q.deadline}`}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {q.status !== 'completed' && (
                      <button
                        onClick={() => rescheduleQuest(q.id, tomorrow)}
                        className="px-2 py-1 rounded-lg text-[10px] font-gaming font-bold text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition"
                        title="Reschedule to tomorrow"
                      >
                        +1d
                      </button>
                    )}
                    {q.status === 'active' && (
                      <button
                        onClick={() => openEditModal(q)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition"
                        title="Edit quest"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => deleteQuest(q.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition"
                      title="Delete quest"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmit}
              className="w-full max-w-lg rpg-card rounded-3xl p-6 border border-purple-500/40 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingQuest ? 'EDIT QUEST' : 'CREATE NEW QUEST'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                  Quest Title *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Complete 2 LeetCode Graph Problems"
                  className="rpg-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief mission notes or completion criteria..."
                  className="rpg-input w-full px-3.5 py-2.5 text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Difficulty (XP Reward)
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as QuestDifficulty)}
                    className="rpg-input w-full px-3 py-2.5 text-sm"
                  >
                    {(['Easy', 'Medium', 'Hard', 'Epic'] as QuestDifficulty[]).map((d) => (
                      <option key={d} value={d}>
                        {d} — {DIFFICULTY_XP[d]} XP
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as QuestCategory)}
                    className="rpg-input w-full px-3 py-2.5 text-sm"
                  >
                    {QUEST_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as QuestPriority)}
                    className="rpg-input w-full px-3 py-2.5 text-xs"
                  >
                    {(['Low', 'Medium', 'High', 'Critical'] as QuestPriority[]).map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Est. Time (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(e.target.value)}
                    placeholder="45"
                    className="rpg-input w-full px-3 py-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Link Goal
                  </label>
                  <select
                    value={linkedGoalId}
                    onChange={(e) => setLinkedGoalId(e.target.value)}
                    className="rpg-input w-full px-3 py-2.5 text-xs"
                  >
                    <option value="">None</option>
                    {state.goals.map((g) => (
                      <option key={g.id} value={g.id}>{g.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Deadline
                  </label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="rpg-input w-full px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Link Boss Battle (Optional)
                  </label>
                  <select
                    value={linkedBossId}
                    onChange={(e) => setLinkedBossId(e.target.value)}
                    className="rpg-input w-full px-3 py-2.5 text-sm"
                  >
                    <option value="">None</option>
                    {state.bosses
                      .filter((b) => b.status === 'active')
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 text-white font-display text-xs font-bold tracking-wider hover:brightness-110 transition"
                >
                  {editingQuest ? 'SAVE CHANGES' : 'ACCEPT QUEST'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
