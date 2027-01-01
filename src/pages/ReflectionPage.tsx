import { MoonStar, Save } from 'lucide-react';
import { useState } from 'react';
import { useGame } from '../context/GameContext';
import { getTodayKey } from '../utils/gameLogic';

export function ReflectionPage() {
  const { state, saveReflection } = useGame();
  const today = getTodayKey();
  const [date, setDate] = useState(today);

  const reflections = state.reflections || [];
  const current = reflections.find((r) => r.date === date);

  const [wentWell, setWentWell] = useState(current?.wentWell || '');
  const [wentWrong, setWentWrong] = useState(current?.wentWrong || '');
  const [learned, setLearned] = useState(current?.learned || '');
  const [distractedBy, setDistractedBy] = useState(current?.distractedBy || '');
  const [controlledReactions, setControlledReactions] = useState(current?.controlledReactions || '');
  const [managedOverthinking, setManagedOverthinking] = useState(current?.managedOverthinking || '');
  const [proudOf, setProudOf] = useState(current?.proudOf || '');
  const [p1, setP1] = useState(current?.tomorrowPriorities?.[0] || '');
  const [p2, setP2] = useState(current?.tomorrowPriorities?.[1] || '');
  const [p3, setP3] = useState(current?.tomorrowPriorities?.[2] || '');

  const loadDate = (newDate: string) => {
    setDate(newDate);
    const found = reflections.find((r) => r.date === newDate);
    setWentWell(found?.wentWell || '');
    setWentWrong(found?.wentWrong || '');
    setLearned(found?.learned || '');
    setDistractedBy(found?.distractedBy || '');
    setControlledReactions(found?.controlledReactions || '');
    setManagedOverthinking(found?.managedOverthinking || '');
    setProudOf(found?.proudOf || '');
    setP1(found?.tomorrowPriorities?.[0] || '');
    setP2(found?.tomorrowPriorities?.[1] || '');
    setP3(found?.tomorrowPriorities?.[2] || '');
  };

  const handleSave = () => {
    saveReflection({
      date,
      accomplished: current?.accomplished || '',
      failed: current?.failed || '',
      whyFailed: current?.whyFailed || '',
      improveTomorrow: current?.improveTomorrow || '',
      wentWell,
      wentWrong,
      learned,
      distractedBy,
      controlledReactions,
      managedOverthinking,
      proudOf,
      tomorrowPriorities: [p1, p2, p3],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-gaming tracking-[0.22em] text-purple-300 uppercase">
            <MoonStar className="w-3.5 h-3.5" />
            Nightly Synthesis
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            DAILY REFLECTION
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <input
            type="date"
            value={date}
            onChange={(e) => loadDate(e.target.value)}
            className="rpg-input px-3 py-2 text-xs"
          />
          <button
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-cyan-500 font-display text-xs font-bold tracking-wider text-white"
          >
            <Save className="w-4 h-4" />
            SAVE (+20 XP)
          </button>
        </div>
      </div>

      <div className="rpg-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { label: 'What went well today?', val: wentWell, set: setWentWell },
            { label: 'What went wrong?', val: wentWrong, set: setWentWrong },
            { label: 'What did I learn?', val: learned, set: setLearned },
            { label: 'What distracted me?', val: distractedBy, set: setDistractedBy },
            { label: 'Did I control my reactions?', val: controlledReactions, set: setControlledReactions },
            { label: 'Did I manage my overthinking?', val: managedOverthinking, set: setManagedOverthinking },
          ].map((f) => (
            <div key={f.label}>
              <label className="block text-[11px] font-gaming uppercase text-slate-400 mb-1.5">
                {f.label}
              </label>
              <textarea
                rows={3}
                value={f.val}
                onChange={(e) => f.set(e.target.value)}
                className="rpg-input w-full px-3.5 py-2.5 text-xs resize-none"
              />
            </div>
          ))}
          <div className="md:col-span-2">
            <label className="block text-[11px] font-gaming uppercase text-slate-400 mb-1.5">
              What am I proud of today?
            </label>
            <textarea
              rows={2}
              value={proudOf}
              onChange={(e) => setProudOf(e.target.value)}
              className="rpg-input w-full px-3.5 py-2.5 text-xs resize-none"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/70">
          <label className="block text-xs font-display font-bold text-cyan-300 mb-3">
            THREE PRIORITIES FOR TOMORROW
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input value={p1} onChange={(e) => setP1(e.target.value)} placeholder="1. Primary mission..." className="rpg-input px-3.5 py-2.5 text-xs" />
            <input value={p2} onChange={(e) => setP2(e.target.value)} placeholder="2. Secondary mission..." className="rpg-input px-3.5 py-2.5 text-xs" />
            <input value={p3} onChange={(e) => setP3(e.target.value)} placeholder="3. Key habit/goal..." className="rpg-input px-3.5 py-2.5 text-xs" />
          </div>
        </div>
      </div>

      {/* Historical Timeline */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-sm font-bold text-white mb-4">
          REFLECTION TIMELINE ({reflections.length})
        </h2>
        {reflections.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">
            Save your first nightly reflection to build a wisdom timeline.
          </p>
        ) : (
          <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
            {reflections.map((r) => (
              <div
                key={r.date}
                onClick={() => loadDate(r.date)}
                className="p-4 rounded-2xl bg-slate-900/65 border border-slate-800 hover:border-purple-500/40 cursor-pointer transition space-y-1"
              >
                <div className="font-display text-xs font-bold text-cyan-300">{r.date}</div>
                {r.wentWell && <p className="text-xs text-slate-200">✓ {r.wentWell}</p>}
                {r.learned && <p className="text-xs text-slate-400">Learned: {r.learned}</p>}
                {r.proudOf && <p className="text-xs text-purple-300">Proud of: {r.proudOf}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
