import {
  Brain,
  Edit3,
  Plus,
  Save,
  Search,
  Trash2,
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
import { CircularProgress } from '../components/CircularProgress';
import { useGame } from '../context/GameContext';
import { addDaysKey, getTodayKey } from '../utils/gameLogic';
import { getStartOfMonthKey, getThoughtMetricsForRange } from '../utils/metrics';

export function MindSpacePage() {
  const {
    state,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    addOverthinkingEpisode,
    deleteOverthinkingEpisode,
    saveThoughtCheckIn,
  } = useGame();

  const today = getTodayKey();
  const [tab, setTab] = useState<'journal' | 'overthinking' | 'analytics'>('journal');

  // Journal state
  const [jTitle, setJTitle] = useState('');
  const [jContent, setJContent] = useState('');
  const [jTags, setJTags] = useState('');
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');

  // Overthinking episode state
  const [thought, setThought] = useState('');
  const [trigger, setTrigger] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [thoughtType, setThoughtType] = useState<'productive' | 'repetitive'>('repetitive');
  const [affectedWork, setAffectedWork] = useState(true);
  const [intensity, setIntensity] = useState(6);
  const [redirected, setRedirected] = useState(true);
  const [actionTaken, setActionTaken] = useState('');

  // Thought Control daily self-check-in
  const existingCheckIn = (state.thoughtCheckIns || []).find((c) => c.date === today);
  const [caughtCount, setCaughtCount] = useState(existingCheckIn?.caughtCount ?? 0);
  const [recognizedCount, setRecognizedCount] = useState(existingCheckIn?.recognizedCount ?? 0);
  const [redirectedCount, setRedirectedCount] = useState(existingCheckIn?.redirectedCount ?? 0);
  const [overthinkingMinutes, setOverthinkingMinutes] = useState(existingCheckIn?.overthinkingMinutes ?? 0);
  const [interferenceLevel, setInterferenceLevel] = useState(existingCheckIn?.interferenceLevel ?? 3);

  const entries = state.journalEntries || [];
  const episodes = state.overthinkingEpisodes || [];

  const allTags = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => e.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (tagFilter !== 'ALL' && !e.tags.includes(tagFilter)) return false;
      if (dateFilter && e.createdAt.slice(0, 10) !== dateFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return e.title.toLowerCase().includes(q) || e.content.toLowerCase().includes(q);
      }
      return true;
    });
  }, [entries, tagFilter, dateFilter, search]);

  const dailyMetrics = useMemo(() => getThoughtMetricsForRange(state, today, today), [state, today]);
  const weeklyMetrics = useMemo(() => getThoughtMetricsForRange(state, addDaysKey(today, -6), today), [state, today]);
  const monthlyMetrics = useMemo(() => getThoughtMetricsForRange(state, getStartOfMonthKey(today), today), [state, today]);

  const handleSaveEntry = (isDraft = false) => {
    if (!jContent.trim() && !jTitle.trim()) return;
    const tags = jTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (editingEntryId) {
      updateJournalEntry(editingEntryId, {
        title: jTitle.trim() || 'Untitled Thought',
        content: jContent,
        tags,
        isDraft,
      });
      setEditingEntryId(null);
    } else {
      addJournalEntry({ title: jTitle, content: jContent, tags, isDraft });
    }
    setJTitle('');
    setJContent('');
    setJTags('');
  };

  const handleLogEpisode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!thought.trim()) return;
    addOverthinkingEpisode({
      date: today,
      thought: thought.trim(),
      trigger: trigger.trim() || 'Unspecified',
      durationMinutes: Math.max(1, durationMinutes),
      thoughtType,
      affectedWork,
      intensity,
      redirected,
      actionTaken: actionTaken.trim(),
    });
    setThought('');
    setTrigger('');
    setActionTaken('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-gaming tracking-[0.22em] text-purple-300 uppercase">
            <Brain className="w-3.5 h-3.5" />
            Private Mental Awareness Space
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            MIND SPACE
          </h1>
        </div>
        <div className="inline-flex p-1 rounded-2xl bg-slate-900/90 border border-slate-800 self-start">
          {(
            [
              { id: 'journal', label: 'Write Thoughts' },
              { id: 'overthinking', label: 'Overthinking Tracker' },
              { id: 'analytics', label: 'Mind Analytics' },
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
      </div>

      {/* Note on healthy awareness */}
      <div className="rpg-card rounded-2xl p-4 border border-cyan-500/20 text-xs text-slate-300 leading-relaxed">
        Having thoughts is normal — never a failure. This space measures{' '}
        <span className="text-cyan-300 font-semibold">awareness, response, and redirection</span>{' '}
        back to meaningful action. It stays private to your browser.
      </div>

      {tab === 'journal' ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Distraction-free editor */}
          <div className="lg:col-span-3 rpg-card rounded-3xl p-5 sm:p-6 space-y-4">
            <input
              value={jTitle}
              onChange={(e) => setJTitle(e.target.value)}
              placeholder="Entry title (e.g., What is bothering me today?)"
              className="w-full bg-transparent border-b border-slate-800 pb-2 font-display text-lg font-bold text-white focus:outline-none focus:border-purple-400"
            />
            <textarea
              rows={10}
              value={jContent}
              onChange={(e) => setJContent(e.target.value)}
              placeholder="Write freely... What are you thinking about? Why are you overthinking? What are you worried about or grateful for?"
              className="w-full bg-slate-950/50 border border-slate-800/90 rounded-2xl p-4 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-purple-400 resize-y"
            />
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <input
                value={jTags}
                onChange={(e) => setJTags(e.target.value)}
                placeholder="Tags (comma separated: clarity, anxiety, study)"
                className="rpg-input flex-1 px-3.5 py-2 text-xs"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => handleSaveEntry(true)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold"
                >
                  Save Draft
                </button>
                <button
                  onClick={() => handleSaveEntry(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-display text-xs font-bold"
                >
                  <Save className="w-3.5 h-3.5" />
                  {editingEntryId ? 'Update' : 'Save Entry'}
                </button>
              </div>
            </div>
          </div>

          {/* Saved Entries */}
          <div className="lg:col-span-2 rpg-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-white">
                JOURNAL ENTRIES ({filteredEntries.length})
              </h2>
            </div>
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search thoughts..."
                  className="rpg-input w-full pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} className="rpg-input flex-1 px-2 py-1.5 text-xs">
                  <option value="ALL">All Tags</option>
                  {allTags.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="rpg-input px-2 py-1.5 text-xs" />
              </div>
            </div>

            <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
              {filteredEntries.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">No entries yet.</p>
              ) : (
                filteredEntries.map((e) => (
                  <div key={e.id} className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white">
                          {e.title}{' '}
                          {e.isDraft && <span className="text-[10px] text-amber-300">(Draft)</span>}
                        </div>
                        <div className="text-[10px] font-gaming text-slate-500">
                          {e.createdAt.slice(0, 10)} • {e.createdAt.slice(11, 16)}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            setEditingEntryId(e.id);
                            setJTitle(e.title);
                            setJContent(e.content);
                            setJTags(e.tags.join(', '));
                          }}
                          className="p-1 text-slate-400 hover:text-cyan-300"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm('Delete this journal entry?')) deleteJournalEntry(e.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-3">{e.content}</p>
                    {e.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {e.tags.map((t) => (
                          <span key={t} className="text-[9px] font-gaming px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300">
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : tab === 'overthinking' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Log Episode Form */}
          <form onSubmit={handleLogEpisode} className="rpg-card rounded-3xl p-5 sm:p-6 space-y-3.5">
            <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-cyan-300" />
              LOG OVERTHINKING EPISODE
            </h2>
            <input required value={thought} onChange={(e) => setThought(e.target.value)} placeholder="1. What was I thinking about?" className="rpg-input w-full px-3.5 py-2.5 text-xs" />
            <input value={trigger} onChange={(e) => setTrigger(e.target.value)} placeholder="2. What triggered the thought?" className="rpg-input w-full px-3.5 py-2.5 text-xs" />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-gaming uppercase text-slate-400">3. Duration (min)</label>
                <input type="number" min={1} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="rpg-input w-full px-3 py-2 text-xs mt-1" />
              </div>
              <div>
                <label className="text-[10px] font-gaming uppercase text-slate-400">4. Type</label>
                <select value={thoughtType} onChange={(e) => setThoughtType(e.target.value as 'productive' | 'repetitive')} className="rpg-input w-full px-3 py-2 text-xs mt-1">
                  <option value="repetitive">Repetitive</option>
                  <option value="productive">Productive</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-gaming uppercase text-slate-400">6. Intensity: {intensity}/10</label>
                <input type="range" min={1} max={10} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full mt-2 accent-purple-500" />
              </div>
              <div className="flex flex-col gap-1.5 justify-center text-xs text-slate-300">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={affectedWork} onChange={(e) => setAffectedWork(e.target.checked)} className="accent-purple-500" />
                  5. Affected my work
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={redirected} onChange={(e) => setRedirected(e.target.checked)} className="accent-cyan-400" />
                  7. Redirected attention
                </label>
              </div>
            </div>
            <input value={actionTaken} onChange={(e) => setActionTaken(e.target.value)} placeholder="8. What action did I take?" className="rpg-input w-full px-3.5 py-2.5 text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 font-display text-xs font-bold text-white">
              LOG EPISODE {redirected ? '(+15 XP)' : ''}
            </button>
          </form>

          {/* Daily Self-Assessment */}
          <div className="space-y-5">
            <div className="rpg-card rounded-3xl p-5 sm:p-6 space-y-3">
              <h2 className="font-display text-sm font-bold text-white">DAILY THOUGHT CHECK-IN</h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[10px] font-gaming text-slate-400 uppercase">Caught in Loops</label>
                  <input type="number" min={0} value={caughtCount} onChange={(e) => setCaughtCount(Number(e.target.value))} className="rpg-input w-full px-3 py-2 mt-1" />
                </div>
                <div>
                  <label className="text-[10px] font-gaming text-slate-400 uppercase">Recognized</label>
                  <input type="number" min={0} value={recognizedCount} onChange={(e) => setRecognizedCount(Number(e.target.value))} className="rpg-input w-full px-3 py-2 mt-1" />
                </div>
                <div>
                  <label className="text-[10px] font-gaming text-slate-400 uppercase">Redirected</label>
                  <input type="number" min={0} value={redirectedCount} onChange={(e) => setRedirectedCount(Number(e.target.value))} className="rpg-input w-full px-3 py-2 mt-1" />
                </div>
                <div>
                  <label className="text-[10px] font-gaming text-slate-400 uppercase">Minutes Spent</label>
                  <input type="number" min={0} value={overthinkingMinutes} onChange={(e) => setOverthinkingMinutes(Number(e.target.value))} className="rpg-input w-full px-3 py-2 mt-1" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-gaming text-slate-400 uppercase">Work Interference: {interferenceLevel}/10</label>
                <input type="range" min={1} max={10} value={interferenceLevel} onChange={(e) => setInterferenceLevel(Number(e.target.value))} className="w-full accent-cyan-400" />
              </div>
              <button
                onClick={() =>
                  saveThoughtCheckIn({
                    date: today,
                    caughtCount,
                    recognizedCount,
                    redirectedCount,
                    overthinkingMinutes,
                    interferenceLevel,
                  })
                }
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-purple-500/35 text-xs font-display font-bold text-white"
              >
                SAVE DAILY SELF-ASSESSMENT
              </button>
            </div>

            <div className="rpg-card rounded-3xl p-5 space-y-2.5 max-h-[260px] overflow-y-auto">
              <h3 className="font-display text-xs font-bold text-slate-300">RECENT EPISODES</h3>
              {episodes.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No episodes recorded yet.</p>
              ) : (
                episodes.slice(0, 10).map((ep) => (
                  <div key={ep.id} className="flex items-start justify-between gap-2 p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                    <div>
                      <div className="text-xs font-semibold text-white">{ep.thought}</div>
                      <div className="text-[10px] font-gaming text-slate-400">
                        Trigger: {ep.trigger} • {ep.durationMinutes}m • Intensity {ep.intensity}/10 •{' '}
                        <span className={ep.redirected ? 'text-emerald-300' : 'text-amber-300'}>
                          {ep.redirected ? 'Redirected' : 'Not Redirected'}
                        </span>
                      </div>
                    </div>
                    <button onClick={() => deleteOverthinkingEpisode(ep.id)} className="text-slate-500 hover:text-red-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rpg-card rounded-3xl p-5 flex flex-col items-center">
              <CircularProgress value={dailyMetrics.scorePct ?? 0} color="#22d3ee" label="Today" />
            </div>
            <div className="rpg-card rounded-3xl p-5 flex flex-col items-center">
              <CircularProgress value={weeklyMetrics.scorePct ?? 0} color="#a855f7" label="Weekly" />
            </div>
            <div className="rpg-card rounded-3xl p-5 flex flex-col items-center">
              <CircularProgress value={monthlyMetrics.scorePct ?? 0} color="#10b981" label="Monthly" />
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Episodes (Month)</div>
              <div className="font-display text-2xl font-bold text-white">{monthlyMetrics.totalEpisodes}</div>
            </div>
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Redirected</div>
              <div className="font-display text-2xl font-bold text-emerald-300">{monthlyMetrics.redirected}</div>
            </div>
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Avg Intensity</div>
              <div className="font-display text-2xl font-bold text-purple-300">{monthlyMetrics.avgIntensity}/10</div>
            </div>
            <div className="rpg-card rounded-2xl p-4">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Time Spent</div>
              <div className="font-display text-2xl font-bold text-cyan-300">{monthlyMetrics.totalMinutes}m</div>
            </div>
          </div>

          <div className="rpg-card rounded-3xl p-5 sm:p-6">
            <h2 className="font-display text-sm font-bold text-white mb-4">MOST COMMON TRIGGERS</h2>
            {monthlyMetrics.topTriggers.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                Log overthinking episodes to identify your top triggers.
              </p>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyMetrics.topTriggers}>
                    <XAxis dataKey="trigger" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#0b1020', border: '1px solid rgba(168,85,247,0.4)', borderRadius: '12px', fontSize: '12px' }} />
                    <Bar dataKey="count" name="Episodes" fill="#a855f7" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
