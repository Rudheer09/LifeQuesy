import { AnimatePresence, motion } from 'framer-motion';
import {
  Edit3,
  Heart,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useGame } from '../context/GameContext';
import type { MoneyPlan, MoneyPlanIdeaStatus, QuestPriority } from '../types/game';

const STATUSES: MoneyPlanIdeaStatus[] = [
  'New idea',
  'Researching',
  'Planning',
  'In progress',
  'Completed',
  'On hold',
];

const PRIORITIES: QuestPriority[] = ['Low', 'Medium', 'High', 'Critical'];

export function MoneyIdeasPage() {
  const { state, addMoneyPlan, updateMoneyPlan, deleteMoneyPlan } = useGame();
  const ideas = state.moneyPlans || [];

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [catFilter, setCatFilter] = useState('ALL');
  const [favOnly, setFavOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MoneyPlan | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState<QuestPriority>('Medium');
  const [status, setStatus] = useState<MoneyPlanIdeaStatus>('New idea');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');

  const allCategories = useMemo(() => {
    const s = new Set<string>(state.myLifeMeta?.customCategories || []);
    ideas.forEach((i) => {
      if (i.category) s.add(i.category);
    });
    return Array.from(s).sort();
  }, [ideas, state.myLifeMeta?.customCategories]);

  const filtered = useMemo(() => {
    return ideas.filter((i) => {
      if (favOnly && !i.isFavorite) return false;
      if (statusFilter !== 'ALL' && i.status !== statusFilter) return false;
      if (catFilter !== 'ALL' && i.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          (i.notes || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [ideas, favOnly, statusFilter, catFilter, search]);

  const activeCount = ideas.filter((i) => !['Completed', 'On hold'].includes(i.status)).length;
  const inProgressCount = ideas.filter((i) => i.status === 'In progress').length;

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategory('');
    setPriority('Medium');
    setStatus('New idea');
    setTargetDate('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (i: MoneyPlan) => {
    setEditing(i);
    setTitle(i.title);
    setDescription(i.description);
    setCategory(i.category || '');
    setPriority(i.priority);
    setStatus(
      (STATUSES.includes(i.status as MoneyPlanIdeaStatus) ? i.status : 'New idea') as MoneyPlanIdeaStatus
    );
    setTargetDate(i.targetDate);
    setNotes(i.notes);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      description: description.trim(),
      category: category.trim() || undefined,
      priority,
      status,
      targetDate,
      notes: notes.trim(),
    };
    if (editing) updateMoneyPlan(editing.id, payload);
    else addMoneyPlan(payload);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-gaming tracking-[0.22em] text-amber-300 uppercase">
            <Wallet className="w-3.5 h-3.5" />
            Personal Ideas Notebook
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            MY MONEY IDEAS
          </h1>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-purple-600 font-display text-xs font-bold tracking-widest text-white"
        >
          <Plus className="w-4 h-4" />
          ADD MONEY IDEA
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rpg-card rounded-2xl p-4 text-center">
          <div className="text-[10px] font-gaming uppercase text-slate-400">Total Ideas</div>
          <div className="font-display text-2xl font-bold text-white mt-0.5">{ideas.length}</div>
        </div>
        <div className="rpg-card rounded-2xl p-4 text-center">
          <div className="text-[10px] font-gaming uppercase text-slate-400">Active Ideas</div>
          <div className="font-display text-2xl font-bold text-amber-300 mt-0.5">{activeCount}</div>
        </div>
        <div className="rpg-card rounded-2xl p-4 text-center">
          <div className="text-[10px] font-gaming uppercase text-slate-400">In Progress</div>
          <div className="font-display text-2xl font-bold text-cyan-300 mt-0.5">{inProgressCount}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] sm:flex-none sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ideas..."
            className="rpg-input w-full pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rpg-input px-3 py-2 text-xs">
          <option value="ALL">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="rpg-input px-3 py-2 text-xs">
          <option value="ALL">All Categories</option>
          {allCategories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button
          onClick={() => setFavOnly((f) => !f)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-gaming font-bold border ${
            favOnly ? 'bg-pink-500/20 border-pink-400/50 text-pink-200' : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${favOnly ? 'fill-pink-400 text-pink-400' : ''}`} />
          Favourites
        </button>
      </div>

      {/* Ideas Grid */}
      {filtered.length === 0 ? (
        <div className="rpg-card rounded-3xl p-12 text-center">
          <Wallet className="w-10 h-10 text-amber-400/60 mx-auto mb-3" />
          <p className="font-display text-sm text-slate-200 mb-1">
            No money ideas yet.
          </p>
          <p className="text-xs text-slate-500 mb-4">
            Capture business opportunities, income sources, and financial ambitions in your own words.
          </p>
          <button onClick={openAdd} className="px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-gaming font-bold">
            + Add Money Idea
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="rpg-card rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-gaming">
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 uppercase font-bold">
                      {item.status}
                    </span>
                    {item.category && (
                      <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300">
                        {item.category}
                      </span>
                    )}
                    <span className="text-slate-400">{item.priority}</span>
                  </div>
                  <button
                    onClick={() => updateMoneyPlan(item.id, { isFavorite: !item.isFavorite })}
                    className="p-1 text-slate-400 hover:text-pink-400"
                  >
                    <Heart className={`w-4 h-4 ${item.isFavorite ? 'fill-pink-400 text-pink-400' : ''}`} />
                  </button>
                </div>
                <h3 className="font-display text-sm font-bold text-white">{item.title}</h3>
                {item.description && (
                  <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>
                )}
                {item.notes && (
                  <p className="text-[11px] text-slate-500 border-l-2 border-amber-500/40 pl-2.5">
                    {item.notes}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-800/70 text-[11px] font-gaming text-slate-500">
                <span>{item.targetDate ? `Target: ${item.targetDate}` : `Added ${item.createdAt.slice(0, 10)}`}</span>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(item)} className="p-1 text-slate-400 hover:text-cyan-300"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button
                    onClick={() => {
                      if (window.confirm('Delete this money idea?')) deleteMoneyPlan(item.id);
                    }}
                    className="p-1 text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
            <motion.form initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.94, opacity: 0 }} onClick={(e) => e.stopPropagation()} onSubmit={handleSave} className="w-full max-w-lg rpg-card rounded-3xl p-6 border border-amber-500/40 space-y-3.5">
              <div className="flex justify-between items-center">
                <h2 className="font-display text-base font-bold text-white">
                  {editing ? 'EDIT MONEY IDEA' : 'ADD MONEY IDEA'}
                </h2>
                <button type="button" onClick={() => setModalOpen(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Idea title *" className="rpg-input w-full px-3.5 py-2.5 text-sm" />
              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="rpg-input w-full px-3.5 py-2 text-xs resize-none" />
              <div className="grid grid-cols-2 gap-3">
                <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category (custom)" className="rpg-input px-3 py-2 text-xs" />
                <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="rpg-input px-3 py-2 text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={status} onChange={(e) => setStatus(e.target.value as MoneyPlanIdeaStatus)} className="rpg-input px-3 py-2 text-xs">
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={priority} onChange={(e) => setPriority(e.target.value as QuestPriority)} className="rpg-input px-3 py-2 text-xs">
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Personal notes..." className="rpg-input w-full px-3.5 py-2 text-xs resize-none" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 font-display text-xs font-bold text-white">Save Idea</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
