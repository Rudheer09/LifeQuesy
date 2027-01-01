import { AnimatePresence, motion } from 'framer-motion';
import {
  Edit3,
  Heart,
  Plus,
  Quote,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useGame } from '../context/GameContext';
import type { MotivationQuote } from '../types/game';

export function MotivationPage() {
  const {
    state,
    addMotivationQuote,
    updateMotivationQuote,
    deleteMotivationQuote,
    toggleFavoriteQuote,
    setFeaturedQuote,
  } = useGame();

  const quotes = state.motivationQuotes || [];
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [favOnly, setFavOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MotivationQuote | null>(null);
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');

  const categories = useMemo(() => {
    const s = new Set<string>();
    quotes.forEach((q) => {
      if (q.category) s.add(q.category);
    });
    return Array.from(s).sort();
  }, [quotes]);

  const filtered = useMemo(() => {
    return quotes.filter((q) => {
      if (favOnly && !q.isFavorite) return false;
      if (catFilter !== 'ALL' && q.category !== catFilter) return false;
      if (search.trim()) {
        const s = search.toLowerCase();
        return (
          q.text.toLowerCase().includes(s) ||
          (q.author || '').toLowerCase().includes(s) ||
          (q.notes || '').toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [quotes, favOnly, catFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setText('');
    setAuthor('');
    setCategory('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (q: MotivationQuote) => {
    setEditing(q);
    setText(q.text);
    setAuthor(q.author || '');
    setCategory(q.category || '');
    setNotes(q.notes || '');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (editing) {
      updateMotivationQuote(editing.id, {
        text: text.trim(),
        author: author.trim() || undefined,
        category: category.trim() || undefined,
        notes: notes.trim() || undefined,
      });
    } else {
      addMotivationQuote({ text, author, category, notes });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-gaming tracking-[0.22em] text-purple-300 uppercase">
            <Quote className="w-3.5 h-3.5" />
            Personal Quote Collection
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            MY MOTIVATION
          </h1>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display text-xs font-bold tracking-widest text-white shadow-lg shadow-purple-500/25"
        >
          <Plus className="w-4 h-4" />
          ADD QUOTE
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] sm:flex-none sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your quotes..."
            className="rpg-input w-full pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rpg-input px-3 py-2 text-xs"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button
          onClick={() => setFavOnly((f) => !f)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-gaming font-bold border transition ${
            favOnly ? 'bg-pink-500/20 border-pink-400/50 text-pink-200' : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${favOnly ? 'fill-pink-400 text-pink-400' : ''}`} />
          Favourites
        </button>
      </div>

      {/* Quotes Grid */}
      {filtered.length === 0 ? (
        <div className="rpg-card rounded-3xl p-12 text-center">
          <Quote className="w-10 h-10 text-purple-400/60 mx-auto mb-3" />
          <p className="font-display text-sm text-slate-200 mb-1">
            Add your first motivational quote.
          </p>
          <p className="text-xs text-slate-500 mb-4">
            Save words that genuinely move you. No predefined quotes are inserted.
          </p>
          <button
            onClick={openAdd}
            className="px-4 py-2 rounded-xl bg-purple-600/25 border border-purple-500/40 text-purple-200 text-xs font-gaming font-bold"
          >
            + Add Quote
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((q) => {
            const isFeatured = state.featuredQuoteId === q.id;
            return (
              <div
                key={q.id}
                className={`rpg-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 border ${
                  isFeatured ? 'border-cyan-400/50 bg-cyan-950/10' : 'border-slate-800'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {isFeatured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-gaming font-bold uppercase">
                          <Sparkles className="w-3 h-3" /> Featured on Dashboard
                        </span>
                      )}
                      {q.category && (
                        <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 text-[10px] font-gaming uppercase">
                          {q.category}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => toggleFavoriteQuote(q.id)}
                      className="p-1 text-slate-400 hover:text-pink-400"
                      title="Favourite"
                    >
                      <Heart className={`w-4 h-4 ${q.isFavorite ? 'fill-pink-400 text-pink-400' : ''}`} />
                    </button>
                  </div>

                  <p className="text-sm sm:text-base font-medium text-white leading-relaxed italic">
                    &ldquo;{q.text}&rdquo;
                  </p>
                  {q.author && (
                    <div className="text-xs font-gaming text-slate-400">— {q.author}</div>
                  )}
                  {q.notes && (
                    <p className="text-xs text-slate-500 border-l-2 border-purple-500/40 pl-2.5">
                      {q.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800/70">
                  <button
                    onClick={() => setFeaturedQuote(q.id)}
                    disabled={isFeatured}
                    className={`text-[11px] font-gaming font-bold ${
                      isFeatured ? 'text-cyan-400 cursor-default' : 'text-purple-300 hover:text-cyan-300'
                    }`}
                  >
                    {isFeatured ? 'Shown on Dashboard' : 'Feature on Dashboard'}
                  </button>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(q)} className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm('Delete this quote?')) deleteMotivationQuote(q.id);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
            <motion.form initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.94, opacity: 0 }} onClick={(e) => e.stopPropagation()} onSubmit={handleSave} className="w-full max-w-lg rpg-card rounded-3xl p-6 border border-purple-500/40 space-y-3.5">
              <div className="flex justify-between items-center">
                <h2 className="font-display text-base font-bold text-white">
                  {editing ? 'EDIT QUOTE' : 'ADD MOTIVATIONAL QUOTE'}
                </h2>
                <button type="button" onClick={() => setModalOpen(false)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <textarea
                required
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write your quotation here..."
                className="rpg-input w-full px-3.5 py-2.5 text-sm resize-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author (optional)" className="rpg-input px-3 py-2 text-xs" />
                <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category (optional)" className="rpg-input px-3 py-2 text-xs" />
              </div>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Personal notes (optional)"
                className="rpg-input w-full px-3 py-2 text-xs resize-none"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 font-display text-xs font-bold text-white">Save Quote</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
