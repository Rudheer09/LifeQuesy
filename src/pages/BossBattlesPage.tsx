import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Plus,
  Skull,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import type { BossDifficulty } from '../types/game';
import { addDaysKey, getTodayKey } from '../utils/gameLogic';

export function BossBattlesPage() {
  const { state, addBoss, deleteBoss, toggleBossMilestone } = useGame();
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<BossDifficulty>('Epic');
  const [deadline, setDeadline] = useState(addDaysKey(getTodayKey(), 30));
  const [xpReward, setXpReward] = useState(400);
  const [trophyTitle, setTrophyTitle] = useState('');
  const [milestoneInputs, setMilestoneInputs] = useState<string[]>([
    '',
    '',
    '',
  ]);

  const handleAddBoss = (e: React.FormEvent) => {
    e.preventDefault();
    const validMs = milestoneInputs.filter((m) => m.trim());
    if (!name.trim() || validMs.length === 0) return;
    addBoss({
      name,
      description,
      difficulty,
      deadline,
      xpReward,
      trophyTitle,
      milestones: validMs.map((title) => ({ title, damage: 100 })),
    });
    setName('');
    setDescription('');
    setTrophyTitle('');
    setMilestoneInputs(['', '', '']);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-gaming tracking-[0.22em] text-red-400 uppercase">
            Major Life Goals
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            BOSS BATTLES
          </h1>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-red-600 via-purple-600 to-blue-600 font-display text-xs font-bold tracking-widest text-white shadow-lg shadow-red-500/20 hover:brightness-110 transition"
        >
          <Plus className="w-4 h-4" />
          SUMMON BOSS
        </button>
      </div>

      {state.bosses.length === 0 ? (
        <div className="rpg-card rounded-3xl p-12 text-center border border-red-500/20">
          <Skull className="w-12 h-12 text-red-400/70 mx-auto mb-3" />
          <h3 className="font-display text-base font-bold text-white mb-1">
            No Active Bosses
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Turn a massive life goal into a boss fight and destroy it milestone by milestone.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs font-gaming font-bold"
          >
            Summon Your First Boss
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {state.bosses.map((boss) => {
            const hpPct = Math.round((boss.currentHp / Math.max(1, boss.maxHp)) * 100);
            const defeated = boss.status === 'defeated';
            return (
              <div
                key={boss.id}
                className={`rpg-card rounded-3xl p-5 sm:p-6 border relative overflow-hidden ${
                  defeated ? 'border-amber-400/45' : 'border-red-500/30'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center border shrink-0 ${
                        defeated
                          ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                          : 'bg-red-500/15 border-red-500/40 text-red-400'
                      }`}
                    >
                      {defeated ? <Trophy className="w-6 h-6" /> : <Skull className="w-6 h-6" />}
                    </div>
                    <div>
                      <div
                        className={`text-[10px] font-gaming font-bold uppercase tracking-[0.2em] ${
                          defeated ? 'text-amber-300' : 'text-red-400'
                        }`}
                      >
                        {defeated ? 'DEFEATED' : `${boss.difficulty} BOSS`} • Due {boss.deadline}
                      </div>
                      <h2 className="font-display text-lg font-black text-white">{boss.name}</h2>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteBoss(boss.id)}
                    className="p-2 rounded-xl text-slate-500 hover:text-red-400 hover:bg-slate-800/80 transition"
                    title="Delete boss"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {boss.description && (
                  <p className="text-xs text-slate-400 mb-4 leading-relaxed">{boss.description}</p>
                )}

                {/* HP Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs font-gaming mb-1.5">
                    <span className="text-slate-400 uppercase">Boss Health</span>
                    <span className={defeated ? 'text-amber-300 font-bold' : 'text-red-300 font-bold'}>
                      {boss.currentHp} / {boss.maxHp} HP ({hpPct}%)
                    </span>
                  </div>
                  <div className="h-4 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        defeated
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                          : 'boss-hp-fill'
                      }`}
                      style={{ width: `${defeated ? 0 : hpPct}%` }}
                    />
                  </div>
                </div>

                {/* Milestones */}
                <div className="space-y-2 mb-4">
                  {boss.milestones.map((ms) => (
                    <button
                      key={ms.id}
                      onClick={() => toggleBossMilestone(boss.id, ms.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition ${
                        ms.completed
                          ? 'bg-emerald-500/12 border-emerald-500/35'
                          : 'bg-slate-900/70 border-slate-800 hover:border-red-400/45'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 ${
                          ms.completed
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                            : 'border-slate-600'
                        }`}
                      >
                        {ms.completed && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <span
                        className={`flex-1 text-xs font-medium ${
                          ms.completed ? 'line-through text-slate-400' : 'text-white'
                        }`}
                      >
                        {ms.title}
                      </span>
                      <span className="text-[11px] font-gaming font-bold text-red-300 shrink-0">
                        -{ms.damage} HP
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800/70 text-xs font-gaming">
                  <span className="text-amber-300">🏆 {boss.trophyTitle}</span>
                  <span className="text-cyan-300 font-bold">Victory Bonus: +{boss.xpReward} XP</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Boss Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleAddBoss}
              className="w-full max-w-lg rpg-card rounded-3xl p-6 border border-red-500/35 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">SUMMON NEW BOSS</h2>
                <button type="button" onClick={() => setModalOpen(false)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                  Boss Name (Major Goal) *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Master Data Structures & Algorithms"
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
                  placeholder="What does conquering this goal unlock for your life?"
                  className="rpg-input w-full px-3.5 py-2.5 text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Difficulty
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as BossDifficulty)}
                    className="rpg-input w-full px-2.5 py-2.5 text-xs"
                  >
                    <option value="Rare">Rare</option>
                    <option value="Epic">Epic</option>
                    <option value="Legendary">Legendary</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    Deadline
                  </label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="rpg-input w-full px-2.5 py-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                    XP Reward
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={50}
                    value={xpReward}
                    onChange={(e) => setXpReward(Number(e.target.value))}
                    className="rpg-input w-full px-3 py-2.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
                  Victory Trophy Title
                </label>
                <input
                  value={trophyTitle}
                  onChange={(e) => setTrophyTitle(e.target.value)}
                  placeholder="e.g., DSA Grandmaster"
                  className="rpg-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-gaming uppercase text-slate-400">
                    Milestones (Each deals 100 damage)
                  </label>
                  <button
                    type="button"
                    onClick={() => setMilestoneInputs((prev) => [...prev, ''])}
                    className="text-xs font-gaming font-bold text-cyan-300"
                  >
                    + Add Milestone
                  </button>
                </div>
                <div className="space-y-2">
                  {milestoneInputs.map((val, idx) => (
                    <input
                      key={idx}
                      value={val}
                      onChange={(e) =>
                        setMilestoneInputs((prev) =>
                          prev.map((item, i) => (i === idx ? e.target.value : item))
                        )
                      }
                      placeholder={`Milestone ${idx + 1}...`}
                      className="rpg-input w-full px-3.5 py-2 text-xs"
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-purple-600 text-white font-display text-xs font-bold tracking-wider"
                >
                  SUMMON BOSS
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
