import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Flame,
  HeartHandshake,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GameIcon, HABIT_ICON_KEYS } from '../components/IconMap';
import { useGame } from '../context/GameContext';
import type { Habit, HabitFrequency, QuestCategory } from '../types/game';
import {
  addDaysKey,
  getLastNDaysKeys,
  getMonthCalendarCells,
  getMonthDayLabel,
  getShortDayLabel,
  getTodayKey,
  QUEST_CATEGORIES,
} from '../utils/gameLogic';
import { getHabitStatsForRange, getSingleHabitStats, getStartOfMonthKey } from '../utils/metrics';

export function HabitsPage() {
  const { state, addHabit, updateHabit, deleteHabit, toggleHabitDate } = useGame();
  const [view, setView] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const [monthOffset, setMonthOffset] = useState(0);
  const viewDate = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + monthOffset, 1);
  }, [monthOffset]);
  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  const today = getTodayKey();
  const weekKeys = useMemo(() => getLastNDaysKeys(7, today), [today]);
  const monthCells = useMemo(
    () => getMonthCalendarCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('Sunrise');
  const [category, setCategory] = useState<QuestCategory>('Personal Development');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [xpReward, setXpReward] = useState(20);

  const openCreateHabit = () => {
    setEditingHabit(null);
    setName('');
    setDescription('');
    setIcon('Sunrise');
    setCategory('Personal Development');
    setFrequency('daily');
    setXpReward(20);
    setModalOpen(true);
  };

  const openEditHabit = (h: Habit) => {
    setEditingHabit(h);
    setName(h.name);
    setDescription(h.description);
    setIcon(h.icon);
    setCategory(h.category);
    setFrequency(h.frequency);
    setXpReward(h.xpReward);
    setModalOpen(true);
  };

  const handleSaveHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingHabit) {
      updateHabit(editingHabit.id, {
        name: name.trim(),
        description: description.trim(),
        icon,
        category,
        frequency,
        xpReward: Math.max(5, Math.min(100, xpReward)),
      });
    } else {
      addHabit({ name, description, icon, category, frequency, xpReward });
    }
    setModalOpen(false);
  };

  const overallHabitStats = useMemo(
    () => getHabitStatsForRange(state.habits, addDaysKey(today, -29), today),
    [state.habits, today]
  );
  const weeklyHabitStats = useMemo(
    () => getHabitStatsForRange(state.habits, addDaysKey(today, -6), today),
    [state.habits, today]
  );
  const monthlyHabitStats = useMemo(
    () => getHabitStatsForRange(state.habits, getStartOfMonthKey(today), today),
    [state.habits, today]
  );

  const completedTodayCount = state.habits.filter((h) => h.completedDates.includes(today)).length;
  const pctToday =
    state.habits.length > 0 ? Math.round((completedTodayCount / state.habits.length) * 100) : 0;

  // Consistency chart data (last 7 days)
  const consistencyData = useMemo(() => {
    return weekKeys.map((key) => {
      const done = state.habits.filter((h) => h.completedDates.includes(key)).length;
      const pct = state.habits.length > 0 ? Math.round((done / state.habits.length) * 100) : 0;
      return {
        day: getShortDayLabel(key),
        date: getMonthDayLabel(key),
        completed: done,
        pct,
      };
    });
  }, [weekKeys, state.habits]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-gaming tracking-[0.22em] text-cyan-300 uppercase">
            Daily Rituals
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            HABIT TRACKER
          </h1>
        </div>
        <button
          onClick={openCreateHabit}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display text-xs font-bold tracking-widest text-white shadow-lg shadow-purple-500/25 hover:brightness-110 transition"
        >
          <Plus className="w-4 h-4" />
          NEW HABIT
        </button>
      </div>

      {/* Recovery-friendly encouragement + Today's progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rpg-card rounded-3xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <div className="text-xs font-gaming uppercase tracking-wider text-slate-400">
                Overall Scheduled Habit Consistency
              </div>
              <div className="font-display text-2xl font-bold text-white">
                {overallHabitStats.pct ?? 0}%{' '}
                <span className="text-xs font-gaming text-slate-400">
                  ({completedTodayCount}/{state.habits.length} today • W:{weeklyHabitStats.pct ?? 0}% • M:{monthlyHabitStats.pct ?? 0}%)
                </span>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 font-gaming font-bold text-xs">
              <Flame className="w-4 h-4" />
              Best Streak: {state.habits.reduce((m, h) => Math.max(m, h.longestStreak), 0)}d
            </div>
          </div>
          <div className="h-3 rounded-full xp-bar-track">
            <div
              className="h-full rounded-full xp-bar-fill transition-all duration-500"
              style={{ width: `${pctToday}%` }}
            />
          </div>
        </div>

        <div className="rpg-card rounded-3xl p-5 border border-emerald-500/25 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display text-xs font-bold tracking-wider text-emerald-300 mb-1">
              NEVER MISS TWICE
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Missed a day? Your progress isn&apos;t ruined. Tap any habit to restart today and earn
              full recovery XP.
            </p>
          </div>
        </div>
      </div>

      {/* View Switcher */}
      <div className="inline-flex p-1 rounded-2xl bg-slate-900/90 border border-slate-800">
        {(
          [
            { id: 'daily', label: 'Daily Checklist' },
            { id: 'weekly', label: 'Weekly Overview' },
            { id: 'monthly', label: 'Monthly Calendar' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setView(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-gaming font-bold uppercase tracking-wider transition ${
              view === t.id
                ? 'bg-gradient-to-r from-purple-600/40 to-blue-600/40 text-white border border-purple-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Views */}
      {state.habits.length === 0 ? (
        <div className="rpg-card rounded-3xl p-12 text-center">
          <p className="font-display text-sm text-slate-300 mb-2">No habits configured yet.</p>
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-purple-600/25 border border-purple-500/40 text-purple-200 text-xs font-gaming font-bold"
          >
            Add Your First Habit
          </button>
        </div>
      ) : view === 'daily' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.habits.map((h) => {
            const done = h.completedDates.includes(today);
            const hStats = getSingleHabitStats(h, today);
            return (
              <div
                key={h.id}
                className={`rpg-card rounded-2xl p-4 sm:p-5 flex items-center gap-4 border transition ${
                  done ? 'border-emerald-500/40 bg-emerald-950/20' : 'border-slate-800/80'
                }`}
              >
                <button
                  onClick={() => toggleHabitDate(h.id, today)}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition border ${
                    done
                      ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-300 shadow-lg shadow-emerald-500/15'
                      : 'bg-slate-900 border-slate-700 text-purple-300 hover:border-cyan-400 hover:text-cyan-300'
                  }`}
                >
                  {done ? <Check className="w-6 h-6" /> : <GameIcon name={h.icon} className="w-5.5 h-5.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`text-sm font-bold truncate ${
                        done ? 'text-emerald-200' : 'text-white'
                      }`}
                    >
                      {h.name}
                    </h3>
                    <span className="font-display text-xs font-bold text-cyan-300 shrink-0">
                      +{h.xpReward} XP
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] font-gaming text-slate-400">
                    <span className="text-purple-300 font-bold">Rate: {hStats.overallPct}%</span>
                    <span>W: {hStats.weeklyPct}%</span>
                    <span>M: {hStats.monthlyPct}%</span>
                    <span className="text-slate-500">{h.category}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden mt-1.5">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400"
                      style={{ width: `${hStats.overallPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] font-gaming">
                    <span className="text-amber-300 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" /> {h.currentStreak}d
                    </span>
                    <span className="text-slate-400">Best: {h.longestStreak}d</span>
                    <span className="text-slate-500">Check-ins: {h.totalCompletions}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    onClick={() => openEditHabit(h)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-300 hover:bg-slate-800/80 transition"
                    title="Edit habit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteHabit(h.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800/80 transition"
                    title="Delete habit"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : view === 'weekly' ? (
        <div className="rpg-card rounded-3xl p-4 sm:p-6 overflow-x-auto">
          <table className="w-full min-w-[600px] border-separate border-spacing-y-2">
            <thead>
              <tr>
                <th className="text-left text-xs font-gaming uppercase text-slate-400 pb-2">
                  Habit
                </th>
                {weekKeys.map((k) => (
                  <th
                    key={k}
                    className={`text-center text-xs font-gaming pb-2 ${
                      k === today ? 'text-cyan-300 font-bold' : 'text-slate-400'
                    }`}
                  >
                    <div>{getShortDayLabel(k)}</div>
                    <div className="text-[10px] opacity-70">{k.slice(8)}</div>
                  </th>
                ))}
                <th className="text-right text-xs font-gaming uppercase text-slate-400 pb-2">
                  Streak
                </th>
              </tr>
            </thead>
            <tbody>
              {state.habits.map((h) => (
                <tr key={h.id} className="bg-slate-900/55">
                  <td className="py-3 pl-3 rounded-l-xl">
                    <div className="flex items-center gap-2.5">
                      <GameIcon name={h.icon} className="w-4 h-4 text-purple-300 shrink-0" />
                      <span className="text-xs font-semibold text-white">{h.name}</span>
                    </div>
                  </td>
                  {weekKeys.map((k) => {
                    const done = h.completedDates.includes(k);
                    return (
                      <td key={k} className="text-center py-3">
                        <button
                          onClick={() => toggleHabitDate(h.id, k)}
                          className={`mx-auto w-7 h-7 rounded-lg border flex items-center justify-center transition ${
                            done
                              ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-300'
                              : 'bg-slate-950/70 border-slate-800 hover:border-purple-400/50'
                          }`}
                        >
                          {done && <Check className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                    );
                  })}
                  <td className="py-3 pr-3 text-right rounded-r-xl font-gaming text-xs font-bold text-amber-300">
                    {h.currentStreak}d
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rpg-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-cyan-300" />
              <h2 className="font-display text-sm sm:text-base font-bold text-white">
                {viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMonthOffset((v) => v - 1)}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-400/50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setMonthOffset(0)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-gaming font-bold"
              >
                Today
              </button>
              <button
                onClick={() => setMonthOffset((v) => v + 1)}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-400/50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-[11px] font-gaming uppercase text-slate-500">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {monthCells.map((cellKey, i) => {
              if (!cellKey) return <div key={`empty_${i}`} />;
              const count = state.habits.filter((h) => h.completedDates.includes(cellKey)).length;
              const ratio = state.habits.length > 0 ? count / state.habits.length : 0;
              const bg =
                ratio === 0
                  ? 'bg-slate-900/60 border-slate-800/80 text-slate-500'
                  : ratio < 0.4
                  ? 'bg-purple-900/40 border-purple-500/35 text-purple-200'
                  : ratio < 0.8
                  ? 'bg-blue-600/35 border-blue-400/45 text-blue-100'
                  : 'bg-cyan-500/30 border-cyan-400/60 text-white';

              return (
                <div
                  key={cellKey}
                  className={`aspect-square rounded-xl border p-1.5 flex flex-col items-center justify-center ${bg} ${
                    cellKey === today ? 'ring-2 ring-cyan-400' : ''
                  }`}
                  title={`${cellKey}: ${count}/${state.habits.length} habits`}
                >
                  <span className="font-gaming text-xs font-bold">{Number(cellKey.slice(8))}</span>
                  {count > 0 && (
                    <span className="text-[9px] font-gaming opacity-90 hidden sm:block">
                      {count}/{state.habits.length}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Consistency Graph */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-sm font-bold tracking-wider text-white mb-4">
          7-DAY HABIT CONSISTENCY (%)
        </h2>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={consistencyData}>
              <XAxis
                dataKey="day"
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                domain={[0, 100]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0b1020',
                  border: '1px solid rgba(168,85,247,0.4)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="pct" name="Completion %" fill="url(#habitGrad)" radius={[8, 8, 0, 0]} />
              <defs>
                <linearGradient id="habitGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" />
                  <stop offset="100%" stopColor="#7c3aed" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Create Habit Modal */}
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
              onSubmit={handleSaveHabit}
              className="w-full max-w-lg rpg-card rounded-3xl p-6 border border-purple-500/40 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingHabit ? 'EDIT HABIT' : 'CREATE CUSTOM HABIT'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                  Habit Name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Avoid unnecessary social media"
                  className="rpg-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                  Description
                </label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Why this habit matters..."
                  className="rpg-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-gaming uppercase text-slate-400 mb-2">
                  Choose Icon
                </label>
                <div className="grid grid-cols-7 gap-2">
                  {HABIT_ICON_KEYS.map((key) => (
                    <button
                      type="button"
                      key={key}
                      onClick={() => setIcon(key)}
                      className={`h-10 rounded-xl border flex items-center justify-center transition ${
                        icon === key
                          ? 'bg-purple-600/30 border-cyan-400 text-cyan-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <GameIcon name={key} className="w-4.5 h-4.5" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as QuestCategory)}
                    className="rpg-input w-full px-2.5 py-2.5 text-xs"
                  >
                    {QUEST_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
                    className="rpg-input w-full px-2.5 py-2.5 text-xs"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays</option>
                    <option value="weekends">Weekends</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    XP Reward
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    step={5}
                    value={xpReward}
                    onChange={(e) => setXpReward(Number(e.target.value))}
                    className="rpg-input w-full px-3 py-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 text-white font-display text-xs font-bold tracking-wider"
                >
                  {editingHabit ? 'SAVE CHANGES' : 'CREATE HABIT'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
