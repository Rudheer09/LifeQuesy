import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  Clock,
  Edit3,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CircularProgress } from '../components/CircularProgress';
import { useGame } from '../context/GameContext';
import type {
  PlannerRecurrence,
  PlannerTask,
  PlannerTaskStatus,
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
import { getPlannerMetricsForDate } from '../utils/metrics';

const STATUS_STYLE: Record<PlannerTaskStatus, string> = {
  pending: 'bg-slate-800/80 text-slate-300 border-slate-700',
  completed: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  partial: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  missed: 'bg-red-500/20 text-red-300 border-red-500/40',
  rescheduled: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
};

export function DailyPlannerPage() {
  const { state, addPlannerTask, updatePlannerTask, deletePlannerTask, saveReflection } = useGame();
  const today = getTodayKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlannerTask | null>(null);
  const [partialTask, setPartialTask] = useState<PlannerTask | null>(null);
  const [partialMinutes, setPartialMinutes] = useState(30);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<QuestCategory>('Academics');
  const [priority, setPriority] = useState<QuestPriority>('Medium');
  const [startTime, setStartTime] = useState('09:00');
  const [deadline, setDeadline] = useState('11:00');
  const [expectedDuration, setExpectedDuration] = useState(60);
  const [difficulty, setDifficulty] = useState<QuestDifficulty>('Medium');
  const [recurring, setRecurring] = useState<PlannerRecurrence>('none');

  // Quick EOD review state
  const existingReflection = (state.reflections || []).find((r) => r.date === selectedDate);
  const [accomplished, setAccomplished] = useState(existingReflection?.accomplished || '');
  const [failed, setFailed] = useState(existingReflection?.failed || '');
  const [whyFailed, setWhyFailed] = useState(existingReflection?.whyFailed || '');
  const [distractedBy, setDistractedBy] = useState(existingReflection?.distractedBy || '');
  const [improveTomorrow, setImproveTomorrow] = useState(existingReflection?.improveTomorrow || '');

  const tasksForDay = useMemo(
    () => (state.plannerTasks || []).filter((t) => t.plannedDate === selectedDate),
    [state.plannerTasks, selectedDate]
  );

  const metrics = useMemo(
    () => getPlannerMetricsForDate(state, selectedDate),
    [state, selectedDate]
  );

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategory('Academics');
    setPriority('Medium');
    setStartTime('09:00');
    setDeadline('10:00');
    setExpectedDuration(60);
    setDifficulty('Medium');
    setRecurring('none');
    setModalOpen(true);
  };

  const openEdit = (t: PlannerTask) => {
    setEditing(t);
    setTitle(t.title);
    setDescription(t.description);
    setCategory(t.category);
    setPriority(t.priority);
    setStartTime(t.startTime || '');
    setDeadline(t.deadline || '');
    setExpectedDuration(t.expectedDuration);
    setDifficulty(t.difficulty);
    setRecurring(t.recurring);
    setModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      updatePlannerTask(editing.id, {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        plannedDate: selectedDate,
        startTime,
        deadline,
        expectedDuration: Math.max(5, expectedDuration),
        difficulty,
        recurring,
      });
    } else {
      addPlannerTask({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        plannedDate: selectedDate,
        startTime,
        deadline,
        expectedDuration: Math.max(5, expectedDuration),
        actualDuration: 0,
        difficulty,
        recurring,
        status: 'pending',
      });
    }
    setModalOpen(false);
  };

  const handleSavePartial = () => {
    if (!partialTask) return;
    updatePlannerTask(partialTask.id, {
      status: 'partial',
      actualDuration: Math.max(0, partialMinutes),
    });
    setPartialTask(null);
  };

  const handleSaveReview = () => {
    saveReflection({
      date: selectedDate,
      accomplished,
      failed,
      whyFailed,
      distractedBy,
      improveTomorrow,
      wentWell: existingReflection?.wentWell || '',
      wentWrong: existingReflection?.wentWrong || '',
      learned: existingReflection?.learned || '',
      controlledReactions: existingReflection?.controlledReactions || '',
      managedOverthinking: existingReflection?.managedOverthinking || '',
      proudOf: existingReflection?.proudOf || '',
      tomorrowPriorities: existingReflection?.tomorrowPriorities || ['', '', ''],
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-gaming tracking-[0.22em] text-cyan-300 uppercase">
            Plan vs Actual Execution
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            DAILY LIFE PLANNER
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rpg-input pl-9 pr-3 py-2.5 text-xs"
            />
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display text-xs font-bold tracking-widest text-white shadow-lg shadow-purple-500/25 hover:brightness-110 transition"
          >
            <Plus className="w-4 h-4" />
            PLAN ACTIVITY
          </button>
        </div>
      </div>

      {/* Execution Summary */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row items-center gap-6">
        <div className="flex items-center gap-5">
          <CircularProgress
            value={metrics.completionPct ?? 0}
            size={112}
            color="#10b981"
            label="Tasks"
          />
          <CircularProgress
            value={metrics.executionRatePct ?? 0}
            size={112}
            color="#22d3ee"
            label="Execution"
            sublabel="Time-based"
          />
        </div>
        <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Completed', val: metrics.completed, color: 'text-emerald-300' },
            { label: 'Partial', val: metrics.partial, color: 'text-amber-300' },
            { label: 'Missed', val: metrics.missed, color: 'text-red-300' },
            { label: 'Rescheduled', val: metrics.rescheduled, color: 'text-blue-300' },
            { label: 'Time Actual', val: `${metrics.actualMins}/${metrics.expectedMins}m`, color: 'text-cyan-300' },
          ].map((s) => (
            <div key={s.label} className="p-3 rounded-2xl bg-slate-900/70 border border-slate-800 text-center">
              <div className="text-[10px] font-gaming uppercase text-slate-400">{s.label}</div>
              <div className={`font-display text-lg font-bold mt-0.5 ${s.color}`}>{s.val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Planned Activities List */}
      <div className="space-y-3">
        {tasksForDay.length === 0 ? (
          <div className="rpg-card rounded-3xl p-10 text-center">
            <p className="font-display text-sm text-slate-300 mb-1">
              No activities planned for {selectedDate}
            </p>
            <p className="text-xs text-slate-500 mb-4">
              Map out your study blocks, coding, fitness, reading, and habits for intentional execution.
            </p>
            <button
              onClick={openCreate}
              className="px-4 py-2 rounded-xl bg-purple-600/25 border border-purple-500/40 text-purple-200 text-xs font-gaming font-bold"
            >
              Add First Planned Activity
            </button>
          </div>
        ) : (
          tasksForDay.map((t) => {
            const execPct =
              t.expectedDuration > 0
                ? Math.min(
                    100,
                    Math.round(
                      ((t.status === 'completed'
                        ? t.actualDuration || t.expectedDuration
                        : t.status === 'partial'
                        ? t.actualDuration
                        : 0) /
                        t.expectedDuration) *
                        100
                    )
                  )
                : 0;
            return (
              <div key={t.id} className="rpg-card rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`text-[10px] font-gaming font-bold uppercase px-2 py-0.5 rounded border ${STATUS_STYLE[t.status]}`}>
                        {t.status}
                      </span>
                      <span className="text-[11px] font-gaming text-slate-400">{t.category}</span>
                      <span className="text-[11px] font-gaming text-purple-300">{t.priority}</span>
                      {(t.startTime || t.deadline) && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-gaming text-slate-400">
                          <Clock className="w-3 h-3" /> {t.startTime || '--:--'} → {t.deadline || '--:--'}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-white">{t.title}</h3>
                    {t.description && <p className="text-xs text-slate-400 mt-0.5">{t.description}</p>}
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="font-display text-xs font-bold text-cyan-300">
                      {t.actualDuration || (t.status === 'completed' ? t.expectedDuration : 0)} / {t.expectedDuration}m ({execPct}%)
                    </div>
                    <div className="text-[10px] font-gaming text-slate-500">+{t.xpReward} XP</div>
                  </div>
                </div>

                {/* Outcome Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/70">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() =>
                        updatePlannerTask(t.id, {
                          status: 'completed',
                          actualDuration: t.actualDuration > 0 ? t.actualDuration : t.expectedDuration,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-gaming font-bold hover:bg-emerald-500/25 transition"
                    >
                      <Check className="w-3.5 h-3.5" /> Complete
                    </button>
                    <button
                      onClick={() => {
                        setPartialTask(t);
                        setPartialMinutes(Math.round(t.expectedDuration * 0.75));
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-gaming font-bold hover:bg-amber-500/25 transition"
                    >
                      Partial
                    </button>
                    <button
                      onClick={() => updatePlannerTask(t.id, { status: 'missed', actualDuration: 0 })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/15 border border-red-500/35 text-red-300 text-[11px] font-gaming font-bold hover:bg-red-500/25 transition"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Missed
                    </button>
                    <button
                      onClick={() =>
                        updatePlannerTask(t.id, {
                          status: 'rescheduled',
                          plannedDate: addDaysKey(selectedDate, 1),
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-500/15 border border-blue-500/35 text-blue-300 text-[11px] font-gaming font-bold hover:bg-blue-500/25 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Move +1d
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(t)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deletePlannerTask(t.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* End-of-Day Review */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6 space-y-4 border border-purple-500/25">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-white">END-OF-DAY REVIEW</h2>
            <p className="text-xs text-slate-400">Saved permanently for {selectedDate}</p>
          </div>
          <button
            onClick={handleSaveReview}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 font-display text-xs font-bold text-white"
          >
            <Save className="w-3.5 h-3.5" /> Save Review
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {[
            { label: 'What did I accomplish?', val: accomplished, set: setAccomplished },
            { label: 'What did I fail to accomplish?', val: failed, set: setFailed },
            { label: 'Why did I fail?', val: whyFailed, set: setWhyFailed },
            { label: 'What distracted me?', val: distractedBy, set: setDistractedBy },
          ].map((f) => (
            <div key={f.label}>
              <label className="block text-[11px] font-gaming uppercase text-slate-400 mb-1">
                {f.label}
              </label>
              <textarea
                rows={2}
                value={f.val}
                onChange={(e) => f.set(e.target.value)}
                className="rpg-input w-full px-3 py-2 text-xs resize-none"
              />
            </div>
          ))}
          <div className="md:col-span-2">
            <label className="block text-[11px] font-gaming uppercase text-slate-400 mb-1">
              What should I improve tomorrow?
            </label>
            <textarea
              rows={2}
              value={improveTomorrow}
              onChange={(e) => setImproveTomorrow(e.target.value)}
              className="rpg-input w-full px-3 py-2 text-xs resize-none"
            />
          </div>
        </div>
      </div>

      {/* Add/Edit Task Modal */}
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
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveTask}
              className="w-full max-w-lg rpg-card rounded-3xl p-6 border border-purple-500/40 space-y-3.5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center">
                <h2 className="font-display text-lg font-bold text-white">
                  {editing ? 'EDIT ACTIVITY' : 'PLAN ACTIVITY'}
                </h2>
                <button type="button" onClick={() => setModalOpen(false)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Study DAA for 2 hours"
                className="rpg-input w-full px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Notes or target outcome..."
                className="rpg-input w-full px-3.5 py-2 text-xs resize-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <select value={category} onChange={(e) => setCategory(e.target.value as QuestCategory)} className="rpg-input px-3 py-2 text-xs">
                  {QUEST_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={priority} onChange={(e) => setPriority(e.target.value as QuestPriority)} className="rpg-input px-3 py-2 text-xs">
                  {(['Low', 'Medium', 'High', 'Critical'] as QuestPriority[]).map((p) => <option key={p} value={p}>{p} Priority</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[10px] font-gaming uppercase text-slate-400">Start</label>
                  <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="rpg-input w-full px-2 py-2 text-xs mt-1" />
                </div>
                <div>
                  <label className="text-[10px] font-gaming uppercase text-slate-400">Deadline</label>
                  <input type="time" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="rpg-input w-full px-2 py-2 text-xs mt-1" />
                </div>
                <div>
                  <label className="text-[10px] font-gaming uppercase text-slate-400">Duration (m)</label>
                  <input type="number" min={5} value={expectedDuration} onChange={(e) => setExpectedDuration(Number(e.target.value))} className="rpg-input w-full px-2 py-2 text-xs mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as QuestDifficulty)} className="rpg-input px-3 py-2 text-xs">
                  {(['Easy', 'Medium', 'Hard', 'Epic'] as QuestDifficulty[]).map((d) => <option key={d} value={d}>{d} (+{DIFFICULTY_XP[d]} XP)</option>)}
                </select>
                <select value={recurring} onChange={(e) => setRecurring(e.target.value as PlannerRecurrence)} className="rpg-input px-3 py-2 text-xs">
                  <option value="none">One-time</option>
                  <option value="daily">Daily</option>
                  <option value="weekdays">Weekdays</option>
                  <option value="weekends">Weekends</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold">CANCEL</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-display text-xs font-bold">SAVE</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Partial Completion Modal */}
      <AnimatePresence>
        {partialTask && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPartialTask(null)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rpg-card rounded-3xl p-6 border border-amber-500/40 space-y-4"
            >
              <h3 className="font-display text-base font-bold text-white">RECORD PARTIAL WORK</h3>
              <p className="text-xs text-slate-400">
                Planned: <span className="text-white font-bold">{partialTask.expectedDuration} minutes</span> for {partialTask.title}.
              </p>
              <div>
                <label className="text-[11px] font-gaming uppercase text-slate-400">Actual Minutes Completed</label>
                <input
                  type="number"
                  min={0}
                  max={partialTask.expectedDuration * 3}
                  value={partialMinutes}
                  onChange={(e) => setPartialMinutes(Number(e.target.value))}
                  className="rpg-input w-full px-3 py-2.5 text-sm mt-1"
                />
                <div className="text-xs font-gaming text-amber-300 mt-1.5">
                  Execution Rate: {partialTask.expectedDuration > 0 ? Math.min(100, Math.round((partialMinutes / partialTask.expectedDuration) * 100)) : 0}%
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setPartialTask(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold">CANCEL</button>
                <button onClick={handleSavePartial} className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-display text-xs font-bold">SAVE</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
