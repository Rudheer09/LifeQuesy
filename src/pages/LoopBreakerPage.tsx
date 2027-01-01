import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CircularProgress } from '../components/CircularProgress';
import { useGame } from '../context/GameContext';
import type { ThoughtLoopCategory, ThoughtLoopEpisode } from '../types/game';
import {
  addDaysKey,
  daysBetweenKeys,
  getLastNDaysKeys,
  getMonthCalendarCells,
  getTodayKey,
} from '../utils/gameLogic';
import {
  calculateAwarenessStreak,
  calculateRedirectionStreak,
  EMPTY_LOOP_BREAKER,
  getFrequencyChange,
  getLoopStatsForRange,
  getPeriodBounds,
  THOUGHT_LOOP_CATEGORIES,
} from '../utils/loopBreakerMetrics';
import { getStartOfMonthKey, getStartOfWeekKey, getStartOfYearKey } from '../utils/metrics';

export function LoopBreakerPage() {
  const {
    state,
    addThoughtPattern,
    updateThoughtPattern,
    deleteThoughtPattern,
    addThoughtLoopEpisode,
    updateThoughtLoopEpisode,
    deleteThoughtLoopEpisode,
    saveAwarenessReview,
    updateLoopBreakerGoal,
  } = useGame();

  const lb = state.loopBreaker ?? EMPTY_LOOP_BREAKER;
  const today = getTodayKey();

  const [tab, setTab] = useState<'overview' | 'patterns' | 'history' | 'analytics' | 'review'>('overview');
  const [analyticsPeriod, setAnalyticsPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Log / Edit Episode Modal
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [editingEp, setEditingEp] = useState<ThoughtLoopEpisode | null>(null);
  const [patternMode, setPatternMode] = useState<'existing' | 'new'>('new');
  const [epPatternId, setEpPatternId] = useState('');
  const [epTitle, setEpTitle] = useState('');
  const [epDesc, setEpDesc] = useState('');
  const [epCategory, setEpCategory] = useState<ThoughtLoopCategory>('Future imagination');
  const [epTrigger, setEpTrigger] = useState('');
  const [epIntensity, setEpIntensity] = useState(5);
  const [epDuration, setEpDuration] = useState(10);
  const [epReps, setEpReps] = useState(1);
  const [epRecognized, setEpRecognized] = useState(true);
  const [epRedirected, setEpRedirected] = useState(true);
  const [epAction, setEpAction] = useState('');
  const [epNotes, setEpNotes] = useState('');

  // New Pattern inline modal
  const [newPatternOpen, setNewPatternOpen] = useState(false);
  const [npTitle, setNpTitle] = useState('');
  const [npDesc, setNpDesc] = useState('');
  const [npCat, setNpCat] = useState<ThoughtLoopCategory>('Future imagination');

  // Rename pattern
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');

  // Daily Awareness Review
  const [reviewDate, setReviewDate] = useState(today);
  const existingRev = lb.reviews.find((r) => r.date === reviewDate);
  const [revNoticed, setRevNoticed] = useState(existingRev?.noticedCount ?? 0);
  const [revMostFreq, setRevMostFreq] = useState(existingRev?.mostFrequentThought ?? '');
  const [revTrigger, setRevTrigger] = useState(existingRev?.mainTrigger ?? '');
  const [revRecog, setRevRecog] = useState(existingRev?.recognizedLoop ?? true);
  const [revRedir, setRevRedir] = useState(existingRev?.redirectedAttention ?? true);
  const [revHelped, setRevHelped] = useState(existingRev?.whatHelped ?? '');
  const [revTomorrow, setRevTomorrow] = useState(existingRev?.tryTomorrow ?? '');
  const [revSelfSuccess, setRevSelfSuccess] = useState(existingRev?.selfAssessedSuccess ?? false);

  // Core Metrics
  const todayStats = useMemo(() => getLoopStatsForRange(lb, today, today), [lb, today]);
  const weekStats = useMemo(() => getLoopStatsForRange(lb, getStartOfWeekKey(today), today), [lb, today]);
  const monthStats = useMemo(() => getLoopStatsForRange(lb, getStartOfMonthKey(today), today), [lb, today]);
  const yearStats = useMemo(() => getLoopStatsForRange(lb, getStartOfYearKey(today), today), [lb, today]);
  const allStats = useMemo(() => getLoopStatsForRange(lb, '2000-01-01', '2999-12-31'), [lb]);
  const awarenessStreak = useMemo(() => calculateAwarenessStreak(lb, today), [lb, today]);
  const redirectionStreak = useMemo(() => calculateRedirectionStreak(lb, today), [lb, today]);

  // Analytics period & equivalent previous period
  const { startKey, endKey } = getPeriodBounds(analyticsPeriod, today);
  const span = Math.max(1, daysBetweenKeys(startKey, endKey) + 1);
  const prevEnd = addDaysKey(startKey, -1);
  const prevStart = addDaysKey(prevEnd, -(span - 1));
  const curAStats = useMemo(() => getLoopStatsForRange(lb, startKey, endKey), [lb, startKey, endKey]);
  const prevAStats = useMemo(() => getLoopStatsForRange(lb, prevStart, prevEnd), [lb, prevStart, prevEnd]);
  const freqChange = getFrequencyChange(curAStats.totalEpisodes, prevAStats.totalEpisodes);

  // Calendar cells for current month
  const nowDate = useMemo(() => new Date(), []);
  const calCells = useMemo(
    () => getMonthCalendarCells(nowDate.getFullYear(), nowDate.getMonth()),
    [nowDate]
  );
  const reviewDateSet = useMemo(() => new Set(lb.reviews.map((r) => r.date)), [lb.reviews]);

  // Selected pattern details
  const selectedPattern = lb.patterns.find((p) => p.id === selectedPatternId) || null;
  const selectedPatternEps = useMemo(
    () => lb.episodes.filter((e) => e.patternId === selectedPatternId).sort((a, b) => (a.date < b.date ? 1 : -1)),
    [lb.episodes, selectedPatternId]
  );
  const selectedPatternHistory = useMemo(() => {
    const keys = getLastNDaysKeys(14, today);
    return keys.map((k) => ({
      day: k.slice(5),
      count: selectedPatternEps.filter((e) => e.date === k).length,
    }));
  }, [selectedPatternEps, today]);

  // Daily chart (last 14 days)
  const dailyChart = useMemo(() => {
    const keys = getLastNDaysKeys(14, today);
    return keys.map((k) => {
      const eps = lb.episodes.filter((e) => e.date === k);
      const redir = eps.filter((e) => e.redirected).length;
      const mins = eps.reduce((s, e) => s + e.durationMinutes, 0);
      return {
        day: k.slice(5),
        episodes: eps.length,
        minutes: mins,
        redirPct: eps.length > 0 ? Math.round((redir / eps.length) * 100) : 0,
      };
    });
  }, [lb.episodes, today]);

  // Weekly comparison (last 4 weeks)
  const weeklyComp = useMemo(() => {
    return [3, 2, 1, 0].map((w) => {
      const e = addDaysKey(today, -w * 7);
      const s = addDaysKey(e, -6);
      const st = getLoopStatsForRange(lb, s, e);
      return { label: w === 0 ? 'This Wk' : `${w}w ago`, episodes: st.totalEpisodes };
    });
  }, [lb, today]);

  // Monthly frequency (last 6 months)
  const monthlyComp = useMemo(() => {
    const out = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - i, 1);
      const mStr = String(d.getMonth() + 1).padStart(2, '0');
      const s = `${d.getFullYear()}-${mStr}-01`;
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      const e = `${d.getFullYear()}-${mStr}-${String(last).padStart(2, '0')}`;
      const st = getLoopStatsForRange(lb, s, e);
      out.push({ month: d.toLocaleDateString(undefined, { month: 'short' }), episodes: st.totalEpisodes });
    }
    return out;
  }, [lb, nowDate]);

  // Individual pattern totals chart
  const patternTotalsChart = useMemo(() => {
    return lb.patterns
      .map((p) => ({
        title: p.title.length > 16 ? `${p.title.slice(0, 16)}…` : p.title,
        count: lb.episodes.filter((e) => e.patternId === p.id).length,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [lb.patterns, lb.episodes]);

  const openLogModal = (ep?: ThoughtLoopEpisode) => {
    if (ep) {
      setEditingEp(ep);
      setPatternMode('existing');
      setEpPatternId(ep.patternId);
      setEpTitle(ep.title);
      setEpDesc(ep.description);
      setEpCategory(ep.category);
      setEpTrigger(ep.trigger);
      setEpIntensity(ep.intensity);
      setEpDuration(ep.durationMinutes);
      setEpReps(ep.repetitions);
      setEpRecognized(ep.recognized);
      setEpRedirected(ep.redirected);
      setEpAction(ep.redirectionAction);
      setEpNotes(ep.notes);
    } else {
      setEditingEp(null);
      setPatternMode(lb.patterns.length > 0 ? 'existing' : 'new');
      setEpPatternId(lb.patterns[0]?.id || '');
      setEpTitle('');
      setEpDesc('');
      setEpCategory('Future imagination');
      setEpTrigger('');
      setEpIntensity(5);
      setEpDuration(10);
      setEpReps(1);
      setEpRecognized(true);
      setEpRedirected(true);
      setEpAction('');
      setEpNotes('');
    }
    setLogModalOpen(true);
  };

  const handleSaveEpisode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!epTitle.trim()) return;
    let pid = epPatternId;
    if (!editingEp && (patternMode === 'new' || !pid)) {
      pid = addThoughtPattern({
        title: epTitle.trim(),
        description: epDesc.trim(),
        category: epCategory,
        responseNotes: '',
      });
    }
    const payload = {
      patternId: pid,
      title: epTitle.trim(),
      description: epDesc.trim(),
      category: epCategory,
      trigger: epTrigger.trim() || 'Unspecified',
      intensity: epIntensity,
      durationMinutes: Math.max(1, epDuration),
      repetitions: Math.max(1, epReps),
      recognized: epRecognized,
      redirected: epRedirected,
      redirectionAction: epAction.trim(),
      notes: epNotes.trim(),
      date: editingEp?.date || today,
    };
    if (editingEp) {
      updateThoughtLoopEpisode(editingEp.id, payload);
    } else {
      addThoughtLoopEpisode(payload);
    }
    setLogModalOpen(false);
  };

  const filteredEpisodes = useMemo(() => {
    return lb.episodes.filter((e) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        e.title.toLowerCase().includes(q) ||
        e.trigger.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
      );
    });
  }, [lb.episodes, search]);

  const tooltipStyle = {
    backgroundColor: '#0b1020',
    border: '1px solid rgba(168,85,247,0.4)',
    borderRadius: '12px',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-gaming tracking-[0.22em] text-purple-300 uppercase">
            <RefreshCw className="w-3.5 h-3.5" />
            Private Mental-Awareness Module
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            LOOP BREAKER
          </h1>
        </div>
        <button
          onClick={() => openLogModal()}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display text-xs font-bold tracking-widest text-white shadow-lg shadow-purple-500/25 hover:brightness-110 transition"
        >
          <Plus className="w-4 h-4" />
          LOG THOUGHT LOOP
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap p-1 rounded-2xl bg-slate-900/90 border border-slate-800 self-start gap-1">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'patterns', label: `Patterns (${lb.patterns.length})` },
            { id: 'history', label: `Log (${lb.episodes.length})` },
            { id: 'analytics', label: 'Analytics' },
            { id: 'review', label: 'Daily Review' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-gaming font-bold uppercase tracking-wider transition ${
              tab === t.id
                ? 'bg-gradient-to-r from-purple-600/40 to-blue-600/40 text-white border border-purple-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          {/* 11 KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {[
              { label: 'Today Episodes', val: todayStats.totalEpisodes, color: 'text-white' },
              { label: 'This Week', val: weekStats.totalEpisodes, color: 'text-blue-300' },
              { label: 'This Month', val: monthStats.totalEpisodes, color: 'text-purple-300' },
              { label: 'This Year', val: yearStats.totalEpisodes, color: 'text-cyan-300' },
              { label: 'Total Time in Loops', val: `${allStats.totalMinutes}m`, color: 'text-amber-300' },
              { label: 'Unique Patterns', val: lb.patterns.length, color: 'text-purple-200' },
              { label: 'Avg Reps / Pattern', val: allStats.avgRepsPerPattern, color: 'text-slate-200' },
              { label: 'Redirected / Not', val: `${allStats.redirected} / ${allStats.notRedirected}`, color: 'text-emerald-300' },
            ].map((k) => (
              <div key={k.label} className="rpg-card rounded-2xl p-4">
                <div className="text-[10px] font-gaming uppercase text-slate-400">{k.label}</div>
                <div className={`font-display text-2xl font-bold mt-1 ${k.color}`}>{k.val}</div>
              </div>
            ))}
          </div>

          {/* Awareness Streak & Redirection Streak */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rpg-card rounded-3xl p-6 flex flex-col sm:flex-row items-center gap-6 border border-cyan-500/30">
              <CircularProgress value={awarenessStreak.monthConsistencyPct} size={130} color="#22d3ee" label="Month" />
              <div className="space-y-2 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-gaming font-bold uppercase text-cyan-300">
                  <Eye className="w-4 h-4" /> AWARENESS STREAK
                </div>
                <div className="font-display text-3xl font-black text-white">
                  {awarenessStreak.current} {awarenessStreak.current === 1 ? 'DAY' : 'DAYS'}
                </div>
                <p className="text-xs text-slate-400">
                  Consecutive days completing a thought-awareness review (separate from days without thoughts).
                </p>
                <div className="flex flex-wrap justify-center sm:justify-start gap-3 text-[11px] font-gaming text-slate-300 pt-1">
                  <span>Longest: <strong className="text-cyan-300">{awarenessStreak.longest}d</strong></span>
                  <span>Reviewed: <strong>{awarenessStreak.totalReviewed}</strong></span>
                  <span>Tracked: <strong>{awarenessStreak.totalTrackedDays}</strong></span>
                </div>
              </div>
            </div>

            <div className="rpg-card rounded-3xl p-6 flex flex-col justify-between gap-4 border border-purple-500/30">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-gaming font-bold uppercase text-purple-300">
                    <CheckCircle2 className="w-4 h-4" /> REDIRECTION STREAK
                  </div>
                  <div className="font-display text-3xl font-black text-white mt-1">
                    {redirectionStreak.current} {redirectionStreak.current === 1 ? 'DAY' : 'DAYS'}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Longest: <strong className="text-purple-300">{redirectionStreak.longest}d</strong> &bull; Goal: redirect ≥ <strong className="text-white">{lb.redirectionGoalPct}%</strong> of logged episodes.
                  </p>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-gaming uppercase text-slate-400">
                  Daily Redirection Goal: {lb.redirectionGoalPct}%
                </label>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={lb.redirectionGoalPct}
                  onChange={(e) => updateLoopBreakerGoal(Number(e.target.value))}
                  className="w-full accent-purple-500 mt-1"
                />
              </div>
            </div>
          </div>

          {/* Awareness Streak Calendar */}
          <div className="rpg-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <CalendarDays className="w-4 h-4 text-cyan-300" />
              <h2 className="font-display text-sm font-bold text-white">AWARENESS REVIEW CALENDAR</h2>
            </div>
            <div className="grid grid-cols-7 gap-1.5 mb-2 text-center text-[10px] font-gaming uppercase text-slate-500">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {calCells.map((key, idx) => {
                if (!key) return <div key={`e_${idx}`} />;
                const isFuture = key > today;
                const reviewed = reviewDateSet.has(key);
                return (
                  <div
                    key={key}
                    className={`aspect-square rounded-xl border flex items-center justify-center text-xs font-gaming font-bold ${
                      isFuture
                        ? 'bg-slate-950/50 border-slate-900 text-slate-700'
                        : reviewed
                        ? 'bg-cyan-500/30 border-cyan-400/60 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-500'
                    } ${key === today ? 'ring-2 ring-purple-400' : ''}`}
                  >
                    {Number(key.slice(8))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'patterns' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              onClick={() => setNewPatternOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600/25 border border-purple-500/40 text-xs font-gaming font-bold text-purple-200"
            >
              <Plus className="w-4 h-4" /> Create Thought Pattern
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="space-y-3 lg:col-span-1">
              {lb.patterns.length === 0 ? (
                <div className="rpg-card rounded-2xl p-6 text-center text-xs text-slate-400">
                  No recurring patterns yet. Create one or log an episode.
                </div>
              ) : (
                lb.patterns.map((p) => {
                  const count = lb.episodes.filter((e) => e.patternId === p.id).length;
                  const active = selectedPatternId === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPatternId(p.id)}
                      className={`rpg-card rounded-2xl p-4 cursor-pointer border transition ${
                        active ? 'border-cyan-400/60 bg-cyan-950/15' : 'border-slate-800 hover:border-purple-500/40'
                      }`}
                    >
                      {renameId === p.id ? (
                        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                          <input value={renameVal} onChange={(e) => setRenameVal(e.target.value)} className="rpg-input flex-1 px-2 py-1 text-xs" />
                          <button
                            onClick={() => {
                              if (renameVal.trim()) updateThoughtPattern(p.id, { title: renameVal.trim() });
                              setRenameId(null);
                            }}
                            className="px-2 py-1 rounded bg-cyan-500 text-slate-950 text-xs font-bold"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-white">{p.title}</div>
                            <div className="text-[10px] font-gaming text-slate-400 mt-0.5">{p.category} • {count} episodes</div>
                          </div>
                          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                            <button onClick={() => { setRenameId(p.id); setRenameVal(p.title); }} className="p-1 text-slate-400 hover:text-cyan-300"><Edit3 className="w-3.5 h-3.5" /></button>
                            <button onClick={() => deleteThoughtPattern(p.id)} className="p-1 text-slate-400 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="lg:col-span-2">
              {!selectedPattern ? (
                <div className="rpg-card rounded-3xl p-10 text-center text-xs text-slate-400">
                  Select a thought pattern on the left to view its detailed history, triggers, and response notes.
                </div>
              ) : (
                <div className="rpg-card rounded-3xl p-6 space-y-4">
                  <div>
                    <span className="text-[10px] font-gaming uppercase px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">{selectedPattern.category}</span>
                    <h2 className="font-display text-xl font-bold text-white mt-2">{selectedPattern.title}</h2>
                    {selectedPattern.description && <p className="text-xs text-slate-400 mt-1">{selectedPattern.description}</p>}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="p-3 rounded-xl bg-slate-900/70">
                      <div className="text-[10px] font-gaming text-slate-400">Total Episodes</div>
                      <div className="font-display text-lg font-bold text-white">{selectedPatternEps.length}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/70">
                      <div className="text-[10px] font-gaming text-slate-400">Total Time</div>
                      <div className="font-display text-lg font-bold text-amber-300">{selectedPatternEps.reduce((s, e) => s + e.durationMinutes, 0)}m</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/70">
                      <div className="text-[10px] font-gaming text-slate-400">Avg Intensity</div>
                      <div className="font-display text-lg font-bold text-purple-300">
                        {selectedPatternEps.length > 0 ? (selectedPatternEps.reduce((s, e) => s + e.intensity, 0) / selectedPatternEps.length).toFixed(1) : 0}/10
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/70">
                      <div className="text-[10px] font-gaming text-slate-400">Redirected</div>
                      <div className="font-display text-lg font-bold text-emerald-300">{selectedPatternEps.filter((e) => e.redirected).length}</div>
                    </div>
                  </div>
                  <div className="text-[11px] font-gaming text-slate-400">
                    First: {selectedPatternEps[0]?.date || '-'} • Last: {selectedPatternEps[selectedPatternEps.length - 1]?.date || '-'}
                  </div>
                  <div className="h-[200px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={selectedPatternHistory}>
                        <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} />
                        <YAxis allowDecimals={false} stroke="#64748b" fontSize={10} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="count" name="Episodes" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div>
                    <label className="text-[10px] font-gaming uppercase text-slate-400">How I respond to this pattern</label>
                    <textarea
                      rows={3}
                      value={selectedPattern.responseNotes}
                      onChange={(e) => updateThoughtPattern(selectedPattern.id, { responseNotes: e.target.value })}
                      placeholder="Write your go-to redirection strategy or grounded reminder..."
                      className="rpg-input w-full px-3 py-2 text-xs mt-1 resize-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search episodes, triggers..." className="rpg-input w-full pl-9 pr-3 py-2 text-xs" />
          </div>
          {filteredEpisodes.length === 0 ? (
            <div className="rpg-card rounded-3xl p-10 text-center text-xs text-slate-400">No episodes logged yet.</div>
          ) : (
            <div className="space-y-2.5">
              {filteredEpisodes.map((ep) => (
                <div key={ep.id} className="rpg-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-gaming mb-1">
                      <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">{ep.category}</span>
                      <span className="text-slate-400">{ep.date} • {ep.timestamp.slice(11, 16)}</span>
                      <span className={ep.redirected ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                        {ep.redirected ? 'Redirected' : 'Not Redirected'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white">{ep.title}</div>
                    <div className="text-xs text-slate-400">
                      Trigger: {ep.trigger} • {ep.durationMinutes}m • Intensity {ep.intensity}/10 • Reps: {ep.repetitions}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button onClick={() => openLogModal(ep)} className="p-2 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800"><Edit3 className="w-4 h-4" /></button>
                    <button onClick={() => deleteThoughtLoopEpisode(ep.id)} className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'analytics' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-2xl bg-slate-900 border border-slate-800 gap-1">
              {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setAnalyticsPeriod(p)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-gaming font-bold uppercase ${analyticsPeriod === p ? 'bg-purple-600/40 text-white' : 'text-slate-400'}`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="text-xs font-gaming text-slate-300">
              Recorded frequency change vs prior period:{' '}
              <span className="text-cyan-300 font-bold">{freqChange.label}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Episodes</div>
              <div className="font-display text-2xl font-bold text-white">{curAStats.totalEpisodes}</div>
            </div>
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Avg Duration</div>
              <div className="font-display text-2xl font-bold text-amber-300">{curAStats.avgDuration}m</div>
            </div>
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Avg Intensity</div>
              <div className="font-display text-2xl font-bold text-purple-300">{curAStats.avgIntensity}/10</div>
            </div>
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Redirection %</div>
              <div className="font-display text-2xl font-bold text-emerald-300">{curAStats.redirectionPct !== null ? `${curAStats.redirectionPct}%` : 'N/A'}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rpg-card rounded-3xl p-5">
              <h2 className="font-display text-xs font-bold text-white mb-3">DAILY EPISODE COUNT (14D)</h2>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="episodes" name="Episodes" fill="#a855f7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rpg-card rounded-3xl p-5">
              <h2 className="font-display text-xs font-bold text-white mb-3">WEEKLY EPISODE COMPARISON</h2>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyComp}>
                    <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="episodes" name="Episodes" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rpg-card rounded-3xl p-5">
              <h2 className="font-display text-xs font-bold text-white mb-3">MONTHLY FREQUENCY (6M)</h2>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyComp}>
                    <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line type="monotone" dataKey="episodes" name="Episodes" stroke="#22d3ee" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rpg-card rounded-3xl p-5">
              <h2 className="font-display text-xs font-bold text-white mb-3">TIME SPENT IN LOOPS (MIN)</h2>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyChart}>
                    <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="minutes" name="Minutes" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rpg-card rounded-3xl p-5">
              <h2 className="font-display text-xs font-bold text-white mb-3">REDIRECTION PERFORMANCE (%)</h2>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyChart}>
                    <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis domain={[0, 100]} stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line type="monotone" dataKey="redirPct" name="Redirected %" stroke="#10b981" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rpg-card rounded-3xl p-5">
              <h2 className="font-display text-xs font-bold text-white mb-3">TOP THOUGHT PATTERNS</h2>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={patternTotalsChart}>
                    <XAxis dataKey="title" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="Episodes" fill="#ec4899" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Note: Changes in recorded episode frequency are displayed neutrally and do not represent a clinical or psychological measurement.
          </p>
        </div>
      )}

      {tab === 'review' && (
        <div className="rpg-card rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-white">DAILY AWARENESS REVIEW</h2>
              <p className="text-xs text-slate-400">Completing this review counts toward your Awareness Streak.</p>
            </div>
            <input type="date" max={today} value={reviewDate} onChange={(e) => setReviewDate(e.target.value)} className="rpg-input px-3 py-2 text-xs" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="text-[10px] font-gaming uppercase text-slate-400">Repetitive thoughts noticed today</label>
              <input type="number" min={0} value={revNoticed} onChange={(e) => setRevNoticed(Number(e.target.value))} className="rpg-input w-full px-3 py-2 text-xs mt-1" />
            </div>
            <div>
              <label className="text-[10px] font-gaming uppercase text-slate-400">Most frequent thought</label>
              <input value={revMostFreq} onChange={(e) => setRevMostFreq(e.target.value)} className="rpg-input w-full px-3 py-2 text-xs mt-1" />
            </div>
            <div>
              <label className="text-[10px] font-gaming uppercase text-slate-400">Main trigger</label>
              <input value={revTrigger} onChange={(e) => setRevTrigger(e.target.value)} className="rpg-input w-full px-3 py-2 text-xs mt-1" />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-4">
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={revRecog} onChange={(e) => setRevRecog(e.target.checked)} className="accent-cyan-400" /> Recognized loop</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={revRedir} onChange={(e) => setRevRedir(e.target.checked)} className="accent-purple-500" /> Redirected attention</label>
            </div>
            <textarea rows={2} value={revHelped} onChange={(e) => setRevHelped(e.target.value)} placeholder="What helped me today?" className="rpg-input px-3 py-2 text-xs resize-none" />
            <textarea rows={2} value={revTomorrow} onChange={(e) => setRevTomorrow(e.target.value)} placeholder="What should I try tomorrow?" className="rpg-input px-3 py-2 text-xs resize-none" />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={revSelfSuccess} onChange={(e) => setRevSelfSuccess(e.target.checked)} className="accent-emerald-400" />
            Self-assessment: I maintained awareness &amp; redirection today (used for Redirection Streak if 0 episodes occurred)
          </label>
          <div className="flex justify-end">
            <button
              onClick={() =>
                saveAwarenessReview({
                  date: reviewDate,
                  noticedCount: revNoticed,
                  mostFrequentThought: revMostFreq,
                  mainTrigger: revTrigger,
                  recognizedLoop: revRecog,
                  redirectedAttention: revRedir,
                  whatHelped: revHelped,
                  tryTomorrow: revTomorrow,
                  selfAssessedSuccess: revSelfSuccess,
                })
              }
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 font-display text-xs font-bold text-white"
            >
              <Save className="w-4 h-4" /> SAVE AWARENESS REVIEW
            </button>
          </div>
        </div>
      )}

      {/* Final Philosophy Banner */}
      <div className="rpg-card rounded-3xl p-6 text-center border border-purple-500/25">
        <p className="font-display text-sm sm:text-base font-bold tracking-wider text-gradient-rpg">
          &ldquo;NOTICE THE LOOP. UNDERSTAND THE PATTERN. CHOOSE YOUR NEXT ACTION.&rdquo;
        </p>
      </div>

      {/* Log Thought Loop Modal */}
      <AnimatePresence>
        {logModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setLogModalOpen(false)}>
            <motion.form initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.94, opacity: 0 }} onClick={(e) => e.stopPropagation()} onSubmit={handleSaveEpisode} className="w-full max-w-lg rpg-card rounded-3xl p-6 border border-purple-500/40 space-y-3 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <h2 className="font-display text-lg font-bold text-white">{editingEp ? 'EDIT THOUGHT LOOP' : 'LOG THOUGHT LOOP'}</h2>
                <button type="button" onClick={() => setLogModalOpen(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              {!editingEp && lb.patterns.length > 0 && (
                <div className="flex gap-2 text-xs">
                  <button type="button" onClick={() => setPatternMode('existing')} className={`flex-1 py-1.5 rounded-lg border ${patternMode === 'existing' ? 'bg-purple-600/30 border-purple-400 text-white' : 'border-slate-700 text-slate-400'}`}>Existing Pattern</button>
                  <button type="button" onClick={() => setPatternMode('new')} className={`flex-1 py-1.5 rounded-lg border ${patternMode === 'new' ? 'bg-purple-600/30 border-purple-400 text-white' : 'border-slate-700 text-slate-400'}`}>New Pattern</button>
                </div>
              )}
              {patternMode === 'existing' && lb.patterns.length > 0 && (
                <select value={epPatternId} onChange={(e) => setEpPatternId(e.target.value)} className="rpg-input w-full px-3 py-2 text-xs">
                  {lb.patterns.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              )}
              <input required value={epTitle} onChange={(e) => setEpTitle(e.target.value)} placeholder="1. Thought title *" className="rpg-input w-full px-3 py-2 text-xs" />
              <textarea rows={2} value={epDesc} onChange={(e) => setEpDesc(e.target.value)} placeholder="2. What was I repeatedly thinking about?" className="rpg-input w-full px-3 py-2 text-xs resize-none" />
              <div className="grid grid-cols-2 gap-2.5">
                <select value={epCategory} onChange={(e) => setEpCategory(e.target.value as ThoughtLoopCategory)} className="rpg-input px-3 py-2 text-xs">
                  {THOUGHT_LOOP_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input value={epTrigger} onChange={(e) => setEpTrigger(e.target.value)} placeholder="4. Trigger" className="rpg-input px-3 py-2 text-xs" />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[10px] font-gaming text-slate-400">Intensity ({epIntensity})</label>
                  <input type="range" min={1} max={10} value={epIntensity} onChange={(e) => setEpIntensity(Number(e.target.value))} className="w-full mt-1.5 accent-purple-500" />
                </div>
                <div>
                  <label className="text-[10px] font-gaming text-slate-400">Duration (m)</label>
                  <input type="number" min={1} value={epDuration} onChange={(e) => setEpDuration(Number(e.target.value))} className="rpg-input w-full px-2 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="text-[10px] font-gaming text-slate-400">Repetitions</label>
                  <input type="number" min={1} value={epReps} onChange={(e) => setEpReps(Number(e.target.value))} className="rpg-input w-full px-2 py-1.5 text-xs" />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={epRecognized} onChange={(e) => setEpRecognized(e.target.checked)} className="accent-cyan-400" /> Recognized loop</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={epRedirected} onChange={(e) => setEpRedirected(e.target.checked)} className="accent-emerald-400" /> Redirected attention</label>
              </div>
              <input value={epAction} onChange={(e) => setEpAction(e.target.value)} placeholder="10. What did I do to redirect myself?" className="rpg-input w-full px-3 py-2 text-xs" />
              <input value={epNotes} onChange={(e) => setEpNotes(e.target.value)} placeholder="11. Optional notes" className="rpg-input w-full px-3 py-2 text-xs" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setLogModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold">CANCEL</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-display text-xs font-bold">SAVE</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* New Pattern Modal */}
      <AnimatePresence>
        {newPatternOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setNewPatternOpen(false)}>
            <motion.form
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                if (!npTitle.trim()) return;
                const id = addThoughtPattern({ title: npTitle, description: npDesc, category: npCat, responseNotes: '' });
                setSelectedPatternId(id);
                setNpTitle('');
                setNpDesc('');
                setNewPatternOpen(false);
              }}
              className="w-full max-w-md rpg-card rounded-3xl p-6 border border-purple-500/40 space-y-3"
            >
              <h2 className="font-display text-base font-bold text-white">CREATE THOUGHT PATTERN</h2>
              <input required value={npTitle} onChange={(e) => setNpTitle(e.target.value)} placeholder="Pattern name (e.g., Imagining future situations)" className="rpg-input w-full px-3 py-2 text-xs" />
              <textarea rows={2} value={npDesc} onChange={(e) => setNpDesc(e.target.value)} placeholder="Description..." className="rpg-input w-full px-3 py-2 text-xs resize-none" />
              <select value={npCat} onChange={(e) => setNpCat(e.target.value as ThoughtLoopCategory)} className="rpg-input w-full px-3 py-2 text-xs">
                {THOUGHT_LOOP_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setNewPatternOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold">CANCEL</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-display text-xs font-bold">CREATE</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
