import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Minus,
  Plus,
  Skull,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import type { QuestCategory } from '../types/game';
import { addDaysKey, getTodayKey, QUEST_CATEGORIES } from '../utils/gameLogic';
import { getGoalProgressPct } from '../utils/metrics';

export function LifeGoalsPage() {
  const { state, addGoal, updateGoal, deleteGoal, toggleGoalMilestone } = useGame();
  const [modalOpen, setModalOpen] = useState(false);

  const today = getTodayKey();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<QuestCategory>('Coding');
  const [startDate, setStartDate] = useState(today);
  const [deadline, setDeadline] = useState(addDaysKey(today, 30));
  const [targetValue, setTargetValue] = useState(100);
  const [currentValue, setCurrentValue] = useState(0);
  const [unit, setUnit] = useState('problems');
  const [linkedBossId, setLinkedBossId] = useState('');
  const [milestones, setMilestones] = useState(['', '', '']);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({
      title,
      description,
      category,
      startDate,
      deadline,
      targetValue,
      currentValue,
      unit,
      linkedBossId: linkedBossId || undefined,
      milestones,
    });
    setTitle('');
    setDescription('');
    setCurrentValue(0);
    setMilestones(['', '', '']);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-gaming tracking-[0.22em] text-cyan-300 uppercase">
            Long-Term Objectives
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            LIFE GOALS
          </h1>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display text-xs font-bold tracking-widest text-white shadow-lg shadow-purple-500/25 hover:brightness-110 transition"
        >
          <Plus className="w-4 h-4" />
          NEW GOAL
        </button>
      </div>

      {state.goals.length === 0 ? (
        <div className="rpg-card rounded-3xl p-12 text-center">
          <Target className="w-12 h-12 text-cyan-400/70 mx-auto mb-3" />
          <h3 className="font-display text-base font-bold text-white mb-1">No Life Goals Yet</h3>
          <p className="text-xs text-slate-400 mb-4">
            Create measurable targets like 100 DSA problems, target CGPA, or workout milestones.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-purple-600/25 border border-purple-500/40 text-purple-200 text-xs font-gaming font-bold"
          >
            Create First Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {state.goals.map((goal) => {
            const pct = getGoalProgressPct(goal);
            const completed = goal.status === 'completed' || goal.currentValue >= goal.targetValue;
            const linkedBoss = goal.linkedBossId
              ? state.bosses.find((b) => b.id === goal.linkedBossId)
              : undefined;
            const linkedQuests = state.quests.filter((q) => q.linkedGoalId === goal.id).length;

            return (
              <div
                key={goal.id}
                className={`rpg-card rounded-3xl p-5 sm:p-6 border space-y-4 ${
                  completed ? 'border-emerald-400/45' : 'border-slate-800/90'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-gaming uppercase tracking-wider mb-1">
                      <span className="px-2 py-0.5 rounded bg-blue-500/15 border border-blue-500/30 text-blue-300 font-bold">
                        {goal.category}
                      </span>
                      <span className={completed ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                        {completed ? 'ACHIEVED' : `Due ${goal.deadline}`}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-white">{goal.title}</h2>
                    {goal.description && (
                      <p className="text-xs text-slate-400 mt-1">{goal.description}</p>
                    )}
                  </div>
                  <button
                    onClick={() => deleteGoal(goal.id)}
                    className="p-2 rounded-xl text-slate-500 hover:text-red-400 hover:bg-slate-800 transition shrink-0"
                    title="Delete goal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Numeric progress + steppers */}
                <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="font-display text-xl font-black text-white">
                      {goal.currentValue}
                      <span className="text-sm font-gaming text-slate-400">
                        {' '}
                        / {goal.targetValue} {goal.unit}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          updateGoal(goal.id, {
                            currentValue: Math.max(0, Number((goal.currentValue - 1).toFixed(2))),
                          })
                        }
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200"
                        title="Decrease value"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          updateGoal(goal.id, {
                            currentValue: Number((goal.currentValue + 1).toFixed(2)),
                          })
                        }
                        className="w-8 h-8 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 flex items-center justify-center text-cyan-200"
                        title="Increase value"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-display text-sm font-bold text-cyan-300 w-12 text-right">
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <div className="h-3 rounded-full xp-bar-track">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        completed ? 'bg-gradient-to-r from-emerald-500 to-cyan-400' : 'xp-bar-fill'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Milestones */}
                {goal.milestones.length > 0 && (
                  <div className="space-y-2">
                    {goal.milestones.map((ms) => (
                      <button
                        key={ms.id}
                        onClick={() => toggleGoalMilestone(goal.id, ms.id)}
                        className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition ${
                          ms.completed
                            ? 'bg-emerald-500/12 border-emerald-500/35'
                            : 'bg-slate-900/65 border-slate-800 hover:border-purple-500/35'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            ms.completed
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                              : 'border-slate-600'
                          }`}
                        >
                          {ms.completed && <Check className="w-3 h-3" />}
                        </div>
                        <span className={`text-xs ${ms.completed ? 'line-through text-slate-400' : 'text-white'}`}>
                          {ms.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-gaming text-slate-400 pt-2 border-t border-slate-800/60">
                  <span>Start: {goal.startDate}</span>
                  <div className="flex items-center gap-2">
                    {linkedQuests > 0 && <span>{linkedQuests} linked quests</span>}
                    {linkedBoss && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/15 border border-red-500/30 text-red-300">
                        <Skull className="w-3 h-3" /> {linkedBoss.name}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Goal Modal */}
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
              onSubmit={handleSubmit}
              className="w-full max-w-lg rpg-card rounded-3xl p-6 border border-purple-500/40 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">CREATE LIFE GOAL</h2>
                <button type="button" onClick={() => setModalOpen(false)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Goal title (e.g., Complete 100 DSA Problems)"
                className="rpg-input w-full px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Why this goal matters..."
                className="rpg-input w-full px-3.5 py-2.5 text-sm resize-none"
              />

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[10px] font-gaming uppercase text-slate-400">Current</label>
                  <input
                    type="number"
                    step="any"
                    value={currentValue}
                    onChange={(e) => setCurrentValue(Number(e.target.value))}
                    className="rpg-input w-full px-3 py-2 text-xs mt-1"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-gaming uppercase text-slate-400">Target</label>
                  <input
                    type="number"
                    step="any"
                    min={1}
                    value={targetValue}
                    onChange={(e) => setTargetValue(Number(e.target.value))}
                    className="rpg-input w-full px-3 py-2 text-xs mt-1"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-gaming uppercase text-slate-400">Unit</label>
                  <input
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="problems"
                    className="rpg-input w-full px-3 py-2 text-xs mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[10px] font-gaming uppercase text-slate-400">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as QuestCategory)}
                    className="rpg-input w-full px-2 py-2 text-xs mt-1"
                  >
                    {QUEST_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-gaming uppercase text-slate-400">Start</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="rpg-input w-full px-2 py-2 text-xs mt-1"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-gaming uppercase text-slate-400">Deadline</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="rpg-input w-full px-2 py-2 text-xs mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-gaming uppercase text-slate-400">
                  Link Boss Battle (Optional)
                </label>
                <select
                  value={linkedBossId}
                  onChange={(e) => setLinkedBossId(e.target.value)}
                  className="rpg-input w-full px-3 py-2 text-xs mt-1"
                >
                  <option value="">None</option>
                  {state.bosses.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-gaming uppercase text-slate-400">Milestones</label>
                  <button
                    type="button"
                    onClick={() => setMilestones((prev) => [...prev, ''])}
                    className="text-xs font-gaming font-bold text-cyan-300"
                  >
                    + Add
                  </button>
                </div>
                {milestones.map((m, i) => (
                  <input
                    key={i}
                    value={m}
                    onChange={(e) =>
                      setMilestones((prev) => prev.map((it, idx) => (idx === i ? e.target.value : it)))
                    }
                    placeholder={`Milestone ${i + 1}`}
                    className="rpg-input w-full px-3 py-2 text-xs"
                  />
                ))}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-display text-xs font-bold"
                >
                  CREATE GOAL
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
